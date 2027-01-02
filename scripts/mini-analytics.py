# /// script
# requires-python = ">=3.11"
# dependencies = ["google-auth[requests]>=2.38,<3", "requests>=2.32,<3", "google-auth-oauthlib>=1.2,<2", "keyring>=25,<27"]
# ///
"""Read Mirli Mini usage. Run with uv run scripts/mini-analytics.py --days 28."""
import argparse
import json
import os
import sys

TAG = "G-5W1V4DQH4T"
SCOPE = "https://www.googleapis.com/auth/analytics.readonly"


def property_id(session):
    configured = os.getenv("GA4_PROPERTY_ID")
    if configured:
        if not configured.isdecimal():
            raise ValueError("GA4_PROPERTY_ID must be numeric, not a G- measurement ID.")
        return configured

    def pages(path, key):
        params = {"pageSize": 200}
        while True:
            res = session.get("https://analyticsadmin.googleapis.com/v1beta/" + path,
                              params=params, timeout=30)
            res.raise_for_status()
            data = res.json()
            yield from data.get(key, [])
            if not data.get("nextPageToken"):
                return
            params["pageToken"] = data["nextPageToken"]

    for account in pages("accountSummaries", "accountSummaries"):
        for prop in account.get("propertySummaries", []):
            if prop["displayName"] != "mirli.app":
                continue
            for stream in pages(prop["property"] + "/dataStreams", "dataStreams"):
                if stream.get("webStreamData", {}).get("measurementId") == TAG:
                    return prop["property"].split("/")[-1]
    raise ValueError("Cannot find mirli.app. Check Viewer access or set GA4_PROPERTY_ID.")


def report(session, prop, days):
    url = f"https://analyticsdata.googleapis.com/v1beta/properties/{prop}:runReport"

    def rows(dimensions, event=None, offset=0):
        metrics = ["totalUsers", "eventCount"]
        body = {
            "dateRanges": [{"startDate": f"{days + offset - 1}daysAgo" if days + offset > 1 else "today",
                            "endDate": f"{offset}daysAgo" if offset else "today"}],
            "dimensions": [{"name": name} for name in dimensions],
            "metrics": [{"name": name} for name in metrics],
            "dimensionFilter": {"filter": {"fieldName": "eventName", "stringFilter": {
                "matchType": "EXACT" if event else "BEGINS_WITH",
                "value": event or "mini_", "caseSensitive": True}}},
            "orderBys": [{"metric": {"metricName": "totalUsers"}, "desc": True}],
            "limit": 100 if dimensions == ["eventName"] else 20,
        }
        response = session.post(url, json=body, timeout=30)
        response.raise_for_status()
        data = response.json()
        if data.get("metadata", {}).get("subjectToThresholding"):
            print("GA4 may withhold small groups.", file=sys.stderr)
        return [dict(zip(dimensions + metrics,
                         [v["value"] for v in row.get("dimensionValues", [])] +
                         [int(v["value"]) for v in row["metricValues"]], strict=True))
                for row in data.get("rows", [])]

    events = rows(["eventName"])
    users = {row["eventName"]: row["totalUsers"] for row in events}
    creators = users.get("mini_generation", 0)
    exporters = users.get("mini_generated_export", 0)
    retention = {}
    for day in (1, 7):
        # Exclude today's partial returns. GA report dates use the property time zone.
        cohort = rows([], "mini_first_open", day + 1)
        returned = rows([], f"mini_day_{day}", 1)
        size = cohort[0]["eventCount"] if cohort else 0
        count = returned[0]["eventCount"] if returned else 0
        retention[f"day{day}"] = {"firstOpens": size, "returns": count,
                                  "estimatedRate": round(count / size, 4) if size else None}
    return {
        "estimatedRetention": retention,
        "property": prop, "daysIncludingToday": days,
        "openUsers": users.get("mini_web_open", 0) if events else None,
        "returningOpenUsers": users.get("mini_return_open", 0) if events else None,
        "sameVisitExporterToCreatorRatio": round(exporters / creators, 4) if creators else None,
        "events": events,
        "countries": rows(["country"], "mini_web_open"),
        "sources": rows(["sessionSourceMedium"], "mini_web_open"),
    }


def authorize(client):
    import google.auth
    import keyring
    from google.oauth2.credentials import Credentials
    from google_auth_oauthlib.flow import InstalledAppFlow

    service = "Mirli Mini GA4"
    if client:
        flow = InstalledAppFlow.from_client_secrets_file(client, scopes=[SCOPE])
        creds = flow.run_local_server(host="127.0.0.1", port=0, timeout_seconds=300,
                                      prompt="consent", authorization_prompt_message="Authorize read-only Analytics access in your browser.")
        if not creds.refresh_token:
            sys.exit("Google did not issue a refresh token.")
        keyring.set_password(service, TAG, creds.to_json())
        return creds
    saved = keyring.get_password(service, TAG)
    if saved:
        return Credentials.from_authorized_user_info(json.loads(saved), scopes=[SCOPE])
    return google.auth.default(scopes=[SCOPE])[0]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--days", type=int, default=28)
    parser.add_argument("--login", metavar="DESKTOP_CLIENT_JSON",
                        help="Authorize read-only reporting and save credentials in the OS keyring.")
    args = parser.parse_args()
    if not 1 <= args.days <= 365:
        parser.error("Choose 1 to 365 days.")
    from google.auth.transport.requests import AuthorizedSession
    from google.auth.exceptions import GoogleAuthError
    from requests import RequestException
    try:
        credentials = authorize(args.login)
        with AuthorizedSession(credentials) as session:
            result = report(session, property_id(session), args.days)
        print(json.dumps(result, indent=2, ensure_ascii=True))
    except GoogleAuthError:
        sys.exit("Google Analytics authorization unavailable. See mini/README.md for read-only setup.")
    except RequestException as exc:
        status = exc.response.status_code if exc.response is not None else "network error"
        sys.exit(f"Google Analytics request failed ({status}). Check API enablement and property access.")
    except OSError:
        sys.exit("Unable to open the desktop OAuth client file or finish local sign-in.")
    except ValueError as exc:
        sys.exit(str(exc))


if __name__ == "__main__":
    main()

"""Offline fixtures for the read-only GA4 command."""
import runpy
import unittest
from pathlib import Path
from unittest.mock import Mock

cli = runpy.run_path(str(Path(__file__).with_name("mini-analytics.py")))


def row(name, users, events):
    return {"dimensionValues": [{"value": name}] if name else [],
            "metricValues": [{"value": str(users)}, {"value": str(events)}]}


class Reports(unittest.TestCase):
    def test_filters_and_rates(self):
        session = Mock()
        replies = [[row("mini_web_open", 12, 38), row("mini_generation", 4, 9),
                    row("mini_generated_export", 2, 2)],
                   [row(None, 10, 10)], [row(None, 3, 3)], [], [],
                   [row("US", 5, 8)], [row("google / organic", 2, 4)]]
        session.post.side_effect = [Mock(json=Mock(return_value={"rows": r})) for r in replies]
        result = cli["report"](session, "123", 7)
        self.assertEqual(result["openUsers"], 12)
        self.assertEqual(result["sameVisitExporterToCreatorRatio"], 0.5)
        self.assertEqual(result["estimatedRetention"]["day1"]["estimatedRate"], 0.3)
        self.assertIsNone(result["estimatedRetention"]["day7"]["estimatedRate"])
        calls = [call.kwargs["json"] for call in session.post.call_args_list]
        self.assertEqual(calls[3]["dateRanges"], [{"startDate": "14daysAgo", "endDate": "8daysAgo"}])
        for body in calls:
            self.assertTrue(body["dimensionFilter"]["filter"]["stringFilter"]["value"].startswith("mini_"))

    def test_property_requires_correct_stream(self):
        session = Mock()
        session.get.side_effect = [
            Mock(json=Mock(return_value={"accountSummaries": [{"propertySummaries": [
                {"displayName": "mirli.app", "property": "properties/321"}]}]})),
            Mock(json=Mock(return_value={"dataStreams": [{"webStreamData": {"measurementId": cli["TAG"]}}]})),
        ]
        with unittest.mock.patch.dict("os.environ", {"GA4_PROPERTY_ID": ""}):
            self.assertEqual(cli["property_id"](session), "321")


if __name__ == "__main__":
    unittest.main()

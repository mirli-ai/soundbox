//! Updates for the app shell.
//!
//! An update comes from `latest.json` on the newest published GitHub Release
//! (see `plugins.updater` in tauri.conf.json). The release workflow signs
//! every installer with the updater key, and the plugin refuses anything that
//! doesn't verify against the public key compiled in here.
//!
//! Nothing installs unless the person asked for it, in one of two ways:
//!
//! - From the app's update window, which calls the three commands below. They
//!   are separate so that closing the window during the download means the app
//!   doesn't restart: the page only calls install if it is still open.
//! - At launch, with "Install updates automatically" turned on: checked once,
//!   while the splash is still showing, and installed there with its progress.
//!
//! On Windows the app has to exit for the installer to replace it, so the
//! installer runs in `installMode: "passive"`: no questions, but a small
//! progress window that closes by itself. In `quiet` mode nothing at all was
//! on screen between the app closing and coming back, and people took that for
//! a crash and opened a second copy. The installer relaunches the app when it
//! is done, and that launch brings its window to the front (see
//! `UPDATED_MARKER`).
//!
//! This replaces the app only. Models live in the user's data directory,
//! outside the install, and an update never touches them.

use std::time::Duration;

use tauri::async_runtime::Mutex;
use tauri::{AppHandle, Emitter, Manager, State};
use tauri_plugin_dialog::{DialogExt, MessageDialogKind};
use tauri_plugin_updater::{Update, UpdaterExt};

use crate::{backend, AppState};

/// How long to wait to hear whether there is an update. An offline or
/// slow network costs a launch at most this much before the app opens as usual.
const CHECK_TIMEOUT: Duration = Duration::from_secs(5);

/// How long a download can go without receiving anything before it fails.
/// Each chunk starts the clock again, so a slow download is left alone.
const STALL_TIMEOUT: Duration = Duration::from_secs(30);

/// Left in the temp directory just before an install, holding the version
/// being installed. The launch that follows compares it with its own version to
/// tell whether the install worked, and brings its window to the front.
/// Started by the installer rather than by a click, that window otherwise
/// tends to open behind whatever the person was looking at.
const UPDATED_MARKER: &str = "mirli-updated.flag";

/// How old a marker can be and still count: long enough for a slow install,
/// short enough that a marker left by a failed one never focuses a launch the
/// person made days later.
const MARKER_MAX_AGE: Duration = Duration::from_secs(10 * 60);

fn marker_path() -> std::path::PathBuf {
    std::env::temp_dir().join(UPDATED_MARKER)
}

/// The version an install was just started for, if there was one.
fn attempted_version() -> Option<String> {
    let path = marker_path();
    let age = std::fs::metadata(&path).ok()?.modified().ok()?.elapsed().ok()?;
    if age > MARKER_MAX_AGE {
        return None;
    }
    std::fs::read_to_string(path).ok()
}

fn install_failed(attempted: &str, running: &str) -> bool {
    attempted.trim() != running
}

/// What to do on the first launch after an install: bring the window forward,
/// and say so if this is still the old version. Consumes the marker.
pub fn after_install(app: &AppHandle) {
    let attempted = attempted_version();
    let _ = std::fs::remove_file(marker_path());
    let Some(attempted) = attempted else {
        return;
    };
    crate::bring_to_front(app);
    let running = app.package_info().version.to_string();
    if !install_failed(&attempted, &running) {
        backend::log_line("reopened after an update; bringing the window forward");
        return;
    }
    backend::log_line(&format!("update: still on {running} after an install"));
    let mut dialog = app
        .dialog()
        .message(format!("The update did not install. This is still Mirli {running}."))
        .title("Mirli")
        .kind(MessageDialogKind::Warning);
    if let Some(window) = app.get_webview_window("main") {
        dialog = dialog.parent(&window);
    }
    dialog.show(|_| {});
}

/// If there is an update, download and install it, reporting on the splash
/// through `notify(stage, message)`. Returns only when there is nothing to
/// install or the update failed; a successful install restarts the app.
///
/// Every failure is logged and swallowed: an offline machine, a GitHub hiccup
/// or a release without `latest.json` must never stop the app from opening.
pub fn update_at_launch(app: &AppHandle, notify: &dyn Fn(&str, &str)) {
    // An install that fails restarts the app. Trying again on that launch
    // would download and fail forever, and the app would never open.
    if attempted_version().is_some() {
        backend::log_line("update: skipped, an install was just tried");
        return;
    }
    if let Err(e) = tauri::async_runtime::block_on(run(app, notify)) {
        backend::log_line(&format!("update: {e}"));
        notify("waiting", "Opening Mirli…");
    }
}

/// The newest release, if it is newer than this copy.
async fn find_update(app: &AppHandle) -> Result<Option<Update>, String> {
    app.updater_builder()
        .timeout(CHECK_TIMEOUT)
        // The timeout above is for the check alone. This one carries over to
        // the download, where nothing else ends a stalled connection.
        .configure_client(|client| client.read_timeout(STALL_TIMEOUT))
        .build()
        .map_err(|e| e.to_string())?
        .check()
        .await
        .map_err(|e| e.to_string())
}

/// Download and verify an update, calling `on_percent` as it moves.
async fn download(update: &Update, on_percent: impl Fn(i64)) -> Result<Vec<u8>, String> {
    let mut done: u64 = 0;
    let mut last: i64 = -1;
    update
        .download(
            |chunk, total| {
                done += chunk as u64;
                if let Some(total) = total.filter(|t| *t > 0) {
                    let pct = (done * 100 / total).min(100) as i64;
                    if pct != last {
                        last = pct;
                        on_percent(pct);
                    }
                }
            },
            || {},
        )
        .await
        .map_err(|e| e.to_string())
}

/// Replace this copy with the downloaded one and reopen. Does not return.
fn install(app: &AppHandle, update: &Update, bytes: Vec<u8>) -> ! {
    if let Err(e) = std::fs::write(marker_path(), update.version.as_bytes()) {
        backend::log_line(&format!("update: could not write the relaunch marker: {e}"));
    }
    // Stop the server before installing: on Windows the installer replaces
    // the bundled mirli-node.exe, which can't be overwritten while it runs.
    let taken = app.state::<AppState>().backend.lock().unwrap().take();
    if let Some(mut b) = taken {
        b.shutdown();
    }

    // On Windows this hands over to the installer and exits; it relaunches
    // the app when it's done. Elsewhere it returns, and we restart.
    if let Err(e) = update.install(bytes) {
        // The server is already stopped, so open the app fresh on the old
        // version rather than carry on without one.
        backend::log_line(&format!("update: install failed: {e}"));
    }
    app.restart();
}

async fn run(app: &AppHandle, notify: &dyn Fn(&str, &str)) -> Result<(), String> {
    notify("checking", "Checking for updates…");
    let Some(update) = find_update(app).await? else {
        return Ok(());
    };
    let version = update.version.clone();
    notify("updating", &format!("Updating to Mirli {version}…"));
    let bytes = download(&update, |pct| {
        notify("updating", &format!("Updating to Mirli {version}… {pct}%"));
    })
    .await?;
    notify("updating", &format!("Installing Mirli {version}. It reopens by itself."));
    install(app, &update, bytes)
}

/// An update that is downloaded and verified, waiting for the go-ahead. The
/// lock is held for the whole download, so a second press waits for the first
/// download instead of starting another.
#[derive(Default)]
pub struct Downloaded(Mutex<Option<(Update, Vec<u8>)>>);

#[derive(serde::Serialize)]
pub struct AppUpdate {
    version: String,
    /// The release's changelog section, as Markdown.
    notes: String,
}

fn log_error(e: &String) {
    backend::log_line(&format!("update: {e}"));
}

/// Only an installed copy can replace itself.
fn can_install(app: &AppHandle) -> bool {
    crate::find_server_home(app).is_some_and(|home| home.bundled)
}

/// The update this copy could install, or null when there is none.
#[tauri::command]
pub async fn check_app_update(app: AppHandle) -> Result<Option<AppUpdate>, String> {
    if !can_install(&app) {
        return Ok(None);
    }
    let update = find_update(&app).await.inspect_err(log_error)?;
    Ok(update.map(|u| AppUpdate {
        version: u.version.clone(),
        notes: u.body.clone().unwrap_or_default(),
    }))
}

/// Download the update and keep it ready. Sends `app-update-progress` with a
/// percentage. Installs nothing.
#[tauri::command]
pub async fn download_app_update(
    app: AppHandle,
    downloaded: State<'_, Downloaded>,
) -> Result<(), String> {
    if !can_install(&app) {
        return Err("This copy of Mirli can't update itself.".into());
    }
    let mut ready = downloaded.0.lock().await;
    let update = find_update(&app)
        .await
        .and_then(|found| found.ok_or_else(|| "There is no newer version.".into()))
        .inspect_err(log_error)?;
    if ready.as_ref().is_some_and(|(have, _)| have.version == update.version) {
        return Ok(());
    }
    let bytes = download(&update, |pct| {
        let _ = app.emit("app-update-progress", pct);
    })
    .await
    .inspect_err(log_error)?;
    *ready = Some((update, bytes));
    Ok(())
}

/// Install what `download_app_update` fetched, and reopen.
#[tauri::command]
pub async fn install_app_update(
    app: AppHandle,
    downloaded: State<'_, Downloaded>,
) -> Result<(), String> {
    let (update, bytes) =
        downloaded.0.lock().await.take().ok_or("The update isn't downloaded yet.")?;
    install(&app, &update, bytes)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn an_install_failed_if_the_old_version_is_still_running() {
        assert!(install_failed("0.12.0", "0.11.1"));
        assert!(!install_failed("0.12.0", "0.12.0"));
        assert!(!install_failed("0.12.0\n", "0.12.0"));
    }
}

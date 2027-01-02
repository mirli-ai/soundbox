//! Soundbox desktop shell.
//!
//! Deliberately thin. The Node server already serves the built frontend,
//! the HTTP API and the MCP server on one port, so this process starts that
//! server, waits for it, and points a webview at it. Everything the user sees
//! after the splash is the same app that runs in a browser — which means the
//! desktop build cannot drift from the web build, and there is no second copy
//! of the UI to keep in sync.

mod backend;
mod updater;

use std::path::PathBuf;
use std::sync::atomic::{AtomicU32, Ordering};
use std::sync::Mutex;
use std::time::Duration;

use tauri::webview::{NewWindowFeatures, NewWindowResponse};
use tauri::{Emitter, Manager, RunEvent, Url, WebviewUrl, WebviewWindowBuilder};
use tauri_plugin_opener::OpenerExt;

/// How long to wait for the backend before giving up and showing an error.
/// Generous on purpose: a first launch after a model install can be slow.
const STARTUP_TIMEOUT: Duration = Duration::from_secs(180);

struct AppState {
    backend: Mutex<Option<backend::Backend>>,
}

/// Is the backend answering on its port right now?
///
/// Exposed to the frontend so the desktop app's Activity page can show real
/// status instead of assuming "started once" still means "healthy now" — the
/// server process can die independently of this shell (OOM, a bad model
/// load, `kill` from a terminal) without us finding out any other way.
#[tauri::command]
fn backend_health(app: tauri::AppHandle) -> bool {
    backend::is_healthy(backend_port(&app))
}

/// The port our server answers on: the one it started (or was adopted) on,
/// which is not the configured port when that one was held by a dev server.
fn backend_port(app: &tauri::AppHandle) -> u16 {
    let state = app.state::<AppState>();
    let guard = state.backend.lock().unwrap();
    guard.as_ref().map_or_else(backend::port, |b| b.port)
}

/// (Re)start the backend, replacing anything we already own.
///
/// Used for both "it crashed, bring it back" and "it's stuck, restart it" —
/// both look the same from here: stop whatever we own, then start fresh.
/// Adopted servers (`owned` empty) are left alone rather than killed, same as
/// at launch — we didn't start it, so we don't get to stop it either; the
/// user should restart it themselves in that case.
/// Open an off-machine web page (GitHub, mirli.app, Mirli Cloud) in the
/// default browser.
///
/// The app's outbound links (the star, Mirli Cloud, About) call this directly
/// rather than leaning on `target="_blank"` alone: WebView2's new-window
/// request did not reliably reach `popout_handler`, and those links did
/// nothing. It is async so the open runs off the UI thread, the same way the
/// opener plugin's own command does. Only http(s) pages on another host are
/// opened; anything else is refused, so the page cannot use this to launch
/// local files or programs.
#[tauri::command]
async fn open_in_browser(app: tauri::AppHandle, url: String) -> Result<(), String> {
    let parsed: Url = url.parse().map_err(|_| format!("not a URL: {url}"))?;
    if !is_off_machine_web_page(&parsed) {
        return Err(format!("not an off-machine web page: {url}"));
    }
    open_in_default_browser(&app, &parsed)
}

/// Hand a page to the default browser, and let it come to the front.
///
/// Windows only lets the foreground process raise a window. A browser that is
/// already running gets the URL passed to it by a short-lived launcher, and
/// without leave from us it opens the tab in a window behind the app, so the
/// press looks like it did nothing. `AllowSetForegroundWindow` gives that
/// leave; it only works because we are the foreground process, which we are,
/// since the person just pressed something in our window.
fn open_in_default_browser(app: &tauri::AppHandle, url: &Url) -> Result<(), String> {
    #[cfg(windows)]
    unsafe {
        use windows::Win32::UI::WindowsAndMessaging::{AllowSetForegroundWindow, ASFW_ANY};
        let _ = AllowSetForegroundWindow(ASFW_ANY);
    }
    match app.opener().open_url(url.as_str(), None::<&str>) {
        Ok(()) => {
            backend::log_line(&format!("opened {url} in the browser"));
            Ok(())
        }
        Err(e) => {
            let msg = format!("could not open {url} in the browser: {e}");
            backend::log_line(&msg);
            Err(msg)
        }
    }
}

#[tauri::command]
fn restart_backend(app: tauri::AppHandle) -> Result<(), String> {
    let state = app.state::<AppState>();
    {
        let mut guard = state.backend.lock().unwrap();
        if let Some(mut b) = guard.take() {
            b.shutdown();
        }
    }

    let home = find_server_home(&app).ok_or_else(|| {
        "Could not find the Mirli server. Reinstall the app, or set \
         SOUNDBOX_PROJECT_ROOT to a checkout."
            .to_string()
    })?;
    let started = backend::start(&home, backend::port())?;
    let port = started.port;
    *state.backend.lock().unwrap() = Some(started);

    if !backend::wait_until_healthy(port, STARTUP_TIMEOUT) {
        return Err("The backend did not come up in time.".to_string());
    }
    Ok(())
}

/// Find the server to run: an explicit checkout, the copy installed with the
/// app, or the checkout this executable was built in — in that order.
///
/// An installer carries the built server, its dependencies and a Node of its
/// own under `$RESOURCE/app` (staged by `scripts/desktop-stage.mjs`), laid out
/// like the repo so the server finds its UI and data the same way in both.
/// A checkout has none of that bundled, which is why `bundled` is reported:
/// it decides which Node runs the server. Failing loudly with a findable
/// reason beats silently launching nothing.
fn find_server_home(app: &tauri::AppHandle) -> Option<backend::ServerHome> {
    fn has_backend(dir: &std::path::Path) -> bool {
        dir.join("server").join("package.json").is_file()
    }

    if let Ok(explicit) = std::env::var("SOUNDBOX_PROJECT_ROOT") {
        let p = PathBuf::from(explicit);
        if has_backend(&p) {
            return Some(backend::ServerHome { root: p, bundled: false });
        }
    }

    if let Ok(resources) = app.path().resource_dir() {
        let installed = resources.join("app");
        if installed.join("server").join("dist").join("cli.js").is_file() {
            return Some(backend::ServerHome { root: installed, bundled: true });
        }
    }

    find_checkout().map(|root| backend::ServerHome { root, bundled: false })
}

/// The checkout this executable lives in, found by walking up from it (and
/// then from the working directory) to the server package — the
/// `npm run desktop` case.
fn find_checkout() -> Option<PathBuf> {
    fn has_backend(dir: &std::path::Path) -> bool {
        dir.join("server").join("package.json").is_file()
    }

    let mut starts: Vec<PathBuf> = Vec::new();
    if let Ok(exe) = std::env::current_exe() {
        starts.push(exe);
    }
    if let Ok(cwd) = std::env::current_dir() {
        starts.push(cwd);
    }

    for start in starts {
        let mut dir = start.as_path();
        // Walk up a bounded number of levels rather than to the filesystem
        // root, so a stray `server/package.json` far above us can't be
        // mistaken for the project.
        for _ in 0..6 {
            if has_backend(dir) {
                return Some(dir.to_path_buf());
            }
            match dir.parent() {
                Some(parent) => dir = parent,
                None => break,
            }
        }
    }
    None
}

/// Opens the studio's pop-out panels as real windows.
///
/// The studio pops a panel out with `window.open("")` and renders into the
/// blank page it gets back (see `app/src/lib/popout.ts`), so the new window
/// has to stay attached to the page that opened it: same process, same
/// origin, a live `window.opener`. A webview does not do that on its own —
/// left alone, wry refuses `window.open` on macOS and Linux — so each request
/// for a blank window becomes a native window built from the opener's own
/// webview configuration, which is what keeps the two related.
///
/// A link with `target="_blank"` to a web page off this machine (GitHub,
/// mirli.app, Mirli Cloud) opens in the default browser instead, where the
/// person is signed in: a star needs their GitHub session, and wry would
/// otherwise refuse the window on macOS and Linux and open a bare WebView2
/// window on Windows. Anything else keeps the default behaviour; this exists
/// for the panels, not as a general browser.
/// Must match `POPOUT_CLOSE_TITLE` in app/src/lib/popout.ts.
const POPOUT_CLOSE_TITLE: &str = "soundbox:close-popout";

fn popout_handler(
    app: tauri::AppHandle,
) -> impl Fn(Url, NewWindowFeatures) -> NewWindowResponse<tauri::Wry> + Send + 'static {
    static NEXT: AtomicU32 = AtomicU32::new(1);
    move |url, features| {
        if is_off_machine_web_page(&url) {
            // Off the UI thread: this runs inside WebView2's new-window
            // callback, and the shell launch has no reason to block it.
            let app = app.clone();
            std::thread::spawn(move || {
                let _ = open_in_default_browser(&app, &url);
            });
            return NewWindowResponse::Deny;
        }
        if url.as_str() != "about:blank" {
            return NewWindowResponse::Allow;
        }
        let label = format!("panel-{}", NEXT.fetch_add(1, Ordering::Relaxed));
        let built = WebviewWindowBuilder::new(&app, label, WebviewUrl::External(url))
            .window_features(features)
            .title("Mirli")
            // As in the main window: the Video panel takes files too.
            .disable_drag_drop_handler()
            // The page names itself after the panel ("Timeline · My story"),
            // and the taskbar is where you find which window is which.
            .on_document_title_changed(|window, title| {
                // The studio's way of saying "this panel went back". A script's
                // `window.close()` on a window built here only tears down the
                // webview inside it and leaves an empty native frame, so the
                // page sets this title instead and the window is closed from
                // here, frame and all. See `closePopoutWindow` in
                // app/src/lib/popout.ts.
                if title == POPOUT_CLOSE_TITLE {
                    let _ = window.close();
                    return;
                }
                let _ = window.set_title(&title);
            })
            .build();
        match built {
            Ok(window) => NewWindowResponse::Create { window },
            Err(e) => {
                backend::log_line(&format!("could not open a panel window: {e}"));
                NewWindowResponse::Deny
            }
        }
    }
}

/// An http(s) page on another host. The app's own server (127.0.0.1 or
/// localhost on any port) is not one: its files and pages stay in the app.
fn is_off_machine_web_page(url: &Url) -> bool {
    if !matches!(url.scheme(), "http" | "https") {
        return false;
    }
    let Some(host) = url.host_str() else {
        return false;
    };
    // An IPv6 host comes back bracketed, as it is written in a URL.
    let host = host.trim_start_matches('[').trim_end_matches(']');
    if host.eq_ignore_ascii_case("localhost") {
        return false;
    }
    match host.parse::<std::net::IpAddr>() {
        Ok(ip) => !ip.is_loopback(),
        Err(_) => true,
    }
}

/// Bring the main window to the front: restored if minimized, shown if hidden.
///
/// Windows may still refuse to raise a window for a process that isn't in the
/// foreground; it flashes the taskbar button instead, which still says where
/// the app went.
fn bring_to_front(app: &tauri::AppHandle) {
    if let Some(win) = app.get_webview_window("main") {
        let _ = win.unminimize();
        let _ = win.show();
        let _ = win.set_focus();
    }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let builder = tauri::Builder::default();
    // Registered first, as the plugin requires, so a second launch exits
    // before it builds a window or touches the server. Without it, opening
    // Mirli while it runs (easy to do while an update is reopening it) gave
    // two windows sharing one server.
    #[cfg(desktop)]
    let builder = builder.plugin(tauri_plugin_single_instance::init(|app, _args, _cwd| {
        backend::log_line("another launch while running; bringing the window forward");
        bring_to_front(app);
    }));
    let app = builder
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_updater::Builder::new().build())
        .manage(AppState {
            backend: Mutex::new(None),
        })
        .manage(updater::Downloaded::default())
        .invoke_handler(tauri::generate_handler![
            backend_health,
            restart_backend,
            open_in_browser,
            updater::check_app_update,
            updater::download_app_update,
            updater::install_app_update,
        ])
        .setup(|app| {
            let window = WebviewWindowBuilder::new(
                app,
                "main",
                WebviewUrl::App("index.html".into()),
            )
            .title("Mirli")
            .inner_size(1200.0, 820.0)
            .min_inner_size(720.0, 560.0)
            .resizable(true)
            // Tauri otherwise takes file drops itself on Windows, and the page
            // never sees a file dragged onto a lane.
            .disable_drag_drop_handler()
            .on_new_window(popout_handler(app.handle().clone()));

            // The app draws its own title bar (app/src/components/window-title-bar.tsx),
            // so the window has no native one. On Windows and Linux that means
            // no frame at all: `shadow` (on by default) keeps the drop shadow,
            // and on Windows 11 the rounded corners and a 1px border, and the
            // edges still resize. The bar brings its own minimize, maximize and
            // close. On macOS the frame stays and its title bar becomes a
            // transparent overlay, so the real traffic lights sit over the
            // app's bar and the app leaves room for them.
            #[cfg(not(target_os = "macos"))]
            let window = window.decorations(false);
            #[cfg(target_os = "macos")]
            let window = window
                .title_bar_style(tauri::TitleBarStyle::Overlay)
                .hidden_title(true);

            let window = window.build()?;

            let handle = app.handle().clone();
            // Startup blocks on network and process spawning, so it cannot run
            // on the main thread — the splash would never paint.
            std::thread::spawn(move || {
                let notify = |stage: &str, message: &str| {
                    if stage == "error" {
                        backend::log_line(&format!("error: {message}"));
                    }
                    let _ = handle.emit("backend-status", serde_json::json!({
                        "stage": stage,
                        "message": message,
                    }));
                };

                let Some(home) = find_server_home(&handle) else {
                    notify(
                        "error",
                        "Could not find the Mirli server. Reinstall the app, or set \
                         SOUNDBOX_PROJECT_ROOT to a checkout.",
                    );
                    return;
                };

                notify("starting", "Starting up…");
                let port = match backend::start(&home, backend::port()) {
                    Ok(handle_backend) => {
                        let port = handle_backend.port;
                        let state = handle.state::<AppState>();
                        *state.backend.lock().unwrap() = Some(handle_backend);
                        port
                    }
                    Err(e) => {
                        notify("error", &e);
                        return;
                    }
                };

                notify("waiting", "Loading models and starting up…");
                if !backend::wait_until_healthy(port, STARTUP_TIMEOUT) {
                    notify(
                        "error",
                        "Mirli did not start in time. Check the log file in your \
                         data directory (docs/INSTALL.md explains where it lives).",
                    );
                    return;
                }

                // With "Install updates automatically" on in Settings →
                // Updates, an update installs here, on the splash, before the
                // app opens. It is off by default: the app then says a new
                // version is out, and installs it only when asked to. Only an
                // installed copy updates itself (a checkout run with
                // `npm run desktop` is updated with git).
                if home.bundled && backend::auto_install_enabled(port) {
                    updater::update_at_launch(&handle, &notify);
                }

                notify("ready", "Ready");
                if let Some(win) = handle.get_webview_window("main") {
                    match tauri::Url::parse(&backend::base_url(port)) {
                        Ok(url) => {
                            if let Err(e) = win.navigate(url) {
                                notify("error", &format!("Could not open the app: {e}"));
                            }
                        }
                        Err(e) => notify("error", &format!("Bad server URL: {e}")),
                    }
                }

                // The installer started this launch, not a click, so the window
                // would otherwise come up behind whatever the person has open
                // and the update looks like the app closed for good. Also says
                // so if the install failed.
                updater::after_install(&handle);
            });

            let _ = window;
            Ok(())
        })
        .build(tauri::generate_context!())
        .expect("failed to start Mirli");

    app.run(|handle, event| {
        // Stop the server we started. Without this the server process outlives
        // the window and keeps both the port and the GPU held, so the next
        // launch adopts a server the user thinks they closed.
        if let RunEvent::Exit = event {
            let state = handle.state::<AppState>();
            // Take the value out and drop the guard before using it: holding
            // the lock across shutdown() would keep a borrow of `state` alive
            // past the end of this block.
            let taken = state.backend.lock().unwrap().take();
            if let Some(mut b) = taken {
                b.shutdown();
            }
        }
    });
}

#[cfg(test)]
mod tests {
    use super::*;

    fn off(u: &str) -> bool {
        is_off_machine_web_page(&Url::parse(u).unwrap())
    }

    #[test]
    fn web_pages_elsewhere_go_to_the_browser() {
        assert!(off("https://github.com/mirli-ai/soundbox"));
        assert!(off("https://cloud.mirli.app/?src=app-bar"));
        assert!(off("http://example.com/"));
    }

    #[test]
    fn the_apps_own_server_and_other_schemes_stay() {
        assert!(!off("http://127.0.0.1:17493/files/a.wav"));
        assert!(!off("http://localhost:5173/"));
        assert!(!off("http://[::1]:8000/"));
        assert!(!off("about:blank"));
        assert!(!off("mailto:someone@example.com"));
    }
}

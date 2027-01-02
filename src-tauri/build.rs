fn main() {
    // The app's own commands get permissions (`allow-open-in-browser` and the
    // rest) so a capability can grant them. Tauri refuses any custom command
    // from a remote origin without one, and the real app is served over HTTP
    // by the backend, so to Tauri it is remote. See capabilities/app-window.json.
    tauri_build::try_build(tauri_build::Attributes::new().app_manifest(
        tauri_build::AppManifest::new().commands(&[
            "backend_health",
            "restart_backend",
            "open_in_browser",
            "check_app_update",
            "download_app_update",
            "install_app_update",
        ]),
    ))
    .expect("failed to run tauri-build");
}

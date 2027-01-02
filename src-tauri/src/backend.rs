//! Starting, waiting on, and shutting down the Soundbox Node server.
//!
//! The desktop app is a thin shell: the server already serves the built
//! frontend at `/` (see `scripts/build.mjs`, which stages `app/dist` into
//! `server/web`), exposes the HTTP API, and hosts the MCP server. So this
//! process has no web assets of its own — it launches the server and points
//! a webview at it. An installed app carries that server and a Node to run it
//! (see `scripts/desktop-stage.mjs`); a checkout supplies both itself.

use std::io::{Read, Write};
use std::net::{SocketAddr, TcpStream};
use std::path::{Path, PathBuf};
use std::process::{Child, Command};
use std::time::{Duration, Instant};

#[cfg(windows)]
use std::os::windows::process::CommandExt;

/// Suppresses the console window Windows would otherwise pop up alongside the
/// GUI when spawning a console subsystem executable like mirli-node.exe.
#[cfg(windows)]
const CREATE_NO_WINDOW: u32 = 0x0800_0000;

pub const DEFAULT_PORT: u16 = 17494;

/// The port this shell runs (or adopts) its server on.
///
/// `DEFAULT_PORT` unless `MIRLI_DESKTOP_PORT` (or the older
/// `SOUNDBOX_DESKTOP_PORT`) names another. For development: a desktop build of
/// a branch would otherwise adopt the Mirli already running on the default
/// port and show *that* server's UI, not the branch's.
pub fn port() -> u16 {
    ["MIRLI_DESKTOP_PORT", "SOUNDBOX_DESKTOP_PORT"]
        .iter()
        .find_map(|k| std::env::var(k).ok()?.trim().parse().ok())
        .unwrap_or(DEFAULT_PORT)
}

/// Where the server lives: a directory holding `server/`, laid out like the
/// repo. `bundled` is true for the copy installed with the app, which brings
/// its own Node — and must run on it, because its native modules were built
/// for that Node's ABI rather than whatever is on PATH.
pub struct ServerHome {
    pub root: PathBuf,
    pub bundled: bool,
}

/// A server we are responsible for stopping when the app exits.
///
/// If a Mirli that serves the app is already running on the port (a second
/// copy left over, or a checkout started with `npm start`), we adopt it
/// instead of starting another, and in that case we must *not* kill it on
/// exit, since we did not start it.
pub struct Backend {
    /// The server process we started. Empty when we adopted a server someone
    /// else is running, which must not be killed on exit since we did not
    /// start it.
    owned: Vec<Child>,
    /// Where this server answers. The requested port unless that one was
    /// held by a server with no UI, in which case ours runs beside it.
    pub port: u16,
}

/// How long the server gets to shut down on its own before it is killed.
const SHUTDOWN_GRACE: Duration = Duration::from_secs(5);

impl Backend {
    pub fn shutdown(&mut self) {
        for child in &mut self.owned {
            // Ask first where the platform has a way to ask: on SIGTERM the
            // server closes its MCP sessions and stops the engine processes
            // it started, which a kill skips — leaving them holding the GPU
            // and their ports.
            if request_stop(child) {
                let deadline = Instant::now() + SHUTDOWN_GRACE;
                while Instant::now() < deadline {
                    match child.try_wait() {
                        Ok(None) => std::thread::sleep(Duration::from_millis(100)),
                        _ => break,
                    }
                }
            }
            // This is our child, but Windows does not reap process trees
            // automatically, so ask explicitly. A failure here means it had
            // already exited — the outcome we wanted anyway.
            let _ = child.kill();
            let _ = child.wait();
        }
        self.owned.clear();
    }
}

/// Send the server a polite stop. True if one was sent.
///
/// Unix only, via `kill -TERM` rather than a libc dependency for one call.
/// Windows has no signal to send a windowless child; there the kill below
/// plus the job object (see `kill_on_close`) is what stops the tree.
fn request_stop(child: &Child) -> bool {
    #[cfg(unix)]
    {
        Command::new("kill")
            .arg("-TERM")
            .arg(child.id().to_string())
            .status()
            .map(|s| s.success())
            .unwrap_or(false)
    }
    #[cfg(not(unix))]
    {
        let _ = child;
        false
    }
}

/// Where the server should be reachable.
pub fn base_url(port: u16) -> String {
    format!("http://127.0.0.1:{port}")
}

/// Is a Soundbox server already answering on this port?
///
/// A plain TCP connect is not enough — it would be satisfied by any process
/// holding the port, including a half-started one. We do a real request and
/// require a 2xx, using a hand-rolled GET rather than pulling in an HTTP
/// client crate for one call against localhost.
pub fn is_healthy(port: u16) -> bool {
    let addr: SocketAddr = match format!("127.0.0.1:{port}").parse() {
        Ok(a) => a,
        Err(_) => return false,
    };
    let Ok(mut stream) = TcpStream::connect_timeout(&addr, Duration::from_millis(400)) else {
        return false;
    };
    let _ = stream.set_read_timeout(Some(Duration::from_millis(1500)));
    let request = format!(
        "GET /api/health HTTP/1.1\r\nHost: 127.0.0.1:{port}\r\nConnection: close\r\n\r\n"
    );
    if stream.write_all(request.as_bytes()).is_err() {
        return false;
    }
    let mut buf = [0u8; 128];
    let Ok(n) = stream.read(&mut buf) else {
        return false;
    };
    let status_line = String::from_utf8_lossy(&buf[..n]);
    status_line.starts_with("HTTP/1.1 2") || status_line.starts_with("HTTP/1.0 2")
}

/// Does the server on this port serve the app's UI at `/`?
///
/// A server run from a checkout without a staged build (`npm run dev`, whose
/// UI comes from Vite on another port) passes `is_healthy` but answers `/`
/// with a JSON stub saying the UI is not bundled. Adopting that one put the
/// stub in the app window, so adoption also needs an HTML page here.
pub fn serves_ui(port: u16) -> bool {
    let Some(head) = response_head(port, "/") else {
        return false;
    };
    let mut lines = head.lines();
    let ok = lines
        .next()
        .is_some_and(|s| s.starts_with("HTTP/1.1 2") || s.starts_with("HTTP/1.0 2"));
    ok && lines.any(|l| {
        let l = l.to_ascii_lowercase();
        l.starts_with("content-type:") && l.contains("text/html")
    })
}

/// The status line and headers of a GET against this port, or nothing if
/// it did not answer.
fn response_head(port: u16, path: &str) -> Option<String> {
    let addr: SocketAddr = format!("127.0.0.1:{port}").parse().ok()?;
    let mut stream = TcpStream::connect_timeout(&addr, Duration::from_millis(400)).ok()?;
    let _ = stream.set_read_timeout(Some(Duration::from_millis(1500)));
    let request =
        format!("GET {path} HTTP/1.1\r\nHost: 127.0.0.1:{port}\r\nConnection: close\r\n\r\n");
    stream.write_all(request.as_bytes()).ok()?;
    let mut got = Vec::new();
    let mut buf = [0u8; 1024];
    // Headers can arrive over more than one read; stop at their end, or at
    // a size no real header block reaches.
    while got.len() < 16 * 1024 {
        match stream.read(&mut buf) {
            Ok(0) | Err(_) => break,
            Ok(n) => got.extend_from_slice(&buf[..n]),
        }
        if got.windows(4).any(|w| w == b"\r\n\r\n") {
            break;
        }
    }
    if got.is_empty() {
        return None;
    }
    let text = String::from_utf8_lossy(&got);
    Some(text.split("\r\n\r\n").next().unwrap_or_default().to_string())
}

/// The first port after `taken` that nothing is listening on, if any of the
/// next few are free.
fn free_port_after(taken: u16) -> Option<u16> {
    (1..=20u16)
        .filter_map(|step| taken.checked_add(step))
        .find(|p| std::net::TcpListener::bind(("127.0.0.1", *p)).is_ok())
}

/// Has the person turned "Install updates automatically" on? Asked of the
/// server rather than read from its settings file, because the server knows
/// which profile is open and whether `MIRLI_UPDATE_CHECK=0` overrides it.
///
/// Any failure to find out answers `false`, as does an older server that does
/// not know the setting: installing without being asked is the one wrong guess.
pub fn auto_install_enabled(port: u16) -> bool {
    let Ok(addr) = format!("127.0.0.1:{port}").parse::<SocketAddr>() else {
        return false;
    };
    let Ok(mut stream) = TcpStream::connect_timeout(&addr, Duration::from_millis(400)) else {
        return false;
    };
    let _ = stream.set_read_timeout(Some(Duration::from_millis(1500)));
    let request = format!(
        "GET /api/update HTTP/1.1\r\nHost: 127.0.0.1:{port}\r\nConnection: close\r\n\r\n"
    );
    if stream.write_all(request.as_bytes()).is_err() {
        return false;
    }
    let mut reply = String::new();
    let _ = stream.read_to_string(&mut reply);
    says_auto_install(&reply)
}

/// The reply is a small JSON object; the one field we need is a boolean.
fn says_auto_install(reply: &str) -> bool {
    reply.contains("\"auto_install\":true")
}

/// Block until the server answers, or give up.
///
/// A cold start (module resolution, opening the SQLite file, HF cache
/// scan) is normally well under a second, but a first launch after an
/// model install can be slower, so this stays generous and the UI shows
/// progress meanwhile.
pub fn wait_until_healthy(port: u16, timeout: Duration) -> bool {
    let deadline = Instant::now() + timeout;
    while Instant::now() < deadline {
        if is_healthy(port) {
            return true;
        }
        std::thread::sleep(Duration::from_millis(300));
    }
    false
}

/// The Node installed beside this executable. Tauri puts an `externalBin`
/// there, named without its target triple. It is not called `node` because the
/// .deb installs it in /usr/bin, where that name belongs to the nodejs package.
const BUNDLED_NODE: &str = if cfg!(windows) { "mirli-node.exe" } else { "mirli-node" };

/// Locate the Node interpreter to run the server with.
///
/// Order matters: an explicit override wins; then, for the installed server,
/// `BUNDLED_NODE`; then whatever is on PATH, which is what a checkout's
/// dependencies were built against.
pub fn find_node(bundled: bool) -> Option<PathBuf> {
    if let Ok(explicit) = std::env::var("SOUNDBOX_NODE") {
        let p = PathBuf::from(explicit);
        if p.is_file() {
            return Some(p);
        }
    }

    if bundled {
        if let Some(beside) = std::env::current_exe()
            .ok()
            .and_then(|exe| exe.parent().map(|dir| dir.join(BUNDLED_NODE)))
        {
            if beside.is_file() {
                return Some(beside);
            }
        }
        log_line("no bundled Node beside the executable; falling back to PATH");
    }

    let names: &[&str] = if cfg!(windows) { &["node.exe", "node"] } else { &["node"] };
    for name in names {
        if Command::new(name).arg("--version").output().is_ok() {
            return Some(PathBuf::from(name));
        }
    }
    None
}

/// What to actually run: the built server if `npm run build` has staged one,
/// otherwise `tsx` running the TypeScript source directly.
///
/// The built path is what a packaged release ships (see `scripts/build.mjs`);
/// the `tsx` fallback exists so `npm run desktop` works in a fresh checkout
/// without a separate manual build step, the same way `cargo run` itself
/// compiles from source rather than requiring a prior `cargo build`.
enum ServerEntry {
    Built(PathBuf),
    Source { tsx: PathBuf, entry: PathBuf },
}

fn find_server_entry(project_root: &Path) -> Result<ServerEntry, String> {
    let server_dir = project_root.join("server");
    let built = server_dir.join("dist").join("cli.js");
    if built.is_file() {
        return Ok(ServerEntry::Built(built));
    }

    let tsx_name = if cfg!(windows) { "tsx.cmd" } else { "tsx" };
    // node_modules is hoisted to the workspace root by npm workspaces, so
    // server/node_modules/.bin only exists if something gave server its own
    // nested copy — check both.
    let candidates = [
        server_dir.join("node_modules").join(".bin").join(tsx_name),
        project_root.join("node_modules").join(".bin").join(tsx_name),
    ];
    for tsx in candidates {
        if tsx.is_file() {
            return Ok(ServerEntry::Source { tsx, entry: server_dir.join("src").join("cli.ts") });
        }
    }

    Err(format!(
        "Could not find a Soundbox server to run.\n\n\
         Expected server/dist/cli.js (run `npm run build`) or tsx installed \
         at the workspace root (run `npm install`). See docs/INSTALL.md."
    ))
}

/// Spawn the server, optionally with extra env.
fn spawn_server(home: &ServerHome, port: u16, env: &[(&str, String)]) -> Result<Child, String> {
    let root = node_friendly(&home.root);
    let entry = find_server_entry(&root)?;
    let server_dir = root.join("server");

    let mut cmd = match &entry {
        ServerEntry::Built(js) => {
            let node = find_node(home.bundled).ok_or_else(|| {
                "Could not find a Node.js interpreter.\n\n\
                 Node 22.12+ is required; set SOUNDBOX_NODE to an interpreter that has \
                 it if it is not on PATH. See docs/INSTALL.md."
                    .to_string()
            })?;
            log_line(&format!("starting server: {} {} --port {port}", node.display(), js.display()));
            let mut c = Command::new(node_friendly(&node));
            c.arg(js);
            c
        }
        ServerEntry::Source { tsx, entry } => {
            log_line(&format!(
                "starting server (dev, no build found): {} {} --port {port}",
                tsx.display(),
                entry.display()
            ));
            let mut c = Command::new(tsx);
            c.arg(entry);
            c
        }
    };
    cmd.arg("--port").arg(port.to_string()).current_dir(&server_dir);
    for (k, v) in env {
        cmd.env(k, v);
    }

    #[cfg(windows)]
    cmd.creation_flags(CREATE_NO_WINDOW);

    let child = cmd
        .spawn()
        .map_err(|e| format!("Failed to launch the Soundbox server: {e}"))?;

    #[cfg(windows)]
    if let Err(e) = kill_on_close::adopt(&child) {
        // Not fatal: the graceful path still cleans up. This only weakens the
        // guarantee for the crash/force-kill case, so say so rather than
        // failing a launch that would otherwise work.
        log_line(&format!(
            "could not attach a server process to the job object ({e}); it may outlive a crash"
        ));
    }
    Ok(child)
}

/// Start the server, or adopt one already running.
///
/// Only a server that serves the UI is adopted. One that answers the API but
/// not the app (a checkout's `npm run dev`, whose server takes this same
/// default port) is left running, and ours starts on the next free port, so
/// the window shows the app rather than that server's "not bundled" stub.
/// The returned `Backend::port` is where to point the window.
pub fn start(home: &ServerHome, port: u16) -> Result<Backend, String> {
    let mut port = port;
    if is_healthy(port) {
        if serves_ui(port) {
            log_line(&format!(
                "server already running on {port}; adopting it rather than starting a second copy"
            ));
            return Ok(Backend { owned: Vec::new(), port });
        }
        let next = free_port_after(port).ok_or_else(|| {
            format!(
                "Port {port} is held by a Mirli server with no app to show (likely a \
                 development server), and no port after it is free. Stop that server, \
                 or set MIRLI_DESKTOP_PORT to a free port."
            )
        })?;
        log_line(&format!(
            "server on {port} answers but serves no UI (a dev server?); \
             leaving it alone and starting ours on {next}"
        ));
        port = next;
    }

    let child = spawn_server(home, port, &[])?;

    Ok(Backend { owned: vec![child], port })
}

/// Tie the server's lifetime to ours at the OS level.
///
/// `Backend::shutdown` handles the ordinary case, but it only runs if we get
/// to run — a panic, a force-kill, or a debugger stop leaves the server
/// process alive holding the port. A job object with `KILL_ON_JOB_CLOSE`
/// makes the kernel do it: when our handle to the job closes (however we
/// die), everything in the job is terminated.
#[cfg(windows)]
mod kill_on_close {
    use std::os::windows::io::AsRawHandle;
    use std::process::Child;
    use std::sync::OnceLock;

    use windows::Win32::Foundation::HANDLE;
    use windows::Win32::System::JobObjects::{
        AssignProcessToJobObject, CreateJobObjectW, JobObjectExtendedLimitInformation,
        SetInformationJobObject, JOBOBJECT_EXTENDED_LIMIT_INFORMATION,
        JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE,
    };

    /// Held for the life of the process on purpose: dropping this handle is
    /// exactly what triggers the kill, so it must not be closed early.
    static JOB: OnceLock<usize> = OnceLock::new();

    pub fn adopt(child: &Child) -> Result<(), String> {
        unsafe {
            let job_raw = *JOB.get_or_init(|| {
                match CreateJobObjectW(None, None) {
                    Ok(h) => {
                        let mut info = JOBOBJECT_EXTENDED_LIMIT_INFORMATION::default();
                        info.BasicLimitInformation.LimitFlags = JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE;
                        let _ = SetInformationJobObject(
                            h,
                            JobObjectExtendedLimitInformation,
                            &info as *const _ as *const core::ffi::c_void,
                            u32::try_from(size_of::<JOBOBJECT_EXTENDED_LIMIT_INFORMATION>())
                                .unwrap_or(0),
                        );
                        h.0 as usize
                    }
                    Err(_) => 0,
                }
            });
            if job_raw == 0 {
                return Err("could not create job object".into());
            }
            AssignProcessToJobObject(
                HANDLE(job_raw as *mut core::ffi::c_void),
                HANDLE(child.as_raw_handle()),
            )
            .map_err(|e| e.to_string())
        }
    }
}

/// Where the shell's own few lines go: `soundbox-desktop.log` in the temp
/// directory, as well as stdout.
///
/// Deliberately not a logging crate: this shell has exactly one job and a
/// handful of lifecycle events. But a release build on Windows has no console
/// at all, so stdout alone made "the server never started" undiagnosable in
/// the one build users run. The server writes its own rotating log under the
/// data directory, which is where everything after launch is (see
/// docs/INSTALL-TROUBLESHOOTING.md).
pub fn log_path() -> PathBuf {
    std::env::temp_dir().join("soundbox-desktop.log")
}

pub fn log_line(msg: &str) {
    let line = format!("[soundbox-desktop] {msg}");
    println!("{line}");
    if let Ok(mut file) = std::fs::OpenOptions::new().create(true).append(true).open(log_path()) {
        let _ = writeln!(file, "{line}");
    }
}

/// A path Node can take as an argument.
///
/// Paths Tauri resolves can come back in Windows' verbatim form
/// (`\\?\C:\...`), which Win32 accepts and Node's module loader does not:
/// it reads the prefix as part of a relative path and cannot find the entry
/// script. Drive-letter verbatim paths are plain paths with a prefix, so the
/// prefix comes off; anything else (UNC, device paths) is left alone.
fn node_friendly(path: &Path) -> PathBuf {
    let text = path.to_string_lossy();
    if let Some(rest) = text.strip_prefix(r"\\?\") {
        let bytes = rest.as_bytes();
        if bytes.len() >= 2 && bytes[0].is_ascii_alphabetic() && bytes[1] == b':' {
            return PathBuf::from(rest);
        }
    }
    path.to_path_buf()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn installs_by_itself_only_on_a_clear_yes() {
        assert!(says_auto_install(r#"{"enabled":true,"auto_install":true,"current":"0.12.0"}"#));
        assert!(!says_auto_install(r#"{"enabled":true,"auto_install":false}"#));
        // A server from before the setting, an error page, and no answer.
        assert!(!says_auto_install(r#"{"enabled":true,"current":"0.11.1"}"#));
        assert!(!says_auto_install("HTTP/1.1 500 Internal Server Error"));
        assert!(!says_auto_install(""));
    }
    use std::net::TcpListener;

    /// Answer one request on a fresh port with `reply`, and return the port.
    fn serve_once(reply: &'static str) -> u16 {
        let listener = TcpListener::bind("127.0.0.1:0").unwrap();
        let port = listener.local_addr().unwrap().port();
        std::thread::spawn(move || {
            if let Ok((mut s, _)) = listener.accept() {
                let mut buf = [0u8; 1024];
                let _ = s.read(&mut buf);
                let _ = s.write_all(reply.as_bytes());
            }
        });
        port
    }

    #[test]
    fn html_at_root_counts_as_serving_the_ui() {
        let port = serve_once(
            "HTTP/1.1 200 OK\r\nContent-Type: text/html; charset=utf-8\r\nContent-Length: 15\r\n\r\n<!doctype html>",
        );
        assert!(serves_ui(port));
    }

    #[test]
    fn the_not_bundled_stub_does_not() {
        let port = serve_once(
            "HTTP/1.1 200 OK\r\ncontent-type: application/json; charset=utf-8\r\n\r\n{\"ui\":\"not bundled\"}",
        );
        assert!(!serves_ui(port));
    }

    #[test]
    fn nothing_listening_does_not() {
        let port = TcpListener::bind("127.0.0.1:0").unwrap().local_addr().unwrap().port();
        assert!(!serves_ui(port));
    }

    #[test]
    fn free_port_skips_a_held_one() {
        let held = TcpListener::bind("127.0.0.1:0").unwrap();
        let port = held.local_addr().unwrap().port();
        let next = free_port_after(port.saturating_sub(1)).unwrap();
        assert_ne!(next, port);
    }
}

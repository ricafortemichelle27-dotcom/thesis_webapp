use serde::Serialize;
use std::net::{SocketAddr, TcpStream};
use std::path::{Path, PathBuf};
use std::process::{Child, Command, Stdio};
use std::sync::Mutex;
use std::thread;
use std::time::Duration;

#[cfg(target_os = "windows")]
use std::os::windows::process::CommandExt;

#[cfg(target_os = "windows")]
const CREATE_NO_WINDOW: u32 = 0x0800_0000;

const MYSQL_PORT: u16 = 3307;
const BACKEND_PORT: u16 = 5000;
const BRIDGE_PORT: u16 = 5182;

#[derive(Debug, Clone, Serialize)]
pub struct ServiceStatus {
    pub mysql_online: bool,
    pub backend_online: bool,
    pub bridge_online: bool,
    pub workspace_dir: Option<String>,
}

/// Checks whether a local TCP port accepts loopback connections within 250ms.
pub fn is_port_open(port: u16) -> bool {
    let addr = SocketAddr::from(([127, 0, 0, 1], port));
    TcpStream::connect_timeout(&addr, Duration::from_millis(250)).is_ok()
}

fn wait_for_port(port: u16, attempts: usize, delay_ms: u64) {
    for _ in 0..attempts {
        if is_port_open(port) {
            break;
        }
        thread::sleep(Duration::from_millis(delay_ms));
    }
}

fn is_workspace_root(candidate: &Path) -> bool {
    candidate.join("backend").join("server.js").is_file()
        && candidate.join("kiosk-local").join("src").join("bridge.js").is_file()
}

/// Locates the thesis_webapp workspace directory from env var or executable/CWD ancestors.
pub fn resolve_workspace_dir() -> Option<PathBuf> {
    if let Some(env_dir) = std::env::var_os("WIS_WORKSPACE_DIR") {
        let candidate = PathBuf::from(env_dir);
        if is_workspace_root(&candidate) {
            return Some(candidate);
        }
    }

    let mut seeds = Vec::new();
    if let Ok(exe) = std::env::current_exe() {
        seeds.push(exe);
    }
    if let Ok(cwd) = std::env::current_dir() {
        seeds.push(cwd);
    }

    for seed in seeds {
        for ancestor in seed.ancestors() {
            if is_workspace_root(ancestor) {
                return Some(ancestor.to_path_buf());
            }
        }
    }

    None
}

fn configure_background_command(command: &mut Command) {
    command
        .stdin(Stdio::null())
        .stdout(Stdio::null())
        .stderr(Stdio::null());

    #[cfg(target_os = "windows")]
    {
        command.creation_flags(CREATE_NO_WINDOW);
    }
}

fn try_spawn_mysql() -> Option<Child> {
    let mysqld = Path::new(r"C:\Program Files\MySQL\MySQL Server 8.0\bin\mysqld.exe");
    let user_profile = std::env::var_os("USERPROFILE")?;
    let my_ini = PathBuf::from(user_profile)
        .join(".local")
        .join("mysql-thesis")
        .join("my.ini");

    if !mysqld.is_file() || !my_ini.is_file() {
        return None;
    }

    let mut cmd = Command::new(mysqld);
    cmd.arg(format!("--defaults-file={}", my_ini.display()))
        .arg("--console");
    configure_background_command(&mut cmd);

    let child = cmd.spawn().ok()?;
    for _ in 0..20 {
        if is_port_open(MYSQL_PORT) {
            break;
        }
        thread::sleep(Duration::from_millis(150));
    }
    Some(child)
}

fn try_spawn_node_script(working_dir: &Path, script: &str) -> Option<Child> {
    if !working_dir.join(script).is_file() {
        return None;
    }

    let mut cmd = Command::new("node");
    cmd.current_dir(working_dir).arg(script);
    configure_background_command(&mut cmd);
    cmd.spawn().ok()
}

/// Owns background service processes started by this desktop application instance.
#[derive(Default)]
pub struct ManagedServices(Mutex<Vec<Child>>);

impl ManagedServices {
    /// Starts MySQL (3307), Express backend (5000), and kiosk-local bridge (5182) if offline.
    pub fn ensure_local_services(&self) {
        let mut children = Vec::new();

        if !is_port_open(MYSQL_PORT) {
            if let Some(mysql_child) = try_spawn_mysql() {
                children.push(mysql_child);
            }
        }

        let mut spawned_backend = false;
        if let Some(workspace_dir) = resolve_workspace_dir() {
            if !is_port_open(BACKEND_PORT) {
                if let Some(backend_child) =
                    try_spawn_node_script(&workspace_dir.join("backend"), "server.js")
                {
                    spawned_backend = true;
                    children.push(backend_child);
                }
            }

            if !is_port_open(BRIDGE_PORT) {
                if let Some(bridge_child) =
                    try_spawn_node_script(&workspace_dir.join("kiosk-local"), "src/bridge.js")
                {
                    children.push(bridge_child);
                }
            }
        }

        if spawned_backend {
            wait_for_port(BACKEND_PORT, 40, 150);
        }

        if let Ok(mut guard) = self.0.lock() {
            guard.extend(children);
        }
    }

    /// Terminates only the child service processes spawned by this desktop application.
    pub fn shutdown(&self) {
        if let Ok(mut guard) = self.0.lock() {
            for mut child in guard.drain(..) {
                let _ = child.kill();
                let _ = child.wait();
            }
        }
    }
}

/// Probes current local service availability for desktop diagnostics.
pub fn get_service_status() -> ServiceStatus {
    ServiceStatus {
        mysql_online: is_port_open(MYSQL_PORT),
        backend_online: is_port_open(BACKEND_PORT),
        bridge_online: is_port_open(BRIDGE_PORT),
        workspace_dir: resolve_workspace_dir().map(|p| p.to_string_lossy().into_owned()),
    }
}

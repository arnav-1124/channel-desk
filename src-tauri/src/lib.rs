mod models;
mod scanner;

use models::WorkspaceScan;

#[tauri::command]
fn scan_workspace(root_path: String) -> Result<WorkspaceScan, String> {
    scanner::scan_root(&root_path)
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![scan_workspace])
        .run(tauri::generate_context!())
        .expect("error while running ChannelDesk");
}

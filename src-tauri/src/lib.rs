mod commands;
mod importer;
mod media;
mod models;
mod research;
mod scanner;
mod security;
mod watcher;

use watcher::WatcherState;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .manage(WatcherState::new())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![
            commands::get_app_config,
            commands::set_last_root,
            commands::scan_workspace,
            commands::create_channel,
            commands::update_channel_meta,
            commands::create_item,
            commands::update_item_meta,
            commands::read_item_text,
            commands::write_item_text,
            commands::read_review_notes,
            commands::save_review_notes,
            commands::create_sample_workspace,
            commands::save_export_file,
            commands::open_print_report,
            commands::import_local_asset,
            commands::import_channel_branding,
            commands::trash_item,
            commands::trash_channel,
            commands::rename_item_folder,
            commands::list_trash,
            commands::restore_trash_entry,
            importer::import_channel_by_handle,
            research::fetch_search_suggestions,
            research::fetch_dislike_estimate,
            research::download_video_thumbnail,
            research::lookup_public_video,
            research::lookup_public_channel,
            research::monetize::lookup_monetization_signal,
            media::check_media_tools,
            media::extract_video_frame,
            media::convert_video_to_audio,
            media::convert_video_to_gif,
            media::clip_video,
            media::download_subtitles,
        ])
        .run(tauri::generate_context!())
        .expect("error while running ChannelDesk");
}

use std::fs;
use std::path::{Path, PathBuf};
use chrono::Utc;
use tauri::Manager;
use crate::models::{AppConfig, ChannelMeta, ContentItemMeta, ReviewNote, WorkspaceScan};
use crate::scanner::{default_channel_meta, default_item_meta, scan_root};
use crate::security::{canonical_root, ensure_inside_root, kind_to_bucket, sanitize_slug, validate_editable_filename, validate_existing_segment, write_atomic};
use crate::watcher::WatcherState;

fn config_file_path(app: &tauri::AppHandle) -> Result<PathBuf, String> {
    let dir = app
        .path()
        .app_config_dir()
        .map_err(|e| format!("Failed resolving app config dir: {e}"))?;
    fs::create_dir_all(&dir).map_err(|e| format!("Failed creating config dir: {e}"))?;
    Ok(dir.join("config.json"))
}

fn load_config_from(path: &Path) -> AppConfig {
    fs::read_to_string(path)
        .ok()
        .and_then(|s| serde_json::from_str::<AppConfig>(&s).ok())
        .unwrap_or_default()
}

fn save_config_to(path: &Path, cfg: &AppConfig) -> Result<(), String> {
    let json = serde_json::to_string_pretty(cfg).map_err(|e| format!("Serialize error: {e}"))?;
    write_atomic(path, &(json + "\n"))
}

fn allow_root_in_asset_scope(app: &tauri::AppHandle, root: &Path) {
    let _ = app.asset_protocol_scope().allow_directory(root, true);
}

#[tauri::command]
pub fn get_app_config(app: tauri::AppHandle, watcher: tauri::State<'_, WatcherState>) -> Result<AppConfig, String> {
    let path = config_file_path(&app)?;
    let cfg = load_config_from(&path);
    if let Some(ref root) = cfg.last_root_path {
        if let Ok(canon) = canonical_root(root) {
            allow_root_in_asset_scope(&app, &canon);
            let _ = watcher.watch_root(app.clone(), &canon);
        }
    }
    Ok(cfg)
}

#[tauri::command]
pub fn set_last_root(app: tauri::AppHandle, watcher: tauri::State<'_, WatcherState>, root_path: String) -> Result<AppConfig, String> {
    let canon = canonical_root(&root_path)?;
    allow_root_in_asset_scope(&app, &canon);
    let _ = watcher.watch_root(app.clone(), &canon);
    let path = config_file_path(&app)?;
    let mut cfg = load_config_from(&path);
    let root_str = canon.to_string_lossy().to_string();
    cfg.last_root_path = Some(root_str.clone());
    cfg.recent_roots.retain(|r| r != &root_str);
    cfg.recent_roots.insert(0, root_str);
    cfg.recent_roots.truncate(6);
    save_config_to(&path, &cfg)?;
    Ok(cfg)
}

#[tauri::command]
pub fn scan_workspace(app: tauri::AppHandle, watcher: tauri::State<'_, WatcherState>, root_path: String) -> Result<WorkspaceScan, String> {
    let canon = canonical_root(&root_path)?;
    allow_root_in_asset_scope(&app, &canon);
    let _ = watcher.watch_root(app.clone(), &canon);
    scan_root(&canon.to_string_lossy())
}

pub fn create_channel_impl(root_path: &str, name: &str, slug_opt: Option<&str>, handle: Option<String>, language: String) -> Result<ChannelMeta, String> {
    let root = canonical_root(root_path)?;
    let slug = sanitize_slug(slug_opt.unwrap_or(name))?;
    let ch_dir = ensure_inside_root(&root, &root.join("channels").join(&slug))?;
    if ch_dir.exists() {
        return Err(format!("Channel '{slug}' already exists."));
    }
    fs::create_dir_all(ch_dir.join("assets")).map_err(|e| e.to_string())?;
    fs::create_dir_all(ch_dir.join("videos")).map_err(|e| e.to_string())?;
    fs::create_dir_all(ch_dir.join("shorts")).map_err(|e| e.to_string())?;
    fs::create_dir_all(ch_dir.join("posts")).map_err(|e| e.to_string())?;

    let meta = ChannelMeta {
        slug: slug.clone(),
        name: name.trim().to_string(),
        handle,
        language,
        role: "owned".to_string(),
        default_description_footer: String::new(),
        default_tags: Vec::new(),
        made_for_kids_default: false,
        banner_path: None,
        avatar_path: None,
        public_stats: None,
        stats_history: Vec::new(),
        updated_at: Some(Utc::now().to_rfc3339()),
    };
    let json = serde_json::to_string_pretty(&meta).map_err(|e| e.to_string())?;
    write_atomic(&ch_dir.join("channel.json"), &(json + "\n"))?;
    Ok(meta)
}

#[tauri::command]
pub fn create_channel(root_path: String, name: String, slug: Option<String>, handle: Option<String>, language: String) -> Result<ChannelMeta, String> {
    create_channel_impl(&root_path, &name, slug.as_deref(), handle, language)
}

pub fn update_channel_meta_impl(root_path: &str, mut meta: ChannelMeta) -> Result<ChannelMeta, String> {
    let root = canonical_root(root_path)?;
    let slug = validate_existing_segment(&meta.slug)?;
    meta.slug = slug.clone();
    meta.updated_at = Some(Utc::now().to_rfc3339());
    let group = if meta.role == "watchlist" { "watchlist" } else { "channels" };
    let ch_dir = ensure_inside_root(&root, &root.join(group).join(&slug))?;
    if !ch_dir.is_dir() {
        return Err(format!("Channel folder '{slug}' does not exist."));
    }
    let json = serde_json::to_string_pretty(&meta).map_err(|e| e.to_string())?;
    write_atomic(&ch_dir.join("channel.json"), &(json + "\n"))?;
    Ok(meta)
}

#[tauri::command]
pub fn update_channel_meta(root_path: String, meta: ChannelMeta) -> Result<ChannelMeta, String> {
    update_channel_meta_impl(&root_path, meta)
}

pub fn create_item_impl(root_path: &str, channel_slug: &str, kind: &str, title: &str, slug_opt: Option<&str>) -> Result<ContentItemMeta, String> {
    let root = canonical_root(root_path)?;
    let ch_slug = validate_existing_segment(channel_slug)?;
    let bucket = kind_to_bucket(kind)?;
    let item_slug = sanitize_slug(slug_opt.unwrap_or(title))?;
    let item_dir = ensure_inside_root(&root, &root.join("channels").join(&ch_slug).join(bucket).join(&item_slug))?;
    if item_dir.exists() {
        return Err(format!("Item '{item_slug}' already exists in {ch_slug}/{bucket}."));
    }
    fs::create_dir_all(&item_dir).map_err(|e| e.to_string())?;
    let mut meta = default_item_meta(&ch_slug, kind, &item_slug);
    meta.title = title.trim().chars().take(100).collect();
    meta.updated_at = Some(Utc::now().to_rfc3339());
    let json = serde_json::to_string_pretty(&meta).map_err(|e| e.to_string())?;
    write_atomic(&item_dir.join("meta.json"), &(json + "\n"))?;
    write_atomic(
        &item_dir.join("script.md"),
        &format!("# {}\n\nWrite your hook, script, and visual cues here.\n", meta.title),
    )?;
    Ok(meta)
}

#[tauri::command]
pub fn create_item(root_path: String, channel_slug: String, kind: String, title: String, slug: Option<String>) -> Result<ContentItemMeta, String> {
    create_item_impl(&root_path, &channel_slug, &kind, &title, slug.as_deref())
}

pub fn update_item_meta_impl(root_path: &str, mut meta: ContentItemMeta) -> Result<ContentItemMeta, String> {
    let root = canonical_root(root_path)?;
    let ch_slug = validate_existing_segment(&meta.channel_slug)?;
    let bucket = kind_to_bucket(&meta.kind)?;
    let item_slug = validate_existing_segment(&meta.slug)?;
    meta.channel_slug = ch_slug.clone();
    meta.slug = item_slug.clone();
    meta.updated_at = Some(Utc::now().to_rfc3339());
    let item_dir = ensure_inside_root(&root, &root.join("channels").join(&ch_slug).join(bucket).join(&item_slug))?;
    if !item_dir.is_dir() {
        return Err(format!("Item folder '{ch_slug}/{bucket}/{item_slug}' does not exist."));
    }
    let json = serde_json::to_string_pretty(&meta).map_err(|e| e.to_string())?;
    write_atomic(&item_dir.join("meta.json"), &(json + "\n"))?;
    Ok(meta)
}

#[tauri::command]
pub fn update_item_meta(root_path: String, meta: ContentItemMeta) -> Result<ContentItemMeta, String> {
    update_item_meta_impl(&root_path, meta)
}

fn item_file_path(root_path: &str, channel_slug: &str, kind: &str, item_slug: &str, file_name: &str) -> Result<PathBuf, String> {
    let root = canonical_root(root_path)?;
    let ch_slug = validate_existing_segment(channel_slug)?;
    let bucket = kind_to_bucket(kind)?;
    let slug = validate_existing_segment(item_slug)?;
    let safe_name = validate_editable_filename(file_name)?;
    ensure_inside_root(&root, &root.join("channels").join(ch_slug).join(bucket).join(slug).join(safe_name))
}

pub fn read_item_text_impl(root_path: &str, channel_slug: &str, kind: &str, item_slug: &str, file_name: &str) -> Result<String, String> {
    let path = item_file_path(root_path, channel_slug, kind, item_slug, file_name)?;
    fs::read_to_string(&path).map_err(|e| format!("Failed reading '{file_name}': {e}"))
}

#[tauri::command]
pub fn read_item_text(root_path: String, channel_slug: String, kind: String, item_slug: String, file_name: String) -> Result<String, String> {
    read_item_text_impl(&root_path, &channel_slug, &kind, &item_slug, &file_name)
}

pub fn write_item_text_impl(root_path: &str, channel_slug: &str, kind: &str, item_slug: &str, file_name: &str, content: &str) -> Result<(), String> {
    let path = item_file_path(root_path, channel_slug, kind, item_slug, file_name)?;
    write_atomic(&path, content)
}

#[tauri::command]
pub fn write_item_text(root_path: String, channel_slug: String, kind: String, item_slug: String, file_name: String, content: String) -> Result<(), String> {
    write_item_text_impl(&root_path, &channel_slug, &kind, &item_slug, &file_name, &content)
}

pub fn read_review_notes_impl(root_path: &str, channel_slug: &str, kind: &str, item_slug: &str) -> Result<Vec<ReviewNote>, String> {
    let root = canonical_root(root_path)?;
    let path = ensure_inside_root(
        &root,
        &root.join("channels").join(validate_existing_segment(channel_slug)?).join(kind_to_bucket(kind)?).join(validate_existing_segment(item_slug)?).join("review.json"),
    )?;
    if !path.is_file() {
        return Ok(Vec::new());
    }
    let raw = fs::read_to_string(&path).map_err(|e| e.to_string())?;
    serde_json::from_str::<Vec<ReviewNote>>(&raw).map_err(|e| format!("Corrupt review.json: {e}"))
}

#[tauri::command]
pub fn read_review_notes(root_path: String, channel_slug: String, kind: String, item_slug: String) -> Result<Vec<ReviewNote>, String> {
    read_review_notes_impl(&root_path, &channel_slug, &kind, &item_slug)
}

pub fn save_review_notes_impl(root_path: &str, channel_slug: &str, kind: &str, item_slug: &str, notes: Vec<ReviewNote>) -> Result<(), String> {
    let root = canonical_root(root_path)?;
    let path = ensure_inside_root(
        &root,
        &root.join("channels").join(validate_existing_segment(channel_slug)?).join(kind_to_bucket(kind)?).join(validate_existing_segment(item_slug)?).join("review.json"),
    )?;
    let json = serde_json::to_string_pretty(&notes).map_err(|e| e.to_string())?;
    write_atomic(&path, &(json + "\n"))
}

#[tauri::command]
pub fn save_review_notes(root_path: String, channel_slug: String, kind: String, item_slug: String, notes: Vec<ReviewNote>) -> Result<(), String> {
    save_review_notes_impl(&root_path, &channel_slug, &kind, &item_slug, notes)
}

pub fn create_sample_workspace_impl(root_path: &str) -> Result<WorkspaceScan, String> {
    let _ = create_channel_impl(root_path, "Raat Ki Kahaniyan", Some("raat-ki-kahaniyan"), Some("@RaatKiKahaniyan".to_string()), "hi".to_string());
    let mut ch = default_channel_meta("raat-ki-kahaniyan");
    ch.name = "Raat Ki Kahaniyan".to_string();
    ch.handle = Some("@RaatKiKahaniyan".to_string());
    ch.default_description_footer = "\n\nSubscribe for weekly animated mystery stories!".to_string();
    ch.default_tags = vec!["hindi stories".to_string(), "mystery story".to_string(), "animated kahani".to_string()];
    update_channel_meta_impl(root_path, ch)?;

    if create_item_impl(root_path, "raat-ki-kahaniyan", "video", "Raat 12 Baje Chauthi Thali", Some("ep001-chauthi-thali")).is_ok() {
        let mut v = default_item_meta("raat-ki-kahaniyan", "video", "ep001-chauthi-thali");
        v.title = "रात 12 बजे… चौथी थाली किसके लिए?".to_string();
        v.status = "review".to_string();
        v.description = "Neempur gaon ki ek purani rasoi mein har raat 12 baje chaar thaliyan sajti thin.\n\n00:00 Intro Hook\n00:35 Subah ki chetavni\n01:40 Raat ka raaz\n02:45 Ending twist".to_string();
        v.tags = vec!["bhutiya kitchen".to_string(), "hindi horror story".to_string(), "soft horror".to_string()];
        v.hashtags = vec!["#HindiStories".to_string(), "#Mystery".to_string()];
        v.pinned_comment = "Aapko kya laga — chauthi thali kiske liye thi?".to_string();
        v.made_for_kids = Some(false);
        update_item_meta_impl(root_path, v)?;
        write_item_text_impl(root_path, "raat-ki-kahaniyan", "video", "ep001-chauthi-thali", "captions.srt", "1\n00:00:00,000 --> 00:00:03,200\nNeempur gaon ki raat badi khaamosh thi...\n\n2\n00:00:03,400 --> 00:00:06,500\nAur rasoi mein chauthi thali tayyar thi!\n")?;
        save_review_notes_impl(root_path, "raat-ki-kahaniyan", "video", "ep001-chauthi-thali", vec![
            ReviewNote { id: "n1".to_string(), timestamp: "00:18".to_string(), text: "Tighten cut right after kitchen rattle".to_string(), resolved: false, created_at: Utc::now().to_rfc3339() },
        ])?;
    }
    let _ = create_item_impl(root_path, "raat-ki-kahaniyan", "short", "Chauthi Thali Teaser Short", Some("sh001-teaser"));
    let _ = create_item_impl(root_path, "raat-ki-kahaniyan", "post", "Sunday Episode Poll", Some("post001-poll"));
    scan_root(root_path)
}

#[tauri::command]
pub fn create_sample_workspace(app: tauri::AppHandle, root_path: String) -> Result<WorkspaceScan, String> {
    let canon = canonical_root(&root_path)?;
    allow_root_in_asset_scope(&app, &canon);
    create_sample_workspace_impl(&canon.to_string_lossy())
}

#[tauri::command]
pub fn save_export_file(target_path: String, content: String) -> Result<(), String> {
    let p = PathBuf::from(&target_path);
    if !p.is_absolute() {
        return Err("Export destination must be an absolute path.".to_string());
    }
    let ext = p.extension().and_then(|e| e.to_str()).unwrap_or("").to_lowercase();
    if !matches!(ext.as_str(), "md" | "csv" | "xls" | "txt" | "json" | "html") {
        return Err(format!("Unsupported export file type '.{ext}'."));
    }
    if let Some(parent) = p.parent() {
        if !parent.is_dir() {
            return Err("Destination folder does not exist.".to_string());
        }
    }
    write_atomic(&p, &content)
}

#[tauri::command]
pub fn open_print_report(app: tauri::AppHandle, file_name: String, html: String) -> Result<String, String> {
    let safe_base: String = file_name
        .chars()
        .filter(|c| c.is_ascii_alphanumeric() || *c == '-' || *c == '_' || *c == '.')
        .collect();
    let final_name = if safe_base.ends_with(".html") {
        safe_base
    } else {
        "channeldesk-report.html".to_string()
    };
    let dir = std::env::temp_dir().join("channel-desk-reports");
    fs::create_dir_all(&dir).map_err(|e| format!("Failed creating report folder: {e}"))?;
    let out_path = dir.join(final_name);
    write_atomic(&out_path, &html)?;
    let path_str = out_path.to_string_lossy().to_string();
    use tauri_plugin_opener::OpenerExt;
    app.opener()
        .open_path(&path_str, None::<&str>)
        .map_err(|e| format!("Failed opening report preview: {e}"))?;
    Ok(path_str)
}

fn is_allowed_media_ext(ext: &str) -> bool {
    matches!(
        ext,
        "mp4" | "mov" | "webm" | "mkv" | "mp3" | "wav" | "m4a" | "ogg"
            | "srt" | "vtt" | "ass" | "png" | "jpg" | "jpeg" | "webp" | "md" | "txt"
    )
}

#[tauri::command]
pub fn import_local_asset(
    root_path: String,
    channel_slug: String,
    kind: String,
    item_slug: String,
    source_path: String,
    target_name: Option<String>,
) -> Result<String, String> {
    let root = canonical_root(&root_path)?;
    let src = PathBuf::from(&source_path);
    if !src.is_file() {
        return Err("Selected file does not exist.".to_string());
    }
    let ext = src.extension().and_then(|e| e.to_str()).unwrap_or("").to_lowercase();
    if !is_allowed_media_ext(&ext) {
        return Err(format!("Unsupported file type '.{ext}'."));
    }
    let ch = validate_existing_segment(&channel_slug)?;
    let bucket = kind_to_bucket(&kind)?;
    let slug = validate_existing_segment(&item_slug)?;
    let item_dir = ensure_inside_root(&root, &root.join("channels").join(&ch).join(bucket).join(&slug))?;
    if !item_dir.is_dir() {
        return Err("Target item folder does not exist.".to_string());
    }
    let raw_name = target_name
        .filter(|s| !s.trim().is_empty())
        .unwrap_or_else(|| src.file_name().and_then(|n| n.to_str()).unwrap_or("asset").to_string());
    let clean_name: String = raw_name
        .chars()
        .filter(|c| c.is_ascii_alphanumeric() || *c == '-' || *c == '_' || *c == '.' || *c == ' ')
        .collect::<String>()
        .trim()
        .to_string();
    let final_name = if clean_name.is_empty() {
        format!("asset.{ext}")
    } else if Path::new(&clean_name).extension().is_none() {
        format!("{clean_name}.{ext}")
    } else {
        clean_name
    };
    let dest = ensure_inside_root(&root, &item_dir.join(&final_name))?;
    fs::copy(&src, &dest).map_err(|e| format!("Failed copying file: {e}"))?;
    Ok(final_name)
}

#[tauri::command]
pub fn import_channel_branding(
    root_path: String,
    role: String,
    channel_slug: String,
    kind: String,
    source_path: String,
) -> Result<String, String> {
    let root = canonical_root(&root_path)?;
    let src = PathBuf::from(&source_path);
    if !src.is_file() {
        return Err("Selected image file does not exist.".to_string());
    }
    let ext = src.extension().and_then(|e| e.to_str()).unwrap_or("").to_lowercase();
    if !matches!(ext.as_str(), "png" | "jpg" | "jpeg" | "webp") {
        return Err("Please choose a PNG, JPG, or WEBP image.".to_string());
    }
    let prefix = match kind.as_str() {
        "banner" => "banner",
        "avatar" => "avatar",
        _ => return Err("Image type must be banner or avatar.".to_string()),
    };
    let group = if role == "watchlist" { "watchlist" } else { "channels" };
    let slug = validate_existing_segment(&channel_slug)?;
    let assets_dir = ensure_inside_root(&root, &root.join(group).join(&slug).join("assets"))?;
    fs::create_dir_all(&assets_dir).map_err(|e| e.to_string())?;
    // Remove previous banner/avatar files so scanner picks up the new one immediately
    if let Ok(entries) = fs::read_dir(&assets_dir) {
        for entry in entries.flatten() {
            let lname = entry.file_name().to_string_lossy().to_lowercase();
            if lname.starts_with(prefix) {
                let _ = fs::remove_file(entry.path());
            }
        }
    }
    let dest_name = format!("{prefix}.{ext}");
    let dest = ensure_inside_root(&root, &assets_dir.join(&dest_name))?;
    fs::copy(&src, &dest).map_err(|e| format!("Failed saving image: {e}"))?;
    Ok(dest.to_string_lossy().to_string())
}

#[tauri::command]
pub fn trash_item(root_path: String, channel_slug: String, kind: String, item_slug: String) -> Result<String, String> {
    let root = canonical_root(&root_path)?;
    let ch = validate_existing_segment(&channel_slug)?;
    let bucket = kind_to_bucket(&kind)?;
    let slug = validate_existing_segment(&item_slug)?;
    let item_dir = ensure_inside_root(&root, &root.join("channels").join(&ch).join(bucket).join(&slug))?;
    if !item_dir.is_dir() {
        return Err("Item folder does not exist.".to_string());
    }
    let trash_dir = root.join(".trash");
    fs::create_dir_all(&trash_dir).map_err(|e| e.to_string())?;
    let stamp = Utc::now().format("%Y%m%d-%H%M%S");
    let dest = ensure_inside_root(&root, &trash_dir.join(format!("{stamp}-{ch}-{bucket}-{slug}")))?;
    fs::rename(&item_dir, &dest).map_err(|e| format!("Could not move folder to Recycle folder: {e}"))?;
    Ok(dest.to_string_lossy().to_string())
}

#[tauri::command]
pub fn trash_channel(root_path: String, role: String, channel_slug: String) -> Result<String, String> {
    let root = canonical_root(&root_path)?;
    let group = if role == "watchlist" { "watchlist" } else { "channels" };
    let slug = validate_existing_segment(&channel_slug)?;
    let ch_dir = ensure_inside_root(&root, &root.join(group).join(&slug))?;
    if !ch_dir.is_dir() {
        return Err("Channel folder does not exist.".to_string());
    }
    let trash_dir = root.join(".trash");
    fs::create_dir_all(&trash_dir).map_err(|e| e.to_string())?;
    let stamp = Utc::now().format("%Y%m%d-%H%M%S");
    let dest = ensure_inside_root(&root, &trash_dir.join(format!("{stamp}-{group}-{slug}")))?;
    fs::rename(&ch_dir, &dest).map_err(|e| format!("Could not move channel to Recycle folder: {e}"))?;
    Ok(dest.to_string_lossy().to_string())
}

#[tauri::command]
pub fn rename_item_folder(
    root_path: String,
    channel_slug: String,
    kind: String,
    old_slug: String,
    new_title: String,
) -> Result<ContentItemMeta, String> {
    let root = canonical_root(&root_path)?;
    let ch = validate_existing_segment(&channel_slug)?;
    let bucket = kind_to_bucket(&kind)?;
    let old = validate_existing_segment(&old_slug)?;
    let new_slug = sanitize_slug(&new_title)?;
    let parent = ensure_inside_root(&root, &root.join("channels").join(&ch).join(bucket))?;
    let old_dir = ensure_inside_root(&root, &parent.join(&old))?;
    let new_dir = ensure_inside_root(&root, &parent.join(&new_slug))?;
    if !old_dir.is_dir() {
        return Err("Original item folder does not exist.".to_string());
    }
    let meta_path = old_dir.join("meta.json");
    let mut meta: ContentItemMeta = if meta_path.is_file() {
        let raw = fs::read_to_string(&meta_path).map_err(|e| e.to_string())?;
        serde_json::from_str(&raw).unwrap_or_else(|_| default_item_meta(&ch, &kind, &old))
    } else {
        default_item_meta(&ch, &kind, &old)
    };
    meta.title = new_title.trim().chars().take(100).collect();
    meta.updated_at = Some(Utc::now().to_rfc3339());
    if new_slug != old {
        if new_dir.exists() {
            return Err(format!("A folder named '{new_slug}' already exists."));
        }
        fs::rename(&old_dir, &new_dir).map_err(|e| format!("Could not rename folder: {e}"))?;
        meta.slug = new_slug;
        let json = serde_json::to_string_pretty(&meta).map_err(|e| e.to_string())?;
        write_atomic(&new_dir.join("meta.json"), &(json + "\n"))?;
    } else {
        let json = serde_json::to_string_pretty(&meta).map_err(|e| e.to_string())?;
        write_atomic(&old_dir.join("meta.json"), &(json + "\n"))?;
    }
    Ok(meta)
}

#[derive(Debug, Clone, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct TrashEntry {
    pub name: String,
    pub path: String,
    pub target_hint: String,
}

#[tauri::command]
pub fn list_trash(root_path: String) -> Result<Vec<TrashEntry>, String> {
    let root = canonical_root(&root_path)?;
    let trash_dir = root.join(".trash");
    if !trash_dir.is_dir() {
        return Ok(Vec::new());
    }
    let mut entries = Vec::new();
    if let Ok(rd) = fs::read_dir(&trash_dir) {
        for e in rd.flatten() {
            let p = e.path();
            if !p.is_dir() {
                continue;
            }
            let name = e.file_name().to_string_lossy().to_string();
            let hint = if name.contains("-watchlist-") {
                "Watchlist channel"
            } else if name.contains("-channels-") {
                "Channel"
            } else {
                "Content item"
            };
            entries.push(TrashEntry {
                name,
                path: p.to_string_lossy().to_string(),
                target_hint: hint.to_string(),
            });
        }
    }
    entries.sort_by(|a, b| b.name.cmp(&a.name));
    Ok(entries)
}

#[tauri::command]
pub fn restore_trash_entry(root_path: String, entry_name: String) -> Result<String, String> {
    let root = canonical_root(&root_path)?;
    let safe = validate_existing_segment(&entry_name)?;
    let src = ensure_inside_root(&root, &root.join(".trash").join(&safe))?;
    if !src.is_dir() {
        return Err("Recycle entry no longer exists.".to_string());
    }
    // Strip YYYYMMDD-HHMMSS- prefix (16 chars)
    let rest = if safe.len() > 16 && safe.chars().nth(8) == Some('-') && safe.chars().nth(15) == Some('-') {
        &safe[16..]
    } else {
        safe.as_str()
    };

    let dest = if let Some(slug) = rest.strip_prefix("watchlist-") {
        root.join("watchlist").join(slug)
    } else if let Some(slug) = rest.strip_prefix("channels-") {
        root.join("channels").join(slug)
    } else {
        // Format: <channel>-<bucket>-<item>
        let mut restored = None;
        for bucket in ["-videos-", "-shorts-", "-posts-"] {
            if let Some(pos) = rest.find(bucket) {
                let ch = &rest[..pos];
                let bname = bucket.trim_matches('-');
                let item = &rest[pos + bucket.len()..];
                restored = Some(root.join("channels").join(ch).join(bname).join(item));
                break;
            }
        }
        restored.ok_or_else(|| "Could not determine original folder path — open Recycle folder manually.".to_string())?
    };

    let jailed_dest = ensure_inside_root(&root, &dest)?;
    if jailed_dest.exists() {
        return Err("A folder with that name already exists. Rename or move it first.".to_string());
    }
    if let Some(parent) = jailed_dest.parent() {
        fs::create_dir_all(parent).map_err(|e| e.to_string())?;
    }
    fs::rename(&src, &jailed_dest).map_err(|e| format!("Could not restore folder: {e}"))?;
    Ok(jailed_dest.to_string_lossy().to_string())
}

#[cfg(test)]
mod tests {
    use super::*;
    use tempfile::tempdir;

    #[test]
    fn full_crud_and_sample_workspace_roundtrip() {
        let dir = tempdir().unwrap();
        let root = dir.path().to_str().unwrap();

        let scan = create_sample_workspace_impl(root).unwrap();
        assert_eq!(scan.channels.len(), 1);
        assert_eq!(scan.items.len(), 3);

        let ep = scan.items.iter().find(|i| i.slug == "ep001-chauthi-thali").unwrap();
        assert_eq!(ep.meta.status, "review");
        assert_eq!(ep.unresolved_notes, 1);
        assert!(ep.assets.iter().any(|a| a.name == "captions.srt"));

        write_item_text_impl(root, "raat-ki-kahaniyan", "video", "ep001-chauthi-thali", "script.md", "# Updated\nHello").unwrap();
        assert_eq!(read_item_text_impl(root, "raat-ki-kahaniyan", "video", "ep001-chauthi-thali", "script.md").unwrap(), "# Updated\nHello");

        assert!(write_item_text_impl(root, "raat-ki-kahaniyan", "video", "ep001-chauthi-thali", "../evil.md", "boom").is_err());
        assert!(read_item_text_impl(root, "raat-ki-kahaniyan", "video", "ep001-chauthi-thali", "meta.json").is_err());

        let notes = read_review_notes_impl(root, "raat-ki-kahaniyan", "video", "ep001-chauthi-thali").unwrap();
        assert_eq!(notes.len(), 1);
        assert!(!notes[0].resolved);
    }

    #[test]
    fn updates_existing_folder_with_underscores_and_uppercase() {
        let dir = tempdir().unwrap();
        let root = dir.path();
        let item_dir = root.join("channels").join("uroka-production").join("shorts").join("sh02-6iLcV_vSrRs");
        fs::create_dir_all(&item_dir).unwrap();
        let mut meta = default_item_meta("uroka-production", "short", "sh02-6iLcV_vSrRs");
        meta.status = "published".to_string();
        meta.position = Some(1500.0);
        update_item_meta_impl(root.to_str().unwrap(), meta).unwrap();
        let scan = scan_root(root.to_str().unwrap()).unwrap();
        assert_eq!(scan.items[0].slug, "sh02-6iLcV_vSrRs");
        assert_eq!(scan.items[0].meta.status, "published");
        assert_eq!(scan.items[0].meta.position, Some(1500.0));
    }

    #[test]
    fn handles_missing_meta_json_and_corrupt_json_gracefully() {
        let dir = tempdir().unwrap();
        let root = dir.path();
        let orphan = root.join("channels").join("demo").join("videos").join("my-orphan-video");
        fs::create_dir_all(&orphan).unwrap();
        let scan = scan_root(root.to_str().unwrap()).unwrap();
        assert_eq!(scan.channels.len(), 1);
        assert_eq!(scan.items.len(), 1);
        assert!(!scan.items[0].has_meta_json);
        assert_eq!(scan.items[0].meta.title, "My Orphan Video");

        fs::write(orphan.join("meta.json"), "{broken json").unwrap();
        let scan2 = scan_root(root.to_str().unwrap()).unwrap();
        assert!(scan2.items[0].warnings.iter().any(|w| w.contains("Invalid meta.json")));
    }
}

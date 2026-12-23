use std::fs;
use std::path::{Path, PathBuf};
use chrono::Utc;
use crate::models::{ChannelMeta, ContentItemMeta, DiscoveredAsset, DiscoveredItem, WorkspaceScan};

fn classify_asset(file_name: &str) -> &'static str {
    let lower = file_name.to_lowercase();
    if lower.ends_with(".mp4") || lower.ends_with(".mov") || lower.ends_with(".webm") || lower.ends_with(".mkv") {
        "video"
    } else if lower.ends_with(".wav") || lower.ends_with(".mp3") || lower.ends_with(".m4a") || lower.ends_with(".ogg") {
        "audio"
    } else if lower.ends_with(".srt") || lower.ends_with(".vtt") || lower.ends_with(".ass") {
        "caption"
    } else if lower.ends_with(".md") {
        "script"
    } else if lower.starts_with("thumb")
        && (lower.ends_with(".png") || lower.ends_with(".jpg") || lower.ends_with(".jpeg") || lower.ends_with(".webp"))
    {
        "thumbnail"
    } else {
        "other"
    }
}

fn humanize_slug(slug: &str) -> String {
    slug.replace(['-', '_'], " ")
        .split_whitespace()
        .map(|w| {
            let mut chars = w.chars();
            match chars.next() {
                None => String::new(),
                Some(first) => first.to_uppercase().collect::<String>() + chars.as_str(),
            }
        })
        .collect::<Vec<_>>()
        .join(" ")
}

fn scan_item_folder(channel_slug: &str, kind: &str, item_dir: &Path) -> DiscoveredItem {
    let slug = item_dir.file_name().and_then(|s| s.to_str()).unwrap_or("unknown").to_string();
    let mut warnings = Vec::new();
    let meta_path = item_dir.join("meta.json");
    let has_meta_json = meta_path.is_file();

    let meta = if has_meta_json {
        match fs::read_to_string(&meta_path).and_then(|s| serde_json::from_str::<ContentItemMeta>(&s).map_err(|e| std::io::Error::new(std::io::ErrorKind::InvalidData, e))) {
            Ok(parsed) => parsed,
            Err(err) => {
                warnings.push(format!("Invalid meta.json: {err}"));
                default_item_meta(channel_slug, kind, &slug)
            }
        }
    } else {
        warnings.push("Missing meta.json (loaded as idea draft)".to_string());
        default_item_meta(channel_slug, kind, &slug)
    };

    let mut assets = Vec::new();
    if let Ok(entries) = fs::read_dir(item_dir) {
        for entry in entries.flatten() {
            let path = entry.path();
            if !path.is_file() {
                continue;
            }
            let name = entry.file_name().to_string_lossy().to_string();
            if name == "meta.json" || name == "review.json" {
                continue;
            }
            let size_bytes = entry.metadata().map(|m| m.len()).unwrap_or(0);
            assets.push(DiscoveredAsset {
                kind: classify_asset(&name).to_string(),
                name,
                path: path.to_string_lossy().to_string(),
                size_bytes,
            });
        }
    }

    DiscoveredItem {
        slug,
        channel_slug: channel_slug.to_string(),
        kind: kind.to_string(),
        folder_path: item_dir.to_string_lossy().to_string(),
        has_meta_json,
        meta,
        assets,
        warnings,
    }
}

fn default_item_meta(channel_slug: &str, kind: &str, slug: &str) -> ContentItemMeta {
    ContentItemMeta {
        slug: slug.to_string(),
        channel_slug: channel_slug.to_string(),
        kind: kind.to_string(),
        title: humanize_slug(slug),
        status: "idea".to_string(),
        description: String::new(),
        tags: Vec::new(),
        hashtags: Vec::new(),
        pinned_comment: String::new(),
        made_for_kids: None,
        category: "Entertainment".to_string(),
        language: "hi".to_string(),
        scheduled_for: None,
        published_url: None,
        updated_at: None,
    }
}

/// Scans `<root>/channels/<channel-slug>/{videos,shorts,posts}/<item-slug>/` safely.
pub fn scan_root(root_path: &str) -> Result<WorkspaceScan, String> {
    let root = PathBuf::from(root_path)
        .canonicalize()
        .map_err(|e| format!("Cannot access folder '{root_path}': {e}"))?;
    if !root.is_dir() {
        return Err("Selected path is not a directory.".to_string());
    }

    let channels_dir = root.join("channels");
    let mut channels = Vec::new();
    let mut items = Vec::new();
    let mut warnings = Vec::new();

    if !channels_dir.is_dir() {
        warnings.push("No 'channels/' subfolder found yet inside the connected root.".to_string());
        return Ok(WorkspaceScan {
            root_path: root.to_string_lossy().to_string(),
            scanned_at: Utc::now().to_rfc3339(),
            channels,
            items,
            warnings,
        });
    }

    let entries = fs::read_dir(&channels_dir).map_err(|e| format!("Failed reading channels/: {e}"))?;
    for entry in entries.flatten() {
        let ch_dir = entry.path();
        if !ch_dir.is_dir() {
            continue;
        }
        let slug = entry.file_name().to_string_lossy().to_string();
        let ch_json = ch_dir.join("channel.json");
        let ch_meta = if ch_json.is_file() {
            match fs::read_to_string(&ch_json).and_then(|s| serde_json::from_str::<ChannelMeta>(&s).map_err(|e| std::io::Error::new(std::io::ErrorKind::InvalidData, e))) {
                Ok(parsed) => parsed,
                Err(err) => {
                    warnings.push(format!("Invalid channel.json in '{slug}': {err}"));
                    ChannelMeta {
                        slug: slug.clone(),
                        name: humanize_slug(&slug),
                        handle: None,
                        language: "hi".to_string(),
                        default_description_footer: String::new(),
                        default_tags: Vec::new(),
                        made_for_kids_default: false,
                        updated_at: None,
                    }
                }
            }
        } else {
            ChannelMeta {
                slug: slug.clone(),
                name: humanize_slug(&slug),
                handle: None,
                language: "hi".to_string(),
                default_description_footer: String::new(),
                default_tags: Vec::new(),
                made_for_kids_default: false,
                updated_at: None,
            }
        };
        channels.push(ch_meta);

        for (dir_name, kind) in [("videos", "video"), ("shorts", "short"), ("posts", "post")] {
            let bucket = ch_dir.join(dir_name);
            if !bucket.is_dir() {
                continue;
            }
            if let Ok(bucket_entries) = fs::read_dir(&bucket) {
                for item_entry in bucket_entries.flatten() {
                    let item_path = item_entry.path();
                    if item_path.is_dir() {
                        items.push(scan_item_folder(&slug, kind, &item_path));
                    }
                }
            }
        }
    }

    Ok(WorkspaceScan {
        root_path: root.to_string_lossy().to_string(),
        scanned_at: Utc::now().to_rfc3339(),
        channels,
        items,
        warnings,
    })
}

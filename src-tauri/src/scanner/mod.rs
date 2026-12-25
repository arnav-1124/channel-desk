use std::fs;
use std::path::Path;
use chrono::Utc;
use crate::models::{ChannelMeta, ChannelStatsSnapshot, ContentItemMeta, DiscoveredAsset, DiscoveredItem, ReviewNote, WorkspaceScan};
use crate::security::canonical_root;

pub fn classify_asset(file_name: &str) -> &'static str {
    let lower = file_name.to_lowercase();
    if lower.ends_with(".mp4") || lower.ends_with(".mov") || lower.ends_with(".webm") || lower.ends_with(".mkv") {
        "video"
    } else if lower.ends_with(".wav") || lower.ends_with(".mp3") || lower.ends_with(".m4a") || lower.ends_with(".ogg") {
        "audio"
    } else if lower.ends_with(".srt") || lower.ends_with(".vtt") || lower.ends_with(".ass") {
        "caption"
    } else if lower.ends_with(".md") || lower.ends_with(".txt") {
        if lower == "upload-pack.txt" {
            "other"
        } else {
            "script"
        }
    } else if lower.ends_with(".png") || lower.ends_with(".jpg") || lower.ends_with(".jpeg") || lower.ends_with(".webp") {
        "thumbnail"
    } else {
        "other"
    }
}

pub fn humanize_slug(slug: &str) -> String {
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

pub fn default_channel_meta(slug: &str) -> ChannelMeta {
    ChannelMeta {
        slug: slug.to_string(),
        name: humanize_slug(slug),
        handle: None,
        language: "hi".to_string(),
        role: "owned".to_string(),
        default_description_footer: String::new(),
        default_tags: Vec::new(),
        made_for_kids_default: false,
        banner_path: None,
        avatar_path: None,
        public_stats: None,
        stats_history: Vec::new(),
        updated_at: None,
    }
}

fn find_branding_assets(ch_dir: &Path) -> (Option<String>, Option<String>) {
    let assets_dir = ch_dir.join("assets");
    if !assets_dir.is_dir() {
        return (None, None);
    }
    let mut banner = None;
    let mut avatar = None;
    if let Ok(entries) = fs::read_dir(&assets_dir) {
        for entry in entries.flatten() {
            let p = entry.path();
            if !p.is_file() {
                continue;
            }
            let lower = entry.file_name().to_string_lossy().to_lowercase();
            let is_img = lower.ends_with(".png") || lower.ends_with(".jpg") || lower.ends_with(".jpeg") || lower.ends_with(".webp");
            if !is_img {
                continue;
            }
            if banner.is_none() && (lower.starts_with("banner") || lower.starts_with("cover")) {
                banner = Some(p.to_string_lossy().to_string());
            } else if avatar.is_none() && (lower.starts_with("avatar") || lower.starts_with("profile") || lower.starts_with("logo")) {
                avatar = Some(p.to_string_lossy().to_string());
            }
        }
    }
    (banner, avatar)
}

pub fn default_item_meta(channel_slug: &str, kind: &str, slug: &str) -> ContentItemMeta {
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
        position: None,
        archived: false,
        view_count: None,
        like_count: None,
        comment_count: None,
        duration_seconds: None,
        cloud_links: None,
        updated_at: None,
    }
}

fn count_unresolved_notes(item_dir: &Path) -> usize {
    let review_path = item_dir.join("review.json");
    if !review_path.is_file() {
        return 0;
    }
    fs::read_to_string(&review_path)
        .ok()
        .and_then(|s| serde_json::from_str::<Vec<ReviewNote>>(&s).ok())
        .map(|notes| notes.into_iter().filter(|n| !n.resolved).count())
        .unwrap_or(0)
}

fn compute_readiness_warnings(kind: &str, has_meta_json: bool, meta: &ContentItemMeta, assets: &[DiscoveredAsset], unresolved: usize) -> Vec<String> {
    let mut warnings = Vec::new();
    if !has_meta_json {
        warnings.push("Missing meta.json (loaded as idea)".to_string());
    }
    let has_video = assets.iter().any(|a| a.kind == "video")
        || meta.cloud_links.as_ref().and_then(|c| c.video_url.as_deref()).map(|s| !s.trim().is_empty()).unwrap_or(false);
    let has_thumb = assets.iter().any(|a| a.kind == "thumbnail")
        || meta.cloud_links.as_ref().and_then(|c| c.thumb_url.as_deref()).map(|s| !s.trim().is_empty()).unwrap_or(false);
    let has_caption = assets.iter().any(|a| a.kind == "caption")
        || meta.cloud_links.as_ref().and_then(|c| c.captions_url.as_deref()).map(|s| !s.trim().is_empty()).unwrap_or(false);
    let has_script = assets.iter().any(|a| a.kind == "script");
    let is_published = meta.status == "published";

    if kind != "post" {
        if !has_video && !is_published {
            warnings.push("No Video".to_string());
        }
        if !has_thumb {
            warnings.push("No Thumb".to_string());
        }
        if kind == "video" && !has_caption && !is_published {
            warnings.push("No SRT".to_string());
        }
        if meta.made_for_kids.is_none() {
            warnings.push("Audience Unset".to_string());
        }
        if meta.tags.is_empty() {
            warnings.push("No Tags".to_string());
        }
    }
    if !has_script && !is_published {
        warnings.push("No Script".to_string());
    }
    if unresolved > 0 {
        warnings.push(format!("{unresolved} Open Note{}", if unresolved == 1 { "" } else { "s" }));
    }
    warnings
}

fn scan_item_folder(channel_slug: &str, kind: &str, item_dir: &Path) -> DiscoveredItem {
    let slug = item_dir.file_name().and_then(|s| s.to_str()).unwrap_or("unknown").to_string();
    let meta_path = item_dir.join("meta.json");
    let has_meta_json = meta_path.is_file();
    let mut parse_warn = None;

    let meta = if has_meta_json {
        match fs::read_to_string(&meta_path)
            .and_then(|s| serde_json::from_str::<ContentItemMeta>(&s).map_err(|e| std::io::Error::new(std::io::ErrorKind::InvalidData, e)))
        {
            Ok(mut parsed) => {
                // Keep folder-derived identity consistent
                parsed.slug = slug.clone();
                parsed.channel_slug = channel_slug.to_string();
                parsed.kind = kind.to_string();
                parsed
            }
            Err(err) => {
                parse_warn = Some(format!("Invalid meta.json: {err}"));
                default_item_meta(channel_slug, kind, &slug)
            }
        }
    } else {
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
    assets.sort_by(|a, b| a.kind.cmp(&b.kind).then_with(|| a.name.cmp(&b.name)));

    let unresolved_notes = count_unresolved_notes(item_dir);
    let mut warnings = compute_readiness_warnings(kind, has_meta_json, &meta, &assets, unresolved_notes);
    if let Some(w) = parse_warn {
        warnings.insert(0, w);
    }

    DiscoveredItem {
        slug,
        channel_slug: channel_slug.to_string(),
        kind: kind.to_string(),
        folder_path: item_dir.to_string_lossy().to_string(),
        has_meta_json,
        unresolved_notes,
        meta,
        assets,
        warnings,
    }
}

fn scan_channel_group(group_dir: &Path, role: &str, warnings: &mut Vec<String>) -> (Vec<ChannelMeta>, Vec<DiscoveredItem>) {
    let mut channels = Vec::new();
    let mut items = Vec::new();
    if !group_dir.is_dir() {
        return (channels, items);
    }

    let Ok(entries) = fs::read_dir(group_dir) else {
        warnings.push(format!("Failed reading {}/", group_dir.file_name().and_then(|s| s.to_str()).unwrap_or("")));
        return (channels, items);
    };

    for entry in entries.flatten() {
        let ch_dir = entry.path();
        if !ch_dir.is_dir() {
            continue;
        }
        let slug = entry.file_name().to_string_lossy().to_string();
        if slug.starts_with('.') {
            continue;
        }
        let ch_json = ch_dir.join("channel.json");
        let mut ch_meta = if ch_json.is_file() {
            match fs::read_to_string(&ch_json)
                .and_then(|s| serde_json::from_str::<ChannelMeta>(&s).map_err(|e| std::io::Error::new(std::io::ErrorKind::InvalidData, e)))
            {
                Ok(mut parsed) => {
                    parsed.slug = slug.clone();
                    parsed
                }
                Err(err) => {
                    warnings.push(format!("Invalid channel.json in '{slug}': {err}"));
                    default_channel_meta(&slug)
                }
            }
        } else {
            default_channel_meta(&slug)
        };
        ch_meta.role = role.to_string();
        let (banner_path, avatar_path) = find_branding_assets(&ch_dir);
        ch_meta.banner_path = banner_path;
        ch_meta.avatar_path = avatar_path;

        let history_path = ch_dir.join("stats-history.json");
        if history_path.is_file() {
            if let Ok(raw) = fs::read_to_string(&history_path) {
                if let Ok(hist) = serde_json::from_str::<Vec<ChannelStatsSnapshot>>(&raw) {
                    ch_meta.stats_history = hist;
                }
            }
        }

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

    channels.sort_by(|a, b| a.slug.cmp(&b.slug));
    items.sort_by(|a, b| a.channel_slug.cmp(&b.channel_slug).then_with(|| a.kind.cmp(&b.kind)).then_with(|| a.slug.cmp(&b.slug)));
    (channels, items)
}

/// Scans `<root>/channels/` (owned) and `<root>/watchlist/` (competitors) safely.
pub fn scan_root(root_path: &str) -> Result<WorkspaceScan, String> {
    let root = canonical_root(root_path)?;
    let channels_dir = root.join("channels");
    let watchlist_dir = root.join("watchlist");
    let mut warnings = Vec::new();

    if !channels_dir.is_dir() && !watchlist_dir.is_dir() {
        warnings.push("No channels folder yet — create or import your first channel.".to_string());
    }

    let (channels, items) = scan_channel_group(&channels_dir, "owned", &mut warnings);
    let (watchlist_channels, watchlist_items) = scan_channel_group(&watchlist_dir, "watchlist", &mut warnings);

    Ok(WorkspaceScan {
        root_path: root.to_string_lossy().to_string(),
        scanned_at: Utc::now().to_rfc3339(),
        channels,
        items,
        watchlist_channels,
        watchlist_items,
        warnings,
    })
}

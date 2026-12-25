use std::collections::HashSet;
use std::fs;
use std::path::Path;
use std::thread;
use std::time::Duration;

use chrono::Utc;
use reqwest::blocking::Client;
use reqwest::header::{HeaderMap, HeaderValue, ACCEPT_LANGUAGE, USER_AGENT};
use serde::Serialize;
use serde_json::Value;
use tauri::{AppHandle, Emitter};

use crate::models::{ChannelMeta, ChannelPublicStats, ChannelStatsSnapshot, ContentItemMeta};
use crate::security::{canonical_root, ensure_inside_root, sanitize_slug, write_atomic};

const UA: &str = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

#[derive(Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ImportProgressPayload {
    pub stage: String,
    pub current: usize,
    pub total: usize,
    pub message: String,
}

#[derive(Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ImportSummary {
    pub channel_slug: String,
    pub channel_name: String,
    pub handle: String,
    pub videos_imported: usize,
    pub shorts_imported: usize,
    pub thumbnails_downloaded: usize,
    pub got_banner: bool,
    pub got_avatar: bool,
}

fn emit_progress(app: &AppHandle, stage: &str, current: usize, total: usize, message: impl Into<String>) {
    let _ = app.emit(
        "import-progress",
        ImportProgressPayload {
            stage: stage.to_string(),
            current,
            total,
            message: message.into(),
        },
    );
}

fn build_client() -> Result<Client, String> {
    let mut headers = HeaderMap::new();
    headers.insert(USER_AGENT, HeaderValue::from_static(UA));
    headers.insert(ACCEPT_LANGUAGE, HeaderValue::from_static("en-US,en;q=0.9"));
    Client::builder()
        .default_headers(headers)
        .timeout(Duration::from_secs(20))
        .build()
        .map_err(|e| format!("Could not initialize network client: {e}"))
}

/// Accepts `@handle`, `handle`, or `https://www.youtube.com/@handle` and returns clean `@handle`.
pub fn normalize_handle(raw: &str) -> Result<String, String> {
    let trimmed = raw.trim().trim_end_matches('/');
    if trimmed.is_empty() {
        return Err("Enter a YouTube channel @handle or link.".to_string());
    }
    let extracted = if let Some(idx) = trimmed.find("/@") {
        let rest = &trimmed[idx + 2..];
        rest.split(['/', '?', '#']).next().unwrap_or("")
    } else if let Some(stripped) = trimmed.strip_prefix('@') {
        stripped.split(['/', '?', '#']).next().unwrap_or("")
    } else if !trimmed.contains("://") && !trimmed.contains('/') {
        trimmed
    } else {
        return Err("Use a channel @handle (like @RaatKiKahaniyan) or a youtube.com/@handle link.".to_string());
    };
    let clean: String = extracted
        .chars()
        .filter(|c| c.is_ascii_alphanumeric() || *c == '_' || *c == '-' || *c == '.')
        .collect();
    if clean.len() < 2 {
        return Err("That @handle looks too short. Double-check the spelling and try again.".to_string());
    }
    Ok(format!("@{clean}"))
}

/// Brace-balanced JSON extractor for `var ytInitialData = {...}` / `var ytInitialPlayerResponse = {...}`.
pub fn extract_balanced_json(html: &str, markers: &[&str]) -> Option<Value> {
    for marker in markers {
        let Some(pos) = html.find(marker) else { continue };
        let after = &html[pos + marker.len()..];
        let Some(rel_start) = after.find('{') else { continue };
        let slice = &after[rel_start..];
        let mut depth: usize = 0;
        let mut in_str = false;
        let mut escaped = false;
        for (i, ch) in slice.char_indices() {
            if in_str {
                if escaped {
                    escaped = false;
                } else if ch == '\\' {
                    escaped = true;
                } else if ch == '"' {
                    in_str = false;
                }
            } else {
                match ch {
                    '"' => in_str = true,
                    '{' => depth += 1,
                    '}' => {
                        depth = depth.saturating_sub(1);
                        if depth == 0 {
                            let json_str = &slice[..=i];
                            if let Ok(val) = serde_json::from_str::<Value>(json_str) {
                                return Some(val);
                            }
                            break;
                        }
                    }
                    _ => {}
                }
            }
        }
    }
    None
}

pub fn parse_rss_video_ids(xml: &str) -> Vec<String> {
    let mut out = Vec::new();
    let mut seen = HashSet::new();
    let start_tag = "<yt:videoId>";
    let end_tag = "</yt:videoId>";
    let mut rest = xml;
    while let Some(s) = rest.find(start_tag) {
        let after = &rest[s + start_tag.len()..];
        let Some(e) = after.find(end_tag) else { break };
        let id = after[..e].trim();
        if id.len() == 11 && seen.insert(id.to_string()) {
            out.push(id.to_string());
        }
        rest = &after[e + end_tag.len()..];
    }
    out
}

pub fn parse_keywords(raw: &str) -> Vec<String> {
    let mut out = Vec::new();
    let mut seen = HashSet::new();
    let mut chars = raw.chars().peekable();
    while let Some(ch) = chars.peek().copied() {
        if ch.is_whitespace() {
            chars.next();
            continue;
        }
        let token = if ch == '"' {
            chars.next();
            let mut buf = String::new();
            while let Some(c) = chars.next() {
                if c == '"' {
                    break;
                }
                buf.push(c);
            }
            buf
        } else {
            let mut buf = String::new();
            while let Some(c) = chars.peek().copied() {
                if c.is_whitespace() {
                    break;
                }
                buf.push(c);
                chars.next();
            }
            buf
        };
        let t = token.trim();
        if !t.is_empty() && seen.insert(t.to_lowercase()) {
            out.push(t.to_string());
        }
        if out.len() >= 20 {
            break;
        }
    }
    out
}

fn collect_video_ids(val: &Value, target_key: &str, seen: &mut HashSet<String>, out: &mut Vec<String>, limit: usize) {
    if out.len() >= limit {
        return;
    }
    match val {
        Value::Object(map) => {
            if let Some(Value::String(id)) = map.get(target_key) {
                if id.len() == 11
                    && id.chars().all(|c| c.is_ascii_alphanumeric() || c == '_' || c == '-')
                    && seen.insert(id.clone())
                {
                    out.push(id.clone());
                }
            }
            for v in map.values() {
                collect_video_ids(v, target_key, seen, out, limit);
            }
        }
        Value::Array(arr) => {
            for v in arr {
                collect_video_ids(v, target_key, seen, out, limit);
            }
        }
        _ => {}
    }
}

fn collect_shorts_ids_from_html(html: &str, seen: &mut HashSet<String>, out: &mut Vec<String>, limit: usize) {
    let marker = "/shorts/";
    let mut rest = html;
    while out.len() < limit {
        let Some(idx) = rest.find(marker) else { break };
        let after = &rest[idx + marker.len()..];
        let id: String = after.chars().take(11).collect();
        if id.len() == 11
            && id.chars().all(|c| c.is_ascii_alphanumeric() || c == '_' || c == '-')
            && seen.insert(id.clone())
        {
            out.push(id);
        }
        rest = after;
    }
}

fn download_bytes_to(client: &Client, url: &str, dest: &Path) -> bool {
    let Ok(resp) = client.get(url).send() else { return false };
    if !resp.status().is_success() {
        return false;
    }
    let Ok(bytes) = resp.bytes() else { return false };
    if bytes.is_empty() {
        return false;
    }
    fs::write(dest, &bytes).is_ok()
}

fn best_thumb_url(thumbs: Option<&Value>) -> Option<String> {
    thumbs?
        .as_array()?
        .last()?
        .get("url")?
        .as_str()
        .map(|s| s.to_string())
}

fn extract_hashtags(text: &str) -> Vec<String> {
    let mut out = Vec::new();
    let mut seen = HashSet::new();
    for word in text.split_whitespace() {
        if let Some(tag) = word.strip_prefix('#') {
            let clean: String = tag.chars().take_while(|c| c.is_alphanumeric() || *c == '_').collect();
            if !clean.is_empty() {
                let full = format!("#{clean}");
                if seen.insert(full.to_lowercase()) {
                    out.push(full);
                }
            }
        }
        if out.len() >= 15 {
            break;
        }
    }
    out
}

fn parse_compact_count(raw: &str) -> Option<u64> {
    let lower = raw.to_lowercase();
    let mut num_buf = String::new();
    let mut suffix = '\0';
    for ch in lower.chars() {
        if ch.is_ascii_digit() || ch == '.' {
            num_buf.push(ch);
        } else if ch == ',' {
            continue;
        } else if !num_buf.is_empty() && matches!(ch, 'k' | 'm' | 'b') {
            suffix = ch;
            break;
        } else if !num_buf.is_empty() {
            break;
        }
    }
    let val = num_buf.parse::<f64>().ok()?;
    let mult = match suffix {
        'k' => 1_000.0,
        'm' => 1_000_000.0,
        'b' => 1_000_000_000.0,
        _ => 1.0,
    };
    Some((val * mult).round() as u64)
}

fn find_first_string_key<'a>(val: &'a Value, target_key: &str) -> Option<&'a str> {
    match val {
        Value::Object(map) => {
            if let Some(Value::String(s)) = map.get(target_key) {
                if !s.trim().is_empty() {
                    return Some(s.as_str());
                }
            }
            for v in map.values() {
                if let Some(found) = find_first_string_key(v, target_key) {
                    return Some(found);
                }
            }
            None
        }
        Value::Array(arr) => {
            for v in arr {
                if let Some(found) = find_first_string_key(v, target_key) {
                    return Some(found);
                }
            }
            None
        }
        _ => None,
    }
}

fn collect_strings_containing(val: &Value, needles: &[&str], out: &mut Vec<String>) {
    match val {
        Value::String(s) => {
            let lower = s.to_lowercase();
            if needles.iter().any(|n| lower.contains(n)) && s.len() <= 80 && !out.contains(s) {
                out.push(s.clone());
            }
        }
        Value::Object(map) => {
            for v in map.values() {
                collect_strings_containing(v, needles, out);
            }
        }
        Value::Array(arr) => {
            for v in arr {
                collect_strings_containing(v, needles, out);
            }
        }
        _ => {}
    }
}

fn extract_channel_public_stats(home_data: Option<&Value>, about_data: Option<&Value>, ch_id: &str) -> ChannelPublicStats {
    let mut stats = ChannelPublicStats {
        channel_id: if ch_id.is_empty() { None } else { Some(ch_id.to_string()) },
        fetched_at: Some(Utc::now().to_rfc3339()),
        ..Default::default()
    };

    if let Some(about) = about_data {
        stats.subscriber_text = find_first_string_key(about, "subscriberCountText").map(|s| s.to_string());
        stats.total_views_text = find_first_string_key(about, "viewCountText").map(|s| s.to_string());
        stats.video_count_text = find_first_string_key(about, "videoCountText").map(|s| s.to_string());
        stats.country = find_first_string_key(about, "country").map(|s| s.to_string());
        let mut joined = Vec::new();
        collect_strings_containing(about, &["joined "], &mut joined);
        stats.join_date_text = joined.into_iter().next();
    }

    if let Some(home) = home_data {
        if stats.subscriber_text.is_none() {
            let mut subs = Vec::new();
            collect_strings_containing(home, &["subscriber"], &mut subs);
            stats.subscriber_text = subs.into_iter().find(|s| s.chars().any(|c| c.is_ascii_digit()));
        }
        if stats.video_count_text.is_none() {
            let mut vids = Vec::new();
            collect_strings_containing(home, &[" video"], &mut vids);
            stats.video_count_text = vids.into_iter().find(|s| s.chars().any(|c| c.is_ascii_digit()));
        }
    }

    if let Some(ref st) = stats.subscriber_text {
        stats.subscriber_count = parse_compact_count(st);
    }

    stats
}

fn fetch_item_into_folder(
    client: &Client,
    channel_dir: &Path,
    channel_slug: &str,
    kind: &str,
    video_id: &str,
    index: usize,
    include_thumb: bool,
) -> (bool, bool) {
    let url = format!("https://www.youtube.com/watch?v={video_id}");
    let Ok(resp) = client.get(&url).send() else { return (false, false) };
    if !resp.status().is_success() {
        return (false, false);
    }
    let Ok(html) = resp.text() else { return (false, false) };

    let pr = extract_balanced_json(&html, &["var ytInitialPlayerResponse = ", "window[\"ytInitialPlayerResponse\"] = "]);
    let vd = pr.as_ref().and_then(|v| v.get("videoDetails"));
    let micro = pr.as_ref().and_then(|v| v.pointer("/microformat/playerMicroformatRenderer"));

    let raw_title = vd
        .and_then(|v| v.get("title")).and_then(Value::as_str)
        .or_else(|| micro.and_then(|v| v.pointer("/title/simpleText")).and_then(Value::as_str))
        .unwrap_or(video_id);
    let title: String = raw_title.chars().take(100).collect();

    let raw_desc = vd
        .and_then(|v| v.get("shortDescription")).and_then(Value::as_str)
        .or_else(|| micro.and_then(|v| v.pointer("/description/simpleText")).and_then(Value::as_str))
        .unwrap_or("");
    let description: String = raw_desc.chars().take(5000).collect();

    let tags: Vec<String> = vd
        .and_then(|v| v.get("keywords"))
        .and_then(Value::as_array)
        .map(|arr| arr.iter().filter_map(Value::as_str).map(|s| s.to_string()).take(25).collect())
        .unwrap_or_default();

    let view_count = vd
        .and_then(|v| v.get("viewCount"))
        .and_then(Value::as_str)
        .and_then(|s| s.parse::<u64>().ok());
    let duration_seconds = vd
        .and_then(|v| v.get("lengthSeconds"))
        .and_then(Value::as_str)
        .and_then(|s| s.parse::<u64>().ok());
    let like_count = extract_balanced_json(&html, &["var ytInitialData = "])
        .and_then(|d| find_first_string_key(&d, "likeCount").and_then(|s| s.parse::<u64>().ok()));

    let hashtags = extract_hashtags(&format!("{title} {description}"));
    let publish_date = micro
        .and_then(|v| v.get("publishDate").or_else(|| v.get("uploadDate")))
        .and_then(Value::as_str)
        .and_then(|s| if s.len() >= 10 { Some(s[..10].to_string()) } else { None });
    let category = micro
        .and_then(|v| v.get("category"))
        .and_then(Value::as_str)
        .unwrap_or("Entertainment")
        .to_string();

    let prefix = if kind == "short" { "sh" } else { "vid" };
    let bucket = if kind == "short" { "shorts" } else { "videos" };
    let title_part = sanitize_slug(&title).unwrap_or_else(|_| video_id.to_string());
    let short_part: String = title_part.chars().take(36).collect();
    let item_slug = format!("{prefix}{:02}-{}", index + 1, short_part.trim_end_matches('-'));

    let item_dir = channel_dir.join(bucket).join(&item_slug);
    if fs::create_dir_all(&item_dir).is_err() {
        return (false, false);
    }

    let published_url = if kind == "short" {
        format!("https://www.youtube.com/shorts/{video_id}")
    } else {
        format!("https://www.youtube.com/watch?v={video_id}")
    };

    let meta = ContentItemMeta {
        slug: item_slug,
        channel_slug: channel_slug.to_string(),
        kind: kind.to_string(),
        title,
        status: "published".to_string(),
        description,
        tags,
        hashtags,
        pinned_comment: String::new(),
        made_for_kids: Some(false),
        category,
        language: "en".to_string(),
        scheduled_for: publish_date,
        published_url: Some(published_url),
        position: Some(((index + 1) * 1000) as f64),
        archived: false,
        view_count,
        like_count,
        comment_count: None,
        duration_seconds,
        cloud_links: None,
        updated_at: Some(Utc::now().to_rfc3339()),
    };

    let Ok(json) = serde_json::to_string_pretty(&meta) else { return (false, false) };
    if write_atomic(&item_dir.join("meta.json"), &(json + "\n")).is_err() {
        return (false, false);
    }

    let got_thumb = if include_thumb {
        let fallback_thumb = format!("https://i.ytimg.com/vi/{video_id}/hqdefault.jpg");
        let thumb_url = best_thumb_url(vd.and_then(|v| v.pointer("/thumbnail/thumbnails"))).unwrap_or(fallback_thumb);
        download_bytes_to(client, &thumb_url, &item_dir.join("thumb.jpg"))
    } else {
        false
    };

    (true, got_thumb)
}

#[tauri::command]
pub async fn import_channel_by_handle(
    app: AppHandle,
    root_path: String,
    handle: String,
    max_videos: usize,
    max_shorts: usize,
    include_thumbnails: bool,
    role: Option<String>,
) -> Result<ImportSummary, String> {
    let clean_handle = normalize_handle(&handle)?;
    let root = canonical_root(&root_path)?;
    let vid_limit = max_videos.min(200);
    let sh_limit = max_shorts.min(200);
    let ch_role = if role.as_deref() == Some("watchlist") { "watchlist".to_string() } else { "owned".to_string() };
    let group_dir_name = if ch_role == "watchlist" { "watchlist" } else { "channels" };

    tauri::async_runtime::spawn_blocking(move || {
        let client = build_client()?;
        emit_progress(&app, "channel", 0, 1, format!("Reading {clean_handle} from YouTube..."));

        let home_url = format!("https://www.youtube.com/{clean_handle}");
        let home_html = client
            .get(&home_url)
            .send()
            .map_err(|e| format!("Could not reach YouTube for {clean_handle}: {e}"))?
            .error_for_status()
            .map_err(|e| format!("Channel {clean_handle} was not found ({e}). Check the spelling."))?
            .text()
            .map_err(|e| format!("Failed reading channel page: {e}"))?;

        let init_data = extract_balanced_json(&home_html, &["var ytInitialData = ", "window[\"ytInitialData\"] = "]);
        let meta_info = init_data.as_ref().and_then(|v| v.pointer("/metadata/channelMetadataRenderer"));
        let header_meta = init_data.as_ref().and_then(|v| v.pointer("/header/pageHeaderRenderer/content/pageHeaderViewModel"));

        let ch_title = meta_info
            .and_then(|v| v.get("title")).and_then(Value::as_str)
            .unwrap_or_else(|| clean_handle.trim_start_matches('@'))
            .to_string();
        let ch_desc = meta_info
            .and_then(|v| v.get("description")).and_then(Value::as_str)
            .unwrap_or("")
            .to_string();
        let ch_keywords = meta_info
            .and_then(|v| v.get("keywords")).and_then(Value::as_str)
            .unwrap_or("");
        let ch_id = meta_info
            .and_then(|v| v.get("externalId")).and_then(Value::as_str)
            .unwrap_or("");

        let avatar_url = best_thumb_url(meta_info.and_then(|v| v.pointer("/avatar/thumbnails")));
        let banner_url = best_thumb_url(header_meta.and_then(|v| v.pointer("/banner/imageBannerViewModel/image/sources")));

        let about_data = client
            .get(format!("https://www.youtube.com/{clean_handle}/about"))
            .send()
            .ok()
            .and_then(|r| r.text().ok())
            .and_then(|h| extract_balanced_json(&h, &["var ytInitialData = "]));
        let public_stats = extract_channel_public_stats(init_data.as_ref(), about_data.as_ref(), ch_id);

        let ch_slug = sanitize_slug(clean_handle.trim_start_matches('@'))?;
        let ch_dir = ensure_inside_root(&root, &root.join(group_dir_name).join(&ch_slug))?;
        fs::create_dir_all(ch_dir.join("assets")).map_err(|e| e.to_string())?;
        fs::create_dir_all(ch_dir.join("videos")).map_err(|e| e.to_string())?;
        fs::create_dir_all(ch_dir.join("shorts")).map_err(|e| e.to_string())?;
        fs::create_dir_all(ch_dir.join("posts")).map_err(|e| e.to_string())?;

        let got_avatar = avatar_url
            .as_deref()
            .map(|u| download_bytes_to(&client, u, &ch_dir.join("assets").join("avatar.jpg")))
            .unwrap_or(false);
        let got_banner = banner_url
            .as_deref()
            .map(|u| download_bytes_to(&client, u, &ch_dir.join("assets").join("banner.jpg")))
            .unwrap_or(false);

        let ch_meta = ChannelMeta {
            slug: ch_slug.clone(),
            name: ch_title.clone(),
            handle: Some(clean_handle.clone()),
            language: "en".to_string(),
            role: ch_role.clone(),
            default_description_footer: ch_desc,
            default_tags: parse_keywords(ch_keywords),
            made_for_kids_default: false,
            banner_path: None,
            avatar_path: None,
            public_stats: Some(public_stats.clone()),
            stats_history: Vec::new(),
            updated_at: Some(Utc::now().to_rfc3339()),
        };
        let ch_json = serde_json::to_string_pretty(&ch_meta).map_err(|e| e.to_string())?;
        write_atomic(&ch_dir.join("channel.json"), &(ch_json + "\n"))?;

        // Collect public video IDs
        let mut video_ids = Vec::new();
        let mut seen_v = HashSet::new();
        if vid_limit > 0 {
            emit_progress(&app, "discover", 0, 1, "Finding recent videos...");
            if let Ok(resp) = client.get(format!("https://www.youtube.com/{clean_handle}/videos")).send() {
                if let Ok(vhtml) = resp.text() {
                    if let Some(vdata) = extract_balanced_json(&vhtml, &["var ytInitialData = "]) {
                        collect_video_ids(&vdata, "videoId", &mut seen_v, &mut video_ids, vid_limit);
                    }
                }
            }
            if video_ids.is_empty() && !ch_id.is_empty() {
                if let Ok(resp) = client.get(format!("https://www.youtube.com/feeds/videos.xml?channel_id={ch_id}")).send() {
                    if let Ok(xml) = resp.text() {
                        for id in parse_rss_video_ids(&xml) {
                            if video_ids.len() < vid_limit && seen_v.insert(id.clone()) {
                                video_ids.push(id);
                            }
                        }
                    }
                }
            }
        }

        // Collect public shorts IDs
        let mut short_ids = Vec::new();
        let mut seen_s = HashSet::new();
        if sh_limit > 0 {
            emit_progress(&app, "discover", 0, 1, "Finding recent Shorts...");
            if let Ok(resp) = client.get(format!("https://www.youtube.com/{clean_handle}/shorts")).send() {
                if let Ok(shtml) = resp.text() {
                    collect_shorts_ids_from_html(&shtml, &mut seen_s, &mut short_ids, sh_limit);
                }
            }
        }

        let total = video_ids.len() + short_ids.len();
        let mut videos_imported = 0;
        let mut shorts_imported = 0;
        let mut thumbnails_downloaded = 0;
        let mut done = 0;

        for (idx, vid) in video_ids.iter().enumerate() {
            done += 1;
            emit_progress(&app, "videos", done, total, format!("Importing video {done} of {total}..."));
            let (ok, th) = fetch_item_into_folder(&client, &ch_dir, &ch_slug, "video", vid, idx, include_thumbnails);
            if ok { videos_imported += 1; }
            if th { thumbnails_downloaded += 1; }
            thread::sleep(Duration::from_millis(120));
        }

        for (idx, sid) in short_ids.iter().enumerate() {
            done += 1;
            emit_progress(&app, "shorts", done, total, format!("Importing Short {done} of {total}..."));
            let (ok, th) = fetch_item_into_folder(&client, &ch_dir, &ch_slug, "short", sid, idx, include_thumbnails);
            if ok { shorts_imported += 1; }
            if th { thumbnails_downloaded += 1; }
            thread::sleep(Duration::from_millis(120));
        }

        // Append growth snapshot to stats-history.json so Watchlist tracks progress over time
        let history_path = ch_dir.join("stats-history.json");
        let mut history: Vec<ChannelStatsSnapshot> = fs::read_to_string(&history_path)
            .ok()
            .and_then(|s| serde_json::from_str(&s).ok())
            .unwrap_or_default();
        let today = Utc::now().format("%Y-%m-%d").to_string();
        history.retain(|s| s.date != today);
        history.push(ChannelStatsSnapshot {
            date: today,
            subscriber_count: public_stats.subscriber_count,
            subscriber_text: public_stats.subscriber_text.clone(),
            total_views_text: public_stats.total_views_text.clone(),
            items_count: videos_imported + shorts_imported,
        });
        if let Ok(hjson) = serde_json::to_string_pretty(&history) {
            let _ = write_atomic(&history_path, &(hjson + "\n"));
        }

        emit_progress(&app, "done", total, total.max(1), "Import finished!");

        Ok(ImportSummary {
            channel_slug: ch_slug,
            channel_name: ch_title,
            handle: clean_handle,
            videos_imported,
            shorts_imported,
            thumbnails_downloaded,
            got_banner,
            got_avatar,
        })
    })
    .await
    .map_err(|e| format!("Import task stopped unexpectedly: {e}"))?
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn normalizes_handles_and_urls() {
        assert_eq!(normalize_handle("RaatKiKahaniyan").unwrap(), "@RaatKiKahaniyan");
        assert_eq!(normalize_handle("@urokaproduction").unwrap(), "@urokaproduction");
        assert_eq!(normalize_handle("https://www.youtube.com/@urokaproduction/shorts").unwrap(), "@urokaproduction");
        assert!(normalize_handle("").is_err());
    }

    #[test]
    fn extracts_balanced_json_ignoring_string_braces() {
        let html = r#"<script>var ytInitialData = {"title":"a } { b","nested":{"ok":true}};</script>"#;
        let val = extract_balanced_json(html, &["var ytInitialData = "]).unwrap();
        assert_eq!(val["title"], "a } { b");
        assert_eq!(val["nested"]["ok"], true);
    }

    #[test]
    fn parses_rss_ids_and_keywords() {
        let xml = "<entry><yt:videoId>PgvNa7J3GWg</yt:videoId></entry><entry><yt:videoId>6iLcV_vSrRs</yt:videoId></entry>";
        assert_eq!(parse_rss_video_ids(xml), vec!["PgvNa7J3GWg", "6iLcV_vSrRs"]);
        assert_eq!(parse_keywords(r#""water slide" gaming "theme park""#), vec!["water slide", "gaming", "theme park"]);
    }
}

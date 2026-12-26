use std::time::Duration;
use reqwest::blocking::Client;
pub mod monetize;

use serde::Serialize;
use serde_json::Value;

const BROWSER_UA: &str = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

#[derive(Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct DislikeInfo {
    pub id: String,
    pub likes: u64,
    pub dislikes: u64,
    pub rating: f64,
    pub view_count: u64,
}

#[derive(Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct MonetizationSignal {
    pub detected: bool,
    pub confidence: String,
    pub evidence: Vec<String>,
}

#[derive(Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ThumbOption {
    pub label: String,
    pub url: String,
}

#[derive(Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct PublicVideoData {
    pub id: String,
    pub title: String,
    pub channel_name: String,
    pub channel_id: String,
    pub view_count: u64,
    pub duration_seconds: u64,
    pub publish_date: String,
    pub category: String,
    pub is_family_safe: Option<bool>,
    pub is_live: bool,
    pub keywords: Vec<String>,
    pub description: String,
    pub hashtags: Vec<String>,
    pub monetization_signal: MonetizationSignal,
    pub thumbnails: Vec<ThumbOption>,
    pub rss_url: Option<String>,
}

#[derive(Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct PublicChannelData {
    pub channel_id: String,
    pub name: String,
    pub vanity_url: String,
    pub description: String,
    pub keywords: Vec<String>,
    pub avatar_url: String,
    pub subscriber_text: Option<String>,
    pub video_count_text: Option<String>,
    pub rss_url: String,
}

fn client() -> Result<Client, String> {
    Client::builder()
        .timeout(Duration::from_secs(12))
        .user_agent(BROWSER_UA)
        .build()
        .map_err(|e| format!("Network client error: {e}"))
}

fn extract_video_id(input: &str) -> Result<String, String> {
    let trimmed = input.trim();
    if trimmed.len() == 11 && trimmed.chars().all(|c| c.is_ascii_alphanumeric() || c == '_' || c == '-') {
        return Ok(trimmed.to_string());
    }
    for marker in ["v=", "youtu.be/", "/shorts/", "/embed/", "/live/"] {
        if let Some(pos) = trimmed.find(marker) {
            let id: String = trimmed[pos + marker.len()..].chars().take(11).collect();
            if id.len() == 11 && id.chars().all(|c| c.is_ascii_alphanumeric() || c == '_' || c == '-') {
                return Ok(id);
            }
        }
    }
    Err("Enter a valid YouTube video link or 11-character video ID.".to_string())
}

fn normalize_channel_url(input: &str) -> Result<String, String> {
    let s = input.trim();
    if s.starts_with('@') && s.len() > 1 {
        return Ok(format!("https://www.youtube.com/{s}"));
    }
    if s.starts_with("UC") && s.len() >= 20 {
        return Ok(format!("https://www.youtube.com/channel/{s}"));
    }
    if s.contains("youtube.com/") {
        let with_proto = if s.starts_with("http") { s.to_string() } else { format!("https://{s}") };
        return Ok(with_proto);
    }
    Err("Enter a valid YouTube @handle, UC... Channel ID, or channel URL.".to_string())
}

fn encode_query(input: &str) -> String {
    let mut out = String::new();
    for b in input.bytes() {
        if b.is_ascii_alphanumeric() || matches!(b, b'-' | b'_' | b'.' | b'~') {
            out.push(b as char);
        } else if b == b' ' {
            out.push('+');
        } else {
            out.push_str(&format!("%{b:02X}"));
        }
    }
    out
}

fn extract_balanced_json(html: &str, marker: &str) -> Option<Value> {
    let idx = html.find(marker)?;
    let start_rel = html[idx + marker.len()..].find('{')?;
    let start = idx + marker.len() + start_rel;
    let bytes = html.as_bytes();
    let end_limit = (start + 1_800_000).min(bytes.len());
    let mut depth = 0i32;
    let mut in_str = false;
    let mut esc = false;
    for i in start..end_limit {
        let b = bytes[i];
        if in_str {
            if esc { esc = false; }
            else if b == b'\\' { esc = true; }
            else if b == b'"' { in_str = false; }
            continue;
        }
        match b {
            b'"' => in_str = true,
            b'{' => depth += 1,
            b'}' => {
                depth -= 1;
                if depth == 0 {
                    return serde_json::from_str(&html[start..=i]).ok();
                }
            }
            _ => {}
        }
    }
    None
}

fn extract_hashtags(desc: &str) -> Vec<String> {
    let mut out = Vec::new();
    for tok in desc.split(|c: char| c.is_whitespace() || matches!(c, ',' | ';' | ')' | '(')) {
        if tok.starts_with('#') && tok.len() > 1 {
            let clean = tok.trim_end_matches(|c: char| matches!(c, '.' | '!' | '?' | ':'));
            if clean.len() > 1 && !out.contains(&clean.to_string()) {
                out.push(clean.to_string());
                if out.len() >= 20 { break; }
            }
        }
    }
    out
}

#[tauri::command]
pub async fn lookup_public_video(video_url: String) -> Result<PublicVideoData, String> {
    let vid = extract_video_id(&video_url)?;
    tauri::async_runtime::spawn_blocking(move || {
        let url = format!("https://www.youtube.com/watch?v={vid}&hl=en");
        let html = client()?
            .get(url)
            .header("Accept-Language", "en-US,en;q=0.9")
            .send()
            .map_err(|e| format!("Could not reach YouTube: {e}"))?
            .error_for_status()
            .map_err(|e| format!("YouTube returned an error: {e}"))?
            .text()
            .map_err(|e| e.to_string())?;
        let player = extract_balanced_json(&html, "ytInitialPlayerResponse = ")
            .ok_or_else(|| "Could not parse public video data.".to_string())?;
        let vd = player
            .get("videoDetails")
            .ok_or_else(|| "Public video details not found (video may be private or removed).".to_string())?;
        let mf = player.get("microformat").and_then(|m| m.get("playerMicroformatRenderer"));
        let desc = vd.get("shortDescription").and_then(Value::as_str).unwrap_or("").to_string();
        let channel_id = vd.get("channelId").and_then(Value::as_str).unwrap_or("").to_string();
        let keywords = vd
            .get("keywords")
            .and_then(Value::as_array)
            .map(|a| a.iter().filter_map(Value::as_str).map(|s| s.to_string()).collect())
            .unwrap_or_default();

        let mut evidence = Vec::new();
        if html.contains("\"adPlacements\"") { evidence.push("Found public adPlacements block".to_string()); }
        if html.contains("\"playerAds\"") { evidence.push("Found public playerAds marker".to_string()); }
        if html.contains("\"yt_ad\"") { evidence.push("Found yt_ad parameter in watch payload".to_string()); }
        let detected = !evidence.is_empty();
        if player.get("paidContentOverlay").is_some() {
            evidence.push("Creator marked video as containing paid promotion".to_string());
        }

        let confidence = if detected {
            "Likely (public ad signal found)".to_string()
        } else {
            "Unclear (no public ad slot returned)".to_string()
        };

        Ok(PublicVideoData {
            id: vid.clone(),
            title: vd.get("title").and_then(Value::as_str).unwrap_or("").to_string(),
            channel_name: vd.get("author").and_then(Value::as_str).unwrap_or("").to_string(),
            channel_id: channel_id.clone(),
            view_count: vd.get("viewCount").and_then(Value::as_str).and_then(|s| s.parse().ok()).unwrap_or(0),
            duration_seconds: vd.get("lengthSeconds").and_then(Value::as_str).and_then(|s| s.parse().ok()).unwrap_or(0),
            publish_date: mf.and_then(|m| m.get("publishDate").or_else(|| m.get("uploadDate"))).and_then(Value::as_str).unwrap_or("").to_string(),
            category: mf.and_then(|m| m.get("category")).and_then(Value::as_str).unwrap_or("").to_string(),
            is_family_safe: mf.and_then(|m| m.get("isFamilySafe")).and_then(Value::as_bool),
            is_live: vd.get("isLiveContent").and_then(Value::as_bool).unwrap_or(false),
            keywords,
            hashtags: extract_hashtags(&desc),
            description: desc,
            monetization_signal: MonetizationSignal { detected, confidence, evidence },
            thumbnails: vec![
                ThumbOption { label: "MaxRes (1280×720)".into(), url: format!("https://i.ytimg.com/vi/{vid}/maxresdefault.jpg") },
                ThumbOption { label: "SD (640×480)".into(), url: format!("https://i.ytimg.com/vi/{vid}/sddefault.jpg") },
                ThumbOption { label: "HQ (480×360)".into(), url: format!("https://i.ytimg.com/vi/{vid}/hqdefault.jpg") },
                ThumbOption { label: "MQ (320×180)".into(), url: format!("https://i.ytimg.com/vi/{vid}/mqdefault.jpg") },
            ],
            rss_url: if channel_id.is_empty() { None } else { Some(format!("https://www.youtube.com/feeds/videos.xml?channel_id={channel_id}")) },
        })
    })
    .await
    .map_err(|e| format!("Task interrupted: {e}"))?
}

#[derive(Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct MonetizationVideoRow {
    pub id: String,
    pub title: String,
    pub has_super_thanks: bool,
    pub has_ad_slots: bool,
}

#[derive(Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct MonetizationCheckReport {
    pub target_type: String,
    pub name: String,
    pub channel_name: String,
    pub channel_id: String,
    pub subscriber_text: Option<String>,
    pub verdict: String,
    pub strong_signals: Vec<String>,
    pub weak_signals: Vec<String>,
    pub videos_checked: Vec<MonetizationVideoRow>,
    pub honest_warning: String,
}

fn parse_modern_or_legacy_count(html: &str, kind: &str) -> Option<String> {
    let match_word = if kind == "subscriber" { "subscriber" } else { "video" };
    // 1. Current YouTube format: "accessibilityLabel":"11.7 thousand subscribers, 62 videos"
    let mut acc_rest = html;
    let acc_needle = "\"accessibilityLabel\":\"";
    while let Some(pos) = acc_rest.find(acc_needle) {
        let after = &acc_rest[pos + acc_needle.len()..];
        if let Some(end) = after.find('"') {
            let val = &after[..end];
            if val.len() <= 80 && val.to_lowercase().contains("subscriber") {
                let mut parts = val.split(',').map(|p| p.trim());
                let sub_part = parts.next();
                let vid_part = parts.next();
                if kind == "subscriber" {
                    if let Some(s) = sub_part {
                        if s.chars().next().map(|c| c.is_ascii_digit()).unwrap_or(false) {
                            return Some(s.to_string());
                        }
                    }
                } else if let Some(v) = vid_part {
                    if v.to_lowercase().contains("video")
                        && v.chars().next().map(|c| c.is_ascii_digit()).unwrap_or(false)
                    {
                        return Some(v.to_string());
                    }
                }
            }
        }
        acc_rest = &after[1..];
    }
    // 2. Fallback: {"content":"12.3K subscribers"}
    let mut rest = html;
    let needle = "\"content\":\"";
    while let Some(pos) = rest.find(needle) {
        let after = &rest[pos + needle.len()..];
        if let Some(end) = after.find('"') {
            let val = &after[..end];
            if val.len() <= 36
                && val.to_lowercase().contains(match_word)
                && val.chars().next().map(|c| c.is_ascii_digit()).unwrap_or(false)
            {
                return Some(val.to_string());
            }
        }
        rest = &after[1..];
    }
    // 3. Legacy format
    let legacy_marker = if kind == "subscriber" {
        "\"subscriberCountText\":{\"simpleText\":\""
    } else {
        "\"videosCountText\":{\"runs\":[{\"text\":\""
    };
    html.find(legacy_marker).and_then(|p| {
        let s = &html[p + legacy_marker.len()..];
        s.find('"').map(|e| s[..e].to_string())
    })
}

#[tauri::command]
pub async fn lookup_public_channel(channel_input: String) -> Result<PublicChannelData, String> {
    let url = normalize_channel_url(&channel_input)?;
    tauri::async_runtime::spawn_blocking(move || {
        let sep = if url.contains('?') { '&' } else { '?' };
        let html = client()?
            .get(format!("{url}{sep}hl=en"))
            .header("Accept-Language", "en-US,en;q=0.9")
            .send()
            .map_err(|e| format!("Could not reach YouTube channel page: {e}"))?
            .error_for_status()
            .map_err(|e| format!("Channel lookup failed: {e}"))?
            .text()
            .map_err(|e| e.to_string())?;
        let data = extract_balanced_json(&html, "ytInitialData = ")
            .ok_or_else(|| "Could not parse public channel data.".to_string())?;
        let meta = data.get("metadata").and_then(|m| m.get("channelMetadataRenderer"))
            .ok_or_else(|| "Public channel metadata not found.".to_string())?;
        let channel_id = meta.get("externalId").and_then(Value::as_str).unwrap_or("").to_string();
        if channel_id.is_empty() {
            return Err("Channel ID not found on page.".to_string());
        }
        let kw_raw = meta.get("keywords").and_then(Value::as_str).unwrap_or("");
        let mut keywords = Vec::new();
        let mut rest = kw_raw;
        while !rest.is_empty() {
            rest = rest.trim_start();
            if let Some(after_q) = rest.strip_prefix('"') {
                if let Some(end_q) = after_q.find('"') {
                    keywords.push(after_q[..end_q].to_string());
                    rest = &after_q[end_q + 1..];
                    continue;
                }
            }
            if let Some(sp) = rest.find(char::is_whitespace) {
                keywords.push(rest[..sp].to_string());
                rest = &rest[sp + 1..];
            } else {
                if !rest.is_empty() { keywords.push(rest.to_string()); }
                break;
            }
        }
        let avatar_url = meta
            .get("avatar")
            .and_then(|a| a.get("thumbnails"))
            .and_then(Value::as_array)
            .and_then(|arr| arr.last())
            .and_then(|t| t.get("url"))
            .and_then(Value::as_str)
            .unwrap_or("")
            .to_string();

    let sub_text = parse_modern_or_legacy_count(&html, "subscriber");
    let vid_text = parse_modern_or_legacy_count(&html, "video");

        Ok(PublicChannelData {
            rss_url: format!("https://www.youtube.com/feeds/videos.xml?channel_id={channel_id}"),
            channel_id,
            name: meta.get("title").and_then(Value::as_str).unwrap_or("").to_string(),
            vanity_url: meta.get("vanityChannelUrl").or_else(|| meta.get("channelUrl")).and_then(Value::as_str).unwrap_or("").to_string(),
            description: meta.get("description").and_then(Value::as_str).unwrap_or("").to_string(),
            keywords,
            avatar_url,
            subscriber_text: sub_text,
            video_count_text: vid_text,
        })
    })
    .await
    .map_err(|e| format!("Task interrupted: {e}"))?
}

#[tauri::command]
pub async fn fetch_search_suggestions(query: String) -> Result<Vec<String>, String> {
    let q = query.trim().to_string();
    if q.len() < 2 { return Ok(Vec::new()); }
    tauri::async_runtime::spawn_blocking(move || {
        let encoded = encode_query(&q);
        let url = format!("https://suggestqueries.google.com/complete/search?client=firefox&ds=yt&q={encoded}");
        let body = client()?.get(url).send().map_err(|e| format!("Could not reach YouTube suggestions: {e}"))?
            .error_for_status().map_err(|e| format!("Suggestion service returned an error: {e}"))?
            .text().map_err(|e| e.to_string())?;
        let parsed: Value = serde_json::from_str(&body).map_err(|_| "Unexpected suggestion format.".to_string())?;
        Ok(parsed.get(1).and_then(Value::as_array)
            .map(|arr| arr.iter().filter_map(Value::as_str).map(|s| s.to_string()).take(15).collect())
            .unwrap_or_default())
    })
    .await
    .map_err(|e| format!("Task interrupted: {e}"))?
}

#[tauri::command]
pub async fn fetch_dislike_estimate(video_url: String) -> Result<DislikeInfo, String> {
    let vid = extract_video_id(&video_url)?;
    tauri::async_runtime::spawn_blocking(move || {
        let url = format!("https://returnyoutubedislikeapi.com/votes?videoId={vid}");
        let body = client()?.get(url).send().map_err(|e| format!("Could not reach dislike estimator service: {e}"))?
            .error_for_status().map_err(|e| format!("Service returned an error ({e}). Try again in a moment."))?
            .text().map_err(|e| e.to_string())?;
        let val: Value = serde_json::from_str(&body).map_err(|_| "Invalid response from service.".to_string())?;
        Ok(DislikeInfo {
            id: vid,
            likes: val.get("likes").and_then(Value::as_u64).unwrap_or(0),
            dislikes: val.get("dislikes").and_then(Value::as_u64).unwrap_or(0),
            rating: val.get("rating").and_then(Value::as_f64).unwrap_or(0.0),
            view_count: val.get("viewCount").and_then(Value::as_u64).unwrap_or(0),
        })
    })
    .await
    .map_err(|e| format!("Task interrupted: {e}"))?
}

#[tauri::command]
pub async fn download_video_thumbnail(video_url: String, target_path: String) -> Result<String, String> {
    let vid = extract_video_id(&video_url)?;
    let dest = std::path::PathBuf::from(&target_path);
    if !dest.is_absolute() { return Err("Save path must be absolute.".to_string()); }
    tauri::async_runtime::spawn_blocking(move || {
        let c = client()?;
        for variant in ["maxresdefault.jpg", "sddefault.jpg", "hqdefault.jpg"] {
            let url = format!("https://i.ytimg.com/vi/{vid}/{variant}");
            if let Ok(resp) = c.get(&url).send() {
                if resp.status().is_success() {
                    if let Ok(bytes) = resp.bytes() {
                        if bytes.len() > 2500 {
                            std::fs::write(&dest, &bytes).map_err(|e| format!("Could not save image: {e}"))?;
                            return Ok(variant.to_string());
                        }
                    }
                }
            }
        }
        Err("No public cover image found for that video.".to_string())
    })
    .await
    .map_err(|e| format!("Task interrupted: {e}"))?
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn parses_video_ids_and_channel_inputs() {
        assert_eq!(extract_video_id("oFJPTsTPpXI").unwrap(), "oFJPTsTPpXI");
        assert_eq!(extract_video_id("https://www.youtube.com/shorts/oFJPTsTPpXI").unwrap(), "oFJPTsTPpXI");
        assert_eq!(normalize_channel_url("@YouTube").unwrap(), "https://www.youtube.com/@YouTube");
        assert!(extract_video_id("not-a-valid-url").is_err());
    }

    #[test]
    fn parses_current_youtube_accessibility_counts() {
        let html = r#"{"accessibilityLabel":"11.7 thousand subscribers, 62 videos"}"#;
        assert_eq!(parse_modern_or_legacy_count(html, "subscriber").as_deref(), Some("11.7 thousand subscribers"));
        assert_eq!(parse_modern_or_legacy_count(html, "video").as_deref(), Some("62 videos"));
    }
}

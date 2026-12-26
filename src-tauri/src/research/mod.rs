use std::time::Duration;
use reqwest::blocking::Client;
use serde::Serialize;
use serde_json::Value;

#[derive(Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct DislikeInfo {
    pub id: String,
    pub likes: u64,
    pub dislikes: u64,
    pub rating: f64,
    pub view_count: u64,
}

fn client() -> Result<Client, String> {
    Client::builder()
        .timeout(Duration::from_secs(12))
        .user_agent("ChannelDesk/0.1 (Desktop Creator Tool)")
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

/// Fetches public YouTube search autocomplete ideas (no login, no API key).
#[tauri::command]
pub async fn fetch_search_suggestions(query: String) -> Result<Vec<String>, String> {
    let q = query.trim().to_string();
    if q.len() < 2 {
        return Ok(Vec::new());
    }
    tauri::async_runtime::spawn_blocking(move || {
        let encoded = encode_query(&q);
        let url = format!("https://suggestqueries.google.com/complete/search?client=firefox&ds=yt&q={encoded}");
        let body = client()?
            .get(url)
            .send()
            .map_err(|e| format!("Could not reach YouTube suggestions: {e}"))?
            .error_for_status()
            .map_err(|e| format!("Suggestion service returned an error: {e}"))?
            .text()
            .map_err(|e| e.to_string())?;
        let parsed: Value = serde_json::from_str(&body).map_err(|_| "Unexpected suggestion format.".to_string())?;
        let items = parsed
            .get(1)
            .and_then(Value::as_array)
            .map(|arr| {
                arr.iter()
                    .filter_map(Value::as_str)
                    .map(|s| s.to_string())
                    .take(15)
                    .collect()
            })
            .unwrap_or_default();
        Ok(items)
    })
    .await
    .map_err(|e| format!("Task interrupted: {e}"))?
}

/// Fetches community-estimated likes/dislikes from Return YouTube Dislike API (free, no login).
#[tauri::command]
pub async fn fetch_dislike_estimate(video_url: String) -> Result<DislikeInfo, String> {
    let vid = extract_video_id(&video_url)?;
    tauri::async_runtime::spawn_blocking(move || {
        let url = format!("https://returnyoutubedislikeapi.com/votes?videoId={vid}");
        let body = client()?
            .get(url)
            .send()
            .map_err(|e| format!("Could not reach dislike estimator service: {e}"))?
            .error_for_status()
            .map_err(|e| format!("Service returned an error ({e}). Try again in a moment."))?
            .text()
            .map_err(|e| e.to_string())?;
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

/// Downloads a YouTube video's highest available public cover image to the user's chosen path.
#[tauri::command]
pub async fn download_video_thumbnail(video_url: String, target_path: String) -> Result<String, String> {
    let vid = extract_video_id(&video_url)?;
    let dest = std::path::PathBuf::from(&target_path);
    if !dest.is_absolute() {
        return Err("Save path must be absolute.".to_string());
    }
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
    fn parses_video_ids_from_urls() {
        assert_eq!(extract_video_id("oFJPTsTPpXI").unwrap(), "oFJPTsTPpXI");
        assert_eq!(extract_video_id("https://www.youtube.com/shorts/oFJPTsTPpXI").unwrap(), "oFJPTsTPpXI");
        assert_eq!(extract_video_id("https://youtu.be/oFJPTsTPpXI?t=12").unwrap(), "oFJPTsTPpXI");
        assert!(extract_video_id("not-a-valid-url").is_err());
    }
}

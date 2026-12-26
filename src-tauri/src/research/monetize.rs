use serde_json::Value;

use super::{
    client, extract_balanced_json, extract_video_id, normalize_channel_url,
    parse_modern_or_legacy_count, MonetizationCheckReport, MonetizationVideoRow,
};

fn has_membership_clue(html: &str) -> bool {
    html.contains("\"title\":\"Join\"")
        || html.contains("sponsorshipsOfferTeaserRenderer")
        || html.contains("channelMembership")
        || html.contains("/membership")
}

fn has_super_thanks_clue(html: &str) -> bool {
    let l = html.to_lowercase();
    l.contains("thanksbutton") || l.contains("superthanks") || l.contains("paiddigitalgoodsrenderer")
}

fn parse_rss_ids(xml: &str, limit: usize) -> Vec<String> {
    let mut ids = Vec::new();
    let tag = "<yt:videoId>";
    let mut rest = xml;
    while let Some(pos) = rest.find(tag) {
        let after = &rest[pos + tag.len()..];
        if let Some(end) = after.find("</yt:videoId>") {
            let id = after[..end].trim();
            if id.len() == 11 {
                ids.push(id.to_string());
                if ids.len() >= limit {
                    break;
                }
            }
            rest = &after[end..];
        } else {
            break;
        }
    }
    ids
}

fn parse_channel_html_video_ids(html: &str, limit: usize) -> Vec<String> {
    let mut ids = Vec::new();
    let tag = "\"videoId\":\"";
    let mut rest = html;
    while let Some(pos) = rest.find(tag) {
        let after = &rest[pos + tag.len()..];
        if after.len() >= 12 && after.as_bytes()[11] == b'"' {
            let id = &after[..11];
            if id.bytes().all(|b| b.is_ascii_alphanumeric() || b == b'_' || b == b'-')
                && !ids.iter().any(|x| x == id)
            {
                ids.push(id.to_string());
                if ids.len() >= limit {
                    break;
                }
            }
        }
        rest = &after[1..];
    }
    ids
}

fn parse_sub_approx(text: &Option<String>) -> Option<u64> {
    let s = text.as_ref()?;
    let mut parts = s.split_whitespace();
    let tok = parts.next()?.replace(',', "");
    let next_word = parts.next().unwrap_or("").to_lowercase();
    if next_word.starts_with("thousand") {
        return tok.parse::<f64>().ok().map(|n| (n * 1_000.0) as u64);
    }
    if next_word.starts_with("million") {
        return tok.parse::<f64>().ok().map(|n| (n * 1_000_000.0) as u64);
    }
    if next_word.starts_with("billion") {
        return tok.parse::<f64>().ok().map(|n| (n * 1_000_000_000.0) as u64);
    }
    let last = tok.chars().last()?;
    if last.is_ascii_alphabetic() {
        let num: f64 = tok[..tok.len() - 1].parse().ok()?;
        let mult = match last.to_ascii_uppercase() {
            'K' => 1_000.0,
            'M' => 1_000_000.0,
            'B' => 1_000_000_000.0,
            _ => return None,
        };
        Some((num * mult) as u64)
    } else {
        tok.parse::<u64>().ok()
    }
}

#[tauri::command]
pub async fn lookup_monetization_signal(target: String) -> Result<MonetizationCheckReport, String> {
    let trimmed = target.trim().to_string();
    if trimmed.is_empty() {
        return Err("Paste a YouTube video link, Short link, @handle, or channel link.".to_string());
    }
    if let Ok(vid) = extract_video_id(&trimmed) {
        return tauri::async_runtime::spawn_blocking(move || {
            let c = client()?;
            let html = c.get(format!("https://www.youtube.com/watch?v={vid}&hl=en"))
                .header("Accept-Language", "en-US,en;q=0.9").send()
                .map_err(|e| format!("Could not reach YouTube: {e}"))?
                .text().map_err(|e| e.to_string())?;
            let player = extract_balanced_json(&html, "ytInitialPlayerResponse = ")
                .ok_or_else(|| "Could not parse public video data.".to_string())?;
            let vd = player.get("videoDetails").ok_or_else(|| "Public video details not found.".to_string())?;
            let title = vd.get("title").and_then(Value::as_str).unwrap_or("").to_string();
            let ch_name = vd.get("author").and_then(Value::as_str).unwrap_or("").to_string();
            let ch_id = vd.get("channelId").and_then(Value::as_str).unwrap_or("").to_string();
            let has_st = has_super_thanks_clue(&html);
            let has_ads = html.contains("\"adPlacements\"") || html.contains("\"playerAds\"") || html.contains("\"yt_ad\"");

            let mut strong = Vec::new();
            let mut weak = Vec::new();
            let mut sub_text = None;
            if !ch_id.is_empty() {
                if let Ok(resp) = c.get(format!("https://www.youtube.com/channel/{ch_id}?hl=en")).send() {
                    if let Ok(ch_html) = resp.text() {
                        if has_membership_clue(&ch_html) {
                            strong.push("Channel Memberships (Join button) detected — requires YPP".to_string());
                        }
                        sub_text = parse_modern_or_legacy_count(&ch_html, "subscriber");
                    }
                }
            }
            if has_st { strong.push("Super Thanks / fan-funding marker found (requires YPP)".to_string()); }
            if has_ads { weak.push("Public ad slots present — weak clue only, because YouTube also runs ads on non-monetized & demonetized videos".to_string()); }
            let sub_approx = parse_sub_approx(&sub_text);
            let verdict = if !strong.is_empty() {
                "Likely Monetized (Strong YPP Proof)"
            } else if sub_approx.map(|n| n < 500).unwrap_or(false) {
                "Not Monetized (Below 500 Subscribers)"
            } else if has_ads {
                "Cannot Confirm — Ads Seen Only"
            } else {
                "Cannot Confirm — No Public YPP Features"
            }.to_string();

            Ok(MonetizationCheckReport {
                target_type: "video".into(),
                name: title.clone(),
                channel_name: ch_name,
                channel_id: ch_id,
                subscriber_text: sub_text,
                verdict,
                strong_signals: strong,
                weak_signals: weak,
                videos_checked: vec![MonetizationVideoRow { id: vid, title, has_super_thanks: has_st, has_ad_slots: has_ads }],
                honest_warning: "YouTube can run ads on non-monetized and demonetized videos under its Right to Monetize policy. Only YouTube Studio shows official monetization status.".into(),
            })
        }).await.map_err(|e| format!("Task interrupted: {e}"))?;
    }

    let url = normalize_channel_url(&trimmed)?;
    tauri::async_runtime::spawn_blocking(move || {
        let c = client()?;
        let sep = if url.contains('?') { '&' } else { '?' };
        let ch_html = c.get(format!("{url}{sep}hl=en"))
            .header("Accept-Language", "en-US,en;q=0.9").send()
            .map_err(|e| format!("Could not reach YouTube channel page: {e}"))?
            .text().map_err(|e| e.to_string())?;
        let data = extract_balanced_json(&ch_html, "ytInitialData = ")
            .ok_or_else(|| "Could not parse public channel data.".to_string())?;
        let meta = data.get("metadata").and_then(|m| m.get("channelMetadataRenderer"))
            .ok_or_else(|| "Public channel metadata not found.".to_string())?;
        let ch_id = meta.get("externalId").and_then(Value::as_str).unwrap_or("").to_string();
        let ch_name = meta.get("title").and_then(Value::as_str).unwrap_or("").to_string();
        let sub_text = parse_modern_or_legacy_count(&ch_html, "subscriber");
        let mut strong = Vec::new();
        let mut weak = Vec::new();
        if has_membership_clue(&ch_html) {
            strong.push("Channel Memberships (Join button) detected — requires YPP".to_string());
        }
        let mut rows = Vec::new();
        let mut recent_ids = Vec::new();
        if !ch_id.is_empty() {
            if let Ok(rss_resp) = c.get(format!("https://www.youtube.com/feeds/videos.xml?channel_id={ch_id}")).send() {
                if let Ok(xml) = rss_resp.text() {
                    recent_ids = parse_rss_ids(&xml, 3);
                }
            }
        }
        if recent_ids.is_empty() {
            recent_ids = parse_channel_html_video_ids(&ch_html, 3);
        }
        for rv in recent_ids {
            if let Ok(vr) = c.get(format!("https://www.youtube.com/watch?v={rv}&hl=en")).send() {
                if let Ok(vh) = vr.text() {
                    let v_title = extract_balanced_json(&vh, "ytInitialPlayerResponse = ")
                        .and_then(|p| p.get("videoDetails").and_then(|v| v.get("title")).and_then(Value::as_str).map(|s| s.to_string()))
                        .unwrap_or_else(|| rv.clone());
                    let st = has_super_thanks_clue(&vh);
                    let ads = vh.contains("\"adPlacements\"") || vh.contains("\"playerAds\"") || vh.contains("\"yt_ad\"");
                    if st && !strong.iter().any(|s| s.contains("Super Thanks")) {
                        strong.push("Super Thanks / fan-funding detected on recent video (requires YPP)".to_string());
                    }
                    if ads && weak.is_empty() {
                        weak.push("Public ad slots detected on recent video(s) — weak clue only, because YouTube also runs ads on non-monetized & demonetized channels".to_string());
                    }
                    rows.push(MonetizationVideoRow { id: rv, title: v_title, has_super_thanks: st, has_ad_slots: ads });
                }
            }
        }
        let sub_approx = parse_sub_approx(&sub_text);
        let verdict = if !strong.is_empty() {
            "Likely Monetized (Strong YPP Proof)"
        } else if sub_approx.map(|n| n < 500).unwrap_or(false) {
            "Not Monetized (Below 500 Subscribers)"
        } else if rows.is_empty() {
            "Could Not Load Recent Videos"
        } else if !weak.is_empty() {
            "Cannot Confirm — Ads Seen Only"
        } else {
            "Cannot Confirm — Eligible Size, No Public YPP Features"
        }.to_string();

        Ok(MonetizationCheckReport {
            target_type: "channel".into(),
            name: ch_name.clone(),
            channel_name: ch_name,
            channel_id: ch_id,
            subscriber_text: sub_text,
            verdict,
            strong_signals: strong,
            weak_signals: weak,
            videos_checked: rows,
            honest_warning: "YouTube can run ads on non-monetized and demonetized channels and keep 100% of the revenue. Only Memberships/Super Thanks are strong public YPP clues — and only YouTube Studio shows official monetization status.".into(),
        })
    }).await.map_err(|e| format!("Task interrupted: {e}"))?
}

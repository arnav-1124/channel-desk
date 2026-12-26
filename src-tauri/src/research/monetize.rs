use serde_json::Value;

use super::{
    client, extract_balanced_json, extract_video_id, normalize_channel_url,
    parse_modern_or_legacy_count, MonetizationCheckReport, MonetizationVideoRow,
};

fn has_real_join_clue(data: Option<&Value>) -> bool {
    let Some(val) = data else { return false };
    let s = val.to_string();
    // Search parsed ytInitialData only — raw HTML always includes tracker strings like "sponsorshipsoffer".
    s.contains("\"sponsorButton\"")
        || s.contains("\"sponsorshipsOfferTeaserRenderer\"")
        || s.contains("Join this channel")
}

fn has_real_thanks_clue(data: Option<&Value>) -> bool {
    let Some(val) = data else { return false };
    let s = val.to_string();
    s.contains("\"MONEY_HEART\"")
        || s.contains("\"SUPER_THANKS\"")
        || s.contains("\"label\":\"Thanks\"")
        || s.contains("\"text\":\"Thanks\"")
}

fn has_active_yt_ad_signals(player: Option<&Value>) -> (bool, usize) {
    let Some(p) = player else { return (false, 0) };
    let yt_ad_one = p
        .get("responseContext")
        .and_then(|r| r.get("serviceTrackingParams"))
        .and_then(Value::as_array)
        .map(|arr| {
            arr.iter().any(|entry| {
                entry
                    .get("params")
                    .and_then(Value::as_array)
                    .map(|ps| {
                        ps.iter().any(|param| {
                            param.get("key").and_then(Value::as_str) == Some("yt_ad")
                                && param.get("value").and_then(Value::as_str) == Some("1")
                        })
                    })
                    .unwrap_or(false)
            })
        })
        .unwrap_or(false);
    let placements = p
        .get("adPlacements")
        .and_then(Value::as_array)
        .map(|a| a.len())
        .unwrap_or(0);
    let slots = p
        .get("adSlots")
        .and_then(Value::as_array)
        .map(|a| a.len())
        .unwrap_or(0);
    (yt_ad_one || placements > 0 || slots > 0, placements + slots)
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
    // Prefer long-form grid videoRenderer IDs first (Shorts don't expose yt_ad=1 reliably)
    for tag in ["\"videoRenderer\":{\"videoId\":\"", "\"videoId\":\""] {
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
                        return ids;
                    }
                }
            }
            rest = &after[1..];
        }
        if !ids.is_empty() {
            break;
        }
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

const HONEST_WARNING: &str = "Note: Under YouTube’s Right to Monetize policy, YouTube can occasionally run ads on non-monetized or demonetized videos. Only YouTube Studio shows official Partner status.";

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
            let player = extract_balanced_json(&html, "ytInitialPlayerResponse = ");
            let watch_data = extract_balanced_json(&html, "ytInitialData = ");
            let vd = player.as_ref().and_then(|p| p.get("videoDetails"))
                .ok_or_else(|| "Public video details not found.".to_string())?;
            let title = vd.get("title").and_then(Value::as_str).unwrap_or("").to_string();
            let ch_name = vd.get("author").and_then(Value::as_str).unwrap_or("").to_string();
            let ch_id = vd.get("channelId").and_then(Value::as_str).unwrap_or("").to_string();
            let has_st = has_real_thanks_clue(watch_data.as_ref());
            let has_v_join = has_real_join_clue(watch_data.as_ref());
            let (has_ads, placements) = has_active_yt_ad_signals(player.as_ref());

            let mut strong = Vec::new();
            let mut weak = Vec::new();
            let mut sub_text = None;
            if !ch_id.is_empty() {
                if let Ok(resp) = c.get(format!("https://www.youtube.com/channel/{ch_id}?hl=en")).send() {
                    if let Ok(ch_html) = resp.text() {
                        let ch_data = extract_balanced_json(&ch_html, "ytInitialData = ");
                        if has_real_join_clue(ch_data.as_ref()) {
                            strong.push("Channel Memberships (Join button) detected — requires active YPP".to_string());
                        }
                        sub_text = parse_modern_or_legacy_count(&ch_html, "subscriber");
                    }
                }
            }
            if has_v_join && !strong.iter().any(|s| s.contains("Memberships")) {
                strong.push("Channel Memberships (Join button) detected — requires active YPP".to_string());
            }
            if has_st { strong.push("Super Thanks button detected — requires active YPP".to_string()); }
            if has_ads {
                weak.push(format!("Active ad markers (yt_ad=1 / {placements} ad placement(s)) found in player response"));
            }
            let sub_approx = parse_sub_approx(&sub_text);
            let verdict = if !strong.is_empty() {
                "Monetized (Confirmed YPP Features)"
            } else if sub_approx.map(|n| n < 500).unwrap_or(false) {
                "Not Monetized (Below 500 Subscribers)"
            } else if has_ads {
                "Likely Monetized (Active Ad Signals)"
            } else {
                "Likely Not Monetized (No Ad Signals)"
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
                videos_checked: vec![MonetizationVideoRow { id: vid, title, has_super_thanks: has_st || has_v_join, has_ad_slots: has_ads }],
                honest_warning: HONEST_WARNING.into(),
            })
        }).await.map_err(|e| format!("Task interrupted: {e}"))?;
    }

    let url = normalize_channel_url(&trimmed)?;
    tauri::async_runtime::spawn_blocking(move || {
        let c = client()?;
        let sep = if url.contains('?') { '&' } else { '?' };
        let ch_html = c.get(format!("{url}{sep}hl=en"))
            .header("Accept-Language", "en-US,en;q=0.9")
            .header("Cookie", "SOCS=CAI")
            .send()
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
        if has_real_join_clue(Some(&data)) {
            strong.push("Channel Memberships (Join button) detected on channel page — requires active YPP".to_string());
        }
        let mut recent_ids = Vec::new();
        let videos_url = format!("{}/videos?hl=en", url.trim_end_matches('/'));
        if let Ok(vresp) = c.get(&videos_url).header("Accept-Language", "en-US,en;q=0.9").header("Cookie", "SOCS=CAI").send() {
            if let Ok(vhtml) = vresp.text() {
                recent_ids = parse_channel_html_video_ids(&vhtml, 3);
            }
        }
        if recent_ids.is_empty() {
            recent_ids = parse_channel_html_video_ids(&ch_html, 3);
        }
        if recent_ids.is_empty() && !ch_id.is_empty() {
            if let Ok(rss_resp) = c.get(format!("https://www.youtube.com/feeds/videos.xml?channel_id={ch_id}")).send() {
                if let Ok(xml) = rss_resp.text() {
                    recent_ids = parse_rss_ids(&xml, 3);
                }
            }
        }
        let mut rows = Vec::new();
        let mut ad_count = 0usize;
        for rv in recent_ids {
            if let Ok(vr) = c.get(format!("https://www.youtube.com/watch?v={rv}&hl=en")).header("Accept-Language", "en-US,en;q=0.9").header("Cookie", "SOCS=CAI").send() {
                if let Ok(vh) = vr.text() {
                    let pr = extract_balanced_json(&vh, "ytInitialPlayerResponse = ");
                    let wd = extract_balanced_json(&vh, "ytInitialData = ");
                    let Some(vd) = pr.as_ref().and_then(|p| p.get("videoDetails")) else { continue; };
                    let v_title = vd.get("title").and_then(Value::as_str).unwrap_or(&rv).to_string();
                    let st = has_real_thanks_clue(wd.as_ref());
                    let jn = has_real_join_clue(wd.as_ref());
                    let (ads, _) = has_active_yt_ad_signals(pr.as_ref());
                    if ads { ad_count += 1; }
                    if jn && !strong.iter().any(|s| s.contains("Memberships")) {
                        strong.push("Channel Memberships (Join button) detected on recent video — requires active YPP".to_string());
                    }
                    if st && !strong.iter().any(|s| s.contains("Super Thanks")) {
                        strong.push("Super Thanks button detected on recent video — requires active YPP".to_string());
                    }
                    rows.push(MonetizationVideoRow { id: rv, title: v_title, has_super_thanks: st || jn, has_ad_slots: ads });
                }
            }
        }
        if ad_count > 0 {
            weak.push(format!("Active ad markers (yt_ad=1 / adPlacements) found on {ad_count}/{} recent video(s)", rows.len()));
        }
        let sub_approx = parse_sub_approx(&sub_text);
        let verdict = if !strong.is_empty() {
            "Monetized (Confirmed YPP Features)"
        } else if sub_approx.map(|n| n < 500).unwrap_or(false) {
            "Not Monetized (Below 500 Subscribers)"
        } else if rows.is_empty() {
            "Could Not Load Recent Videos"
        } else if ad_count > 0 {
            "Likely Monetized (Active Ad Signals)"
        } else {
            "Likely Not Monetized (No Ad Signals)"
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
            honest_warning: HONEST_WARNING.into(),
        })
    }).await.map_err(|e| format!("Task interrupted: {e}"))?
}

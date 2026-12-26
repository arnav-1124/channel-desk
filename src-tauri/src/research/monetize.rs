use serde_json::Value;

use super::{
    client, extract_balanced_json, extract_video_id, normalize_channel_url,
    parse_modern_or_legacy_count, MonetizationCheckReport, MonetizationVideoRow,
};

fn has_real_join_clue(data: Option<&Value>) -> bool {
    let Some(val) = data else { return false };
    let s = val.to_string();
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
    let placements = p.get("adPlacements").and_then(Value::as_array).map(|a| a.len()).unwrap_or(0);
    let slots = p.get("adSlots").and_then(Value::as_array).map(|a| a.len()).unwrap_or(0);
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
                if ids.len() >= limit { break; }
            }
            rest = &after[end..];
        } else { break; }
    }
    ids
}

fn parse_channel_html_ids(html: &str, limit: usize, prefer_video_renderer: bool) -> Vec<String> {
    let mut ids = Vec::new();
    let tags: &[&str] = if prefer_video_renderer {
        &["\"videoRenderer\":{\"videoId\":\"", "\"videoId\":\""]
    } else {
        &["\"videoId\":\""]
    };
    for tag in tags {
        let mut rest = html;
        while let Some(pos) = rest.find(tag) {
            let after = &rest[pos + tag.len()..];
            if after.len() >= 12 && after.as_bytes()[11] == b'"' {
                let id = &after[..11];
                if id.bytes().all(|b| b.is_ascii_alphanumeric() || b == b'_' || b == b'-')
                    && !ids.iter().any(|x| x == id)
                {
                    ids.push(id.to_string());
                    if ids.len() >= limit { return ids; }
                }
            }
            rest = &after[1..];
        }
        if !ids.is_empty() { break; }
    }
    ids
}

fn parse_sub_approx(text: &Option<String>) -> Option<u64> {
    let s = text.as_ref()?;
    let mut parts = s.split_whitespace();
    let tok = parts.next()?.replace(',', "");
    let next_word = parts.next().unwrap_or("").to_lowercase();
    if next_word.starts_with("thousand") { return tok.parse::<f64>().ok().map(|n| (n * 1_000.0) as u64); }
    if next_word.starts_with("million") { return tok.parse::<f64>().ok().map(|n| (n * 1_000_000.0) as u64); }
    if next_word.starts_with("billion") { return tok.parse::<f64>().ok().map(|n| (n * 1_000_000_000.0) as u64); }
    let last = tok.chars().last()?;
    if last.is_ascii_alphabetic() {
        let num: f64 = tok[..tok.len() - 1].parse().ok()?;
        let mult = match last.to_ascii_uppercase() {
            'K' => 1_000.0, 'M' => 1_000_000.0, 'B' => 1_000_000_000.0, _ => return None,
        };
        Some((num * mult) as u64)
    } else {
        tok.parse::<u64>().ok()
    }
}

const HONEST_WARNING: &str = "Note: Under YouTube’s Right to Monetize policy, YouTube can occasionally run ads on non-monetized or demonetized videos. Only YouTube Studio shows official Partner status.";

fn fetch_one_video(id: &str, kind: &str) -> Option<(MonetizationVideoRow, bool, bool)> {
    let c = client().ok()?;
    let vh = c.get(format!("https://www.youtube.com/watch?v={id}&hl=en"))
        .header("Accept-Language", "en-US,en;q=0.9")
        .header("Cookie", "SOCS=CAI")
        .send().ok()?.text().ok()?;
    let pr = extract_balanced_json(&vh, "ytInitialPlayerResponse = ");
    let wd = extract_balanced_json(&vh, "ytInitialData = ");
    let vd = pr.as_ref()?.get("videoDetails")?;
    let title = vd.get("title").and_then(Value::as_str).unwrap_or(id).to_string();
    let has_st = has_real_thanks_clue(wd.as_ref());
    let has_jn = has_real_join_clue(wd.as_ref());
    let (has_ads, _) = has_active_yt_ad_signals(pr.as_ref());
    Some((
        MonetizationVideoRow { id: id.to_string(), title, kind: kind.to_string(), has_super_thanks: has_st || has_jn, has_ad_slots: has_ads },
        has_jn,
        has_st,
    ))
}

#[tauri::command]
pub async fn lookup_monetization_signal(target: String) -> Result<MonetizationCheckReport, String> {
    let trimmed = target.trim().to_string();
    if trimmed.is_empty() {
        return Err("Paste a YouTube video link, Short link, @handle, or channel link.".to_string());
    }
    if let Ok(vid) = extract_video_id(&trimmed) {
        return tauri::async_runtime::spawn_blocking(move || {
            let (row, has_v_join, has_st) = fetch_one_video(&vid, "video")
                .ok_or_else(|| "Public video details not found.".to_string())?;
            let c = client()?;
            let mut ch_name = String::new();
            let mut ch_id = String::new();
            let mut sub_text = None;
            let mut strong = Vec::new();
            let mut weak = Vec::new();
            if let Ok(r) = c.get(format!("https://www.youtube.com/watch?v={vid}&hl=en")).header("Cookie", "SOCS=CAI").send() {
                if let Ok(html) = r.text() {
                    if let Some(vd) = extract_balanced_json(&html, "ytInitialPlayerResponse = ").and_then(|p| p.get("videoDetails").cloned()) {
                        ch_name = vd.get("author").and_then(Value::as_str).unwrap_or("").to_string();
                        ch_id = vd.get("channelId").and_then(Value::as_str).unwrap_or("").to_string();
                    }
                }
            }
            if !ch_id.is_empty() {
                if let Ok(resp) = c.get(format!("https://www.youtube.com/channel/{ch_id}?hl=en")).header("Cookie", "SOCS=CAI").send() {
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
            if row.has_ad_slots { weak.push("Active ad markers (yt_ad=1 / adPlacements) found in player response".to_string()); }
            let sub_approx = parse_sub_approx(&sub_text);
            let verdict = if !strong.is_empty() {
                "Monetized (Confirmed YPP Features)"
            } else if sub_approx.map(|n| n < 500).unwrap_or(false) {
                "Not Monetized (Below 500 Subscribers)"
            } else if row.has_ad_slots {
                "Likely Monetized (Active Ad Signals)"
            } else {
                "Likely Not Monetized (No Ad Signals)"
            }.to_string();

            Ok(MonetizationCheckReport {
                target_type: "video".into(), name: row.title.clone(), channel_name: ch_name, channel_id: ch_id,
                subscriber_text: sub_text, verdict, strong_signals: strong, weak_signals: weak,
                videos_checked: vec![row], honest_warning: HONEST_WARNING.into(),
            })
        }).await.map_err(|e| format!("Task interrupted: {e}"))?;
    }

    let url = normalize_channel_url(&trimmed)?;
    tauri::async_runtime::spawn_blocking(move || {
        let c = client()?;
        let base = url.trim_end_matches('/');
        let sep = if base.contains('?') { '&' } else { '?' };
        let ch_html = c.get(format!("{base}{sep}hl=en"))
            .header("Accept-Language", "en-US,en;q=0.9").header("Cookie", "SOCS=CAI").send()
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

        let (mut long_ids, short_ids) = std::thread::scope(|s| {
            let v_handle = s.spawn(|| {
                client().ok()
                    .and_then(|cl| cl.get(format!("{base}/videos?hl=en")).header("Accept-Language", "en-US,en;q=0.9").header("Cookie", "SOCS=CAI").send().ok())
                    .and_then(|r| r.text().ok())
                    .map(|h| parse_channel_html_ids(&h, 5, true))
                    .unwrap_or_default()
            });
            let s_handle = s.spawn(|| {
                client().ok()
                    .and_then(|cl| cl.get(format!("{base}/shorts?hl=en")).header("Accept-Language", "en-US,en;q=0.9").header("Cookie", "SOCS=CAI").send().ok())
                    .and_then(|r| r.text().ok())
                    .map(|h| parse_channel_html_ids(&h, 3, false))
                    .unwrap_or_default()
            });
            (v_handle.join().unwrap_or_default(), s_handle.join().unwrap_or_default())
        });
        if long_ids.is_empty() && short_ids.is_empty() {
            long_ids = parse_channel_html_ids(&ch_html, 5, false);
        }
        if long_ids.is_empty() && short_ids.is_empty() && !ch_id.is_empty() {
            if let Ok(rss_resp) = c.get(format!("https://www.youtube.com/feeds/videos.xml?channel_id={ch_id}")).send() {
                if let Ok(xml) = rss_resp.text() { long_ids = parse_rss_ids(&xml, 5); }
            }
        }
        let had_long_form = !long_ids.is_empty();
        let mut targets: Vec<(String, &str)> = long_ids.into_iter().map(|id| (id, "video")).collect();
        for sid in short_ids {
            if !targets.iter().any(|(x, _)| x == &sid) { targets.push((sid, "short")); }
        }

        let results: Vec<Option<(MonetizationVideoRow, bool, bool)>> = std::thread::scope(|s| {
            let handles: Vec<_> = targets.iter().map(|(id, kind)| s.spawn(move || fetch_one_video(id, kind))).collect();
            handles.into_iter().map(|h| h.join().ok().flatten()).collect()
        });

        let mut rows = Vec::new();
        let mut long_readable = 0usize;
        let mut long_ad_count = 0usize;
        let mut total_ad_count = 0usize;
        for item in results.into_iter().flatten() {
            let (row, jn, st) = item;
            if row.kind == "video" {
                long_readable += 1;
                if row.has_ad_slots { long_ad_count += 1; }
            }
            if row.has_ad_slots { total_ad_count += 1; }
            if jn && !strong.iter().any(|s| s.contains("Memberships")) {
                strong.push(format!("Channel Memberships (Join button) detected on recent {} — requires active YPP", row.kind));
            }
            if st && !strong.iter().any(|s| s.contains("Super Thanks")) {
                strong.push(format!("Super Thanks button detected on recent {} — requires active YPP", row.kind));
            }
            rows.push(row);
        }
        let readable = rows.len();
        if total_ad_count > 0 {
            weak.push(format!("Active ad markers (yt_ad=1 / adPlacements) found on {total_ad_count}/{readable} checked item(s) ({long_ad_count}/{long_readable} long-form)"));
        }
        let sub_approx = parse_sub_approx(&sub_text);
        let verdict = if !strong.is_empty() {
            "Monetized (Confirmed YPP Features)"
        } else if sub_approx.map(|n| n < 500).unwrap_or(false) {
            "Not Monetized (Below 500 Subscribers)"
        } else if readable == 0 || (had_long_form && long_readable == 0 && total_ad_count == 0) {
            "Could Not Read Video Data"
        } else if total_ad_count >= 2 || (long_readable > 0 && long_ad_count * 2 >= long_readable) {
            "Likely Monetized (Active Ad Signals)"
        } else if total_ad_count == 1 {
            "Mixed Signals (1 Item Has Ads)"
        } else if !had_long_form && long_readable == 0 {
            "Unclear (Shorts-Only Channel)"
        } else {
            "Likely Not Monetized (No Ad Signals)"
        }.to_string();

        let warning = if !had_long_form && long_readable == 0 && total_ad_count == 0 && readable > 0 {
            "Shorts rarely expose public yt_ad=1 or adPlacements markers, so a Shorts-only channel without Join/Super Thanks cannot be ruled out publicly."
        } else {
            HONEST_WARNING
        };
        Ok(MonetizationCheckReport {
            target_type: "channel".into(), name: ch_name.clone(), channel_name: ch_name, channel_id: ch_id,
            subscriber_text: sub_text, verdict, strong_signals: strong, weak_signals: weak,
            videos_checked: rows, honest_warning: warning.into(),
        })
    }).await.map_err(|e| format!("Task interrupted: {e}"))?
}

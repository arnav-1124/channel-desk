use serde::Serialize;
use std::path::PathBuf;
use std::process::Command;

#[cfg(target_os = "windows")]
use std::os::windows::process::CommandExt;

#[cfg(target_os = "windows")]
const CREATE_NO_WINDOW: u32 = 0x0800_0000;

fn new_cmd(program: &str) -> Command {
    let mut cmd = Command::new(program);
    #[cfg(target_os = "windows")]
    cmd.creation_flags(CREATE_NO_WINDOW);
    cmd
}

#[derive(Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ToolBinaryStatus {
    pub installed: bool,
    pub version: Option<String>,
    pub path: Option<String>,
}

#[derive(Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct MediaToolsStatus {
    pub ffmpeg: ToolBinaryStatus,
    pub ytdlp: ToolBinaryStatus,
}

fn probe_binary(program: &str, version_flag: &str) -> ToolBinaryStatus {
    let version = new_cmd(program)
        .arg(version_flag)
        .output()
        .ok()
        .filter(|o| o.status.success())
        .and_then(|o| {
            String::from_utf8_lossy(&o.stdout)
                .lines()
                .next()
                .map(|s| s.trim().chars().take(80).collect::<String>())
        });
    if version.is_none() {
        return ToolBinaryStatus { installed: false, version: None, path: None };
    }
    let path_cmd = if cfg!(target_os = "windows") { "where" } else { "which" };
    let path = new_cmd(path_cmd)
        .arg(program)
        .output()
        .ok()
        .filter(|o| o.status.success())
        .and_then(|o| String::from_utf8_lossy(&o.stdout).lines().next().map(|s| s.trim().to_string()));
    ToolBinaryStatus { installed: true, version, path }
}

fn require_abs_file(p: &str, label: &str) -> Result<PathBuf, String> {
    let pb = PathBuf::from(p.trim());
    if !pb.is_absolute() {
        return Err(format!("{label} must be an absolute path."));
    }
    if !pb.is_file() {
        return Err(format!("{label} does not exist."));
    }
    Ok(pb)
}

fn require_abs_target(p: &str, label: &str) -> Result<PathBuf, String> {
    let pb = PathBuf::from(p.trim());
    if !pb.is_absolute() {
        return Err(format!("{label} must be an absolute path."));
    }
    if let Some(parent) = pb.parent() {
        if !parent.exists() {
            return Err(format!("Destination folder does not exist: {}", parent.display()));
        }
    }
    Ok(pb)
}

pub fn format_timestamp(sec: f64) -> String {
    let s = sec.max(0.0);
    let hours = (s / 3600.0).floor() as u64;
    let mins = ((s % 3600.0) / 60.0).floor() as u64;
    let rem = s % 60.0;
    format!("{hours:02}:{mins:02}:{rem:06.3}")
}

fn run_checked(mut cmd: Command, name: &str) -> Result<(), String> {
    let out = cmd.output().map_err(|e| format!("Could not start {name}. Is it installed? ({e})"))?;
    if !out.status.success() {
        let stderr = String::from_utf8_lossy(&out.stderr);
        let tail = stderr.lines().rev().find(|l| !l.trim().is_empty()).unwrap_or("Unknown error");
        return Err(format!("{name} failed: {}", tail.chars().take(220).collect::<String>()));
    }
    Ok(())
}

#[tauri::command]
pub async fn check_media_tools() -> Result<MediaToolsStatus, String> {
    tauri::async_runtime::spawn_blocking(|| MediaToolsStatus {
        ffmpeg: probe_binary("ffmpeg", "-version"),
        ytdlp: probe_binary("yt-dlp", "--version"),
    })
    .await
    .map_err(|e| format!("Task interrupted: {e}"))
}

#[tauri::command]
pub async fn extract_video_frame(
    input_path: String,
    timestamp_sec: f64,
    output_path: String,
) -> Result<String, String> {
    let src = require_abs_file(&input_path, "Input video")?;
    let dst = require_abs_target(&output_path, "Output image")?;
    let ts = format_timestamp(timestamp_sec);
    tauri::async_runtime::spawn_blocking(move || {
        let mut cmd = new_cmd("ffmpeg");
        cmd.args(["-y", "-ss", &ts, "-i"])
            .arg(&src)
            .args(["-frames:v", "1", "-q:v", "2"])
            .arg(&dst);
        run_checked(cmd, "ffmpeg")?;
        Ok(dst.to_string_lossy().to_string())
    })
    .await
    .map_err(|e| format!("Task interrupted: {e}"))?
}

#[tauri::command]
pub async fn convert_video_to_audio(
    input_path: String,
    format: String,
    output_path: String,
) -> Result<String, String> {
    let src = require_abs_file(&input_path, "Input video")?;
    let dst = require_abs_target(&output_path, "Output audio")?;
    let fmt = format.trim().to_lowercase();
    if fmt != "mp3" && fmt != "wav" {
        return Err("Format must be mp3 or wav.".to_string());
    }
    tauri::async_runtime::spawn_blocking(move || {
        let mut cmd = new_cmd("ffmpeg");
        cmd.args(["-y", "-i"]).arg(&src).arg("-vn");
        if fmt == "mp3" {
            cmd.args(["-codec:a", "libmp3lame", "-qscale:a", "2"]);
        } else {
            cmd.args(["-codec:a", "pcm_s16le"]);
        }
        cmd.arg(&dst);
        run_checked(cmd, "ffmpeg")?;
        Ok(dst.to_string_lossy().to_string())
    })
    .await
    .map_err(|e| format!("Task interrupted: {e}"))?
}

#[tauri::command]
pub async fn convert_video_to_gif(
    input_path: String,
    start_sec: f64,
    duration_sec: f64,
    width: u32,
    output_path: String,
) -> Result<String, String> {
    let src = require_abs_file(&input_path, "Input video")?;
    let dst = require_abs_target(&output_path, "Output GIF")?;
    let ts = format_timestamp(start_sec);
    let dur = format!("{:.2}", duration_sec.clamp(0.5, 20.0));
    let safe_w = width.clamp(240, 1280);
    let vf = format!("fps=12,scale={safe_w}:-1:flags=lanczos,split[s0][s1];[s0]palettegen[p];[s1][p]paletteuse");
    tauri::async_runtime::spawn_blocking(move || {
        let mut cmd = new_cmd("ffmpeg");
        cmd.args(["-y", "-ss", &ts, "-t", &dur, "-i"]).arg(&src).args(["-vf", &vf]).arg(&dst);
        run_checked(cmd, "ffmpeg")?;
        Ok(dst.to_string_lossy().to_string())
    })
    .await
    .map_err(|e| format!("Task interrupted: {e}"))?
}

#[tauri::command]
pub async fn clip_video(
    input_path: String,
    start_sec: f64,
    duration_sec: f64,
    output_path: String,
) -> Result<String, String> {
    let src = require_abs_file(&input_path, "Input video")?;
    let dst = require_abs_target(&output_path, "Output clip")?;
    let ts = format_timestamp(start_sec);
    let dur = format!("{:.2}", duration_sec.clamp(0.5, 36000.0));
    tauri::async_runtime::spawn_blocking(move || {
        let mut cmd = new_cmd("ffmpeg");
        cmd.args(["-y", "-ss", &ts, "-t", &dur, "-i"])
            .arg(&src)
            .args(["-c", "copy", "-avoid_negative_ts", "make_zero"])
            .arg(&dst);
        run_checked(cmd, "ffmpeg")?;
        Ok(dst.to_string_lossy().to_string())
    })
    .await
    .map_err(|e| format!("Task interrupted: {e}"))?
}

#[tauri::command]
pub async fn download_subtitles(
    video_url: String,
    lang: String,
    output_dir: String,
) -> Result<String, String> {
    let url = video_url.trim().to_string();
    if !url.starts_with("https://") && !url.starts_with("http://") {
        return Err("Enter a full YouTube video URL (starting with https://).".to_string());
    }
    let dir = PathBuf::from(output_dir.trim());
    if !dir.is_absolute() || !dir.is_dir() {
        return Err("Pick a valid output folder on your computer.".to_string());
    }
    let safe_lang = if lang.trim().is_empty() { "en".to_string() } else { lang.trim().chars().filter(|c| c.is_ascii_alphanumeric() || *c == '-' || *c == ',').collect() };
    let pattern = dir.join("%(title).80s.%(ext)s");
    tauri::async_runtime::spawn_blocking(move || {
        let mut cmd = new_cmd("yt-dlp");
        cmd.args([
            "--skip-download",
            "--write-subs",
            "--write-auto-subs",
            "--sub-langs",
            &safe_lang,
            "--sub-format",
            "srt/best",
            "-o",
        ])
        .arg(&pattern)
        .arg(&url);
        run_checked(cmd, "yt-dlp")?;
        Ok(dir.to_string_lossy().to_string())
    })
    .await
    .map_err(|e| format!("Task interrupted: {e}"))?
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn formats_ffmpeg_timestamps_cleanly() {
        assert_eq!(format_timestamp(0.0), "00:00:00.000");
        assert_eq!(format_timestamp(65.5), "00:01:05.500");
        assert_eq!(format_timestamp(3723.25), "01:02:03.250");
        assert_eq!(format_timestamp(-5.0), "00:00:00.000");
    }

    #[test]
    fn rejects_relative_paths() {
        assert!(require_abs_file("relative.mp4", "Video").is_err());
        assert!(require_abs_target("out.png", "Output").is_err());
    }
}

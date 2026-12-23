use std::fs;
use std::path::{Component, Path, PathBuf};

/// Validate an existing folder segment discovered on disk (preserves `_`, uppercase, spaces, etc.)
/// while strictly blocking empty names, `.`, `..`, and path separators.
pub fn validate_existing_segment(raw: &str) -> Result<String, String> {
    let trimmed = raw.trim();
    if trimmed.is_empty() || trimmed == "." || trimmed == ".." {
        return Err(format!("Invalid folder name: '{raw}'"));
    }
    let mut comps = Path::new(trimmed).components();
    match (comps.next(), comps.next()) {
        (Some(Component::Normal(_)), None) => {
            if trimmed.contains('/') || trimmed.contains('\\') {
                return Err(format!("Path separators are forbidden in '{raw}'"));
            }
            Ok(trimmed.to_string())
        }
        _ => Err(format!("Invalid folder segment: '{raw}'")),
    }
}

/// Convert arbitrary text into a clean, safe filesystem slug (lowercase ASCII + hyphens).
pub fn sanitize_slug(raw: &str) -> Result<String, String> {
    let mut out = String::new();
    let mut last_dash = false;
    for ch in raw.trim().to_lowercase().chars() {
        if ch.is_ascii_alphanumeric() {
            out.push(ch);
            last_dash = false;
        } else if (ch == '-' || ch == '_' || ch == ' ') && !out.is_empty() && !last_dash {
            out.push('-');
            last_dash = true;
        }
    }
    let cleaned = out.trim_matches('-').to_string();
    if cleaned.is_empty() {
        return Err("Slug must contain at least one letter or digit.".to_string());
    }
    if cleaned.len() > 80 {
        return Err("Slug must be 80 characters or fewer.".to_string());
    }
    Ok(cleaned)
}

/// Validate content kind strictly against the 3 supported buckets.
pub fn kind_to_bucket(kind: &str) -> Result<&'static str, String> {
    match kind {
        "video" => Ok("videos"),
        "short" => Ok("shorts"),
        "post" => Ok("posts"),
        _ => Err(format!("Unsupported content kind: '{kind}'")),
    }
}

/// Validate editable text filename (prevents path traversal & binary overwrites).
pub fn validate_editable_filename(file_name: &str) -> Result<String, String> {
    let p = Path::new(file_name);
    let mut comps = p.components();
    match (comps.next(), comps.next()) {
        (Some(Component::Normal(os_name)), None) => {
            let name = os_name.to_string_lossy().to_string();
            let lower = name.to_lowercase();
            let allowed = lower.ends_with(".md")
                || lower.ends_with(".txt")
                || lower.ends_with(".srt")
                || lower.ends_with(".vtt");
            if !allowed {
                return Err(format!("Only .md, .txt, .srt, or .vtt files are editable (got '{name}')."));
            }
            Ok(name)
        }
        _ => Err(format!("Invalid file name: '{file_name}'")),
    }
}

/// Canonicalize an existing root folder and verify it is a directory.
pub fn canonical_root(root_path: &str) -> Result<PathBuf, String> {
    let root = PathBuf::from(root_path)
        .canonicalize()
        .map_err(|e| format!("Cannot access root folder '{root_path}': {e}"))?;
    if !root.is_dir() {
        return Err("Selected root path is not a directory.".to_string());
    }
    Ok(root)
}

/// Verify an existing or prospective child path stays strictly inside `root`.
pub fn ensure_inside_root(root: &Path, target: &Path) -> Result<PathBuf, String> {
    let canon_root = root
        .canonicalize()
        .map_err(|e| format!("Cannot canonicalize root: {e}"))?;
    let canon_target = if target.exists() {
        target
            .canonicalize()
            .map_err(|e| format!("Cannot canonicalize target: {e}"))?
    } else {
        for comp in target.components() {
            if matches!(comp, Component::ParentDir) {
                return Err("Path traversal ('..') is forbidden.".to_string());
            }
        }
        // Walk upward to nearest existing ancestor while collecting missing tail segments
        let mut cursor = target;
        let mut tail: Vec<&std::ffi::OsStr> = Vec::new();
        while !cursor.exists() {
            let name = cursor
                .file_name()
                .ok_or_else(|| "Invalid target path.".to_string())?;
            tail.push(name);
            cursor = cursor
                .parent()
                .ok_or_else(|| "Invalid target path.".to_string())?;
        }
        let mut resolved = cursor
            .canonicalize()
            .map_err(|e| format!("Cannot canonicalize ancestor: {e}"))?;
        for seg in tail.into_iter().rev() {
            resolved.push(seg);
        }
        resolved
    };

    if !canon_target.starts_with(&canon_root) {
        return Err("Access denied: target escapes the connected root folder.".to_string());
    }
    Ok(canon_target)
}

/// Atomic file write (writes sibling temp file then renames) so cloud-sync clients never read partial JSON.
pub fn write_atomic(target: &Path, contents: &str) -> Result<(), String> {
    let parent = target
        .parent()
        .ok_or_else(|| "Missing parent directory for write.".to_string())?;
    fs::create_dir_all(parent).map_err(|e| format!("Failed creating directory: {e}"))?;
    let file_name = target
        .file_name()
        .and_then(|s| s.to_str())
        .unwrap_or("tmp");
    let tmp_path = parent.join(format!(".{file_name}.{}.tmp", std::process::id()));
    fs::write(&tmp_path, contents).map_err(|e| format!("Failed writing temp file: {e}"))?;
    if let Err(err) = fs::rename(&tmp_path, target) {
        // Windows rename fails if target already exists on some FS; fallback to remove + rename
        if target.exists() {
            let _ = fs::remove_file(target);
            if let Err(err2) = fs::rename(&tmp_path, target) {
                let _ = fs::remove_file(&tmp_path);
                return Err(format!("Failed committing file: {err2}"));
            }
            return Ok(());
        }
        let _ = fs::remove_file(&tmp_path);
        return Err(format!("Failed committing file: {err}"));
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    use tempfile::tempdir;

    #[test]
    fn slug_sanitization_and_rejection() {
        assert_eq!(sanitize_slug("  Bhutiya Kitchen 01! ").unwrap(), "bhutiya-kitchen-01");
        assert_eq!(sanitize_slug("raat_ki__kahani").unwrap(), "raat-ki-kahani");
        assert!(sanitize_slug("   !!!  ").is_err());
        assert!(sanitize_slug(&"a".repeat(81)).is_err());
    }

    #[test]
    fn existing_segment_preserves_underscores_and_blocks_traversal() {
        assert_eq!(validate_existing_segment("sh02-6iLcV_vSrRs").unwrap(), "sh02-6iLcV_vSrRs");
        assert_eq!(validate_existing_segment("My Video Folder").unwrap(), "My Video Folder");
        assert!(validate_existing_segment("").is_err());
        assert!(validate_existing_segment("..").is_err());
        assert!(validate_existing_segment("a/b").is_err());
        assert!(validate_existing_segment("a\\b").is_err());
    }

    #[test]
    fn filename_validation_blocks_traversal_and_binaries() {
        assert_eq!(validate_editable_filename("script.md").unwrap(), "script.md");
        assert_eq!(validate_editable_filename("captions.srt").unwrap(), "captions.srt");
        assert!(validate_editable_filename("../secret.md").is_err());
        assert!(validate_editable_filename("sub/script.md").is_err());
        assert!(validate_editable_filename("virus.exe").is_err());
        assert!(validate_editable_filename("meta.json").is_err());
    }

    #[test]
    fn path_jail_blocks_escape() {
        let dir = tempdir().unwrap();
        let root = dir.path();
        let inside = root.join("channels").join("ch1");
        fs::create_dir_all(&inside).unwrap();
        assert!(ensure_inside_root(root, &inside).is_ok());
        assert!(ensure_inside_root(root, &inside.join("meta.json")).is_ok());
        assert!(ensure_inside_root(root, &inside.join("..").join("..").join("etc")).is_err());
        let other = tempdir().unwrap();
        assert!(ensure_inside_root(root, other.path()).is_err());
    }

    #[test]
    fn atomic_write_overwrites_cleanly() {
        let dir = tempdir().unwrap();
        let file = dir.path().join("meta.json");
        write_atomic(&file, "{\"v\":1}").unwrap();
        assert_eq!(fs::read_to_string(&file).unwrap(), "{\"v\":1}");
        write_atomic(&file, "{\"v\":2}").unwrap();
        assert_eq!(fs::read_to_string(&file).unwrap(), "{\"v\":2}");
    }
}

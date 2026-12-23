use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
#[serde(rename_all = "camelCase")]
pub struct AppConfig {
    pub last_root_path: Option<String>,
    #[serde(default)]
    pub recent_roots: Vec<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ChannelMeta {
    pub slug: String,
    pub name: String,
    #[serde(default)]
    pub handle: Option<String>,
    #[serde(default = "default_lang")]
    pub language: String,
    #[serde(default)]
    pub default_description_footer: String,
    #[serde(default)]
    pub default_tags: Vec<String>,
    #[serde(default)]
    pub made_for_kids_default: bool,
    #[serde(default)]
    pub banner_path: Option<String>,
    #[serde(default)]
    pub avatar_path: Option<String>,
    #[serde(default)]
    pub updated_at: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ContentItemMeta {
    pub slug: String,
    pub channel_slug: String,
    pub kind: String,
    #[serde(default)]
    pub title: String,
    #[serde(default = "default_status")]
    pub status: String,
    #[serde(default)]
    pub description: String,
    #[serde(default)]
    pub tags: Vec<String>,
    #[serde(default)]
    pub hashtags: Vec<String>,
    #[serde(default)]
    pub pinned_comment: String,
    #[serde(default)]
    pub made_for_kids: Option<bool>,
    #[serde(default = "default_category")]
    pub category: String,
    #[serde(default = "default_lang")]
    pub language: String,
    #[serde(default)]
    pub scheduled_for: Option<String>,
    #[serde(default)]
    pub published_url: Option<String>,
    #[serde(default)]
    pub position: Option<f64>,
    #[serde(default)]
    pub updated_at: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ReviewNote {
    pub id: String,
    #[serde(default)]
    pub timestamp: String,
    pub text: String,
    #[serde(default)]
    pub resolved: bool,
    pub created_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DiscoveredAsset {
    pub name: String,
    pub path: String,
    pub kind: String,
    pub size_bytes: u64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DiscoveredItem {
    pub slug: String,
    pub channel_slug: String,
    pub kind: String,
    pub folder_path: String,
    pub has_meta_json: bool,
    pub unresolved_notes: usize,
    pub meta: ContentItemMeta,
    pub assets: Vec<DiscoveredAsset>,
    pub warnings: Vec<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct WorkspaceScan {
    pub root_path: String,
    pub scanned_at: String,
    pub channels: Vec<ChannelMeta>,
    pub items: Vec<DiscoveredItem>,
    pub warnings: Vec<String>,
}

fn default_lang() -> String {
    "hi".to_string()
}

fn default_status() -> String {
    "idea".to_string()
}

fn default_category() -> String {
    "Entertainment".to_string()
}

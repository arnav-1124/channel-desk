use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
#[serde(rename_all = "camelCase")]
pub struct AppConfig {
    pub last_root_path: Option<String>,
    #[serde(default)]
    pub recent_roots: Vec<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
#[serde(rename_all = "camelCase")]
pub struct ChannelPublicStats {
    #[serde(default)]
    pub subscriber_text: Option<String>,
    #[serde(default)]
    pub subscriber_count: Option<u64>,
    #[serde(default)]
    pub total_views_text: Option<String>,
    #[serde(default)]
    pub video_count_text: Option<String>,
    #[serde(default)]
    pub join_date_text: Option<String>,
    #[serde(default)]
    pub country: Option<String>,
    #[serde(default)]
    pub channel_id: Option<String>,
    #[serde(default)]
    pub external_links: Vec<String>,
    #[serde(default)]
    pub fetched_at: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ChannelStatsSnapshot {
    pub date: String,
    #[serde(default)]
    pub subscriber_count: Option<u64>,
    #[serde(default)]
    pub subscriber_text: Option<String>,
    #[serde(default)]
    pub total_views_text: Option<String>,
    #[serde(default)]
    pub items_count: usize,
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
    #[serde(default = "default_role")]
    pub role: String,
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
    pub public_stats: Option<ChannelPublicStats>,
    #[serde(default)]
    pub stats_history: Vec<ChannelStatsSnapshot>,
    #[serde(default)]
    pub updated_at: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
#[serde(rename_all = "camelCase")]
pub struct CloudLinks {
    #[serde(default)]
    pub video_url: Option<String>,
    #[serde(default)]
    pub audio_url: Option<String>,
    #[serde(default)]
    pub thumb_url: Option<String>,
    #[serde(default)]
    pub captions_url: Option<String>,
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
    pub archived: bool,
    #[serde(default)]
    pub view_count: Option<u64>,
    #[serde(default)]
    pub like_count: Option<u64>,
    #[serde(default)]
    pub comment_count: Option<u64>,
    #[serde(default)]
    pub duration_seconds: Option<u64>,
    #[serde(default)]
    pub cloud_links: Option<CloudLinks>,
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
    #[serde(default)]
    pub watchlist_channels: Vec<ChannelMeta>,
    #[serde(default)]
    pub watchlist_items: Vec<DiscoveredItem>,
    pub warnings: Vec<String>,
}

fn default_lang() -> String {
    "hi".to_string()
}

fn default_role() -> String {
    "owned".to_string()
}

fn default_status() -> String {
    "idea".to_string()
}

fn default_category() -> String {
    "Entertainment".to_string()
}

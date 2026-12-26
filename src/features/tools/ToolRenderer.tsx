import { CalculatorsTab } from './CalculatorsTab';
import {
  ChannelIdFinderTool,
  MonetizationSignalTool,
  TagExtractorTool,
  VideoDataViewerTool,
} from './LiveLookupTools';
import {
  DislikeRatioTool,
  SearchIdeasTool,
  ThumbnailDownloaderTool,
} from './ResearchTab';
import { SafeZoneTab } from './SafeZoneTab';
import { SeoPolicyTab } from './SeoPolicyTab';
import { UtilitiesTab } from './UtilitiesTab';

export function ToolRenderer({ slug }: { slug: string }) {
  switch (slug) {
    case 'youtube-tag-extractor':
      return <TagExtractorTool />;
    case 'youtube-video-data-viewer':
      return <VideoDataViewerTool />;
    case 'youtube-channel-id-finder':
      return <ChannelIdFinderTool />;
    case 'youtube-monetization-checker':
      return <MonetizationSignalTool />;
    case 'youtube-search-ideas':
      return <SearchIdeasTool />;
    case 'youtube-dislike-viewer':
      return <DislikeRatioTool />;
    case 'youtube-thumbnail-downloader':
      return <ThumbnailDownloaderTool />;
    case 'youtube-thumbnail-resizer':
      return <SafeZoneTab />;
    case 'youtube-revenue-calculator':
    case 'youtube-watch-time-calculator':
    case 'youtube-engagement-calculator':
      return <CalculatorsTab />;
    case 'youtube-seo-score-checker':
    case 'youtube-policy-risk-checker':
    case 'youtube-studio-csv-analyzer':
      return <SeoPolicyTab />;
    case 'youtube-timestamp-link-generator':
    case 'youtube-apa-citation-generator':
      return <UtilitiesTab />;
    default:
      return <CalculatorsTab />;
  }
}

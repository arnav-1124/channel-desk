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
      return <CalculatorsTab focus="revenue" />;
    case 'youtube-watch-time-calculator':
      return <CalculatorsTab focus="watch-time" />;
    case 'youtube-engagement-calculator':
      return <CalculatorsTab focus="engagement" />;
    case 'youtube-seo-score-checker':
      return <SeoPolicyTab focus="seo" />;
    case 'youtube-policy-risk-checker':
      return <SeoPolicyTab focus="policy" />;
    case 'youtube-studio-csv-analyzer':
      return <SeoPolicyTab focus="csv" />;
    case 'youtube-timestamp-link-generator':
      return <UtilitiesTab focus="links" />;
    case 'youtube-apa-citation-generator':
      return <UtilitiesTab focus="apa" />;
    default:
      return <CalculatorsTab />;
  }
}

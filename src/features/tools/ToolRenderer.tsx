import { AspectRatioTool } from './AspectRatioTool';
import { AudioConverterTool } from './AudioConverterTool';
import { CalculatorsTab } from './CalculatorsTab';
import { ChannelAuditTool } from './ChannelAuditTool';
import { ChannelCardGeneratorTool } from './ChannelCardGeneratorTool';
import { ChaptersFormatterTool } from './ChaptersFormatterTool';
import { CleanLinkBuilderTool } from './CleanLinkBuilderTool';
import { CommentGeneratorTool } from './CommentGeneratorTool';
import { DescriptionTemplateTool } from './DescriptionTemplateTool';
import { DesktopMediaTool } from './DesktopMediaTool';
import { FeedMockupTool } from './FeedMockupTool';
import { ImageConverterTool } from './ImageConverterTool';
import {
  ChannelIdFinderTool,
  MonetizationSignalTool,
  TagExtractorTool,
  VideoDataViewerTool,
} from './LiveLookupTools';
import { QrCodeTool } from './QrCodeTool';
import { RpmCompareTool } from './RpmCompareTool';
import {
  DislikeRatioTool,
  SearchIdeasTool,
  ThumbnailDownloaderTool,
} from './ResearchTab';
import { SafeZoneTab } from './SafeZoneTab';
import { SeoPolicyTab } from './SeoPolicyTab';
import { ShortsCaptionTool } from './ShortsCaptionTool';
import { TagCleanerTool } from './TagCleanerTool';
import { ThumbnailCompareTool } from './ThumbnailCompareTool';
import { TitleAnalyzerTool } from './TitleAnalyzerTool';
import { UtilitiesTab } from './UtilitiesTab';
import { VideoBitrateTool } from './VideoBitrateTool';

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
    case 'youtube-chapters-formatter':
      return <ChaptersFormatterTool />;
    case 'youtube-tag-cleaner':
      return <TagCleanerTool />;
    case 'youtube-qr-code-generator':
      return <QrCodeTool />;
    case 'youtube-feed-mockup':
      return <FeedMockupTool />;
    case 'youtube-comment-generator':
      return <CommentGeneratorTool />;
    case 'youtube-fake-channel-generator':
      return <ChannelCardGeneratorTool />;
    case 'youtube-title-analyzer':
      return <TitleAnalyzerTool />;
    case 'youtube-subscribe-link-generator':
      return <CleanLinkBuilderTool />;
    case 'youtube-shorts-caption-builder':
      return <ShortsCaptionTool />;
    case 'youtube-channel-audit':
      return <ChannelAuditTool />;
    case 'youtube-aspect-ratio-calculator':
      return <AspectRatioTool />;
    case 'youtube-media-toolkit':
      return <DesktopMediaTool />;
    case 'youtube-thumbnail-compare':
      return <ThumbnailCompareTool />;
    case 'youtube-description-template':
      return <DescriptionTemplateTool />;
    case 'youtube-bitrate-calculator':
      return <VideoBitrateTool />;
    case 'youtube-rpm-comparison':
      return <RpmCompareTool />;
    case 'youtube-audio-converter':
      return <AudioConverterTool />;
    case 'image-format-converter':
      return <ImageConverterTool />;
    default:
      return <CalculatorsTab />;
  }
}

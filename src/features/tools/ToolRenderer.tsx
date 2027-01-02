import { Suspense, lazy } from 'react';
import { Loader2 } from 'lucide-react';

const AspectRatioTool = lazy(() => import('./AspectRatioTool').then((m) => ({ default: m.AspectRatioTool })));
const AudioConverterTool = lazy(() => import('./AudioConverterTool').then((m) => ({ default: m.AudioConverterTool })));
const CalculatorsTab = lazy(() => import('./CalculatorsTab').then((m) => ({ default: m.CalculatorsTab })));
const ChannelAuditTool = lazy(() => import('./ChannelAuditTool').then((m) => ({ default: m.ChannelAuditTool })));
const ChannelCardGeneratorTool = lazy(() =>
  import('./ChannelCardGeneratorTool').then((m) => ({ default: m.ChannelCardGeneratorTool })),
);
const ChaptersFormatterTool = lazy(() =>
  import('./ChaptersFormatterTool').then((m) => ({ default: m.ChaptersFormatterTool })),
);
const CleanLinkBuilderTool = lazy(() =>
  import('./CleanLinkBuilderTool').then((m) => ({ default: m.CleanLinkBuilderTool })),
);
const CommentGeneratorTool = lazy(() =>
  import('./CommentGeneratorTool').then((m) => ({ default: m.CommentGeneratorTool })),
);
const DescriptionTemplateTool = lazy(() =>
  import('./DescriptionTemplateTool').then((m) => ({ default: m.DescriptionTemplateTool })),
);
const DesktopMediaTool = lazy(() => import('./DesktopMediaTool').then((m) => ({ default: m.DesktopMediaTool })));
const FeedMockupTool = lazy(() => import('./FeedMockupTool').then((m) => ({ default: m.FeedMockupTool })));
const ImageConverterTool = lazy(() => import('./ImageConverterTool').then((m) => ({ default: m.ImageConverterTool })));
const ChannelIdFinderTool = lazy(() =>
  import('./LiveLookupTools').then((m) => ({ default: m.ChannelIdFinderTool })),
);
const MonetizationSignalTool = lazy(() =>
  import('./MonetizationSignalTool').then((m) => ({ default: m.MonetizationSignalTool })),
);
const TagExtractorTool = lazy(() => import('./LiveLookupTools').then((m) => ({ default: m.TagExtractorTool })));
const VideoDataViewerTool = lazy(() =>
  import('./LiveLookupTools').then((m) => ({ default: m.VideoDataViewerTool })),
);
const QrCodeTool = lazy(() => import('./QrCodeTool').then((m) => ({ default: m.QrCodeTool })));
const RpmCompareTool = lazy(() => import('./RpmCompareTool').then((m) => ({ default: m.RpmCompareTool })));
const DislikeRatioTool = lazy(() => import('./ResearchTab').then((m) => ({ default: m.DislikeRatioTool })));
const SearchIdeasTool = lazy(() => import('./ResearchTab').then((m) => ({ default: m.SearchIdeasTool })));
const ThumbnailDownloaderTool = lazy(() =>
  import('./ResearchTab').then((m) => ({ default: m.ThumbnailDownloaderTool })),
);
const SafeZoneTab = lazy(() => import('./SafeZoneTab').then((m) => ({ default: m.SafeZoneTab })));
const SeoPolicyTab = lazy(() => import('./SeoPolicyTab').then((m) => ({ default: m.SeoPolicyTab })));
const ShortsCaptionTool = lazy(() => import('./ShortsCaptionTool').then((m) => ({ default: m.ShortsCaptionTool })));
const TagCleanerTool = lazy(() => import('./TagCleanerTool').then((m) => ({ default: m.TagCleanerTool })));
const ThumbnailCompareTool = lazy(() =>
  import('./ThumbnailCompareTool').then((m) => ({ default: m.ThumbnailCompareTool })),
);
const TitleAnalyzerTool = lazy(() => import('./TitleAnalyzerTool').then((m) => ({ default: m.TitleAnalyzerTool })));
const UtilitiesTab = lazy(() => import('./UtilitiesTab').then((m) => ({ default: m.UtilitiesTab })));
const VideoBitrateTool = lazy(() => import('./VideoBitrateTool').then((m) => ({ default: m.VideoBitrateTool })));

function ToolFallback() {
  return (
    <div className="rounded-xl border border-border bg-card/85 p-10 flex items-center justify-center gap-2 text-xs text-muted-foreground">
      <Loader2 className="w-4 h-4 animate-spin shrink-0" />
      <span>Loading tool...</span>
    </div>
  );
}

export function ToolRenderer({ slug }: { slug: string }) {
  const render = () => {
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
  };

  return <Suspense fallback={<ToolFallback />}>{render()}</Suspense>;
}

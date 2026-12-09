import React, { useEffect, useRef, useState } from 'react';
import {
  ClipboardPaste,
  Image as ImageIcon,
  Maximize2,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { ModulePayload } from '../types/telemetry';
import { InfoPopover } from './InfoPopover';

interface Module10TrendDirectionProps {
  domainName: string;
  payload?: ModulePayload;
  disabled?: boolean;
  onUpdatePayload: (nextPayload: ModulePayload) => void;
}

export const TREND_DIRECTION_OPTIONS = [
  'Unchecked',
  'Rising',
  'Declining',
  'Steady',
  'Seasonal / Volatile',
  'Insufficient / No Data',
] as const;

export type TrendDirectionOption = (typeof TREND_DIRECTION_OPTIONS)[number];

const GOOGLE_TRENDS_RULE_DEFINITION =
  'Manual Google Trends Telemetry: This selector records a human reading of relative search interest over time in Google Trends (for a chosen region and timeframe). It is strictly descriptive telemetry—never an automated score, demand guarantee, or buy/pass verdict.';

const TREND_SCREENSHOT_DEFINITION =
  'Attach a Google Trends chart screenshot via File Upload, Drag-and-Drop, or Clipboard Paste (Ctrl+V / Cmd+V). Oversized raster captures are lightly optimized before saving locally and are preserved in JSON Export/Import and N/A · Skipped states.';

const TREND_DIRECTION_DEFINITIONS: Record<TrendDirectionOption, string> = {
  Unchecked:
    'Google Trends relative search interest has not yet been manually inspected for this domain or term.',
  Rising:
    'Relative search interest shows a sustained upward trajectory across the inspected Google Trends timeframe and region.',
  Declining:
    'Relative search interest shows a downward trajectory over the inspected timeframe compared to earlier peak periods.',
  Steady:
    'Relative search interest remains broadly flat or consistent without dramatic multi-year growth or collapse.',
  'Seasonal / Volatile':
    'Relative search interest exhibits recurring seasonal spikes (e.g., holiday/tax/summer cycles) or sharp news-driven volatility.',
  'Insufficient / No Data':
    'Term was manually checked in Google Trends, but search volume is below the threshold required to generate a trend curve.',
};

const ACCEPTED_IMAGE_EXTENSIONS = /\.(png|jpe?g|webp|gif|svg|bmp|avif)$/i;
const MAX_RASTER_DIMENSION = 1600;
const SKIP_COMPRESSION_BYTE_LIMIT = 350 * 1024;

interface ProcessedScreenshot {
  dataUrl: string;
  name: string;
  meta: string;
}

function estimateDataUrlBytes(dataUrl: string): number {
  const commaIdx = dataUrl.indexOf(',');
  if (commaIdx === -1) return dataUrl.length;
  const base64Len = dataUrl.length - (commaIdx + 1);
  return Math.floor((base64Len * 3) / 4);
}

function formatByteSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Failed to read image data.'));
      }
    };
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Invalid or unsupported image file.'));
    img.src = src;
  });
}

async function processTrendScreenshotFile(
  file: File
): Promise<ProcessedScreenshot> {
  const isImageMime = file.type.startsWith('image/');
  const isImageExt = ACCEPTED_IMAGE_EXTENSIONS.test(file.name || '');
  if (!isImageMime && !isImageExt) {
    throw new Error(
      'Please select a valid image file (PNG, JPG, WebP, GIF, SVG, BMP, or AVIF).'
    );
  }

  const rawDataUrl = await readFileAsDataUrl(file);
  const rawBytes = estimateDataUrlBytes(rawDataUrl);
  const displayName =
    file.name && file.name.trim() ? file.name.trim() : 'google-trends-chart.png';

  // Preserve SVGs and compact GIFs directly
  if (
    file.type === 'image/svg+xml' ||
    (file.type === 'image/gif' && rawBytes <= 1024 * 1024)
  ) {
    return {
      dataUrl: rawDataUrl,
      name: displayName,
      meta: formatByteSize(rawBytes),
    };
  }

  const img = await loadImageElement(rawDataUrl);
  const width = img.naturalWidth || img.width;
  const height = img.naturalHeight || img.height;

  // Keep already-compact captures untouched
  if (
    rawBytes <= SKIP_COMPRESSION_BYTE_LIMIT &&
    width <= MAX_RASTER_DIMENSION &&
    height <= MAX_RASTER_DIMENSION
  ) {
    return {
      dataUrl: rawDataUrl,
      name: displayName,
      meta: `${width}×${height} · ${formatByteSize(rawBytes)}`,
    };
  }

  // Lightly downscale / compress oversized captures while keeping chart text legible
  const scale = Math.min(
    1,
    MAX_RASTER_DIMENSION / Math.max(width, height, 1)
  );
  const targetWidth = Math.max(1, Math.round(width * scale));
  const targetHeight = Math.max(1, Math.round(height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = targetHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return {
      dataUrl: rawDataUrl,
      name: displayName,
      meta: `${width}×${height} · ${formatByteSize(rawBytes)}`,
    };
  }

  ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

  let optimizedUrl = canvas.toDataURL('image/webp', 0.86);
  if (!optimizedUrl.startsWith('data:image/webp')) {
    // Fallback to JPEG over white background for transparency safety
    const fallbackCanvas = document.createElement('canvas');
    fallbackCanvas.width = targetWidth;
    fallbackCanvas.height = targetHeight;
    const fctx = fallbackCanvas.getContext('2d');
    if (fctx) {
      fctx.fillStyle = '#ffffff';
      fctx.fillRect(0, 0, targetWidth, targetHeight);
      fctx.drawImage(img, 0, 0, targetWidth, targetHeight);
      optimizedUrl = fallbackCanvas.toDataURL('image/jpeg', 0.86);
    } else {
      optimizedUrl = rawDataUrl;
    }
  }

  const optimizedBytes = estimateDataUrlBytes(optimizedUrl);
  const finalUrl = optimizedBytes < rawBytes ? optimizedUrl : rawDataUrl;
  const finalBytes = Math.min(optimizedBytes, rawBytes);

  return {
    dataUrl: finalUrl,
    name: displayName,
    meta: `${targetWidth}×${targetHeight} · ${formatByteSize(finalBytes)}`,
  };
}

function resolveTrendDirection(payload?: ModulePayload): TrendDirectionOption {
  const raw = payload?.fields?.trendDirection;
  if (
    typeof raw === 'string' &&
    (TREND_DIRECTION_OPTIONS as readonly string[]).includes(raw)
  ) {
    return raw as TrendDirectionOption;
  }
  return 'Unchecked';
}

export function getModule10HeaderBadges(params: {
  payload?: ModulePayload;
}): React.ReactNode {
  const { payload } = params;
  const trendDirection = resolveTrendDirection(payload);
  const hasScreenshot =
    typeof payload?.fields?.trendScreenshotDataUrl === 'string' &&
    payload.fields.trendScreenshotDataUrl.length > 0;

  if (trendDirection === 'Unchecked' && !hasScreenshot) return null;

  return (
    <>
      {trendDirection !== 'Unchecked' && (
        <span className="inline-flex items-center gap-1 rounded border border-slate-700 bg-[#0B0F17] px-2 py-0.5 text-xs font-medium text-blue-200">
          <span>Trend: {trendDirection}</span>
          <InfoPopover
            title={`Google Trends: ${trendDirection}`}
            definition={TREND_DIRECTION_DEFINITIONS[trendDirection]}
            align="right"
          />
        </span>
      )}
      {hasScreenshot && (
        <span className="inline-flex items-center gap-1 rounded border border-slate-800 bg-[#0B0F17] px-2 py-0.5 text-xs text-slate-300">
          <ImageIcon className="h-3 w-3 text-slate-400" aria-hidden="true" />
          <span>Chart Attached</span>
        </span>
      )}
    </>
  );
};

export const Module10TrendDirection: React.FC<Module10TrendDirectionProps> = ({
  domainName,
  payload,
  disabled = false,
  onUpdatePayload,
}) => {
  const [isDraggingOver, setIsDraggingOver] = useState(false);
  const [isProcessingImage, setIsProcessingImage] = useState(false);
  const [imageError, setImageError] = useState<string | null>(null);
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const fields = payload?.fields ?? {};
  const trendDirection = resolveTrendDirection(payload);
  const trendNote =
    typeof fields.trendNote === 'string' ? fields.trendNote : '';
  const screenshotDataUrl =
    typeof fields.trendScreenshotDataUrl === 'string'
      ? fields.trendScreenshotDataUrl
      : '';
  const screenshotName =
    typeof fields.trendScreenshotName === 'string'
      ? fields.trendScreenshotName
      : 'Google Trends Chart';
  const screenshotMeta =
    typeof fields.trendScreenshotMeta === 'string'
      ? fields.trendScreenshotMeta
      : '';

  useEffect(() => {
    if (!isLightboxOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsLightboxOpen(false);
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isLightboxOpen]);

  useEffect(() => {
    if (!screenshotDataUrl && isLightboxOpen) {
      setIsLightboxOpen(false);
    }
  }, [screenshotDataUrl, isLightboxOpen]);

  const updateFields = (patch: Record<string, string | undefined>) => {
    if (disabled) return;
    const nextFields = { ...fields };
    for (const [k, v] of Object.entries(patch)) {
      if (
        v === undefined ||
        v === '' ||
        (k === 'trendDirection' && v === 'Unchecked')
      ) {
        delete nextFields[k];
      } else {
        nextFields[k] = v;
      }
    }
    onUpdatePayload({
      ...payload,
      fields: nextFields,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleImageFile = async (file: File) => {
    if (disabled) return;
    setImageError(null);
    setIsProcessingImage(true);
    try {
      const processed = await processTrendScreenshotFile(file);
      updateFields({
        trendScreenshotDataUrl: processed.dataUrl,
        trendScreenshotName: processed.name,
        trendScreenshotMeta: processed.meta,
      });
    } catch (err) {
      setImageError(
        err instanceof Error
          ? err.message
          : 'Could not attach the selected image.'
      );
    } finally {
      setIsProcessingImage(false);
    }
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file) {
      void handleImageFile(file);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingOver(false);
    if (disabled) return;
    const file = e.dataTransfer.files?.[0];
    if (file) {
      void handleImageFile(file);
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLDivElement>) => {
    if (disabled) return;
    const items = e.clipboardData?.items;
    if (items) {
      for (let i = 0; i < items.length; i += 1) {
        const item = items[i];
        if (item.type.startsWith('image/')) {
          const blob = item.getAsFile();
          if (blob) {
            e.preventDefault();
            e.stopPropagation();
            const ext = item.type.split('/')[1]?.split('+')[0] || 'png';
            const pastedFile = new File(
              [blob],
              blob.name || `pasted-trends-chart.${ext}`,
              { type: item.type }
            );
            void handleImageFile(pastedFile);
            return;
          }
        }
      }
    }

    const files = e.clipboardData?.files;
    if (files && files.length > 0) {
      const file = files[0];
      if (
        file.type.startsWith('image/') ||
        ACCEPTED_IMAGE_EXTENSIONS.test(file.name || '')
      ) {
        e.preventDefault();
        e.stopPropagation();
        void handleImageFile(file);
      }
    }
  };

  const handleRemoveScreenshot = () => {
    if (disabled) return;
    setImageError(null);
    setIsLightboxOpen(false);
    updateFields({
      trendScreenshotDataUrl: undefined,
      trendScreenshotName: undefined,
      trendScreenshotMeta: undefined,
    });
  };

  return (
    <div tabIndex={-1} className="space-y-5 outline-none" onPaste={handlePaste}>
      {/* Section 1: Manual Trend Direction Selector */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-slate-200">
            Manual Trend Direction (Google Trends)
          </span>
          <InfoPopover
            title="Google Trends Relative Interest Reading"
            definition={GOOGLE_TRENDS_RULE_DEFINITION}
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {TREND_DIRECTION_OPTIONS.map((option) => {
            const isSelected = trendDirection === option;
            return (
              <div
                key={option}
                role="button"
                tabIndex={disabled ? -1 : 0}
                aria-pressed={isSelected}
                aria-disabled={disabled}
                onClick={() => {
                  if (!disabled) updateFields({ trendDirection: option });
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    if (!disabled) updateFields({ trendDirection: option });
                  }
                }}
                className={`inline-flex items-center gap-2 rounded-md border px-2.5 py-1.5 text-xs transition-colors select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                  disabled
                    ? 'cursor-not-allowed border-slate-800 bg-[#0D131E] text-slate-500'
                    : isSelected
                    ? 'cursor-pointer border-blue-500/70 bg-blue-500/15 text-blue-200 font-medium'
                    : 'cursor-pointer border-slate-700/80 bg-[#0D131E] text-slate-300 hover:border-slate-600 hover:text-slate-100'
                }`}
              >
                <span className="whitespace-nowrap">{option}</span>
                <InfoPopover
                  title={option}
                  definition={TREND_DIRECTION_DEFINITIONS[option]}
                />
              </div>
            );
          })}
        </div>
      </div>

      <div className="h-px bg-slate-800/80" />

      {/* Section 2: Google Trends Screenshot Attachment */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <span className="text-xs font-semibold text-slate-200">
              Google Trends Screenshot (Optional)
            </span>
            <InfoPopover
              title="Google Trends Screenshot Attachment"
              definition={TREND_SCREENSHOT_DEFINITION}
            />
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            disabled={disabled}
            onChange={handleFileInputChange}
            className="hidden"
            aria-label="Upload Google Trends screenshot"
          />

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={disabled || isProcessingImage}
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-[#0B0F17] px-2.5 py-1 text-xs font-medium text-slate-200 hover:border-slate-500 hover:text-white transition-colors disabled:opacity-40"
            >
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{screenshotDataUrl ? 'Replace Image' : 'Upload Image'}</span>
            </button>

            {screenshotDataUrl && (
              <button
                type="button"
                disabled={disabled}
                onClick={handleRemoveScreenshot}
                className="inline-flex items-center gap-1 rounded-md border border-slate-800 bg-[#0B0F17] px-2.5 py-1 text-xs text-slate-400 hover:border-rose-500/40 hover:text-rose-300 transition-colors disabled:opacity-40"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Remove</span>
              </button>
            )}
          </div>
        </div>

        {!screenshotDataUrl ? (
          <div
            role="button"
            tabIndex={disabled ? -1 : 0}
            aria-disabled={disabled}
            onClick={() => {
              if (!disabled) fileInputRef.current?.click();
            }}
            onKeyDown={(e) => {
              if ((e.key === 'Enter' || e.key === ' ') && !disabled) {
                e.preventDefault();
                fileInputRef.current?.click();
              }
            }}
            onDragEnter={(e) => {
              e.preventDefault();
              e.stopPropagation();
              if (!disabled) setIsDraggingOver(true);
            }}
            onDragOver={(e) => {
              e.preventDefault();
              e.stopPropagation();
              if (!disabled && !isDraggingOver) setIsDraggingOver(true);
            }}
            onDragLeave={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setIsDraggingOver(false);
            }}
            onDrop={handleDrop}
            className={`flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 rounded-md border border-dashed px-3.5 py-3 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
              disabled
                ? 'cursor-not-allowed border-slate-800 bg-[#0B0F17]/40 text-slate-500'
                : isDraggingOver
                ? 'cursor-copy border-blue-400 bg-blue-500/10 text-blue-200'
                : 'cursor-pointer border-slate-700/80 bg-[#0B0F17]/60 text-slate-300 hover:border-slate-500 hover:bg-[#0B0F17]'
            }`}
          >
            <div className="flex items-center gap-2.5 text-xs">
              <ImageIcon
                className="h-4 w-4 text-slate-400 shrink-0"
                aria-hidden="true"
              />
              <span>
                {isProcessingImage
                  ? 'Optimizing screenshot...'
                  : 'Drop screenshot here, click to browse, or paste (Ctrl+V / Cmd+V)'}
              </span>
            </div>
            <span className="inline-flex items-center gap-1 text-[11px] text-slate-500 shrink-0">
              <ClipboardPaste className="h-3 w-3" aria-hidden="true" />
              <span>PNG, JPG, WebP, GIF, SVG, AVIF</span>
            </span>
          </div>
        ) : (
          <div
            onDragEnter={(e) => {
              e.preventDefault();
              e.stopPropagation();
              if (!disabled) setIsDraggingOver(true);
            }}
            onDragOver={(e) => {
              e.preventDefault();
              e.stopPropagation();
              if (!disabled && !isDraggingOver) setIsDraggingOver(true);
            }}
            onDragLeave={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setIsDraggingOver(false);
            }}
            onDrop={handleDrop}
            className={`flex flex-col sm:flex-row items-start sm:items-center gap-3 rounded-md border p-2.5 transition-colors ${
              isDraggingOver
                ? 'border-blue-400 bg-blue-500/10'
                : 'border-slate-800 bg-[#0B0F17]/80'
            }`}
          >
            <button
              type="button"
              onClick={() => setIsLightboxOpen(true)}
              aria-label={`Inspect Google Trends screenshot${
                domainName ? ` for ${domainName}` : ''
              } in full resolution`}
              className="group relative h-20 w-36 shrink-0 overflow-hidden rounded border border-slate-700 bg-[#06090F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            >
              <img
                src={screenshotDataUrl}
                alt={`Google Trends chart thumbnail${
                  domainName ? ` for ${domainName}` : ''
                }`}
                className="h-full w-full object-contain"
              />
              <span className="absolute inset-0 flex items-center justify-center bg-black/55 opacity-0 group-hover:opacity-100 transition-opacity text-[11px] font-medium text-white gap-1">
                <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Inspect</span>
              </span>
            </button>

            <div className="min-w-0 flex-1 space-y-1">
              <div className="truncate text-xs font-medium text-slate-200">
                {screenshotName}
              </div>
              <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-400 font-mono-tabular">
                {screenshotMeta && <span>{screenshotMeta}</span>}
                <span className="text-slate-600" aria-hidden="true">
                  ·
                </span>
                <button
                  type="button"
                  onClick={() => setIsLightboxOpen(true)}
                  className="font-sans text-blue-400 hover:text-blue-300 underline-offset-2 hover:underline"
                >
                  Open full resolution
                </button>
              </div>
              <p className="text-[11px] text-slate-500">
                Drag a new image or press Ctrl+V / Cmd+V anywhere in this module
                to replace.
              </p>
            </div>
          </div>
        )}

        {imageError && (
          <p role="alert" className="text-xs text-rose-400">
            {imageError}
          </p>
        )}
      </div>

      <div className="h-px bg-slate-800/80" />

      {/* Section 3: Optional Trend Note */}
      <div>
        <div className="flex items-center gap-1.5 mb-1.5">
          <label
            htmlFor="m10-trend-note"
            className="text-xs font-semibold text-slate-200"
          >
            Trend Note (Optional)
          </label>
          <InfoPopover
            title="Trend Note"
            definition="Record the Google Trends timeframe (e.g., Past 5 years, 2004–present, Past 12 months), geographic region (e.g., Worldwide or United States), exact query tested, and any curve observations."
          />
        </div>
        <input
          id="m10-trend-note"
          type="text"
          disabled={disabled}
          value={trendNote}
          onChange={(e) => updateFields({ trendNote: e.target.value })}
          placeholder={
            disabled
              ? 'Add or select a domain to record Google Trends observations...'
              : 'e.g., Past 5 years · Worldwide · steady climb since 2023; seasonal Q4 spike...'
          }
          className="w-full rounded-md border border-slate-800 bg-[#0B0F17] px-3 py-2 text-xs text-slate-200 placeholder:text-slate-600 focus:border-blue-500 focus:outline-none disabled:opacity-50"
        />
      </div>

      {/* Full-Resolution Lightbox Modal */}
      {isLightboxOpen && screenshotDataUrl && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Google Trends Screenshot${
            domainName ? ` — ${domainName}` : ''
          }`}
          onClick={() => setIsLightboxOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative flex max-h-[92vh] max-w-[95vw] flex-col overflow-hidden rounded-lg border border-slate-700 bg-[#0F1623] shadow-2xl"
          >
            <div className="flex items-center justify-between gap-4 border-b border-slate-800 px-4 py-2.5">
              <div className="min-w-0">
                <h3 className="truncate text-xs font-semibold text-slate-100">
                  {screenshotName}
                  {domainName ? ` · ${domainName}` : ''}
                </h3>
                {screenshotMeta && (
                  <p className="font-mono-tabular text-[11px] text-slate-400">
                    {screenshotMeta}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {!disabled && (
                  <button
                    type="button"
                    onClick={handleRemoveScreenshot}
                    className="inline-flex items-center gap-1 rounded border border-slate-700 bg-[#0B0F17] px-2.5 py-1 text-xs text-slate-300 hover:border-rose-500/50 hover:text-rose-300 transition-colors"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Delete</span>
                  </button>
                )}
                <button
                  type="button"
                  aria-label="Close full-resolution preview"
                  onClick={() => setIsLightboxOpen(false)}
                  className="rounded border border-slate-700 bg-[#0B0F17] p-1 text-slate-300 hover:bg-slate-800 hover:text-white transition-colors"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="flex items-center justify-center overflow-auto bg-[#06090F] p-3">
              <img
                src={screenshotDataUrl}
                alt={`Full-resolution Google Trends screenshot${
                  domainName ? ` for ${domainName}` : ''
                }`}
                className="max-h-[80vh] max-w-[90vw] object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

import React, { useEffect, useRef, useState } from 'react';
import {
  ClipboardPaste,
  Image as ImageIcon,
  Maximize2,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { ModuleFieldValue, ModulePayload } from '../types/telemetry';
import { InfoPopover } from './InfoPopover';

interface Module14DnsHistoryProps {
  domainName: string;
  payload?: ModulePayload;
  disabled?: boolean;
  onUpdatePayload: (nextPayload: ModulePayload) => void;
}

const DNS_HISTORY_RULE_DEFINITION =
  'Manual DNS History Telemetry: Manual passive DNS inspection reveals underlying infrastructure, drop/catch, aftermarket hopping, and ownership trail signals without acting as an automated score or buy/pass verdict. Attach a DNS history screenshot via File Upload, Drag-and-Drop, or Clipboard Paste (Ctrl+V / Cmd+V); oversized raster captures are lightly optimized before saving locally.';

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

async function processDnsScreenshotFile(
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
    file.name && file.name.trim() ? file.name.trim() : 'dns-history-capture.png';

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

  // Lightly downscale / compress oversized captures while keeping records legible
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

export function getModule14HeaderBadges(params: {
  payload?: ModulePayload;
}): React.ReactNode {
  const { payload } = params;
  const hasScreenshot =
    typeof payload?.fields?.dnsHistoryScreenshotDataUrl === 'string' &&
    payload.fields.dnsHistoryScreenshotDataUrl.length > 0;

  if (!hasScreenshot) return null;

  return (
    <span className="inline-flex items-center gap-1 rounded border border-slate-800 bg-[#0B0F17] px-2 py-0.5 text-xs text-slate-300">
      <ImageIcon className="h-3 w-3 text-slate-400" aria-hidden="true" />
      <span>Screenshot Attached</span>
    </span>
  );
}

export const Module14DnsHistory: React.FC<Module14DnsHistoryProps> = ({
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
  const screenshotDataUrl =
    typeof fields.dnsHistoryScreenshotDataUrl === 'string'
      ? fields.dnsHistoryScreenshotDataUrl
      : '';
  const screenshotName =
    typeof fields.dnsHistoryScreenshotName === 'string'
      ? fields.dnsHistoryScreenshotName
      : 'DNS History Screenshot';
  const screenshotMeta =
    typeof fields.dnsHistoryScreenshotMeta === 'string'
      ? fields.dnsHistoryScreenshotMeta
      : '';
  const notes = payload?.notes ?? '';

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

  const buildCleanedFields = (
    patch?: Record<string, string | undefined>
  ): Record<string, ModuleFieldValue> => {
    const nextFields: Record<string, ModuleFieldValue> = { ...fields };
    delete nextFields.dnsLifecycleSignals;
    delete nextFields.dnsHistoryExclusiveState;
    delete nextFields.dnsSpanTransitions;
    delete nextFields.dnsOwnershipTrailNote;

    if (patch) {
      for (const [k, v] of Object.entries(patch)) {
        if (v === undefined || v === '') {
          delete nextFields[k];
        } else {
          nextFields[k] = v;
        }
      }
    }
    return nextFields;
  };

  const updateFields = (patch: Record<string, string | undefined>) => {
    if (disabled) return;
    onUpdatePayload({
      ...payload,
      fields: buildCleanedFields(patch),
      updatedAt: new Date().toISOString(),
    });
  };

  const handleNotesChange = (value: string) => {
    if (disabled) return;
    onUpdatePayload({
      ...payload,
      fields: buildCleanedFields(),
      notes: value,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleImageFile = async (file: File) => {
    if (disabled) return;
    setImageError(null);
    setIsProcessingImage(true);
    try {
      const processed = await processDnsScreenshotFile(file);
      updateFields({
        dnsHistoryScreenshotDataUrl: processed.dataUrl,
        dnsHistoryScreenshotName: processed.name,
        dnsHistoryScreenshotMeta: processed.meta,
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
              blob.name || `pasted-dns-history.${ext}`,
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
      dnsHistoryScreenshotDataUrl: undefined,
      dnsHistoryScreenshotName: undefined,
      dnsHistoryScreenshotMeta: undefined,
    });
  };

  return (
    <div tabIndex={-1} className="space-y-5 outline-none" onPaste={handlePaste}>
      {/* Section 1: DNS History Screenshot Attachment */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <span className="text-xs font-semibold text-slate-200">
              DNS History Screenshot (Optional)
            </span>
            <InfoPopover
              title="Manual DNS History Telemetry"
              definition={DNS_HISTORY_RULE_DEFINITION}
            />
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            disabled={disabled}
            onChange={handleFileInputChange}
            className="hidden"
            aria-label="Upload DNS history screenshot"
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
              aria-label={`Inspect DNS history screenshot${
                domainName ? ` for ${domainName}` : ''
              } in full resolution`}
              className="group relative h-20 w-36 shrink-0 overflow-hidden rounded border border-slate-700 bg-[#06090F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            >
              <img
                src={screenshotDataUrl}
                alt={`DNS history screenshot thumbnail${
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

      {/* Section 2: Notes */}
      <div>
        <div className="flex items-center gap-1.5 mb-1.5">
          <label
            htmlFor="m14-notes"
            className="text-xs font-semibold text-slate-200"
          >
            Notes
          </label>
          <InfoPopover
            title="DNS History Notes"
            definition="Record factual passive DNS observations—such as underlying infrastructure shifts, drop/catch transitions, aftermarket hopping, registrar parking, or ownership trail notes—without assigning automated scores or buy/pass verdicts."
          />
        </div>
        <textarea
          id="m14-notes"
          rows={2}
          disabled={disabled}
          value={notes}
          onChange={(e) => handleNotesChange(e.target.value)}
          placeholder={
            disabled
              ? 'Add or select a domain to record DNS history notes...'
              : `Record passive DNS observations, NS transitions, drop/catch shifts, or ownership trail notes${
                  domainName ? ` for ${domainName}` : ''
                }...`
          }
          className="w-full rounded-md border border-slate-800 bg-[#0B0F17] px-3 py-2 text-xs text-slate-200 placeholder:text-slate-600 focus:border-blue-500 focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed resize-y"
        />
      </div>

      {/* Full-Resolution Lightbox Modal */}
      {isLightboxOpen && screenshotDataUrl && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`DNS History Screenshot${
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
                alt={`Full-resolution DNS history screenshot${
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

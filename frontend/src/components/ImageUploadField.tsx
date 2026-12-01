import { useId, useRef, useState, type ChangeEvent } from "react";
import { ImagePlus, Loader2, X } from "lucide-react";
import { api, errorText, isValidMediaLocation, resolveMediaUrl } from "../services/api";

const MAX_UPLOAD_DIMENSION = 1400;
const COMPRESS_THRESHOLD_BYTES = 300 * 1024; // Only compress images larger than 300 KB
const JPEG_QUALITY = 0.84;

export interface ImageUploadFieldProps {
  label: string;
  value: string;
  onChange: (nextValue: string) => void;
  onUploaded?: () => void;
  required?: boolean;
  disabled?: boolean;
  maxLength?: number;
  placeholder?: string;
  helpText?: string;
  describedById?: string;
  previewMediaType?: "image" | "video";
}

/**
 * Downscales large camera-roll photos (JPEG/PNG/WebP) in the browser using an
 * offscreen HTML5 canvas before uploading, shrinking multi-megabyte phone photos
 * down to ~100-250 KB so uploads stay fast and database storage stays lean.
 */
async function compressImageIfNeeded(file: File): Promise<File> {
  const compressibleTypes = ["image/jpeg", "image/png", "image/webp"];
  if (file.size <= COMPRESS_THRESHOLD_BYTES || !compressibleTypes.includes(file.type)) {
    return file;
  }
  if (typeof document === "undefined" || typeof createImageBitmap !== "function") {
    return file;
  }

  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, MAX_UPLOAD_DIMENSION / Math.max(bitmap.width, bitmap.height));
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      bitmap.close();
      return file;
    }

    ctx.drawImage(bitmap, 0, 0, width, height);
    bitmap.close();

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", JPEG_QUALITY),
    );
    if (!blob || blob.size >= file.size) {
      return file;
    }

    const baseName = file.name.replace(/\.[^.]+$/, "") || "photo";
    return new File([blob], `${baseName}.jpg`, { type: "image/jpeg" });
  } catch {
    // Gracefully fall back to uploading the original file if canvas APIs fail.
    return file;
  }
}

/**
 * Reusable photo input combining:
 * 1. A standard text input for pasting http(s) URLs (or reviewing the uploaded media path).
 * 2. A "Choose photo from device" picker that compresses and uploads to POST /api/v1/media.
 * 3. A live preview thumbnail with a quick clear button.
 */
export function ImageUploadField({
  label,
  value,
  onChange,
  onUploaded,
  required = false,
  disabled = false,
  maxLength = 255,
  placeholder = "https://…",
  helpText,
  describedById,
  previewMediaType = "image",
}: ImageUploadFieldProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const autoHelpId = useId();
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  async function handleFileSelect(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    // Reset input so selecting the same file again after clearing still fires onChange.
    event.target.value = "";
    if (!file) return;

    setUploading(true);
    setUploadError(null);
    try {
      const prepared = await compressImageIfNeeded(file);
      const uploaded = await api.uploadMedia(prepared);
      onChange(uploaded.url);
      onUploaded?.();
    } catch (err) {
      setUploadError(errorText(err));
    } finally {
      setUploading(false);
    }
  }

  const showPreview = Boolean(value && previewMediaType === "image" && isValidMediaLocation(value));

  return (
    <div className="flex flex-col gap-2">
      <label>
        {label}
        <input
          type="text"
          value={value}
          required={required}
          maxLength={maxLength}
          disabled={disabled || uploading}
          placeholder={placeholder}
          aria-describedby={describedById ?? (helpText ? autoHelpId : undefined)}
          onChange={(e) => {
            setUploadError(null);
            onChange(e.target.value);
          }}
        />
      </label>

      <div className="flex flex-wrap items-center gap-2">
        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          aria-label="Choose image file from device"
          className="hidden"
          disabled={disabled || uploading}
          onChange={handleFileSelect}
        />
        <button
          type="button"
          className="secondary small inline-flex items-center gap-1.5"
          disabled={disabled || uploading}
          onClick={() => fileInputRef.current?.click()}
        >
          {uploading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Uploading photo…</span>
            </>
          ) : (
            <>
              <ImagePlus className="w-4 h-4" />
              <span>Upload from device / camera roll</span>
            </>
          )}
        </button>

        {value && !disabled && !uploading && (
          <button
            type="button"
            className="link-button small inline-flex items-center gap-1 text-stone-500 hover:text-stone-800"
            onClick={() => {
              setUploadError(null);
              onChange("");
            }}
          >
            <X className="w-3.5 h-3.5" />
            <span>Clear photo</span>
          </button>
        )}
      </div>

      {helpText && (
        <p className="small muted" id={describedById ?? autoHelpId}>
          {helpText}
        </p>
      )}

      {uploadError && (
        <p role="alert" className="error">
          {uploadError}
        </p>
      )}

      {showPreview && (
        <div className="mt-1">
          <img
            src={resolveMediaUrl(value)}
            alt="Selected preview"
            className="max-h-48 rounded-lg border border-stone-200 object-cover"
          />
        </div>
      )}
    </div>
  );
}

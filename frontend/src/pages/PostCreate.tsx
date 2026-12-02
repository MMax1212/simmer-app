import { useEffect, useRef, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { api, errorText, isValidMediaLocation } from "../services/api";
import { RecipeAttachmentPicker } from "../components/RecipeAttachmentPicker";
import { ErrorMessage } from "../components/ErrorMessage";
import { ImageUploadField } from "../components/ImageUploadField";

const MAX_CAPTION_LENGTH = 2000;
const MAX_MEDIA_URL_LENGTH = 1000;

/** Publish community posts separately from recipes; the server determines the author. */
export function PostCreate() {
  const navigate = useNavigate();
  const [caption, setCaption] = useState("");
  const [mediaUrl, setMediaUrl] = useState("");
  const [mediaType, setMediaType] = useState<"image" | "video">("image");
  const [recipeId, setRecipeId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const saving = useRef(false);
  const active = useRef(false);
  const captionInput = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    active.current = true;
    captionInput.current?.focus();
    return () => { active.current = false; };
  }, []);

  async function submit(event: FormEvent) {
    event.preventDefault();
    // A ref closes the gap before React disables the button on its next render.
    if (saving.current) return;
    if (!caption.trim() || caption.length > MAX_CAPTION_LENGTH) {
      setError(`Enter a caption of 1–${MAX_CAPTION_LENGTH} characters.`);
      return;
    }
    if (!isValidMediaLocation(mediaUrl) || mediaUrl.trim().length > MAX_MEDIA_URL_LENGTH) {
      setError("Enter a valid http or https URL, or upload a photo from your device.");
      return;
    }
    saving.current = true;
    setBusy(true);
    setError(null);
    try {
      // Author IDs never come from form input. Reuse central auth/session handling.
      await api.createPost({
        caption: caption.trim(), image_url: mediaUrl.trim(), media_type: mediaType,
        recipe_id: recipeId,
      });
    } catch (failure) {
      if (active.current) { setError(errorText(failure)); setBusy(false); }
      saving.current = false;
      return;
    }
    if (active.current) {
      // Following normally excludes your own posts; show the newly published post
      // in Global instead, using the feed's existing reload-on-mount behavior.
      navigate("/", { state: { notice: "Post published to the community!", feedMode: "global",
        noticeType: "success" } });
    }
  }

  return (
    <section className="card narrow" aria-labelledby="create-post-title">
      <h1 id="create-post-title">Create a post</h1>
      <p className="muted">Share what you’re cooking with the community.</p>
      <form onSubmit={submit}>
        <label>Caption
          <textarea ref={captionInput} value={caption} required maxLength={MAX_CAPTION_LENGTH}
            rows={4} disabled={busy} onChange={(event) => setCaption(event.target.value)} />
        </label>
        <label>Media type
          <select value={mediaType} disabled={busy}
            onChange={(event) => setMediaType(event.target.value as "image" | "video")}>
            <option value="image">Photo</option>
            <option value="video">Video</option>
          </select>
        </label>
        <ImageUploadField
          label="Photo or video URL"
          value={mediaUrl}
          onChange={setMediaUrl}
          onUploaded={() => setMediaType("image")}
          required
          maxLength={MAX_MEDIA_URL_LENGTH}
          disabled={busy}
          describedById="media-link-help"
          helpText="Upload a photo from your device/camera roll or paste a link to an existing photo or video."
          previewMediaType={mediaType}
        />
        <RecipeAttachmentPicker value={recipeId} onChange={setRecipeId} disabled={busy} />
        <ErrorMessage error={error} />
        <div className="row">
          <button type="submit" disabled={busy}>Publish post</button>
          <button type="button" className="secondary" disabled={busy}
            onClick={() => navigate("/profile")}>Cancel</button>
        </div>
        {busy && <p role="status">Publishing post…</p>}
      </form>
    </section>
  );
}

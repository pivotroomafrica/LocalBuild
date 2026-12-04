"use client";

import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import { PhotoCropper } from "@/components/expert/PhotoCropper";
import { PHOTO_PREVIEW_EVENT } from "@/components/expert/LiveProfilePreview";
import { removeExpertPhotoAction, uploadExpertPhotoAction, type ExpertActionState } from "@/lib/expert/actions";
import { Button } from "@/components/ui/Button";
import { FormMessage } from "@/components/ui/FormMessage";

const initialState: ExpertActionState = {};
const IMAGE_TYPES = ["image/jpeg", "image/jpg", "image/png", "image/webp"];

/** A pasted or dropped image as a named file the cropper can take. */
function asPhoto(file: File | null): File | null {
  if (!file || !IMAGE_TYPES.includes(file.type)) return null;
  const ext = file.type.split("/")[1] === "jpeg" ? "jpg" : file.type.split("/")[1];
  return file.name && file.name !== "image.png" ? file : new File([file], `pasted-photo.${ext}`, { type: file.type });
}

export function PhotoUpload({ currentPhotoUrl }: { currentPhotoUrl: string | null }) {
  const [state, formAction, isPending] = useActionState(uploadExpertPhotoAction, initialState);
  const [picked, setPicked] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [pasteNote, setPasteNote] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [removed, setRemoved] = useState(false);
  const [removing, startRemove] = useTransition();

  /** Removes the saved photo; the profile shows initials instead. */
  function removePhoto() {
    if (!window.confirm("Remove your photo? Your profile will show your initials instead.")) return;
    setPasteNote(null);
    startRemove(async () => {
      const result = await removeExpertPhotoAction();
      if (result.error) {
        setPasteNote(result.error);
        return;
      }
      setPreview(null);
      setRemoved(true);
      if (inputRef.current) inputRef.current.value = "";
      window.dispatchEvent(new CustomEvent(PHOTO_PREVIEW_EVENT, { detail: "" }));
    });
  }

  // Paste an image anywhere on the page (Ctrl+V / Cmd+V): a screenshot or
  // a photo copied from another app or website.
  useEffect(() => {
    const onPaste = (event: ClipboardEvent) => {
      const items = Array.from(event.clipboardData?.items ?? []);
      const image = items.find((item) => item.kind === "file" && item.type.startsWith("image/"));
      if (!image) return;
      event.preventDefault();
      const file = asPhoto(image.getAsFile());
      if (file) {
        setPasteNote(null);
        setPicked(file);
      } else {
        setPasteNote("That image type isn't supported. Copy a JPG, PNG or WebP image.");
      }
    };
    document.addEventListener("paste", onPaste);
    return () => document.removeEventListener("paste", onPaste);
  }, []);

  /** The "Paste" button: reads an image from the clipboard where allowed. */
  async function pasteFromClipboard() {
    setPasteNote(null);
    try {
      const entries = await navigator.clipboard.read();
      for (const entry of entries) {
        const type = entry.types.find((t) => IMAGE_TYPES.includes(t));
        if (type) {
          const blob = await entry.getType(type);
          const file = asPhoto(new File([blob], "image", { type }));
          if (file) return setPicked(file);
        }
      }
      setPasteNote("No image found. Copy a photo first, then press Paste.");
    } catch {
      setPasteNote("Your browser blocked reading the clipboard. Press Ctrl+V (Cmd+V on a Mac) instead.");
    }
  }

  useEffect(() => () => {
    if (preview) URL.revokeObjectURL(preview);
  }, [preview]);

  function handleChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    if (file) setPicked(file);
  }

  function cancelCrop() {
    setPicked(null);
    if (inputRef.current) inputRef.current.value = "";
  }

  // Put the cropped photo in the file input and upload it straight away.
  function applyCropped(cropped: File) {
    const input = inputRef.current;
    setPicked(null);
    if (!input) return;
    const transfer = new DataTransfer();
    transfer.items.add(cropped);
    input.files = transfer.files;
    const url = URL.createObjectURL(cropped);
    setRemoved(false);
    setPreview(url);
    window.dispatchEvent(new CustomEvent(PHOTO_PREVIEW_EVENT, { detail: url }));
    formRef.current?.requestSubmit();
  }

  const shown = preview ?? (removed ? null : currentPhotoUrl);

  return (
    <div
      className={dragging ? "photo-drop on flex items-center gap-4" : "photo-drop flex items-center gap-4"}
      onDragOver={(event) => {
        if (Array.from(event.dataTransfer.items).some((item) => item.kind === "file")) {
          event.preventDefault();
          setDragging(true);
        }
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(event) => {
        event.preventDefault();
        setDragging(false);
        const file = asPhoto(event.dataTransfer.files?.[0] ?? null);
        if (file) setPicked(file);
        else setPasteNote("That file type isn't supported. Use a JPG, PNG or WebP image.");
      }}
    >
      <div className="h-20 w-16 shrink-0 overflow-hidden rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)]">
        {shown ? (
          // eslint-disable-next-line @next/next/no-img-element -- private signed URL or local preview
          <img src={shown} alt="" className="h-full w-full object-cover" />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-center text-xs text-[var(--color-text-muted)]">
            No photo
          </div>
        )}
      </div>

      <form ref={formRef} action={formAction} className="flex flex-1 flex-col gap-2">
        <input
          ref={inputRef}
          type="file"
          name="photo"
          accept="image/jpeg,image/jpg,image/png,image/webp"
          required
          onChange={handleChange}
          className="text-sm text-[var(--color-text-muted)] file:mr-3 file:rounded-full file:border file:border-[var(--color-border)] file:bg-[var(--color-surface)] file:px-3 file:py-1.5 file:text-sm file:font-medium"
        />
        <div className="photo-paste">
          <button type="button" className="photo-paste-btn" onClick={() => void pasteFromClipboard()}>
            <span className="ms" aria-hidden="true">
              content_paste
            </span>
            Paste
          </button>
          <span>
            or press <kbd>Ctrl</kbd>+<kbd>V</kbd> to paste a copied photo, or drag one here
          </span>
        </div>
        <p className="text-xs text-[var(--color-text-muted)]">
          JPG, PNG or WebP. After choosing, you can move, zoom and rotate it to frame your face.
        </p>
        {pasteNote ? <FormMessage variant="error">{pasteNote}</FormMessage> : null}
        {state.error ? <FormMessage variant="error">{state.error}</FormMessage> : null}
        {state.success && !isPending ? <FormMessage variant="success">Photo updated.</FormMessage> : null}
        {isPending ? <p className="text-sm text-[var(--color-text-muted)]">Uploading…</p> : null}
        {shown && !isPending ? (
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="secondary" onClick={() => inputRef.current?.click()} className="sm:w-auto">
              Choose a different photo
            </Button>
            <Button type="button" variant="secondary" onClick={removePhoto} disabled={removing} className="sm:w-auto">
              {removing ? "Removing…" : "Remove photo"}
            </Button>
          </div>
        ) : null}
      </form>

      {picked ? <PhotoCropper file={picked} onCancel={cancelCrop} onDone={applyCropped} /> : null}
    </div>
  );
}

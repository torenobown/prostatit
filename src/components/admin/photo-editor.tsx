"use client";

import { useRef, useState } from "react";
import { ArrowLeft, ArrowRight, ImagePlus, Trash2 } from "lucide-react";
import { Photo } from "@/components/profiles/photo";
import type { ProfilePhoto } from "@/profiles/mock";

async function preparePhoto(file: File): Promise<ProfilePhoto> {
  if (!["image/jpeg", "image/png", "image/avif", "image/webp"].includes(file.type) || file.size > 18_000_000) {
    throw new Error("Unsupported photo");
  }
  const image = await createImageBitmap(file);
  try {
    const height = image.width / image.height < .775 ? 960 : 900;
    const width = 720;
    const crop = Math.min(image.width / width, image.height / height);
    const sw = width * crop;
    const sh = height * crop;
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Canvas unavailable");
    context.drawImage(image, (image.width - sw) / 2, (image.height - sh) / 2, sw, sh, 0, 0, width, height);
    const src = canvas.toDataURL("image/webp", .84);
    if (!src.startsWith("data:image/webp")) throw new Error("WebP unavailable");
    return { id: crypto.randomUUID(), src, alt: "Фото анкеты", width, height };
  } finally {
    image.close();
  }
}

export function PhotoEditor({ photos, coverId, onChange, onProcessing, error }: {
  photos: ProfilePhoto[];
  coverId: string;
  onChange: (photos: ProfilePhoto[], coverId: string) => void;
  onProcessing: (processing: boolean) => void;
  error?: string;
}) {
  const [uploading, setUploading] = useState(false);
  const [dropActive, setDropActive] = useState(false);
  const [feedback, setFeedback] = useState("");
  const moving = useRef<string | null>(null);

  async function add(files: FileList | File[]) {
    if (uploading || !files.length) return;
    const remaining = 10 - photos.length;
    if (!remaining) { setFeedback("В анкете может быть до 10 фото."); return; }
    setUploading(true);
    onProcessing(true);
    setFeedback("");
    try {
      const results = await Promise.allSettled(Array.from(files).slice(0, remaining).map(preparePhoto));
      const accepted = results.flatMap((result) => result.status === "fulfilled" ? [result.value] : []);
      if (accepted.length) onChange([...photos, ...accepted], coverId || accepted[0].id);
      if (results.length !== accepted.length) setFeedback("Часть файлов не открылась. Добавляйте JPEG, PNG, AVIF или WebP до 18 МБ.");
      else if (files.length > remaining) setFeedback("Добавлены первые фото, которые поместились. Лимит — 10.");
    } finally {
      setUploading(false);
      onProcessing(false);
    }
  }

  function reorder(fromId: string, to: number) {
    const from = photos.findIndex(({ id }) => id === fromId);
    if (from < 0 || from === to || to < 0 || to >= photos.length) return;
    const list = [...photos];
    list.splice(to, 0, ...list.splice(from, 1));
    onChange(list, coverId);
    setFeedback(`Фото перемещено на позицию ${to + 1}.`);
  }

  return (
    <div>
      <label id="edit-photos" className={`upload-target${dropActive ? " upload-over" : ""}`}
        onDragOver={(event) => {
          if (event.dataTransfer.types.includes("Files")) { event.preventDefault(); setDropActive(true); }
        }}
        onDragLeave={() => setDropActive(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDropActive(false);
          void add(event.dataTransfer.files);
        }}>
        <ImagePlus size={23} aria-hidden="true" />
        <span>{uploading ? "Обрабатываем фотографии…" : "Добавить фото"}</span>
        <small>Выберите файлы или перетащите их сюда · {photos.length} из 10</small>
        <input type="file" accept="image/jpeg,image/png,image/avif,image/webp" multiple disabled={uploading}
          aria-invalid={Boolean(error)} aria-describedby={error ? "error-photos" : undefined}
          className="sr-only" onChange={(event) => {
            const files = Array.from(event.target.files ?? []);
            event.target.value = "";
            void add(files);
          }} />
      </label>
      {error ? <p id="error-photos" className="field-error">{error}</p> : null}
      <p className={feedback ? "photo-feedback" : "sr-only"} role="status">{feedback}</p>
      {photos.length || uploading ? <ol className="edit-photo-grid">
        {photos.map((photo, index) => (
          <li key={photo.id} className={photo.id === coverId ? "selected-cover" : undefined} onDragOver={(event) => {
            if (moving.current !== null) event.preventDefault();
          }} onDrop={(event) => {
            if (moving.current === null) return;
            event.preventDefault();
            reorder(moving.current, index);
            moving.current = null;
          }}>
            <div draggable={!uploading} className="photo-drag" onDragStart={(event) => {
              moving.current = photo.id;
              event.dataTransfer.effectAllowed = "move";
              event.dataTransfer.setData("text/x-profile-photo", photo.id);
            }} onDragEnd={() => { moving.current = null; }}>
              <Photo photo={photo} />
            </div>
            <label className="cover-choice">
              <input type="radio" name="cover" checked={photo.id === coverId} disabled={uploading}
                aria-label={`Выбрать фото ${index + 1} как обложку`} onChange={() => onChange(photos, photo.id)} />
              {photo.id === coverId ? "Обложка" : "На обложку"}
            </label>
            <div className="photo-actions">
              <button type="button" className="icon-action" disabled={uploading || index === 0} aria-label={`Фото ${index + 1} левее`}
                onClick={() => reorder(photo.id, index - 1)}><ArrowLeft size={15} aria-hidden="true" /></button>
              <button type="button" className="icon-action" disabled={uploading || index === photos.length - 1} aria-label={`Фото ${index + 1} правее`}
                onClick={() => reorder(photo.id, index + 1)}><ArrowRight size={15} aria-hidden="true" /></button>
              <button type="button" className="icon-action danger" disabled={uploading} aria-label={`Удалить фото ${index + 1}`}
                onClick={() => {
                  const next = photos.filter(({ id }) => id !== photo.id);
                  onChange(next, coverId === photo.id ? next[0]?.id ?? "" : coverId);
                }}><Trash2 size={15} aria-hidden="true" /></button>
            </div>
          </li>
        ))}
        {uploading ? <li className="skeleton skeleton-photo" aria-label="Загружаем фото…" aria-busy="true" /> : null}
      </ol> : null}
    </div>
  );
}

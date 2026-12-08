"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { Images, Maximize2 } from "lucide-react";
import type { ProfilePhoto } from "@/profiles/mock";
import { Photo } from "./photo";

const Lightbox = dynamic(() => import("./lightbox"), {
  ssr: false,
  loading: () => <div className="toast" role="status">Открываем галерею…</div>,
});

export function Gallery({ photos, coverId }: { photos: ProfilePhoto[]; coverId: string }) {
  const [index, setIndex] = useState<number | null>(null);
  const coverIndex = Math.max(0, photos.findIndex(({ id }) => id === coverId));
  const others = photos.map((photo, position) => ({ photo, position })).filter(({ position }) => position !== coverIndex);

  return (
    <>
      <div className="profile-gallery">
        <button type="button" className="gallery-cover" onClick={() => setIndex(coverIndex)} aria-label="Открыть галерею">
          <Photo photo={photos[coverIndex]} priority />
          <span className="gallery-count"><Images size={15} aria-hidden="true" />{photos.length} фото <Maximize2 size={14} aria-hidden="true" /></span>
        </button>
        <div className="gallery-thumbs" aria-label="Другие фото">
          {others.map(({ photo, position }) => (
            <button type="button" key={photo.id} onClick={() => setIndex(position)} aria-label={`Открыть фото ${position + 1}`}>
              <Photo photo={photo} decorative />
            </button>
          ))}
        </div>
      </div>
      {index === null ? null : <Lightbox photos={photos} initialIndex={index} onDismiss={() => setIndex(null)} />}
    </>
  );
}

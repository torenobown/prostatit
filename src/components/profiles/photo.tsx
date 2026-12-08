import type { ProfilePhoto } from "@/profiles/mock";

export function Photo({ photo, priority = false, decorative = false, className }: {
  photo?: ProfilePhoto;
  priority?: boolean;
  decorative?: boolean;
  className?: string;
}) {
  return (
    <span className={`photo-frame ${className ?? ""}`} style={photo ? { aspectRatio: `${photo.width} / ${photo.height}` } : undefined}>
      {photo ? (
        // Already sized WebP files or locally processed uploads.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={photo.src} alt={decorative ? "" : photo.alt} width={photo.width} height={photo.height}
          loading={priority ? "eager" : "lazy"} fetchPriority={priority ? "high" : "auto"} decoding="async" />
      ) : <span aria-hidden={decorative}>Фото нет</span>}
    </span>
  );
}

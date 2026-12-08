"use client";

import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useRef, useState, type PointerEvent, type ReactNode } from "react";
import type { ProfilePhoto } from "@/profiles/mock";
import { Photo } from "./photo";

export function CardCarousel({ photos, coverId, href, label, priority, children }: {
  photos: ProfilePhoto[];
  coverId: string;
  href: string;
  label: string;
  priority?: boolean;
  children: ReactNode;
}) {
  const coverIndex = Math.max(0, photos.findIndex((photo) => photo.id === coverId));
  const [index, setIndex] = useState(coverIndex);
  const gesture = useRef<{ id: number; x: number; y: number } | null>(null);
  const suppressClick = useRef(false);
  const count = photos.length;
  const canSlide = count > 1;
  const activeIndex = Math.min(index, count - 1);

  function move(step: number) {
    setIndex((previous) => (previous + step + count) % count);
  }

  function followPointer(event: PointerEvent<HTMLDivElement>) {
    if (!canSlide || event.pointerType !== "mouse" || event.buttons !== 0) return;
    const { left, width } = event.currentTarget.getBoundingClientRect();
    const position = Math.floor((event.clientX - left) / width * count);
    setIndex(Math.max(0, Math.min(position, count - 1)));
  }

  function startSwipe(event: PointerEvent<HTMLDivElement>) {
    if (!canSlide || event.pointerType !== "touch" || !event.isPrimary) return;
    gesture.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
  }

  function finishSwipe(event: PointerEvent<HTMLDivElement>) {
    const start = gesture.current;
    if (!start || start.id !== event.pointerId) return;
    gesture.current = null;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    if (Math.abs(dx) < 36 || Math.abs(dx) <= Math.abs(dy)) return;
    suppressClick.current = true;
    move(dx < 0 ? 1 : -1);
  }

  return (
    <div className="card-carousel">
      <Link href={href} prefetch={false} aria-label={label} className="profile-card-link"
        onPointerDown={() => { suppressClick.current = false; }}
        onClick={(event) => {
          if (suppressClick.current && event.detail > 0) event.preventDefault();
          suppressClick.current = false;
        }}
        onKeyDown={(event) => {
          if (!canSlide || (event.key !== "ArrowLeft" && event.key !== "ArrowRight")) return;
          event.preventDefault();
          move(event.key === "ArrowLeft" ? -1 : 1);
        }}>
        <div className="profile-card-image" onPointerMove={followPointer} onPointerDown={startSwipe} onPointerUp={finishSwipe}
          onPointerCancel={() => { gesture.current = null; }} onDragStart={(event) => event.preventDefault()}>
          <Photo photo={photos[activeIndex]} priority={priority && activeIndex === coverIndex} decorative />
        </div>
        {children}
      </Link>
      {canSlide ? <div className="card-carousel-overlay">
        <button type="button" className="carousel-arrow carousel-prev" aria-label="Предыдущее фото" onClick={() => move(-1)}>
          <ChevronLeft size={20} aria-hidden="true" />
        </button>
        <button type="button" className="carousel-arrow carousel-next" aria-label="Следующее фото" onClick={() => move(1)}>
          <ChevronRight size={20} aria-hidden="true" />
        </button>
        <span className="carousel-progress" aria-hidden="true">
          {photos.map((photo, position) => (
            <span key={photo.id} className="carousel-progress-segment" data-current={position === activeIndex || undefined} />
          ))}
        </span>
        <span className="sr-only" role="status">Фото {activeIndex + 1} из {count}</span>
      </div> : null}
    </div>
  );
}

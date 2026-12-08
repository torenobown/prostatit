"use client";

import { useRef, useState } from "react";
import { X } from "lucide-react";
import Viewer, { useController } from "yet-another-react-lightbox";
import Counter from "yet-another-react-lightbox/plugins/counter";
import Fullscreen from "yet-another-react-lightbox/plugins/fullscreen";
import "yet-another-react-lightbox/styles.css";
import "yet-another-react-lightbox/plugins/counter.css";
import type { ProfilePhoto } from "@/profiles/mock";

const plugins = [Counter, Fullscreen];
const labels = {
  Lightbox: "Галерея фотографий",
  Close: "Закрыть галерею",
  Previous: "Предыдущее фото",
  Next: "Следующее фото",
  Carousel: "Карусель",
  Slide: "Фото",
  "Photo gallery": "Фотографии",
  "{index} of {total}": "{index} из {total}",
  "Enter Fullscreen": "Во весь экран",
  "Exit Fullscreen": "Выйти из полноэкранного режима",
};

function CloseButton() {
  const { close } = useController();
  const touch = useRef<{ id: number; x: number; y: number } | null>(null);
  const closing = useRef(false);

  function dismiss() {
    if (closing.current) return;
    closing.current = true;
    close();
  }

  return <button type="button" className="yarl__button" aria-label={labels.Close} title={labels.Close}
    onClick={dismiss}
    onPointerDown={(event) => {
      if (event.pointerType === "touch" && event.isPrimary) {
        touch.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
      }
    }}
    onPointerUp={(event) => {
      const start = touch.current;
      if (!start || start.id !== event.pointerId) return;
      touch.current = null;
      if (Math.hypot(event.clientX - start.x, event.clientY - start.y) <= 12) dismiss();
    }}
    onPointerCancel={() => { touch.current = null; }}>
    <X className="yarl__icon" aria-hidden="true" />
  </button>;
}

export default function Lightbox({ photos, initialIndex, onDismiss }: {
  photos: ProfilePhoto[];
  initialIndex: number;
  onDismiss: () => void;
}) {
  const [open, setOpen] = useState(true);

  return (
    <Viewer
      open={open}
      close={() => setOpen(false)}
      on={{ exited: onDismiss }}
      index={initialIndex}
      slides={photos}
      className="profile-lightbox"
      labels={labels}
      plugins={plugins}
      counter={{ separator: "из" }}
      controller={{ aria: true }}
      carousel={{
        padding: 0,
        preload: 1,
        imageFit: "contain",
        imageProps: { style: { width: "100%", height: "100%", maxWidth: "100%", maxHeight: "100%" } },
      }}
      render={{
        buttonClose: () => <CloseButton />,
        ...(photos.length === 1 ? { buttonPrev: () => null, buttonNext: () => null } : {}),
      }}
    />
  );
}

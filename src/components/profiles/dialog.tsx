"use client";

import { useEffect, useRef, type ComponentProps } from "react";

export function Dialog({ active = true, onDismiss, children, ...props }: Omit<ComponentProps<"dialog">, "open"> & {
  active?: boolean;
  onDismiss: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (!active) return;
    const dialog = ref.current;
    const previousFocus = document.activeElement;
    dialog?.showModal();
    return () => {
      dialog?.close();
      if (previousFocus instanceof HTMLElement && document.contains(previousFocus)) previousFocus.focus();
    };
  }, [active]);

  return (
    <dialog {...props} ref={ref}
      onCancel={(event) => { event.preventDefault(); onDismiss(); }}
      onClick={(event) => { if (event.target === event.currentTarget) onDismiss(); }}>
      {children}
    </dialog>
  );
}

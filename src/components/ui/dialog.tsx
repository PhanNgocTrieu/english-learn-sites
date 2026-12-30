"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";

type DialogProps = { open: boolean; title: string; onClose: () => void; children: ReactNode; actions: ReactNode };

/** Dùng <dialog> của trình duyệt: giữ focus bên trong, đóng bằng Esc, trả focus về nút đã mở. */
export function Dialog({ open, title, onClose, children, actions }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (open && !dialog?.open) dialog?.showModal();
    if (!open && dialog?.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClose={onClose}
      className="m-auto max-h-[calc(100dvh-2rem)] w-[min(28rem,calc(100vw-2rem))] overflow-y-auto rounded-md bg-page p-6 text-ink backdrop:bg-ink/50"
    >
      <h2 id={titleId} className="text-xl font-semibold">
        {title}
      </h2>
      <div className="mt-2">{children}</div>
      <div className="mt-6 flex flex-wrap justify-end gap-3">{actions}</div>
    </dialog>
  );
}

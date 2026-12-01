"use client";

import { useEffect, useRef, useState, type RefObject } from "react";

/** Longest exit animation (globals.css), in case the browser never reports its end. */
const EXIT_MS = 320;

interface DialogApi {
  ref: RefObject<HTMLDialogElement | null>;
  /** Content stays rendered while the dialog animates out. */
  rendered: boolean;
  state: "open" | "closing";
  /** Esc and backdrop clicks ask the parent to close, so the exit can animate. */
  props: {
    onCancel: (event: React.SyntheticEvent<HTMLDialogElement>) => void;
    onClick: (event: React.MouseEvent<HTMLDialogElement>) => void;
  };
}

/**
 * Drives a native <dialog> (focus trap, Esc, focus returns to the trigger) with an entrance and
 * an exit animation. The browser's own close would drop it instantly, so closing waits for the
 * exit to finish first.
 */
export function useDialog(open: boolean, onClose: () => void): DialogApi {
  const ref = useRef<HTMLDialogElement>(null);
  const [rendered, setRendered] = useState(open);
  if (open && !rendered) setRendered(true);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open) {
      if (!dialog.open) dialog.showModal();
      return;
    }
    if (!dialog.open) return;
    let done = false;
    const finish = (): void => {
      if (done) return;
      done = true;
      dialog.close();
      setRendered(false);
    };
    const timer = setTimeout(finish, EXIT_MS);
    dialog.addEventListener("animationend", finish, { once: true });
    return () => {
      clearTimeout(timer);
      dialog.removeEventListener("animationend", finish);
      finish();
    };
  }, [open]);

  return {
    ref,
    rendered,
    state: open ? "open" : "closing",
    props: {
      onCancel: (event) => {
        event.preventDefault();
        onClose();
      },
      onClick: (event) => {
        if (event.target === ref.current) onClose();
      },
    },
  };
}

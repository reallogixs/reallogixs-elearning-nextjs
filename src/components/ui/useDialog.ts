"use client";

import { useEffect, useRef, useState, type RefObject } from "react";

import { CSS_EASE, DURATION } from "@/lib/motion";

/** How the panel moves in; it leaves the same way, reversed. */
export type DialogMotion = "left" | "right" | "rise";

const FROM: Record<DialogMotion, Keyframe> = {
  left: { transform: "translateX(-100%)" },
  right: { transform: "translateX(100%)" },
  rise: { opacity: 0, transform: "translateY(16px) scale(0.98)" },
};
const AT_REST: Keyframe = { opacity: 1, transform: "none" };
const FADE: Keyframe = { opacity: 0 };
const EXIT_MS = 260;
const REDUCED_MS = 160;

interface DialogApi {
  ref: RefObject<HTMLDialogElement | null>;
  /** Content stays rendered while the dialog animates out. */
  rendered: boolean;
  /** Esc and backdrop clicks ask the parent to close, so the exit can animate. */
  props: {
    tabIndex: -1;
    onCancel: (event: React.SyntheticEvent<HTMLDialogElement>) => void;
    onClick: (event: React.MouseEvent<HTMLDialogElement>) => void;
  };
}

function reducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** Runs on the panel and its backdrop. Safari doesn't start CSS animations on a dialog reliably. */
function play(dialog: HTMLDialogElement, motion: DialogMotion, entering: boolean): Animation {
  const reduced = reducedMotion();
  const away = reduced ? FADE : FROM[motion];
  const frames = entering ? [away, AT_REST] : [AT_REST, away];
  const timing: KeyframeAnimationOptions = {
    duration: reduced ? REDUCED_MS : entering ? DURATION.base * 1000 : EXIT_MS,
    easing: entering ? CSS_EASE.outExpo : CSS_EASE.standard,
    fill: entering ? "none" : "forwards",
  };
  try {
    dialog.animate(entering ? [FADE, { opacity: 1 }] : [{ opacity: 1 }, FADE], {
      ...timing,
      easing: CSS_EASE.standard,
      pseudoElement: "::backdrop",
    });
  } catch {
    // Older browsers can't animate the backdrop; the panel still moves.
  }
  return dialog.animate(frames, timing);
}

/**
 * Drives a native <dialog> (focus trap, Esc, focus returns to the trigger) with an entrance and
 * an exit. Focus goes to the panel itself, so no button or link shows a focus ring on open;
 * Tab then moves through it as usual.
 */
export function useDialog(open: boolean, onClose: () => void, motion: DialogMotion): DialogApi {
  const ref = useRef<HTMLDialogElement>(null);
  const [rendered, setRendered] = useState(open);
  if (open && !rendered) setRendered(true);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open) {
      if (dialog.open) return;
      // Off screen before it is shown, so a busy first frame (iOS locking the page, a heavy
      // background) can't swallow the slide: it starts from here once the panel is on screen.
      const start = reducedMotion() ? FADE : FROM[motion];
      Object.assign(dialog.style, {
        transform: start.transform ?? "",
        opacity: String(start.opacity ?? ""),
      });
      dialog.showModal();
      dialog.focus();
      let frame = requestAnimationFrame(() => {
        frame = requestAnimationFrame(() => {
          dialog.style.removeProperty("transform");
          dialog.style.removeProperty("opacity");
          play(dialog, motion, true);
        });
      });
      return () => {
        cancelAnimationFrame(frame);
        dialog.style.removeProperty("transform");
        dialog.style.removeProperty("opacity");
      };
    }
    if (!dialog.open) return;
    let done = false;
    const finish = (): void => {
      if (done) return;
      done = true;
      dialog.getAnimations().forEach((animation) => animation.cancel());
      dialog.close();
      setRendered(false);
    };
    const exit = play(dialog, motion, false);
    exit.finished.then(finish, finish);
    // If the page is hidden, animations may never finish.
    const timer = setTimeout(finish, EXIT_MS + 200);
    return () => {
      clearTimeout(timer);
      finish();
    };
  }, [open, motion]);

  return {
    ref,
    rendered,
    props: {
      tabIndex: -1,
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

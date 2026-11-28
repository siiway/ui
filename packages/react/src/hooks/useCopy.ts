import { useEffect, useRef, useState } from "react";

export type CopyState = "idle" | "copied" | "failed";

/** Copy text to the clipboard and report how it went for a moment, so the
 *  control can say "Copied" — or "Copy failed" when clipboard access is
 *  denied (permission, insecure context), rather than claiming success.
 *  `copy` takes the text, or a function that returns it, called as it copies:
 *  for a value only known then, such as what a code block shows. */
export function useCopy(resetMs = 1500) {
  const [state, setState] = useState<CopyState>("idle");
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  function flash(next: CopyState) {
    // A second copy starts its own moment, not the rest of the first.
    clearTimeout(timer.current);
    setState(next);
    timer.current = setTimeout(() => setState("idle"), resetMs);
  }
  // Up to the first await, this runs in the click that called it, as Safari
  // needs. No clipboard (a plain-http page) or a throwing `text` is a failure.
  async function copy(text: string | (() => string)) {
    try {
      await navigator.clipboard.writeText(typeof text === "function" ? text() : text);
      flash("copied");
    } catch {
      flash("failed");
    }
  }
  return { state, copy };
}

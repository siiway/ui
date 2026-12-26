import { useEffect, useRef, useState } from "react";
import { reportCopyFailure, writeClipboard } from "./clipboard.js";

export type CopyState = "idle" | "copied" | "failed";

/** Copy text to the clipboard and report how it went for a moment, so the
 *  control can say "Copied" — or "Copy failed" when clipboard access is
 *  denied (permission, insecure context), rather than claiming success.
 *  `copy` takes the text, or a function that returns it, called as it copies:
 *  for a value only known then, such as what a code block shows. It resolves
 *  to how that copy went. */
export function useCopy(resetMs = 1500) {
  const [state, setState] = useState<CopyState>("idle");
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  // The latest copy: only it reports, so an earlier one that settles later
  // can't replace its outcome.
  const latest = useRef(0);
  useEffect(
    () => () => {
      clearTimeout(timer.current);
      latest.current++;
    },
    [],
  );
  function flash(next: CopyState) {
    // A second copy starts its own moment, not the rest of the first.
    clearTimeout(timer.current);
    setState(next);
    timer.current = setTimeout(() => setState("idle"), resetMs);
  }
  // Up to the first await, this runs in the click that called it, as Safari
  // needs. The shared writer falls back when the Clipboard API is unavailable.
  async function copy(text: string | (() => string)): Promise<"copied" | "failed"> {
    const id = ++latest.current;
    clearTimeout(timer.current);
    let value: string;
    try {
      value = typeof text === "function" ? text() : text;
    } catch {
      reportCopyFailure("text-unavailable");
      if (id === latest.current) flash("failed");
      return "failed";
    }
    let outcome: "copied" | "failed";
    try {
      await writeClipboard(value);
      outcome = "copied";
    } catch {
      outcome = "failed";
    }
    if (id === latest.current) flash(outcome);
    return outcome;
  }
  return { state, copy };
}

export function reportCopyFailure(
  reason:
    | "text-unavailable"
    | "clipboard-unavailable"
    | "clipboard-rejected"
    | "fallback-rejected"
    | "fallback-error"
    | "restore-failed"
    | "markdown-unavailable"
    | "markdown-open-failed"
    | "window-unavailable",
): void {
  console.warn(`[SiiWay UI] copy failed: ${reason}`);
}

export async function writeClipboard(text: string, target?: Document): Promise<void> {
  const doc = target ?? (typeof document === "undefined" ? undefined : document);
  let failure:
    | "clipboard-unavailable"
    | "clipboard-rejected"
    | "fallback-rejected"
    | "fallback-error"
    | undefined;
  try {
    const nav =
      doc?.defaultView?.navigator ?? (typeof navigator === "undefined" ? undefined : navigator);
    if (doc?.defaultView?.isSecureContext !== false && nav?.clipboard?.writeText) {
      try {
        await nav.clipboard.writeText(text);
        return;
      } catch {
        if (!doc) throw new Error("clipboard-rejected");
      }
    }
    if (!doc?.body || typeof doc.execCommand !== "function") {
      throw new Error("clipboard-unavailable");
    }
    const active = doc.activeElement;
    const selection = doc.getSelection();
    const ranges = selection
      ? Array.from({ length: selection.rangeCount }, (_, i) => selection.getRangeAt(i).cloneRange())
      : [];
    const input =
      active && "selectionStart" in active && "setSelectionRange" in active
        ? (active as HTMLInputElement | HTMLTextAreaElement)
        : undefined;
    const start = input?.selectionStart;
    const end = input?.selectionEnd;
    const direction = input?.selectionDirection;
    const textarea = doc.createElement("textarea");
    textarea.value = text;
    textarea.readOnly = true;
    textarea.tabIndex = -1;
    textarea.style.cssText =
      "position:fixed;top:0;left:0;width:1px;height:1px;opacity:0;pointer-events:none";
    const container = active?.closest('[role="dialog"], [role="alertdialog"], dialog') ?? doc.body;
    try {
      container.appendChild(textarea);
      textarea.focus({ preventScroll: true });
      textarea.select();
      textarea.setSelectionRange(0, text.length);
      if (!doc.execCommand("copy")) throw new Error("fallback-rejected");
    } finally {
      textarea.remove();
      try {
        if (active?.isConnected && "focus" in active) {
          (active as HTMLElement).focus({ preventScroll: true });
        }
        if (selection) {
          selection.removeAllRanges();
          for (const range of ranges) selection.addRange(range);
        }
        if (input?.isConnected && start != null && end != null) {
          input.setSelectionRange(start, end, direction ?? undefined);
        }
      } catch {
        reportCopyFailure("restore-failed");
      }
    }
  } catch (error) {
    const reason = error instanceof Error ? error.message : "";
    failure =
      reason === "clipboard-unavailable" ||
      reason === "clipboard-rejected" ||
      reason === "fallback-rejected"
        ? reason
        : "fallback-error";
  }
  if (failure) {
    reportCopyFailure(failure);
    throw new Error(failure);
  }
}

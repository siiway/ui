import {
  Button,
  Dialog,
  DialogSurface,
  DialogTitle,
  DialogContent,
  DialogActions,
  OverlayDrawer,
  makeStyles,
  tokens,
} from "@fluentui/react-components";
import { DismissRegular } from "@fluentui/react-icons";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useUiStrings } from "../provider/context.js";

const useStyles = makeStyles({
  surface: {
    display: "flex",
    flexDirection: "column",
    gap: tokens.spacingVerticalM,
    width: "min(640px, 100vw)",
    maxWidth: "100vw",
    maxHeight: "100dvh",
    "@media (prefers-reduced-motion: reduce)": { animation: "none", transition: "none" },
  },
  backdrop: { backgroundColor: tokens.colorBackgroundOverlay },
  warning: {
    alignItems: "center",
    flexWrap: "wrap",
    gap: tokens.spacingHorizontalS,
    padding: tokens.spacingHorizontalS,
    backgroundColor: tokens.colorStatusWarningBackground1,
    borderRadius: tokens.borderRadiusMedium,
    flexShrink: 0,
  },
  actions: {
    display: "flex",
    flexWrap: "wrap",
    gap: tokens.spacingHorizontalS,
    justifyContent: "flex-end",
  },
});
export interface FormOverlayProps {
  /** Controlled visibility. */
  open: boolean;
  /** Requests closure after any necessary confirmation. */
  onClose: () => void;
  /** Visible heading. */
  title: string;
  /** Independently scrolling form. */
  children: ReactNode;
  /** Render actions with an explicit cancel callback that discards immediately. */
  actions?: (cancel: () => void) => ReactNode;
  /** Presentation of the same stable form tree. */
  mode?: "popup" | "drawer";
  /** Compare the draft with the saved values before setting this. */
  dirty?: boolean;
  /** Maximum surface width in pixels. Defaults to `640`. */
  width?: number;
  /** Shows the header close button. Defaults to `!actions`. */
  showClose?: boolean;
}
export function FormOverlay({
  open,
  onClose,
  title,
  children,
  actions,
  mode,
  dirty,
  width = 640,
  showClose = !actions,
}: FormOverlayProps) {
  const surfaceWidth = `min(${Number.isFinite(width) && width > 0 ? width : 640}px, 100vw)`;
  const styles = useStyles();
  const strings = useUiStrings();
  const [warn, setWarn] = useState(0);
  const surface = useRef<HTMLDivElement>(null);
  const lastField = useRef<HTMLElement | null>(null);
  const warning = !!dirty && warn > 0;
  if (warn && (!open || !dirty)) setWarn(0);
  const opener = useRef<HTMLElement | null>(null);
  const wasOpen = useRef(false);
  useEffect(() => {
    if (open) {
      wasOpen.current = true;
      return;
    }
    const remember = () => {
      const active = document.activeElement;
      if (
        active instanceof HTMLElement &&
        active !== document.body &&
        !surface.current?.contains(active)
      )
        opener.current = active;
    };
    let frame = 0;
    if (wasOpen.current) {
      wasOpen.current = false;
      const target = opener.current;
      frame = requestAnimationFrame(() => {
        const active = document.activeElement;
        if (
          target?.isConnected &&
          (active === document.body ||
            active === null ||
            (surface.current?.contains(active) ?? false))
        )
          target.focus();
        remember();
      });
    } else {
      remember();
    }
    document.addEventListener("focusin", remember);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      document.removeEventListener("focusin", remember);
    };
  }, [open]);
  function requestDismiss() {
    if (!dirty) return onClose();
    setWarn((n) => n + 1);
  }
  useEffect(() => {
    if (!warn) return;
    const node = surface.current;
    if (
      node?.animate &&
      !node.ownerDocument.defaultView?.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      const shake = node.animate(
        [0, -6, 5, -4, 2, 0].map((x) => ({ translate: `${x}px 0` })),
        { duration: 300, easing: "ease-out" },
      );
      return () => shake.cancel();
    }
  }, [warn]);
  const content = (
    <>
      <DialogTitle
        action={
          !showClose ? null : (
            <Button
              type="button"
              appearance="subtle"
              aria-label={strings.close}
              icon={<DismissRegular />}
              onClick={requestDismiss}
            />
          )
        }
      >
        {title}
      </DialogTitle>
      <DialogContent
        onFocusCapture={(e) => {
          lastField.current = e.target;
        }}
        style={{
          flex: "1 1 auto",
          alignSelf: "stretch",
          width: "100%",
          boxSizing: "border-box",
          minWidth: 0,
          minHeight: 0,
          overflowY: "auto",
        }}
      >
        {children}
      </DialogContent>
      <div className={styles.warning} style={{ display: warning ? "flex" : "none" }}>
        <span role="alert" style={{ flex: "1 1 150px" }}>
          {warning ? strings.unsavedChanges : ""}
        </span>
        <Button
          type="button"
          appearance="subtle"
          onClick={() => {
            setWarn(0);
            if (lastField.current?.isConnected) {
              lastField.current.focus();
            } else {
              const fallback = surface.current?.querySelector<HTMLElement>(
                'input,select,textarea,button:not([disabled]),[tabindex]:not([tabindex="-1"])',
              );
              (fallback ?? surface.current)?.focus();
            }
          }}
        >
          {strings.keepEditing}
        </Button>
        <Button type="button" onClick={onClose}>
          {strings.discardChanges}
        </Button>
      </div>
      {actions && <DialogActions className={styles.actions}>{actions(onClose)}</DialogActions>}
    </>
  );
  const props = {
    open,
    onOpenChange: (_: unknown, data: { open: boolean }) => {
      if (!data.open) requestDismiss();
    },
  };
  const frame = {
    className: styles.surface,
    backdrop: { className: styles.backdrop },
    ref: surface,
    tabIndex: -1,
    "aria-label": title,
  };
  if (mode === "drawer")
    return (
      <OverlayDrawer
        {...props}
        {...frame}
        position="end"
        size="medium"
        style={{
          width: surfaceWidth,
          padding: tokens.spacingHorizontalXXL,
          boxSizing: "border-box",
        }}
      >
        {content}
      </OverlayDrawer>
    );
  return (
    <Dialog {...props}>
      <DialogSurface {...frame} style={{ width: surfaceWidth }}>
        {content}
      </DialogSurface>
    </Dialog>
  );
}

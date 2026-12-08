// An app's frame: a sidebar beside the page, which below a width becomes a
// drawer that slides in over it. Prism's layout, which Vellum and Glint built
// with Fluent's OverlayDrawer and a width check in JavaScript. This one is CSS,
// so it renders on the server; only focus and closing need the browser.
//
// While a drawer, the sidebar is inert until opened, and again as soon as it
// starts to close. Open, it is a modal dialog: focus moves into it and Tab
// wraps around in it, the page behind is
// inert, and Escape, the backdrop, a link in it, AppShellClose or the window
// growing past the width close it, with focus back where it was, or on the
// page when that has gone from view.

import { Button, makeStyles, mergeClasses, tokens } from "@fluentui/react-components";
import { DismissRegular } from "@fluentui/react-icons";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useSyncExternalStore,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
} from "react";
import { useCanvasClass } from "../provider/canvas.js";
import { useUiStrings } from "../provider/context.js";

const SLIDE = "transform 0.2s ease-out";

// Below each width the sidebar is a drawer. Griffel needs its media queries
// written out, so each width has its classes.
const useStyles = makeStyles({
  shell: {
    display: "flex",
    height: "100vh",
    overflow: "hidden",
    // A phone's collapsing address bar: the visible height, where supported.
    "@supports (height: 100dvh)": { height: "100dvh" },
  },
  sidebar: {
    display: "flex",
    flexDirection: "column",
    flexShrink: 0,
    boxSizing: "border-box",
    borderRight: `1px solid ${tokens.colorNeutralStroke2}`,
    ":focus-visible": { outline: "none" },
  },
  drawer768: {
    "@media (max-width: 768px)": {
      position: "fixed",
      top: 0,
      bottom: 0,
      left: 0,
      zIndex: 200,
      transform: "translateX(-100%)",
      visibility: "hidden",
      // Hidden once it has slid out, not before.
      transition: `${SLIDE}, visibility 0s linear 0.2s`,
    },
  },
  drawer960: {
    "@media (max-width: 960px)": {
      position: "fixed",
      top: 0,
      bottom: 0,
      left: 0,
      zIndex: 200,
      transform: "translateX(-100%)",
      visibility: "hidden",
      transition: `${SLIDE}, visibility 0s linear 0.2s`,
    },
  },
  open768: {
    "@media (max-width: 768px)": { transform: "none", visibility: "visible", transition: SLIDE },
  },
  open960: {
    "@media (max-width: 960px)": { transform: "none", visibility: "visible", transition: SLIDE },
  },
  still: {
    "@media (prefers-reduced-motion: reduce)": { transition: "none" },
  },
  backdrop: {
    position: "fixed",
    inset: 0,
    zIndex: 199,
    background: "rgba(0, 0, 0, 0.5)",
  },
  above768: { "@media (min-width: 769px)": { display: "none" } },
  above960: { "@media (min-width: 961px)": { display: "none" } },
  column: {
    flex: 1,
    display: "flex",
    flexDirection: "column",
    minWidth: 0,
  },
  header: { flexShrink: 0 },
  main: {
    flex: 1,
    overflowY: "auto",
    display: "flex",
    flexDirection: "column",
    // Focused only when the drawer closes and its opener has gone.
    ":focus-visible": { outline: "none" },
  },
});

// Whether the window is below the width, kept up to date; on the server, and
// while hydrating, it isn't (the CSS draws the drawer either way).
function useBelow(query: string): boolean {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const media = window.matchMedia(query);
      media.addEventListener("change", onChange);
      return () => media.removeEventListener("change", onChange);
    },
    [query],
  );
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    () => false,
  );
}

// Something focus can go back to: still in the page and drawn.
function canFocus(element: HTMLElement | null): element is HTMLElement {
  return !!element && element.isConnected && element.getClientRects().length > 0;
}

const TABBABLE =
  'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

// What Tab reaches in the drawer, in order.
function tabbables(root: HTMLElement): HTMLElement[] {
  return Array.from(root.querySelectorAll<HTMLElement>(TABBABLE)).filter(
    (element) => element.tabIndex >= 0 && canFocus(element),
  );
}

interface ShellState {
  drawerBelow: 768 | 960;
  close: () => void;
}

const ShellContext = createContext<ShellState | null>(null);

export interface AppShellProps {
  /** The sidebar, top to bottom: the brand, search, the navigation, an account menu. */
  sidebar: ReactNode;
  /** The page, in the scrolling area beside the sidebar: the `main` landmark. */
  children: ReactNode;
  /** Above the page, such as a `TopBar` whose menu button opens the drawer. */
  header?: ReactNode;
  /** Show `header` only where the sidebar is a drawer, as the bar that opens it. */
  headerOnlyWithDrawer?: boolean;
  /** Whether the drawer is open. */
  open: boolean;
  /** Called to open or close the drawer: with false on Escape, the backdrop,
   *  a link in the drawer, `AppShellClose`, or the window growing past
   *  `drawerBelow`. */
  onOpenChange: (open: boolean) => void;
  /** The width from which down the sidebar is a drawer: 960 (the default) or
   *  768. `TopBar`'s `menuBelow` has the same default; change both together. */
  drawerBelow?: 768 | 960;
  /** The sidebar's width in px. Defaults to 240. */
  sidebarWidth?: number;
}

export function AppShell({
  sidebar,
  children,
  header,
  headerOnlyWithDrawer,
  open,
  onOpenChange,
  drawerBelow = 960,
  sidebarWidth = 240,
}: AppShellProps) {
  const styles = useStyles();
  const strings = useUiStrings();
  const canvas = useCanvasClass();
  const aside = useRef<HTMLElement>(null);
  const column = useRef<HTMLDivElement>(null);
  const main = useRef<HTMLElement>(null);
  const query = `(max-width: ${drawerBelow}px)`;
  const narrow = drawerBelow === 768;
  const isDrawer = useBelow(query);
  const modal = open && isDrawer;

  // A closed drawer is inert at once, though it takes a moment to slide out.
  // Set here, not as a prop: React 18 and 19 read `inert` differently.
  useEffect(() => {
    const drawer = aside.current;
    if (isDrawer && !open) drawer?.setAttribute("inert", "");
    else drawer?.removeAttribute("inert");
  }, [isDrawer, open]);

  // Open as a drawer, including an open sidebar the window narrows under:
  // focus in, the page inert, and back out on close.
  useEffect(() => {
    if (!modal) return;
    const before = document.activeElement as HTMLElement | null;
    const drawer = aside.current;
    const page = column.current;
    const fallback = main.current;
    drawer?.focus();
    page?.setAttribute("inert", "");
    return () => {
      page?.removeAttribute("inert");
      const active = document.activeElement;
      if (!drawer?.contains(active) && active !== document.body) return;
      // The opener may have gone from view, such as a header shown only
      // with the drawer, after the window grew.
      if (canFocus(before)) before.focus();
      else fallback?.focus();
    };
  }, [modal]);

  // A window that grows past the width has no drawer to keep open.
  useEffect(() => {
    if (!open) return;
    const media = window.matchMedia(query);
    const onChange = () => {
      if (!media.matches) onOpenChange(false);
    };
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, [open, query, onOpenChange]);

  const onKeyDown = (event: KeyboardEvent) => {
    if (!modal || event.defaultPrevented) return;
    if (event.key === "Escape") {
      event.stopPropagation();
      onOpenChange(false);
      return;
    }
    // Tab wraps around in the drawer, so it never reaches the browser's bar.
    if (event.key !== "Tab" || !aside.current) return;
    const stops = tabbables(aside.current);
    const first = stops[0];
    const last = stops[stops.length - 1];
    const active = document.activeElement;
    if (!first || !last) {
      event.preventDefault();
    } else if (event.shiftKey && (active === first || active === aside.current)) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && active === last) {
      event.preventDefault();
      first.focus();
    }
  };
  // A link followed from the drawer leaves it behind.
  const onClick = (event: MouseEvent) => {
    if (open && (event.target as Element).closest("a[href]")) onOpenChange(false);
  };

  return (
    <ShellContext.Provider value={{ drawerBelow, close: () => onOpenChange(false) }}>
      <div className={mergeClasses(styles.shell, canvas)}>
        {open && (
          <div
            className={mergeClasses(styles.backdrop, narrow ? styles.above768 : styles.above960)}
            onClick={() => onOpenChange(false)}
          />
        )}
        <aside
          ref={aside}
          tabIndex={-1}
          role={modal ? "dialog" : undefined}
          aria-modal={modal ? true : undefined}
          aria-label={modal ? strings.navigation : undefined}
          className={mergeClasses(
            styles.sidebar,
            canvas,
            narrow ? styles.drawer768 : styles.drawer960,
            open && (narrow ? styles.open768 : styles.open960),
            styles.still,
          )}
          style={{ width: sidebarWidth }}
          onKeyDown={onKeyDown}
          onClick={onClick}
        >
          {sidebar}
        </aside>
        <div ref={column} className={styles.column}>
          {header != null && (
            <div
              className={mergeClasses(
                styles.header,
                headerOnlyWithDrawer && (narrow ? styles.above768 : styles.above960),
              )}
            >
              {header}
            </div>
          )}
          <main ref={main} tabIndex={-1} className={styles.main}>
            {children}
          </main>
        </div>
      </div>
    </ShellContext.Provider>
  );
}

const useCloseStyles = makeStyles({
  close: { flexShrink: 0 },
  above768: { "@media (min-width: 769px)": { display: "none" } },
  above960: { "@media (min-width: 961px)": { display: "none" } },
});

/** A button that closes the drawer, shown only while the sidebar is one. Put
 *  it at the end of the sidebar's first row, by the brand. */
export function AppShellClose({
  label,
}: {
  /** Defaults to the library's "Close navigation". */ label?: string;
}) {
  const styles = useCloseStyles();
  const strings = useUiStrings();
  const shell = useContext(ShellContext);
  if (!shell) return null;
  return (
    <Button
      appearance="subtle"
      size="small"
      icon={<DismissRegular />}
      aria-label={label ?? strings.closeNavigation}
      className={mergeClasses(
        styles.close,
        shell.drawerBelow === 768 ? styles.above768 : styles.above960,
      )}
      onClick={shell.close}
    />
  );
}

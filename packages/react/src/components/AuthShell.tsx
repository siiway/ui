// A sign-in page's frame: the site at the top left and a narrow column on the
// canvas for the form, with room for notices above it and legal links at the
// foot. No card: Prism's sign-in, register, consent and two-factor pages, and
// Glint's sign-in, laid out alike.

import { Text, makeStyles, mergeClasses } from "@fluentui/react-components";
import type { ReactNode } from "react";
import { useCanvasClass } from "../provider/canvas.js";
import { BrandMark } from "./BrandMark.js";

const useStyles = makeStyles({
  page: {
    minHeight: "100vh",
    display: "flex",
    flexDirection: "column",
    boxSizing: "border-box",
  },
  header: {
    display: "flex",
    alignItems: "center",
    gap: "10px",
    minHeight: "64px",
    padding: "0 32px",
    "@media (max-width: 480px)": { padding: "0 20px" },
  },
  main: {
    flex: 1,
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: "20px",
    padding: "8vh 20px 48px",
    "@media (max-width: 480px)": { paddingTop: "24px" },
  },
  // Gone when what's above renders nothing, so it leaves no gap.
  above: {
    width: "100%",
    ":empty": { display: "none" },
  },
  column: {
    width: "100%",
    display: "flex",
    flexDirection: "column",
    boxSizing: "border-box",
  },
  footer: {
    padding: "0 20px 16px",
  },
});

export interface AuthShellProps {
  /** The form and what goes with it, stacked in the column. */
  children: ReactNode;
  /** The site at the top left. Leave it out while it isn't known yet. */
  brand?: { name: string; iconUrl?: string };
  /** Above the column, as wide as it: notices, such as planned maintenance,
   *  which matter most to someone who can't sign in. */
  above?: ReactNode;
  /** At the foot of the page, such as legal links. */
  footer?: ReactNode;
  /** The column's width in px. Defaults to 400; a consent screen may want 440. */
  maxWidth?: number;
  /** The space between the column's children in px. Defaults to 20. */
  gap?: number;
}

export function AuthShell({
  children,
  brand,
  above,
  footer,
  maxWidth = 400,
  gap = 20,
}: AuthShellProps) {
  const styles = useStyles();
  const canvas = useCanvasClass();
  return (
    <div className={mergeClasses(styles.page, canvas)}>
      {brand ? (
        <header className={styles.header}>
          {/* No alt text: the name is written beside it. */}
          <BrandMark iconUrl={brand.iconUrl} />
          <Text weight="semibold" size={400}>
            {brand.name}
          </Text>
        </header>
      ) : (
        // The same space, with no empty banner landmark.
        <div className={styles.header} />
      )}
      <main className={styles.main}>
        {above != null && (
          <div className={styles.above} style={{ maxWidth }}>
            {above}
          </div>
        )}
        <div className={styles.column} style={{ maxWidth, gap }}>
          {children}
        </div>
      </main>
      {footer != null && <footer className={styles.footer}>{footer}</footer>}
    </div>
  );
}

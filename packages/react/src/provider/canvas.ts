// Tokens have no canvas (it's darker than colorNeutralBackground1 in dark),
// so this picks CANVAS by the provider's scheme. Under a page provider with
// bothSchemes, whose colours follow <html data-scheme>, it reads the canvas
// there instead (--siiway-canvas, set by schemeBootScript before the page
// paints): the one the boot script picked, not the one the page was rendered
// in. Without bothSchemes the rest of the page is drawn in the rendered
// scheme until the app loads, so the canvas stays with it.

import { makeStyles } from "@fluentui/react-components";
import { CANVAS } from "@siiway/ui-core";
import { useContext } from "react";
import { UiContext } from "./context.js";

const useStyles = makeStyles({
  light: { backgroundColor: CANVAS.light },
  dark: { backgroundColor: CANVAS.dark },
  pageLight: { backgroundColor: `var(--siiway-canvas, ${CANVAS.light})` },
  pageDark: { backgroundColor: `var(--siiway-canvas, ${CANVAS.dark})` },
});

/**
 * A class with the canvas colour, in the provider's scheme (or the page's,
 * with `bothSchemes`), for parts of the page drawn on it that must be opaque:
 * a sticky bar, a drawer, a full-page message.
 */
export function useCanvasClass(): string {
  const styles = useStyles();
  const { scheme, bothSchemes } = useContext(UiContext);
  if (!bothSchemes) return styles[scheme];
  return scheme === "dark" ? styles.pageDark : styles.pageLight;
}

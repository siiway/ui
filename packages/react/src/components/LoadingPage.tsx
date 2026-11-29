// A whole page that is still loading: a large spinner centred on the canvas,
// with what's happening when it's known. Prism's sign-in steps and public
// pages, and Glint's start and sign-in callback, before the page they lead
// to can show.

import { Spinner, makeStyles, mergeClasses } from "@fluentui/react-components";
import { useCanvasClass } from "../provider/canvas.js";
import { useUiStrings } from "../provider/context.js";

const useStyles = makeStyles({
  page: {
    minHeight: "100vh",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: "16px",
    boxSizing: "border-box",
  },
});

export function LoadingPage({
  label,
}: {
  /** What's happening, under the spinner, such as "Signing you in…". Without
   *  it, the spinner is named with the library's "Loading". */
  label?: string;
}) {
  const styles = useStyles();
  const strings = useUiStrings();
  const canvas = useCanvasClass();
  return (
    <div className={mergeClasses(styles.page, canvas)}>
      <Spinner
        size="large"
        label={label}
        labelPosition="below"
        aria-label={label ? undefined : strings.loading}
      />
    </div>
  );
}

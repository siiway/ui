// The panel of an account or preferences menu: Prism's account menu (name and
// email, the theme and language switches, sign out) and the theme menus of
// Vellum and ThemeMenu. A popover, not a Fluent Menu, since its rows hold
// controls such as a segmented switch.

import {
  PopoverSurface,
  Text,
  makeStyles,
  mergeClasses,
  tokens,
  type PopoverSurfaceProps,
} from "@fluentui/react-components";
import type { MouseEventHandler, ReactElement, ReactNode } from "react";

const useStyles = makeStyles({
  // PopoverSurface brings a drop-shadow filter (sized for an arrow this
  // panel doesn't have) and a transparent border; this has one soft shadow
  // and a hairline edge instead, like the rest of the floating surfaces.
  panel: {
    padding: "4px",
    minWidth: "220px",
    boxSizing: "border-box",
    borderRadius: tokens.borderRadiusLarge,
    border: `1px solid ${tokens.colorNeutralStroke2}`,
    filter: "none",
    boxShadow: tokens.shadow8,
    background: tokens.colorNeutralBackground1,
    fontSize: "13px",
  },
  header: {
    display: "flex",
    flexDirection: "column",
    padding: "8px 8px 10px",
    minWidth: 0,
  },
  subtitle: { color: tokens.colorNeutralForeground3 },
  divider: {
    height: "1px",
    margin: "4px -4px",
    background: tokens.colorNeutralStroke2,
  },
  row: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: "12px",
    minHeight: "36px",
    padding: "0 4px 0 8px",
    color: tokens.colorNeutralForeground2,
  },
  button: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: "12px",
    width: "100%",
    minHeight: "34px",
    padding: "0 8px",
    border: "none",
    borderRadius: tokens.borderRadiusMedium,
    background: "transparent",
    color: tokens.colorNeutralForeground2,
    fontFamily: "inherit",
    fontSize: "13px",
    textAlign: "start",
    cursor: "pointer",
    "& svg": { fontSize: "16px", flexShrink: 0, color: tokens.colorNeutralForeground3 },
    ":hover": {
      background: tokens.colorNeutralBackground3,
      color: tokens.colorNeutralForeground1,
    },
    ":focus-visible": {
      outline: `2px solid ${tokens.colorStrokeFocus2}`,
      outlineOffset: "-2px",
    },
    ":disabled": { cursor: "default", opacity: 0.6 },
    ":disabled:hover": { background: "transparent", color: tokens.colorNeutralForeground2 },
  },
});

/** The panel, in place of Fluent's `PopoverSurface` inside a `Popover`. It
 *  takes `PopoverSurface`'s props. */
export function MenuPanel({ className, ...rest }: PopoverSurfaceProps) {
  const styles = useStyles();
  return <PopoverSurface {...rest} className={mergeClasses(styles.panel, className)} />;
}

/** The panel's top, such as the person's name and email. */
export function MenuPanelHeader({
  title,
  subtitle,
}: {
  /** In semibold, such as the person's name. */
  title: ReactNode;
  /** A line under it, such as their email. */
  subtitle?: ReactNode;
}) {
  const styles = useStyles();
  return (
    <div className={styles.header}>
      <Text weight="semibold" size={200} truncate wrap={false}>
        {title}
      </Text>
      {subtitle != null && (
        <Text size={200} truncate wrap={false} className={styles.subtitle}>
          {subtitle}
        </Text>
      )}
    </div>
  );
}

/** A line across the panel, between groups of rows. */
export function MenuPanelDivider() {
  const styles = useStyles();
  return <div role="separator" className={styles.divider} />;
}

/** A label with a control at the end, such as the theme switch. */
export function MenuPanelRow({
  label,
  children,
}: {
  /** What the control sets, such as "Theme". */
  label: ReactNode;
  /** The control, named on its own, as ThemeSwitch's and Segmented's `label`
   *  name them: the row's label is only shown, not tied to it. */
  children: ReactNode;
}) {
  const styles = useStyles();
  return (
    <div className={styles.row}>
      <span>{label}</span>
      {children}
    </div>
  );
}

/** A row that does something when clicked, such as signing out. */
export function MenuPanelButton({
  icon,
  onClick,
  disabled,
  children,
}: {
  /** At the end of the row. */
  icon?: ReactElement;
  /** What the row does when clicked. */
  onClick: MouseEventHandler<HTMLButtonElement>;
  /** Greys the row out and ignores clicks, such as while signing out. */
  disabled?: boolean;
  /** The row's text. */
  children: ReactNode;
}) {
  const styles = useStyles();
  return (
    <button type="button" className={styles.button} onClick={onClick} disabled={disabled}>
      <span>{children}</span>
      {icon}
    </button>
  );
}

// A button that copies a value and briefly shows how it went: an icon with a
// tooltip, or, given children, a button whose text says it.

import { Button, Tooltip, type ButtonProps } from "@fluentui/react-components";
import { CheckmarkRegular, CopyRegular, DismissRegular } from "@fluentui/react-icons";
import type { ReactElement, ReactNode } from "react";
import { useUiStrings } from "../provider/context.js";
import { useCopy } from "../hooks/useCopy.js";

export interface CopyButtonProps {
  /** The value to copy, or a function that returns it, called on click: for a
   *  value only known then, such as the code a block shows. */
  text: string | (() => string);
  /** The icon button's tooltip and accessible name. Defaults to the library's
   *  "Copy". Not used with `children`. */
  label?: string;
  /** Text on the button, such as "Copy": it says "Copied" for a moment after,
   *  and the button has no tooltip. Without it, the button is an icon. */
  children?: ReactNode;
  /** The icon before a copy, such as a code icon for copying a command.
   *  Defaults to a copy icon. */
  icon?: ReactElement;
  /** Defaults to `subtle`. */
  appearance?: ButtonProps["appearance"];
  /** Defaults to `small`. */
  size?: ButtonProps["size"];
  /** Can't be clicked, though it stays focusable so its tooltip still says why. */
  disabled?: boolean;
  /** On the button, to place it, e.g. over the corner of a code block. */
  className?: string;
}

/** A button that copies `text`. */
export function CopyButton({
  text,
  label,
  children,
  icon,
  appearance = "subtle",
  size = "small",
  disabled,
  className,
}: CopyButtonProps) {
  const strings = useUiStrings();
  const { state, copy } = useCopy();
  const outcome =
    state === "copied" ? strings.copied : state === "failed" ? strings.copyFailed : null;
  // Text that renders something; `true`, `false` and "" leave the icon alone.
  const withText = children != null && typeof children !== "boolean" && children !== "";
  const button = (
    <Button
      appearance={appearance}
      size={size}
      className={className}
      disabledFocusable={disabled}
      icon={
        state === "copied" ? (
          <CheckmarkRegular />
        ) : state === "failed" ? (
          <DismissRegular />
        ) : (
          (icon ?? <CopyRegular />)
        )
      }
      onClick={() => {
        if (!disabled) void copy(text);
      }}
    >
      {withText ? (outcome ?? children) : undefined}
    </Button>
  );
  if (withText) return button;
  return (
    <Tooltip content={outcome ?? label ?? strings.copy} relationship="label" withArrow>
      {button}
    </Tooltip>
  );
}

// The theme switch for a top bar: an icon button (a sun or a moon, for the
// scheme drawn now) opening a small panel with the System / Light / Dark
// switch, as in Vellum's nav bar.

import { Button, Popover, PopoverTrigger, Tooltip } from "@fluentui/react-components";
import { WeatherMoon20Regular, WeatherSunny20Regular } from "@fluentui/react-icons";
import type { ThemeMode } from "@siiway/ui-core";
import { useState } from "react";
import { useUiScheme, useUiStrings } from "../provider/context.js";
import { MenuPanel, MenuPanelRow } from "./MenuPanel.js";
import { ThemeSwitch } from "./ThemeSwitch.js";

export interface ThemeMenuProps {
  /** The selected mode: `system`, `light` or `dark`. Without `value` and
   *  `onChange`, the menu shows and changes the choice `<UiProvider>` keeps.
   *  The icon shows the provider's `scheme`, not this. */
  value?: ThemeMode;
  /** Called with the picked mode, as in `ThemeSwitch`. */
  onChange?: (mode: ThemeMode) => void;
  /** The button's name and the label in its panel. Defaults to the library's "Theme". */
  label?: string;
}

export function ThemeMenu({ value, onChange, label }: ThemeMenuProps) {
  const strings = useUiStrings();
  const scheme = useUiScheme();
  const [open, setOpen] = useState(false);
  const name = label ?? strings.theme;
  return (
    <Popover
      open={open}
      onOpenChange={(_, data) => setOpen(data.open)}
      positioning={{ position: "below", align: "end", offset: 6 }}
      trapFocus
    >
      <PopoverTrigger disableButtonEnhancement>
        <Tooltip content={name} relationship="label">
          <Button
            appearance="subtle"
            icon={scheme === "dark" ? <WeatherMoon20Regular /> : <WeatherSunny20Regular />}
          />
        </Tooltip>
      </PopoverTrigger>
      <MenuPanel>
        <MenuPanelRow label={name}>
          <ThemeSwitch value={value} onChange={onChange} label={name} />
        </MenuPanelRow>
      </MenuPanel>
    </Popover>
  );
}

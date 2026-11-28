// System / Light / Dark switch: the segmented control in Prism's account menu
// and Vellum's theme popover. Icons only; each segment is named for screen
// readers and in its tooltip. It shows and changes the choice <UiProvider>
// keeps, or the app's own, given as value and onChange.

import { DesktopRegular, WeatherMoonRegular, WeatherSunnyRegular } from "@fluentui/react-icons";
import type { ThemeMode } from "@siiway/ui-core";
import { useUiStrings, useUiThemeMode } from "../provider/context.js";
import { Segmented } from "./Segmented.js";

export interface ThemeSwitchProps {
  /** The selected mode: `system`, `light` or `dark`. Defaults to the choice
   *  `<UiProvider>` keeps. */
  value?: ThemeMode;
  /** Called with the picked mode. Defaults to storing it in `<UiProvider>`'s
   *  choice; with neither, the switch is disabled. */
  onChange?: (mode: ThemeMode) => void;
  /** Names the group for screen readers; defaults to the library's "Theme". */
  label?: string;
  /** Disables all three segments. */
  disabled?: boolean;
  className?: string;
}

export function ThemeSwitch({ value, onChange, label, disabled, className }: ThemeSwitchProps) {
  const strings = useUiStrings();
  const kept = useUiThemeMode();
  const change = onChange ?? kept?.setMode;
  return (
    <Segmented<ThemeMode>
      label={label ?? strings.theme}
      value={value ?? kept?.mode ?? "system"}
      onChange={change ?? (() => {})}
      disabled={disabled || !change}
      className={className}
      options={[
        { value: "system", label: strings.themeSystem, content: <DesktopRegular /> },
        { value: "light", label: strings.themeLight, content: <WeatherSunnyRegular /> },
        { value: "dark", label: strings.themeDark, content: <WeatherMoonRegular /> },
      ]}
    />
  );
}

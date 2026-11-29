// System / Light / Dark switch: the segmented control in Prism's account menu
// and Vellum's theme popover. Icons only; each segment is named for screen
// readers and in its tooltip. It shows and changes the choice <UiProvider>
// keeps, or the app's own, given as value and onChange.

import { DesktopRegular, WeatherMoonRegular, WeatherSunnyRegular } from "@fluentui/react-icons";
import type { ThemeMode } from "@siiway/ui-core";
import { useUiStrings, useUiThemeMode } from "../provider/context.js";
import { Segmented } from "./Segmented.js";

export interface ThemeSwitchProps {
  /** The selected mode: `system`, `light` or `dark`. Without `value` and
   *  `onChange`, the switch shows and changes the choice `<UiProvider>`
   *  keeps; given either, it's the app's, and the provider's is left alone. */
  value?: ThemeMode;
  /** Called with the picked mode. Without it, the switch is disabled, unless
   *  it uses the provider's choice. */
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
  // The app's choice, given either prop, or else the provider's: never half
  // of each, or picking would change one thing and show another.
  const own = value !== undefined || onChange !== undefined;
  const mode = own ? value : kept?.mode;
  const change = own ? onChange : kept?.setMode;
  return (
    <Segmented<ThemeMode>
      label={label ?? strings.theme}
      // With no choice to show, none is selected.
      value={mode ?? null}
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

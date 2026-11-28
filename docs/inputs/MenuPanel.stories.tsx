import type { Meta } from "@storybook/react-vite";
import { Avatar, Button, Popover, PopoverTrigger } from "@fluentui/react-components";
import { SignOutRegular } from "@fluentui/react-icons";
import {
  MenuPanel,
  MenuPanelButton,
  MenuPanelDivider,
  MenuPanelHeader,
  MenuPanelRow,
  Segmented,
  ThemeSwitch,
  type ThemeMode,
} from "@siiway/ui-react";
import { useState } from "react";
import { Demo, useText } from "../helpers";
import descriptionMd from "./MenuPanelDescription.md?raw";

export const Default = () => {
  const t = useText();
  const [open, setOpen] = useState(false);
  const [theme, setTheme] = useState<ThemeMode>("system");
  const [language, setLanguage] = useState("en");
  return (
    <Demo layout="row">
      <Popover
        open={open}
        onOpenChange={(_, data) => setOpen(data.open)}
        positioning={{ position: "below", align: "start", offset: 6 }}
        trapFocus
      >
        <PopoverTrigger disableButtonEnhancement>
          <Button appearance="subtle" icon={<Avatar name="Ada Lovelace" size={24} />}>
            Ada Lovelace
          </Button>
        </PopoverTrigger>
        <MenuPanel>
          <MenuPanelHeader title="Ada Lovelace" subtitle="ada@example.com" />
          <MenuPanelDivider />
          <MenuPanelRow label={t("Theme", "主题")}>
            <ThemeSwitch value={theme} onChange={setTheme} label={t("Theme", "主题")} />
          </MenuPanelRow>
          <MenuPanelRow label={t("Language", "语言")}>
            <Segmented
              label={t("Language", "语言")}
              value={language}
              onChange={setLanguage}
              options={[
                { value: "en", label: "English", content: "EN" },
                { value: "zh", label: "中文", content: "中文" },
              ]}
            />
          </MenuPanelRow>
          <MenuPanelDivider />
          <MenuPanelButton icon={<SignOutRegular />} onClick={() => setOpen(false)}>
            {t("Sign out", "退出登录")}
          </MenuPanelButton>
        </MenuPanel>
      </Popover>
    </Demo>
  );
};

const meta = {
  title: "Inputs/MenuPanel",
  component: MenuPanel,
  subcomponents: { MenuPanelHeader, MenuPanelRow, MenuPanelDivider, MenuPanelButton },
  parameters: { docs: { description: { component: descriptionMd } } },
} satisfies Meta;
export default meta;

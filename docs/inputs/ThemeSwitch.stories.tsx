import type { Meta, StoryObj } from "@storybook/react-vite";
import { Text } from "@fluentui/react-components";
import { ThemeSwitch, type ThemeMode } from "@siiway/ui-react";
import { useState } from "react";
import { Demo } from "../helpers";
import descriptionMd from "./ThemeSwitchDescription.md?raw";

type Story = StoryObj<typeof ThemeSwitch>;

export const Default: Story = {
  render: function Default(args) {
    const [mode, setMode] = useState<ThemeMode>("system");
    return (
      <Demo layout="row">
        <ThemeSwitch {...args} value={mode} onChange={setMode} />
        <Text size={200} font="monospace">
          {mode}
        </Text>
      </Demo>
    );
  },
};

export const Disabled = () => <ThemeSwitch value="dark" onChange={() => {}} disabled />;

Disabled.parameters = {
  docs: { description: { story: "`disabled` turns off all three segments." } },
};

const meta = {
  title: "Inputs/ThemeSwitch",
  component: ThemeSwitch,
  argTypes: {
    label: { control: "text" },
    value: { control: false },
    onChange: { control: false },
    className: { control: false },
  },
  parameters: { docs: { description: { component: descriptionMd } } },
} satisfies Meta<typeof ThemeSwitch>;
export default meta;

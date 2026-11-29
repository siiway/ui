import type { Meta, StoryObj } from "@storybook/react-vite";
import { Text } from "@fluentui/react-components";
import { ThemeMenu, type ThemeMode } from "@siiway/ui-react";
import { useState } from "react";
import { Demo } from "../helpers";
import descriptionMd from "./ThemeMenuDescription.md?raw";

type Story = StoryObj<typeof ThemeMenu>;

export const Default: Story = {
  render: function Default(args) {
    const [mode, setMode] = useState<ThemeMode>("system");
    return (
      <Demo layout="row">
        <ThemeMenu {...args} value={mode} onChange={setMode} />
        <Text size={200} font="monospace">
          {mode}
        </Text>
      </Demo>
    );
  },
};

const meta = {
  title: "Inputs/ThemeMenu",
  component: ThemeMenu,
  argTypes: {
    label: { control: "text" },
    value: { control: false },
    onChange: { control: false },
  },
  parameters: { docs: { description: { component: descriptionMd } } },
} satisfies Meta<typeof ThemeMenu>;
export default meta;

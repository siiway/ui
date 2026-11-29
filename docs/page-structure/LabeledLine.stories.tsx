import type { Meta, StoryObj } from "@storybook/react-vite";
import { LabeledLine } from "@siiway/ui-react";
import { useText } from "../helpers";
import descriptionMd from "./LabeledLineDescription.md?raw";

type Story = StoryObj<typeof LabeledLine>;

export const Default: Story = {
  args: { children: "Ada" },
  render: function Default(args) {
    const t = useText();
    return <LabeledLine {...args} label={args.label ?? t("Owner", "所有者")} />;
  },
};

export const Mono = () => {
  const t = useText();
  return (
    <LabeledLine label={t("Client ID", "客户端 ID")} mono>
      app_7f3a9c
    </LabeledLine>
  );
};

Mono.parameters = {
  docs: { description: { story: "`mono` sets the value in monospace, for IDs and codes." } },
};

const meta = {
  title: "Page structure/LabeledLine",
  component: LabeledLine,
  argTypes: {
    label: { control: "text" },
    children: { control: "text" },
  },
  parameters: { docs: { description: { component: descriptionMd } } },
} satisfies Meta<typeof LabeledLine>;
export default meta;

import type { Meta, StoryObj } from "@storybook/react-vite";
import { Button } from "@fluentui/react-components";
import { ViewBanner } from "@siiway/ui-react";
import { useState } from "react";
import { useText } from "../helpers";
import descriptionMd from "./ViewBannerDescription.md?raw";

type Story = StoryObj<typeof ViewBanner>;

export const Default: Story = {
  args: { intent: "info" },
  render: function Default(args) {
    const t = useText();
    return (
      <ViewBanner {...args}>
        {args.children ?? t("This team is read-only while it moves.", "团队迁移期间只读。")}
      </ViewBanner>
    );
  },
};

export const ActionAndDismiss = () => {
  const t = useText();
  const [open, setOpen] = useState(true);
  if (!open) {
    return <Button onClick={() => setOpen(true)}>{t("Show the banner", "显示横幅")}</Button>;
  }
  return (
    <ViewBanner
      intent="warning"
      action={{ label: t("Leave", "离开"), onClick: () => setOpen(false) }}
      onDismiss={() => setOpen(false)}
    >
      {t("You are viewing this team as a site admin.", "你正以站点管理员身份查看这个团队。")}
    </ViewBanner>
  );
};

ActionAndDismiss.parameters = {
  docs: {
    description: {
      story:
        '`action` adds a button at the end, and `onDismiss` a close button. This one uses `intent="warning"`.',
    },
  },
};

const meta = {
  title: "Page structure/ViewBanner",
  component: ViewBanner,
  argTypes: {
    children: { control: "text" },
    action: { control: false },
    onDismiss: { control: false },
  },
  parameters: { docs: { description: { component: descriptionMd } } },
} satisfies Meta<typeof ViewBanner>;
export default meta;

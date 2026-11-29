import type { Meta, StoryObj } from "@storybook/react-vite";
import { Text } from "@fluentui/react-components";
import { CopyButton, CopyIdText, CopyIdTrigger } from "@siiway/ui-react";
import { useText } from "../helpers";
import descriptionMd from "./CopyDescription.md?raw";

type Story = StoryObj<typeof CopyButton>;

export const Default: Story = {
  args: { text: "app_7f3a9c" },
  render: function Default(args) {
    return <CopyButton {...args} />;
  },
};

export const Label = () => {
  const t = useText();
  return <CopyButton text="app_7f3a9c" label={t("Copy client ID", "复制客户端 ID")} />;
};

Label.parameters = {
  docs: {
    description: {
      story: '`label` names the button and its tooltip in place of the library\'s "Copy".',
    },
  },
};

export const WithText = () => {
  const t = useText();
  const codes = ["4f7k-29qx", "m3c8-7v2p", "x91d-k4fz"];
  return (
    <CopyButton text={() => codes.join("\n")} appearance="secondary" size="medium">
      {t("Copy codes", "复制恢复码")}
    </CopyButton>
  );
};

WithText.parameters = {
  docs: {
    description: {
      story:
        '`children` puts text on the button, which says "Copied" for a moment after. `text` can be a function, called on click, for a value only known then. `appearance` and `size` default to a small subtle button.',
    },
  },
};

export const Trigger = () => {
  const t = useText();
  return (
    <CopyIdTrigger
      id="team_42"
      label={t("Copy team ID", "复制团队 ID")}
      copiedLabel={t("Copied team ID", "已复制团队 ID")}
    >
      <Text weight="semibold">Platform</Text>
    </CopyIdTrigger>
  );
};

Trigger.parameters = {
  docs: {
    description: {
      story:
        '`CopyIdTrigger` makes its children copy `id` on click. `copiedLabel` says what was copied, in place of "Copied!".',
    },
  },
};

export const IdText = () => {
  const t = useText();
  return <CopyIdText id="user_ada" label={t("Copy user ID", "复制用户 ID")} />;
};

IdText.parameters = {
  docs: {
    description: {
      story: "`CopyIdText` shows the ID in monospace with a copy icon, and copies it on click.",
    },
  },
};

const meta = {
  title: "Copy/Copy buttons",
  component: CopyButton,
  subcomponents: { CopyIdTrigger, CopyIdText },
  argTypes: {
    text: { control: "text" },
    label: { control: "text" },
    children: { control: "text" },
    icon: { control: false },
    className: { control: false },
  },
  parameters: { docs: { description: { component: descriptionMd } } },
} satisfies Meta<typeof CopyButton>;
export default meta;

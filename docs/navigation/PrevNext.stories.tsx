import type { Meta, StoryObj } from "@storybook/react-vite";
import { PrevNext } from "@siiway/ui-react";
import { Demo, useText } from "../helpers";
import descriptionMd from "./PrevNextDescription.md?raw";

type Story = StoryObj<typeof PrevNext>;

export const Default: Story = {
  render: function Default(args) {
    const t = useText();
    return (
      <Demo>
        <PrevNext
          {...args}
          prev={args.prev ?? { label: t("Install", "安装"), to: "/docs/install" }}
          next={args.next ?? { label: t("Sign-in", "登录"), to: "/docs/sign-in" }}
        />
      </Demo>
    );
  },
};

export const FirstPage = () => {
  const t = useText();
  return (
    <Demo>
      <PrevNext next={{ label: t("Install", "安装"), to: "/docs/install" }} />
    </Demo>
  );
};

FirstPage.parameters = {
  docs: {
    description: {
      story: "On the first page, pass only `next`. Its card keeps to the right-hand column.",
    },
  },
};

export const LastPage = () => {
  const t = useText();
  return (
    <Demo>
      <PrevNext prev={{ label: t("Webhooks", "Webhook"), to: "/docs/webhooks" }} />
    </Demo>
  );
};

LastPage.parameters = {
  docs: { description: { story: "On the last page, pass only `prev`." } },
};

const meta = {
  title: "Navigation/PrevNext",
  component: PrevNext,
  argTypes: { className: { control: false } },
  parameters: { docs: { description: { component: descriptionMd } } },
} satisfies Meta<typeof PrevNext>;
export default meta;

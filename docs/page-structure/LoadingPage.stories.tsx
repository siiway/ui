import type { Meta, StoryObj } from "@storybook/react-vite";
import { LoadingPage } from "@siiway/ui-react";
import { useText } from "../helpers";
import descriptionMd from "./LoadingPageDescription.md?raw";

type Story = StoryObj<typeof LoadingPage>;

export const Default: Story = {
  render: function Default(args) {
    return <LoadingPage {...args} />;
  },
};

export const WithLabel = () => {
  const t = useText();
  return <LoadingPage label={t("Signing you in…", "正在登录…")} />;
};

WithLabel.parameters = {
  docs: {
    description: {
      story: "`label` says what's happening, under the spinner, when it's known.",
    },
  },
};

const meta = {
  title: "Page structure/LoadingPage",
  component: LoadingPage,
  argTypes: {
    label: { control: "text" },
  },
  // A whole page: see fullPage in .storybook/preview.tsx.
  parameters: { fullPage: true, docs: { description: { component: descriptionMd } } },
} satisfies Meta<typeof LoadingPage>;
export default meta;

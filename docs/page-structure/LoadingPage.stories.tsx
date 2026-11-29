import type { Meta } from "@storybook/react-vite";
import { LoadingPage } from "@siiway/ui-react";
import { useText } from "../helpers";
import descriptionMd from "./LoadingPageDescription.md?raw";

export const Default = () => <LoadingPage />;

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
  // A whole page: see fullPage in .storybook/preview.tsx.
  parameters: { fullPage: true, docs: { description: { component: descriptionMd } } },
} satisfies Meta;
export default meta;

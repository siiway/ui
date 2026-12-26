import type { Meta, StoryObj } from "@storybook/react-vite";
import { SearchSelect } from "@siiway/ui-react";
import { useState } from "react";
import { Demo, useText } from "../helpers";
import descriptionMd from "./SearchSelectDescription.md?raw";

export const Default: StoryObj<typeof SearchSelect> = {
  render: function Default(args) {
    const t = useText();
    const [value, setValue] = useState<string[]>([]);
    return (
      <Demo maxWidth={440}>
        <SearchSelect
          {...args}
          value={value}
          onChange={setValue}
          label={args.label ?? t("City", "城市")}
          empty={args.empty ?? t("No cities", "没有城市")}
          noMatch={args.noMatch ?? t("No matches", "无匹配项")}
          options={
            args.options ?? [
              { value: "sh", label: t("Shanghai", "上海"), keywords: ["China", "中国"] },
              { value: "osaka", label: t("Osaka", "大阪"), keywords: ["Japan", "日本"] },
            ]
          }
        />
      </Demo>
    );
  },
};
const meta = {
  title: "Inputs/SearchSelect",
  component: SearchSelect,
  argTypes: {
    value: { control: false },
    onChange: { control: false },
    renderOption: { control: false },
    onQuery: { control: false },
    multiple: { control: "boolean", type: "boolean" },
    loading: { control: "boolean", type: "boolean" },
    error: { control: "text", type: "string" },
  },
  parameters: { docs: { description: { component: descriptionMd } } },
} satisfies Meta<typeof SearchSelect>;
export default meta;

export const ContentWidth: StoryObj<typeof SearchSelect> = {
  args: { width: "content", maxWidth: "20rem" },
  render: Default.render,
  parameters: {
    docs: {
      description: {
        story: "Fits the query and option labels, bounded by the configured maximum width.",
      },
    },
  },
};

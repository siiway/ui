import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { FilterBuilder, type FilterCondition } from "@siiway/ui-react";
import { useText } from "../helpers";
import descriptionMd from "./FilterBuilderDescription.md?raw";

export const Default: StoryObj<typeof FilterBuilder> = {
  render: function Default(args) {
    const t = useText();
    const [value, setValue] = useState<FilterCondition[]>([]);
    return (
      <FilterBuilder
        {...args}
        value={value}
        onChange={setValue}
        fields={
          args.fields ?? [
            { id: "q", label: t("Keyword", "关键词"), type: "text" },
            { id: "time", label: t("Time", "时间"), type: "time" },
            { id: "enabled", label: t("Enabled", "启用"), type: "boolean" },
            {
              id: "groups",
              label: t("Groups", "身份组"),
              type: "set",
              options: [
                { label: t("Staff", "员工"), value: "staff" },
                { label: t("Members", "成员"), value: "members" },
              ],
            },
          ]
        }
      />
    );
  },
};
export default {
  title: "Lists/FilterBuilder",
  component: FilterBuilder,
  argTypes: { value: { control: false }, onChange: { control: false } },
  parameters: { docs: { description: { component: descriptionMd } } },
} satisfies Meta<typeof FilterBuilder>;

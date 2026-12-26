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
  title: "Lists and data/FilterBuilder",
  component: FilterBuilder,
  argTypes: {
    value: { control: false },
    onChange: { control: false },
    allowEmpty: { control: "boolean", type: "boolean" },
  },
  parameters: { docs: { description: { component: descriptionMd } } },
} satisfies Meta<typeof FilterBuilder>;

export const Configured: StoryObj<typeof FilterBuilder> = {
  parameters: {
    docs: {
      description: {
        story: "Per-field operators, explicit empty checks and globally disabled defaults.",
      },
    },
  },
  render: function Configured() {
    const t = useText();
    const [value, setValue] = useState<FilterCondition[]>([]);
    return (
      <FilterBuilder
        value={value}
        onChange={setValue}
        disabledOperators={["notContains"]}
        fields={[
          { id: "name", label: t("Name", "名称"), type: "text", allowEmpty: true },
          {
            id: "exact",
            label: t("Exact name", "精确名称"),
            type: "text",
            operators: ["eq", "wildcard"],
            defaultOperator: "wildcard",
          },
          { id: "enabled", label: t("Enabled", "启用"), type: "boolean" },
        ]}
      />
    );
  },
};

export const LegacyEmpty: StoryObj<typeof FilterBuilder> = {
  parameters: {
    docs: {
      description: {
        story:
          "Existing empty conditions remain readable and editable when empty checks are no longer offered by default.",
      },
    },
  },
  render: function LegacyEmpty() {
    const t = useText();
    const [value, setValue] = useState<FilterCondition[]>([
      { field: "q", operator: "empty", values: [] },
    ]);
    return (
      <FilterBuilder
        fields={[{ id: "q", label: t("Keyword", "关键词"), type: "text" }]}
        value={value}
        onChange={setValue}
      />
    );
  },
};

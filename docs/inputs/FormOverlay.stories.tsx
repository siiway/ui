import type { Meta, StoryObj } from "@storybook/react-vite";
import { Button, Input } from "@fluentui/react-components";
import { FormOverlay } from "@siiway/ui-react";
import { useState } from "react";
import { useText } from "../helpers";
import descriptionMd from "./FormOverlayDescription.md?raw";

export const Default: StoryObj<typeof FormOverlay> = {
  render: function Default(args) {
    const t = useText();
    const [open, setOpen] = useState(false);
    const [name, setName] = useState("");
    return (
      <>
        <Button onClick={() => setOpen(true)}>{t("Edit", "编辑")}</Button>
        <FormOverlay
          {...args}
          open={open}
          title={args.title ?? t("Name", "名称")}
          dirty={name !== ""}
          onClose={() => {
            setOpen(false);
            setName("");
          }}
          actions={(cancel) => (
            <>
              <Button onClick={cancel}>{t("Cancel", "取消")}</Button>
              <Button
                appearance="primary"
                disabled={!name}
                onClick={() => {
                  setOpen(false);
                  setName("");
                }}
              >
                {t("Save", "保存")}
              </Button>
            </>
          )}
        >
          <Input
            aria-label={t("Name", "名称")}
            value={name}
            onChange={(_, data) => setName(data.value)}
          />
        </FormOverlay>
      </>
    );
  },
};
export default {
  title: "Inputs/FormOverlay",
  component: FormOverlay,
  argTypes: {
    children: { control: false },
    onClose: { control: false },
    actions: { control: false },
    open: { control: false },
    dirty: { control: false },
    mode: { control: "inline-radio", options: ["popup", "drawer"] },
  },
  parameters: { docs: { description: { component: descriptionMd } } },
} satisfies Meta<typeof FormOverlay>;

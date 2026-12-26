import type { Meta, StoryObj } from "@storybook/react-vite";
import { Button, tokens } from "@fluentui/react-components";
import { ToastProvider, useToast } from "@siiway/ui-react";
import { useText } from "../helpers";
import descriptionMd from "./ToastProviderDescription.md?raw";

function Example() {
  const t = useText();
  const notify = useToast();
  const save = () =>
    notify({ title: t("Changes saved", "更改已保存"), intent: "success", timeout: 3000 });
  const info = () =>
    notify({
      title: t("Export started", "已开始导出"),
      body: t(
        "You can keep working while the report is prepared.",
        "报告生成期间，你可以继续操作。",
      ),
    });
  const warning = () =>
    notify({
      title: t("Storage almost full", "存储空间即将用完"),
      body: t("Only 250 MB remaining.", "仅剩 250 MB 可用空间。"),
      intent: "warning",
    });
  const error = () =>
    notify({
      title: t("Upload failed", "上传失败"),
      body: t(
        "The connection was interrupted. Your local copy is safe.",
        "网络连接中断，本地副本已保留。",
      ),
      intent: "error",
      action: (
        <Button size="small" appearance="subtle" onClick={save}>
          {t("Retry", "重试")}
        </Button>
      ),
    });
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: tokens.spacingHorizontalS }}>
      <Button appearance="primary" onClick={save}>
        {t("Save", "保存")}
      </Button>
      <Button onClick={info}>{t("Info", "信息")}</Button>
      <Button onClick={warning}>{t("Warning", "警告")}</Button>
      <Button onClick={error}>{t("Error with action", "带操作的错误")}</Button>
      <Button
        onClick={() => {
          save();
          info();
          warning();
        }}
      >
        {t("Stack three", "连续发送三条")}
      </Button>
      <Button
        onClick={() =>
          notify({
            title: t("Review required", "需要检查"),
            body: Array.from({ length: 30 }, (_, i) =>
              t(
                `The following file could not be imported: 2026-12-13_report-${i + 1}.csv`,
                `以下文件无法导入：2026-12-13_report-${i + 1}.csv`,
              ),
            ).join("\n"),
            timeout: Infinity,
            intent: "warning",
          })
        }
      >
        {t("Persistent long text", "常驻长文本")}
      </Button>
    </div>
  );
}
export const Default: StoryObj<typeof ToastProvider> = {
  render: function Default(args) {
    return (
      <ToastProvider {...args}>
        <Example />
      </ToastProvider>
    );
  },
};
export default {
  title: "Inputs/ToastProvider",
  component: ToastProvider,
  argTypes: { children: { control: false } },
  parameters: { docs: { description: { component: descriptionMd } } },
} satisfies Meta<typeof ToastProvider>;

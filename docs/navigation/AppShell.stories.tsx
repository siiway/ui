import type { Meta, StoryObj } from "@storybook/react-vite";
import { Text, makeStyles, tokens } from "@fluentui/react-components";
import { AppsRegular, HomeRegular, KeyRegular, PersonRegular } from "@fluentui/react-icons";
import { AppShell, AppShellClose, BrandMark, PageHeader, SideNav, TopBar } from "@siiway/ui-react";
import { useState } from "react";
import { useText } from "../helpers";
import descriptionMd from "./AppShellDescription.md?raw";

const useStyles = makeStyles({
  brand: {
    display: "flex",
    alignItems: "center",
    gap: "10px",
    minHeight: "52px",
    padding: "0 10px 0 18px",
    borderBottom: `1px solid ${tokens.colorNeutralStroke2}`,
  },
  name: { flex: 1, minWidth: 0 },
  nav: { flex: 1, overflowY: "auto" },
  content: { padding: "32px 40px", "@media (max-width: 768px)": { padding: "16px 12px" } },
  muted: { margin: 0, color: tokens.colorNeutralForeground3 },
});

type Story = StoryObj<typeof AppShell>;

export const Default: Story = {
  args: { drawerBelow: 768, headerOnlyWithDrawer: true },
  render: function Default(args) {
    const t = useText();
    const styles = useStyles();
    const [open, setOpen] = useState(false);
    return (
      <AppShell
        {...args}
        open={open}
        onOpenChange={setOpen}
        header={
          <TopBar
            brand={{
              label: "SiiWay",
              to: "/",
              logo: "https://icons.siiway.org/brand/siiway/icon.svg",
            }}
            onMenu={() => setOpen(true)}
            menuPosition="start"
            // The menu button shows where the sidebar becomes a drawer.
            menuBelow={args.drawerBelow ?? 960}
          />
        }
        sidebar={
          <>
            <div className={styles.brand}>
              <BrandMark iconUrl="https://icons.siiway.org/brand/siiway/icon.svg" size={24} />
              <Text weight="semibold" className={styles.name} truncate wrap={false}>
                SiiWay
              </Text>
              <AppShellClose />
            </div>
            <div className={styles.nav}>
              <SideNav
                label={t("Main", "主导航")}
                groups={[
                  {
                    items: [
                      { label: t("Overview", "概览"), to: "/", icon: <HomeRegular />, end: true },
                      { label: t("Apps", "应用"), to: "/apps", icon: <AppsRegular /> },
                      { label: t("Profile", "个人资料"), to: "/profile", icon: <PersonRegular /> },
                      { label: t("Security", "安全"), to: "/security", icon: <KeyRegular /> },
                    ],
                  },
                ]}
              />
            </div>
          </>
        }
      >
        <div className={styles.content}>
          <PageHeader title={t("Overview", "概览")} />
          <p className={styles.muted}>
            {t(
              "Narrow the window: the sidebar becomes a drawer that the top bar's menu button opens.",
              "把窗口变窄：侧边栏会变成抽屉，由顶栏的菜单按钮打开。",
            )}
          </p>
        </div>
      </AppShell>
    );
  },
};

const meta = {
  title: "Navigation/AppShell",
  component: AppShell,
  subcomponents: { AppShellClose },
  argTypes: {
    sidebar: { control: false },
    children: { control: false },
    header: { control: false },
    open: { control: false },
    onOpenChange: { control: false },
  },
  // A whole page: see fullPage in .storybook/preview.tsx.
  parameters: { fullPage: true, docs: { description: { component: descriptionMd } } },
} satisfies Meta<typeof AppShell>;
export default meta;

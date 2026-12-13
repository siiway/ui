import type { Meta, StoryObj } from "@storybook/react-vite";
import { Text, makeStyles, tokens } from "@fluentui/react-components";
import { ArrowClockwiseRegular, ErrorCircleRegular, HomeRegular } from "@fluentui/react-icons";
import { StatusPage } from "@siiway/ui-react";
import { useText } from "../helpers";
import descriptionMd from "./StatusPageDescription.md?raw";

type Story = StoryObj<typeof StatusPage>;

const useStyles = makeStyles({
  code: {
    fontFamily: tokens.fontFamilyMonospace,
    fontSize: "72px",
    lineHeight: 1,
    fontWeight: tokens.fontWeightSemibold,
    letterSpacing: "-2px",
    color: tokens.colorBrandForeground1,
  },
  icon: { fontSize: "48px", color: tokens.colorPaletteRedForeground1 },
});

export const Default: Story = {
  render: function Default(args) {
    const t = useText();
    const styles = useStyles();
    return (
      <StatusPage
        {...args}
        mark={<Text className={styles.code}>404</Text>}
        title={args.title ?? t("Page not found", "找不到页面")}
        description={
          args.description ??
          t("The page may have moved, or the link is wrong.", "页面可能已移动，或者链接有误。")
        }
        back={args.back ?? t("Go back", "返回")}
        primary={args.primary ?? { label: t("Home", "首页"), to: "/" }}
      />
    );
  },
};

export const BrandAndHint = () => {
  const t = useText();
  const styles = useStyles();
  return (
    <StatusPage
      brand={{ name: "SiiWay", iconUrl: "https://icons.siiway.org/brand/siiway/icon.svg" }}
      mark={<Text className={styles.code}>404</Text>}
      title={t("Page not found", "找不到页面")}
      description={t(
        "The page may have moved, or the link is wrong.",
        "页面可能已移动，或者链接有误。",
      )}
      hint="/docs/sign-in/oath"
      primary={{ label: t("Home", "首页"), to: "/" }}
    />
  );
};

BrandAndHint.parameters = {
  docs: {
    description: {
      story:
        "`brand` shows the site small above the mark, for a page shown outside your layout. `hint` adds a detail in monospace, such as the path that wasn't found.",
    },
  },
};

export const Links = () => {
  const t = useText();
  const styles = useStyles();
  return (
    <StatusPage
      mark={<Text className={styles.code}>404</Text>}
      title={t("Page not found", "找不到页面")}
      description={t(
        "The page may have moved, or the link is wrong.",
        "页面可能已移动，或者链接有误。",
      )}
      back={t("Go back", "返回")}
      secondary={[{ label: t("Search", "搜索"), to: "/search" }]}
      primary={{ label: t("Home", "首页"), to: "/" }}
      linksLabel={t("You might have been looking for", "你也许在找")}
      links={[
        { label: t("Sign in with OAuth", "使用 OAuth 登录"), to: "/docs/sign-in/oauth" },
        { label: t("Sign-in", "登录"), to: "/docs/sign-in" },
      ]}
    />
  );
};

Links.parameters = {
  docs: {
    description: {
      story:
        '`secondary` adds buttons between "back" and the main one. `links` lists the pages the reader may have meant, under `linksLabel`.',
    },
  },
};

export const Actions = () => {
  const t = useText();
  const styles = useStyles();
  return (
    <StatusPage
      mark={<ErrorCircleRegular className={styles.icon} />}
      title={t("Something went wrong", "出了点问题")}
      description={t(
        "The page couldn't load. Reloading usually fixes it.",
        "页面没能加载，重新加载通常就能解决。",
      )}
      secondary={[{ label: t("Home", "首页"), icon: <HomeRegular />, to: "/" }]}
      primary={{
        label: t("Reload", "重新加载"),
        icon: <ArrowClockwiseRegular />,
        onClick: () => window.location.reload(),
      }}
    />
  );
};

Actions.parameters = {
  docs: {
    description: {
      story:
        "An action takes `onClick` instead of `to` when it opens no page of its own, such as reloading after an error or signing in again. Any action can have an `icon`.",
    },
  },
};

const meta = {
  title: "Page structure/StatusPage",
  component: StatusPage,
  argTypes: {
    title: { control: "text" },
    description: { control: "text" },
    hint: { control: "text" },
    back: { control: "text" },
    linksLabel: { control: "text" },
    mark: { control: false },
  },
  // A whole page: see fullPage in .storybook/preview.tsx.
  parameters: { fullPage: true, docs: { description: { component: descriptionMd } } },
} satisfies Meta<typeof StatusPage>;
export default meta;

import type { Meta, StoryObj } from "@storybook/react-vite";
import {
  Button,
  Field,
  Input,
  Link,
  MessageBar,
  MessageBarBody,
  Text,
  Title2,
  makeStyles,
  tokens,
} from "@fluentui/react-components";
import { AuthShell, PasswordInput } from "@siiway/ui-react";
import { useText } from "../helpers";
import descriptionMd from "./AuthShellDescription.md?raw";

const useStyles = makeStyles({
  title: { margin: 0 },
  muted: { color: tokens.colorNeutralForeground3 },
  footer: {
    display: "flex",
    justifyContent: "center",
    gap: "16px",
    fontSize: tokens.fontSizeBase200,
  },
});

const BRAND = { name: "SiiWay", iconUrl: "https://icons.siiway.org/brand/siiway/icon.svg" };

type Story = StoryObj<typeof AuthShell>;

function SignIn() {
  const t = useText();
  const styles = useStyles();
  return (
    <>
      <Title2 as="h1" className={styles.title}>
        {t("Sign in", "登录")}
      </Title2>
      <Field label={t("Username or email", "用户名或邮箱")}>
        <Input />
      </Field>
      <Field label={t("Password", "密码")}>
        <PasswordInput />
      </Field>
      <Button appearance="primary">{t("Sign in", "登录")}</Button>
      <Text className={styles.muted}>
        {t("No account yet?", "还没有账号？")} <Link href="#">{t("Sign up", "注册")}</Link>
      </Text>
    </>
  );
}

function Legal() {
  const t = useText();
  const styles = useStyles();
  return (
    <div className={styles.footer}>
      <Link href="#">{t("Terms", "条款")}</Link>
      <Link href="#">{t("Privacy", "隐私")}</Link>
    </div>
  );
}

export const Default: Story = {
  args: { brand: BRAND },
  render: function Default(args) {
    return (
      <AuthShell {...args} footer={<Legal />}>
        <SignIn />
      </AuthShell>
    );
  },
};

export const Notices = () => {
  const t = useText();
  return (
    <AuthShell
      brand={BRAND}
      above={
        <MessageBar intent="warning">
          <MessageBarBody>
            {t(
              "Sign-in is paused for maintenance from 02:00 to 02:30 UTC.",
              "02:00 至 02:30（UTC）维护期间暂停登录。",
            )}
          </MessageBarBody>
        </MessageBar>
      }
      footer={<Legal />}
    >
      <SignIn />
    </AuthShell>
  );
};

Notices.parameters = {
  docs: {
    description: {
      story:
        "`above` sits over the column, as wide as it: notices matter most to someone who can't sign in. It leaves no gap when it renders nothing.",
    },
  },
};

const meta = {
  title: "Page structure/AuthShell",
  component: AuthShell,
  argTypes: {
    children: { control: false },
    above: { control: false },
    footer: { control: false },
  },
  // A whole page: see fullPage in .storybook/preview.tsx.
  parameters: { fullPage: true, docs: { description: { component: descriptionMd } } },
} satisfies Meta<typeof AuthShell>;
export default meta;

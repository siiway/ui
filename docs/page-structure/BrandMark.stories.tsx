import type { Meta, StoryObj } from "@storybook/react-vite";
import { BrandMark } from "@siiway/ui-react";
import { Demo } from "../helpers";
import descriptionMd from "./BrandMarkDescription.md?raw";

type Story = StoryObj<typeof BrandMark>;

export const Default: Story = {
  args: { name: "SiiWay", iconUrl: "https://icons.siiway.org/brand/siiway/icon.svg" },
  render: function Default(args) {
    return <BrandMark {...args} />;
  },
};

export const Sizes = () => {
  return (
    <Demo layout="row">
      <BrandMark name="SiiWay" iconUrl="https://icons.siiway.org/brand/siiway/icon.svg" />
      <BrandMark name="Prism" iconUrl="https://icons.siiway.org/prism/icon.svg" size={40} />
      <BrandMark name="Vellum" iconUrl="https://icons.siiway.org/vellum/icon.svg" size={56} />
    </Demo>
  );
};

Sizes.parameters = {
  docs: {
    description: {
      story: "`size` sets the width and height in pixels. The corners round in proportion.",
    },
  },
};

const meta = {
  title: "Page structure/BrandMark",
  component: BrandMark,
  argTypes: {
    name: { control: "text" },
    iconUrl: { control: "text" },
  },
  parameters: { docs: { description: { component: descriptionMd } } },
} satisfies Meta<typeof BrandMark>;
export default meta;

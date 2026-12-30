import type { Meta, StoryObj } from "@storybook/react-vite";
import { Flex } from "antd";
import { Image, ImageGroup } from "./image.js";

const meta: Meta<typeof Image> = {
  title: "Components/Image",
  component: Image,
  parameters: {
    docs: {
      description: {
        component:
          "A picture on Ant's Image. A click, or Enter or Space on the focused image, opens it in Ant's lightbox over the whole window, in the page and never in a new tab; Escape, the close button or a click on the backdrop closes it. A white plate sits behind it, so a transparent PNG or a screenshot reads on any background, including a dark theme (`plate={false}` takes it away). `alt` is required. `ImageGroup` (Ant's Image.PreviewGroup) opens several as one set that the arrow keys move through. In quark.css: `q-image`, `q-image-group` and the script `quark-image.js`.",
      },
    },
  },
};
export default meta;
type Story = StoryObj<typeof Image>;

/** A transparent PNG on its plate: dark lines that would vanish on a dark theme without it. Click it to open the lightbox. */
export const TransparentOnAPlate: Story = { args: { src: "image-transparent.png", alt: "Request, review and approve, as three steps", width: 240 } };

/** A screenshot without the plate (`plate={false}`), for a photo that fills its frame. */
export const Bare: Story = { args: { src: "image-screenshot-1.png", alt: "The jobs screen", width: 240, plate: false } };

/** Three screenshots as one set: open one, then move with the arrow keys or the side buttons. */
export const Group: Story = {
  render: () => (
    <ImageGroup>
      <Flex wrap gap="var(--q-space-2)">
        <Image src="image-screenshot-1.png" alt="The jobs screen" width={160} />
        <Image src="image-screenshot-2.png" alt="The approvals screen" width={160} />
        <Image src="image-screenshot-3.png" alt="The settings screen" width={160} />
      </Flex>
    </ImageGroup>
  ),
};

/** A screenshot larger than the window: the thumbnail shows a small copy, and the lightbox opens the full file (`preview={{ src }}`) as large as the window allows, above Ant's toolbar. */
export const LargeScreenshot: Story = {
  args: { src: "image-screenshot-2.png", alt: "The approvals screen, full size", width: 240, preview: { src: "image-screenshot-large.png" } },
};

/** A screenshot with `fill`: the lightbox enlarges it to fill the window, up to twice its own pixel size, never stretched. Leave it off for a photo or a signature. */
export const FillScreenshot: Story = { args: { src: "image-screenshot-1.png", alt: "The jobs screen", width: 240, fill: true } };

/** At 390: the image never runs past the screen, plate included. */
export const Phone390: Story = {
  globals: { viewport: { value: "phone390", isRotated: false } },
  args: { src: "image-screenshot-2.png", alt: "The approvals screen", width: 640 },
};

/** `width="100%"` in a 600px box: the plate fills the box and the picture fills the plate, whatever box-sizing the page uses. */
export const FillsItsBox: Story = {
  name: "width 100% in a 600px box",
  render: () => (
    <div style={{ width: 600, maxWidth: "100%" }}>
      <Image src="image-screenshot-2.png" alt="The approvals screen" width="100%" />
    </div>
  ),
};

/** The lightbox open on a picture with its plate, as a click on the image opens it. */
export const LightboxOpen: Story = {
  name: "Lightbox open",
  args: { src: "image-screenshot-2.png", alt: "The approvals screen", width: 240, preview: { open: true } },
};

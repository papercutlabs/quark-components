// The token contract: one file per product describes every colour, size and font the
// product uses. buildTheme turns it into an Ant Design ThemeConfig, CSS variables and
// native colour constants, so nobody edits those outputs by hand.

export type ColourRole = { value: string; use?: string };

export type Tokens = {
  $description?: string;
  /** Product identity. BrandMark shows the name and logo; the neutral theme has neither. */
  product?: { name?: string; logo?: { src: string; alt?: string } };
  base: {
    type: {
      family: {
        body: string;
        mono: string;
        /** A CSS variable that names a self-hosted body font, put in front of the family in the Ant theme. */
        bodyVariable?: string;
      };
      /** Sizes in px. `body` is the base size the Ant theme reads. */
      size: { body: number } & Record<string, number>;
      /** `regular` and `strong` are the two weights the Ant theme reads. */
      weight: { regular: number; strong: number } & Record<string, number>;
    };
    space: Record<string, number>;
    /** Radii in px. `control` is the Ant borderRadius. */
    radius: { control: number } & Record<string, number>;
    /** Optional. CSS box-shadow values. `raised`: a card or sheet over the page ground (default: a faint shadow in the darkest neutral). */
    shadow?: { raised?: string };
    /** Optional. Sizes in px. `tapTarget`: the minimum tap target (default 48). `columnWidth`: the maximum width of a phone-first single column, such as a form, settings or a decision card (default 480). */
    layout?: { tapTarget?: number; columnWidth?: number };
    neutral: { ink: string; muted: string; line: string; surface: string; ground: string };
    /**
     * Optional. The sidebar's own colours: the app frame, a deep colour from the brand. Every field is optional; one the tokens leave out is derived from the primary (or from the
     * tokens' own `bg` and `ink`), and every derived text colour keeps 4.5:1 on the background.
     * `bg`: the background (default: the primary's hue, deep). `bgEnd`: the bottom of a top-to-bottom
     * gradient (default: `bg` mixed 20% toward black when `bg` is derived; `bg`, so no gradient, when the
     * tokens give `bg`). `ink`: an item's text. `muted`: a second-level item's text and the icons.
     * `heading`: a group heading (WORK, MANAGE). `divider`: the line above the footer. `hoverBg`: an item
     * under the pointer. `activeBg` and `activeInk`: the selected item's solid pill and its text (default:
     * the brightest of the primary and its lighter shade at which white reads at 4.5:1). `line`: the edge
     * against the workspace (default: `bgEnd`).
     */
    sidebar?: {
      bg?: string;
      bgEnd?: string;
      ink?: string;
      muted?: string;
      heading?: string;
      divider?: string;
      hoverBg?: string;
      activeBg?: string;
      activeInk?: string;
      line?: string;
    };
    status: {
      warning: { fg: string; bg: string };
      /** `fg` and `bg` are optional: danger text on a danger tint, as in warning and success (default: the fill, on the strongest tint of it over the surface up to 10% at which it keeps 4.5:1). */
      danger: { fill: string; onFill: string; fg?: string; bg?: string };
      success?: { fg: string; bg: string };
      [name: string]: Record<string, string> | undefined;
    };
  };
  /**
 * One primary colour, plus any other named brand colours the product uses. `link`, when given, is the
 * colour of links and link-style actions (default: the primary), for a primary that is too light for
 * text on the page ground. `personMessage`, when given, is the ground of a person's own messages in `Chat` (default: a
 * tint of the primary), for a primary that says something else there, such as a red. Its text is the ink.
 */
  brand: { primary: ColourRole & { on: string }; link?: ColourRole & { on?: string }; personMessage?: ColourRole & { on?: string } } & Record<string, ColourRole & { on?: string }>;
  /** Optional named state colours (a band and the text on it), e.g. stages of a job. */
  states?: Record<string, { band: string; onBand: string }>;
  /** Explicit values for one target, applied after the values derived from the tokens above. */
  targets?: {
    antd?: Record<string, string | number>;
    /** Extra CSS variables written as they are, e.g. a mobile library's own variables. */
    css?: Record<string, string>;
    /** Colours for a native shell, e.g. an Android status bar. */
    android?: Record<string, string>;
  };
};

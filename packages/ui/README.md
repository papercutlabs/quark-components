# @pcl/quark-ui

React components and plain CSS controls. The default theme is neutral. Wrap React content in `ThemeProvider`; its `tokens` prop accepts a product token set. Import `@pcl/quark-ui/quark.css` for class-based controls outside React.

Under 600px `ThemeProvider` makes Ant's fields at least 16px text, and its buttons, fields, segmented and radio buttons, pager and dropdown rows as tall as the tokens' tap target (`base.layout.tapTarget`, 48px unless set). `--q-control-height` holds the same height there. `size="small"` stays small, a taller `controlHeight` of the product's own stays, and nothing under `ThemeProvider` remounts when the width crosses 600px, so an application needs no `ConfigProvider` of its own for this. A date range shows one month there and a time stands under its calendar, both within the screen, with days, times and OK 44px tall.

The main entry exports phone inputs and validation, CodeInput, ThemeProvider, BrandMark, ActionLink, useDoneButton, InfoButton, StatusPill, PageHeader, StatusHeader, row links, Sidebar, settings controls, SetupChecks, ManagedList, TableBar, Image, PickOrAdd, RepeatableRows, SummaryRow and RecordTable. Generated TypeScript declarations retain each component's props and defaults. Storybook provides interactive demonstrations and prop controls.

`Chat` has an entry of its own, `@pcl/quark-ui/chat`, because it alone needs `@ant-design/x`, `react-markdown` and `remark-gfm`. An application without a chat installs none of them, and its script does not grow.

Give `Chat` the whole pane. Its messages and its input are at most 720 pixels wide in the middle, or `maxWidth`, and the wheel and the scroll bar work at the pane's edge. A person's messages stand on a tint of the primary. Where that says something else, such as with a red, give the ground its own colour in the tokens, as `brand.personMessage`, on which the ink reads.

A person's pictures stand small above their words. Give each file's `width` and `height` in pixels, so that its place has its shape before it arrives.

`attached` is a place in the input for the application's own content, such as words quoted from an answer. While it is given the input is not empty. The message that was sent shows the same in its `work`.

`onNewestInView` says whether the newest message is in view. `show(key)` on the `ref` brings a message to the top of the view, and `show()` goes to the newest. Times follow the device unless `ThemeProvider` has `messages={{ timeZone: "Asia/Singapore" }}`, and `intl: "en-GB"` there gives 24 hours.

A long conversation loads in pieces: give `onEarlier` while there are older messages. `Chat` calls it when less than a screen is left above and not again until its promise settles, and what is being read stays where it is when they come in. Put them in by an ordinary state update before the promise settles, and load the first messages yourself. To keep a draft, hold the words in the input with `text` and `onTextChange` and its files with `files` and `onFilesChange`, by conversation: a send that ends after the person has moved on still empties its own. Keep `messages` the same array while somebody types, and a message that did not change the same object: then a letter draws none of them, and a message that comes in draws itself alone, however long the conversation is. Give each conversation a `Chat` with a `key` of its own.

Subpaths are `./chat`, `./phone`, `./tokens`, `./messages`, `./zh`, `./neutral.css`, `./pcl.css`, `./quark.css`, `./quark-image.js`, `./tokens/neutral.json`, `./tokens/pcl.json` and `./package.json`.

Browser observation is outside this component package. It has no `./observe` export or infrastructure dependency.

`quark-theme` generates a theme from token JSON. `quark-image.js` supplies the lightbox interaction for `q-image` elements outside React. Components, plain CSS and token values remain the existing implementations.

`StatusPill` renders Ant Badge with a coloured dot and text. In plain CSS, `q-status` uses a child `q-status__dot`; `q-pill` retains its existing class names and adds its dot through `::before`. The `q-pill--danger`, `q-pill--warning` and `q-pill--success` modifiers change the dot colour. Its text remains plain, without the old filled Tag box.

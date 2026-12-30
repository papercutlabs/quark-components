# @pcl/quark-ui

React components and plain CSS controls. The default theme is neutral. Wrap React content in `ThemeProvider`; its `tokens` prop accepts a product token set. Import `@pcl/quark-ui/quark.css` for class-based controls outside React.

The main entry exports phone inputs and validation, CodeInput, ThemeProvider, BrandMark, ActionLink, useDoneButton, InfoButton, StatusPill, PageHeader, StatusHeader, row links, Sidebar, settings controls, SetupChecks, ManagedList, TableBar, Image, PickOrAdd, RepeatableRows, SummaryRow and RecordTable. Generated TypeScript declarations retain each component's props and defaults. Storybook provides interactive demonstrations and prop controls.

`Chat` has an entry of its own, `@pcl/quark-ui/chat`, because it alone needs `@ant-design/x`, `react-markdown` and `remark-gfm`. An application without a chat installs none of them, and its script does not grow.

Subpaths are `./chat`, `./phone`, `./tokens`, `./messages`, `./zh`, `./neutral.css`, `./pcl.css`, `./quark.css`, `./quark-image.js`, `./tokens/neutral.json`, `./tokens/pcl.json` and `./package.json`.

Browser observation is outside this component package. It has no `./observe` export or infrastructure dependency.

`quark-theme` generates a theme from token JSON. `quark-image.js` supplies the lightbox interaction for `q-image` elements outside React. Components, plain CSS and token values remain the existing implementations.

`StatusPill` renders Ant Badge with a coloured dot and text. In plain CSS, `q-status` uses a child `q-status__dot`; `q-pill` retains its existing class names and adds its dot through `::before`. The `q-pill--danger`, `q-pill--warning` and `q-pill--success` modifiers change the dot colour. Its text remains plain, without the old filled Tag box.

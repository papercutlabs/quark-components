# Quark components

Quark provides reusable React components, token themes, plain CSS controls and a rendered-screen checker. Source lives in [quark-components](https://github.com/papercutlabs/quark-components).

1. `@pcl/quark-ui` supplies UI components, phone helpers, token themes, message dictionaries and stylesheet-only controls.
2. `@pcl/quark-web` supplies LoginCodePanel, RoleGate, HistoryList, HistoryRecord and history formatting helpers.
3. `@pcl/quark-check` opens configured screens in Chrome and reports rule verdicts, written exceptions and readiness failures.

## Install

Each [release](https://github.com/papercutlabs/quark-components/releases) carries one archive per package and their SHA-256 sums. The packages are not on the npm registry, so install them by the archive's address. React and Ant Design are peers of the two visual packages:

```sh
R=https://github.com/papercutlabs/quark-components/releases/download/v0.10.0
npm install $R/pcl-quark-ui-0.10.0.tgz $R/pcl-quark-web-0.10.0.tgz \
  react@19 react-dom@19 antd@6 @ant-design/icons@6
npm install --save-dev $R/pcl-quark-check-0.10.0.tgz
```

Leave `@ant-design/cssinjs` out of the line: `antd` brings the version it needs, and Quark uses that one. An application that names it can get a second, newer copy, and Ant Design then writes its icon style outside Quark's cascade layer. `npm ls @ant-design/cssinjs` should show one version; if it shows two, run `npm uninstall @ant-design/cssinjs && npm dedupe`.

An application with a chat (`Chat`, from `@pcl/quark-ui/chat`) installs what only that part needs as well:

```sh
npm install @ant-design/x@2 react-markdown@10 remark-gfm@4
```

The lockfile records each archive's hash, and a published archive never changes. `@pcl/quark-web` needs `@pcl/quark-ui` installed with it; `@pcl/quark-check` needs neither.

The [UI API](packages/ui/README.md), [web controls](packages/web/README.md) and [checker configuration](packages/check/README.md) describe what each package offers.

## Build from source

Use Node 20 or later and pnpm 10.30.1:

```sh
pnpm install --frozen-lockfile
pnpm build
pnpm typecheck
pnpm test
pnpm test:checker
pnpm storybook:build
pnpm pack:packages
```

`pnpm test:checker` opens pages in Google Chrome, or in the browser the `CHROME` environment variable names. `pnpm pack:packages` builds and writes the three archives to `artifacts/`. Storybook is built under `packages/ui/storybook-static`.

For React, wrap components in `ThemeProvider`. For a page without React, load a generated theme followed by `@pcl/quark-ui/quark.css`. `StatusPill` uses Ant's Badge; `q-status` and the retained `q-pill` classes draw a status dot beside text.

Browser observation, query persistence and application updates are outside these component APIs. The UI package has no `./observe` export, and the web package has no `./query` or `./update` export.

## Licenses

Quark source uses Apache-2.0. Preserve the LICENSE and NOTICE files when distributing it. Inline Ant-derived SVG paths additionally carry the MIT copyright and permission notice in the root and UI NOTICE files. Dependencies retain their own licenses.

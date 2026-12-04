# Quark components

Quark provides reusable React components, token themes, plain CSS controls and a rendered-screen checker. Source lives in [quark-components](https://github.com/papercutlabs/quark-components).

1. `@pcl/quark-ui` supplies UI components, phone helpers, token themes, message dictionaries and stylesheet-only controls.
2. `@pcl/quark-web` supplies LoginCodePanel, RoleGate, HistoryList, HistoryRecord and history formatting helpers.
3. `@pcl/quark-check` opens configured screens in Chrome and reports rule verdicts, written exceptions and readiness failures.

## Build and use

Use Node 20 or later and pnpm 10.30.1:

```sh
pnpm install --frozen-lockfile
pnpm build
pnpm typecheck
pnpm test:checker
pnpm storybook:build
pnpm pack:packages
```

The archives in `artifacts/` can be installed together in an application's package manager. React and Ant Design are peers of the visual packages. The [UI API](packages/ui/README.md), [web controls](packages/web/README.md) and [checker configuration](packages/check/README.md) describe their exports. Storybook is built locally under `packages/ui/storybook-static`.

For React, wrap components in `ThemeProvider`. For a page without React, load a generated theme followed by `@pcl/quark-ui/quark.css`. `StatusPill` uses Ant's Badge; `q-status` and the retained `q-pill` classes draw a status dot beside text.

Browser observation, query persistence and application updates are outside these component APIs. The UI package has no `./observe` export, and the web package has no `./query` or `./update` export.

## Licenses

Quark source uses Apache-2.0. Preserve the LICENSE and NOTICE files when distributing it. Inline Ant-derived SVG paths additionally carry the MIT copyright and permission notice in the root and UI NOTICE files. Dependencies retain their own licenses.

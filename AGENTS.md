# Engineering guide

1. This pnpm workspace contains `packages/ui` (React components, tokens, messages, phone helpers and plain CSS), `packages/web` (visual login, role and history controls), and `packages/check` (rendered-screen checking).
2. Use Node 20 or later and pnpm 10.30.1. Install with `pnpm install --frozen-lockfile`.
3. Run `pnpm build` to compile UI before web, `pnpm typecheck` for their TypeScript source, `pnpm test:checker` for checker contract tests, `pnpm storybook:build` for component documentation, and `pnpm pack:packages` for the three local archives in `artifacts/`.
4. Keep public exports, TypeScript props, CSS class contracts and runtime dependencies coherent. A changed package payload or incompatible API needs its own version; released archives are immutable.
5. Preserve package LICENSE and NOTICE files. The inline Ant-derived SVG paths in `packages/ui/src/class-markup.ts` require the complete Ant MIT notice in the root and UI NOTICE files, including when compiled into package output. Dependencies retain their own licenses; an Apache declaration for Quark does not replace them.
6. Generated `dist/`, Storybook output, archives and `node_modules/` are build artifacts. Source, package manifests, the lockfile and documentation belong in the repository.

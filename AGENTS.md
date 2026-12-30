# Engineering guide

1. This pnpm workspace contains `packages/ui` (React components, tokens, messages, phone helpers and plain CSS), `packages/web` (visual login, role and history controls), and `packages/check` (rendered-screen checking).
2. Use Node 20 or later and pnpm 10.30.1. Install with `pnpm install --frozen-lockfile`.
3. Run `pnpm build` to compile UI before web, `pnpm typecheck` for their TypeScript source, `pnpm test` for the component tests, `pnpm test:checker` for the checker's tests, `pnpm storybook:build` for component documentation, and `pnpm pack:packages` to build and pack the three archives in `artifacts/`.
4. This repository is public, and so is every branch, commit message and pull request in it. Keep out customer names and material, internal issue numbers and links, and the reasoning behind a design rule: a rule says what it checks and how to fix it. Commit as `Papercut Labs <office@papercut-labs.com>`, so that no machine or internal account name is published. `pnpm install` sets that in a checkout with no address of its own, so install before the first commit, for a change to a comment too.
5. Keep public exports, TypeScript props, CSS class contracts and runtime dependencies coherent. A changed package payload or incompatible API needs its own version; released archives are immutable.
6. Preserve package LICENSE and NOTICE files. The inline Ant-derived SVG paths in `packages/ui/src/class-markup.ts` require the complete Ant MIT notice in the root and UI NOTICE files, including when compiled into package output. Dependencies retain their own licenses; an Apache declaration for Quark does not replace them.
7. A new or changed rule in `packages/check` comes with a test beside `packages/check/test/left-stripe.test.mjs`: a small page the rule must flag and one it must not, both written for the test. Pages copied from an application stay out.
8. A component's correct use is a story beside it, with made-up names and data.
9. Generated `dist/`, Storybook output, archives and `node_modules/` are build artifacts. Source, package manifests, the lockfile and documentation belong in the repository.

## Releasing

The three packages carry one version, and it is the release's tag. Release from `main` after its `check` run has passed.

1. In the pull request that changes a package, set the next version in all three `package.json` files, in the peer range of `packages/web/package.json`, and in the README's install commands.
2. After the merge, on that commit: `pnpm install --frozen-lockfile && pnpm pack:packages`.
3. Install the archives into an empty application and run it.
4. `gh release create vX.Y.Z artifacts/*.tgz artifacts/SHA256SUMS --target <commit> --title vX.Y.Z --notes-file <notes>`, where the notes say what changed for a user of each package.

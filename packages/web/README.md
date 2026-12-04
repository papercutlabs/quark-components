# @pcl/quark-web

Visual browser controls built on React, Ant Design and `@pcl/quark-ui`.

1. `LoginCodePanel` renders the code-entry flow. The application supplies callbacks and delivery behavior.
2. `RoleGate` renders children for an allowed role and the supplied fallback otherwise.
3. `HistoryList` renders and filters history entries. `rowHref` supplies a record address; `onOpen` supplies an application opener. Without either, the component opens its own detail drawer.
4. `HistoryRecord` shows one record's history. Formatting helpers and types are exported from the main entry and `./history`.

The generated declarations preserve props, default values, column keys, filters and localization contracts. Query persistence and safe application updates are not exported by this package.

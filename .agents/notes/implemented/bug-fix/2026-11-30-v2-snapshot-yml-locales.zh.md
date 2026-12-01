# Agent Note: 适配 v2 快照 79861183 的 yml 文案入口

Status: implemented

## Problem

宿主 `@chatluna/ui-client/client` 与 `@chatluna/ui-schema-form/client` 入口改为导入 `locales/*.yml`。`src` 经 `@chatluna/ui-server` 类型间接编译该入口，主 tsconfig 与 `tsconfig.client.json` 均报 TS2307；vitest 按 JS 解析 yml，表格测试整组无法加载。宿主字符串控件宽度同时由 w-56 改为 `controlWidthClass`（w-44），表格文本单元格的宽度选择器失配。

## Decision

- `*.yml` 模块声明由宿主 `@chatluna/ui-client/client` 的 `assets.d.ts` 提供（v2-mirror#599 修复后），插件不自带；修复前曾在 `src/yml.d.ts` 自带一份。
- vitest 使用 `@cordisjs/unyaml/vite` 加载真实文案，新增开发依赖 `@cordisjs/unyaml`。
- 宽度选择器及其 DOM/CSS 回归改为匹配 `.w-44`。

## Alternatives considered

- 声明放在 `client/`：主 tsconfig 只包含 `src`，仍会报错。
- yml 桩成空模块：schema-form 的 aria-label 等文案变为空，「更多操作」按钮无法定位，不采用。
- 开启 `exactOptionalPropertyTypes` 消除上游 `stream.ts(120,20)` 错误：属于上游问题（v2-mirror#599），不在插件侧处理。

## Consequences

上游 `stream.ts(120,20)` 已随 v2-mirror#599 修复，`yarn build image-command` 与 typecheck 不再报该错误。宽度选择器继续依赖宿主 embedded DOM 与控件宽度类，宿主再调整时由同一测试发现。

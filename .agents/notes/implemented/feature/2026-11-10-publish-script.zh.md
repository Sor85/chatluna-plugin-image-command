# Agent Note: 本地 npm 发布脚本

Status: implemented

## Problem

插件依赖只存在于私有 v2 仓库的 `@chatluna/*`，无法在 CI 中构建；手动发布需要记住清理产物、`yarn pack`、解压后发布等多个易漏步骤。

## Decision

- 参照 onebot-sandbox 新增 `scripts/publish.mjs`：校验工作区、远程、tag 和 npm 登录后，同步、清理、构建、测试、类型检查、打包、发布并推送 `v<版本>` tag。
- 本项目同步脚本只覆盖不删除，发布前先清空副本中由同步管理的 `src`、`client`、`tests`、`scripts`、`.agents`，避免已删除文件进入包。
- 构建沿用 `yarn build image-command`，测试与类型检查在副本中执行。
- 无 `origin` 远程时正式发布直接报错；`--dry-run` 不要求远程与 npm 登录。

## Alternatives considered

- GitHub Actions 发布：CI 无法检出私有 v2 仓库，除非在 Secret 中存放可读私有仓库的 PAT。
- 直接发布 tgz：npm 元数据缺少 `readme`，插件市场显示「暂无说明」。

## Consequences

2027-01-02 起改由 GitHub Actions 经 npm Trusted Publishing 发布，本文的 `scripts/publish.mjs` 已删除；当前流程见根 `AGENTS.md`。以下保留当时的结论。

发布前需要为仓库配置 `origin` 并推送。v2 公开且 `@chatluna/*` 发布到 npm 后，可改为 Trusted Publishing。

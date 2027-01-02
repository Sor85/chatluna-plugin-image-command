# AGENTS.md — chatluna-plugin-image-command

ChatLuna v2（Cordis 4）外部插件，为多项自定义指令回复预设图片，可选替换默认帮助菜单。协议为 MIT。

## 仓库与验证

- 当前目录是唯一源码；`external/image-command` 只是 ChatLuna v2 开发仓库中的单向同步副本。不得在副本里修改源码。
- `@chatluna/*` 依赖由 v2 workspace 提供。本源码目录不安装依赖、不生成锁文件，脚本直接使用 Node 运行。
- 同步：`node scripts/sync-to-v2.mjs [v2 仓库路径]`。省略参数时使用 `CHATLUNA_V2_ROOT`，否则默认同级开发副本 `../../chatluna-v2-mirror`。
- 同步仅覆盖源码清单，不删除目标独有文件。重命名或删除源码时，需要核实后清理副本中对应的旧文件。
- 在 v2 根目录执行 `yarn install` 注册 workspace；构建执行 `yarn build image-command`；在副本中执行 `yarn test` 与 `yarn typecheck`。
- 每次代码、配置或发布文档改动后必须重新同步并构建，报告测试和构建结果。
- 非机械变更在 `.agents/notes/implemented/` 中同步维护中英文说明。未获授权不创建分支、提交、发布或修改宿主运行配置。

## 发布

- 发布到 npm 由 GitHub Actions 完成：推送 `v<版本>` 标签触发 `.github/workflows/publish.yml`，流程在 `sor85-chatluna-plugins/plugin-ci`。发版在 `CHANGELOG.md` 写「## 未发布」段落并提交推送后，运行 `node ../plugin-ci/scripts/release.mjs .`。`scripts/publish.mjs` 只用于 `--dry-run` 演练或 Actions 不可用时的应急发布：它发布后也会推送标签，会再触发一次 Actions 并因版本已存在而失败。
- 在本机执行 `node scripts/publish.mjs`；`--dry-run` 只演练不发布，账号开了两步验证时加 `--otp=<验证码>`。不经 yarn 运行：本仓库没有 `yarn.lock`，Yarn 4 会在启动脚本前报错；无交互终端时 npm 直接以 `EOTP` 退出，所以验证码用 `--otp` 传入。
- 脚本要求工作区干净、已配置 `origin` 且提交已推送、npm 已登录、`v<版本>` tag 不存在。流程：清空副本中由同步管理的源码目录后重新同步，清空 `lib`、`dist`、`tsconfig.tsbuildinfo` 后构建，跑 test 与 typecheck，`yarn pack` 打包、解压后从目录 `npm publish`，最后打 `v<版本>` tag 并推送。发版前只需修改并推送 `package.json` 的 `version`。
- 原因：同步只覆盖不删除，残留文件会被打进包；`tsconfig.tsbuildinfo` 残留时 tsc 不再生成类型声明；`yarn pack` 才会改写 `workspace:*`；直接发布 tgz 时 npm 元数据缺少 `readme`，插件市场显示「暂无说明」。

## 数据安全与运行

- 只使用配置指定的图片源，不将聊天输入解释为 URL 或本地路径。
- 测试使用临时文件和模拟发送，不读取真实聊天数据或向真实用户发送消息。
- 修改运行配置或需要重启的内容后，完整停止宿主 launcher 和 worker、确认端口释放，再启动单一实例；本任务默认只构建与测试，不擅自启用实例。

## 子目录说明

- `src/AGENTS.md`：配置兼容、指令注册及图片发送的实现约定。
- `client/AGENTS.md`：原插件配置页的指令表格渲染、客户端生命周期与构建。

新增子目录说明时在此登记，并更新清单守卫测试。

# client/AGENTS.md

适用范围：`client/` 的图片指令配置表格。需同时遵守根 `../AGENTS.md`；数据与命令契约见 `../src/AGENTS.md`，交互回归见 `../tests/command-table.test.tsx`。

- 仅为 `image-command:commands` 数组角色注册渲染器，不覆盖通用 array/table，不新增设置页面或保存接口，不依赖其他叶子插件。
- 表格沿用 meme-generator 配置表格的宿主模式：`@chatluna/ui-kit` Table、Button 和 Lucide 图标；字段逐格调用 SchemaForm 的 embedded render，外层通过 `extensionProps` 保留校验、撤销、恢复默认和 JSON 编辑。启用列复用宿主 Boolean Switch 并居中，不用自建开关。
- 字符串渲染器在 embedded 模式下仍保留宿主 `justify-end` 和 `w-44`（宿主 `controlWidthClass`）。只在文本单元格的 `.image-command-inline-text` 范围将该直接控件宽度设为 100%，保持输入边缘与表头对齐，不影响开关或其他表单；DOM/CSS 回归守住该选择器与宿主结构的契约。
- 变更只通过 `onChange` 返回；保留顺序、未知字段和空数组，只渲染 commands 表格，不提供旧版顶层图片输入。新增项显式写入字段默认值；结构调整时重建行，避免控件草稿串行。
- 根容器显式指定字号和行高，宽表横向滚动沿用宿主 Table，不覆盖滚动条、指针或模态组件行为。
- 注册通过 Cordis effect 自动注销；服务端仅可选依赖 `chatluna_webui`，无 WebUI 时命令仍可运行。
- `@chatluna/ui-client` 开发依赖用于宿主识别客户端构建。客户端输出到副本 `dist`，新增 Tailwind 类后完整重启宿主再验证。
- jsdom 测试挂载真实 SchemaForm 和 ui-kit，验证操作与数据契约；它不代表浏览器布局或视觉验收。未获要求不主动运行浏览器。

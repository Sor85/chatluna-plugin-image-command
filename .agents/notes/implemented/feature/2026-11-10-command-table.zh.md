# Agent Note: 内联图片指令表格

Status: implemented

## Problem

宿主默认数组编辑器逐项展开对象，无法提供与 meme-generator 权重列表一致的紧凑表头、行内输入及上下排序操作。原生 table role 没有独立表格渲染器。

## Decision

- 为 commands 使用插件专属 `help-image:commands` role；`client/command-table.tsx` 复用宿主 Table、Button、Lucide 和 SchemaForm 字段渲染 API，实现「指令名称 / 启用 / 回复图片 / 操作」四列。
- `extensionProps` 保留整组操作，字段说明继续显示；新增写入字段默认值，编辑保留未知字段，结构变化重建行，防止控件草稿错位。
- 只通过表单 onChange 返回数据，不添加保存接口，不改变列表中的命令与图片语义。
- 服务端可选注入 chatluna_webui 加载客户端；客户端扩展通过 effect 注册和注销，不影响其他插件数组。无 WebUI 仍可使用命令。
- 沿用宿主表格滚动、指针与模态行为，不新增这些行为的覆盖样式；文本单元格局部取消宿主固定控件宽度，根容器显式声明字号和行高。

## Alternatives considered

- 仅指定 role(table)：当前宿主会回退普通数组编辑器，不符合截图交互。
- 改宿主全局数组组件：会影响其他插件，超出本任务范围。
- 引用 meme-generator 的叶子插件组件：会引入插件间运行依赖，因此只沿用同一宿主 API 和呈现方式。

## Consequences

新增客户端构建与发布产物，需保留 ui-client 开发依赖供宿主识别。jsdom 交互测试覆盖字段编辑、排序、删除、空态、新增默认值、长度限制、恢复默认与扩展注销；测试不替代浏览器布局验收。

# Agent Note: 更名为 image-command 并取消默认 help 名称

Status: implemented

## Problem

插件已从「帮助图片」扩展为通用图片指令，但包名、Schema 角色、样式前缀和文案仍以 help-image 为中心；新增项默认填入 help，未修改名称就保存会直接接管帮助菜单。

## Decision

- 包名改为 chatluna-plugin-image-command，插件名 chatluna-image-command，数组角色 image-command:commands，客户端样式前缀 image-command-，v2 副本目录 external/image-command。
- 指令名称改为必填且无默认值，新增行名称与图片均留空；help 仍可手动填写以替换默认帮助菜单。
- 加载失败提示改为通用的「图片加载失败，图片配置或本地文件不可用。」，日志附带指令名称。
- commands.ts 拆出启用项校验函数；image.ts 先检查协议再解析路径。行为不变。
- README 按快速开始、配置项、指令行为、已知问题、升级、开发重新组织。

## Alternatives considered

- 保留旧包名只改文案：名称与功能不符，市场检索和配置可读性差。
- 名称默认空字符串但非必填：仍可能保存出无效名称，改为必填由 Schema 统一拦截。

## Consequences

已部署实例需将配置中的插件名改为 chatluna-plugin-image-command，commands 列表可原样保留。v2 副本中的旧 external/help-image 需核实后手动清理。已有配置中的 name 已显式填写，不受取消默认值影响。

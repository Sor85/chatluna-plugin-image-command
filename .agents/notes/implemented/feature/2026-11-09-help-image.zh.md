# Agent Note: 图片帮助命令

Status: implemented

## Problem

默认 help 输出文字命令列表，无法直接使用预设图片作为主菜单。本地文件路径也无法被另一台机器上的适配器直接读取。

## Decision

- 在 `src/index.ts` 声明 `koishi` 依赖，委托 `src/commands.ts` 通过 `command/before-execute` 匹配解析后的 help，仅替换无目标且未请求原生特殊选项的全局菜单。
- 直接返回图片元素，保留宿主命令结果捕获和发送语义；不注册同名指令、不改写内置 action。监听器随 Cordis 插件生命周期释放。
- `src/image.ts` 将 HTTP(S) URL 直接交给适配器，本地文件则按扩展名确定 MIME 并读取为 Buffer。每次读取当前文件，不缓存数据。
- 通过 `resolveFromBaseUrl(ctx.baseUrl, '.')` 取得配置基准目录，再用文件路径 API 解析相对路径，保留文件名中的井号和百分号。
- 在 hook 内捕获本地加载失败，记录日志并返回不含路径的错误消息，不回退原菜单。远程 URL 的下载和发送失败由适配器/宿主处理。

## Alternatives considered

- 消息中间件按文本截获 help：重复解析前缀/别名，可能吞掉普通对话。
- 替换内置 help action：依赖内部状态，容易受加载顺序和卸载影响。
- 发送 file URL：远端 OneBot 等适配器无法访问 ChatLuna 所在机器的文件。

## Consequences

保留命令前缀、作用域、原生目标帮助与已在前面执行的 hook，不保证先于所有未来加载的插件。必须保留内置 help。每项指令由管理员配置固定图片源；本地图片格式和大小仍受聊天平台限制。测试使用真实兼容层与模拟发送端，验证图片、原生帮助、错误提示和卸载恢复。

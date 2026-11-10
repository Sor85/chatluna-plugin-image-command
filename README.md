# chatluna-plugin-image-command

为 ChatLuna v2 添加自定义图片指令：每条指令回复一张预设图片，图片可以是 HTTP(S) URL 或本地文件。指令名称填写 `help` 时，用图片替换默认帮助菜单。

- 适用于 **ChatLuna v2 / Cordis 4**，不适用于 Koishi 中的 ChatLuna v1。
- 不调用模型，不依赖数据库或额外服务。

## 快速开始

1. 在 ChatLuna 插件管理中添加 `chatluna-plugin-image-command`。
2. 在「图片指令」表格中点击「添加一项」，填写指令名称和回复图片。
3. 保存配置，聊天中发送对应指令即可收到图片。

表格支持行内编辑、上下排序、删除，以及单项启用开关；撤销、恢复默认和 JSON 编辑沿用宿主表单。

也可以直接编辑配置文件，将以下片段加入实例现有的插件列表：

```yaml
- name: chatluna-plugin-image-command
  config:
    commands:
      - name: 规则
        image: './data/rules.png'
      - name: price
        image: 'https://example.com/price.jpg'
      - name: help
        enabled: false
        image: 'https://example.com/help.png'
```

上例中 `规则`、`price` 分别回复对应图片；`help` 项已关闭，帮助菜单保持原样，开启后改为发送图片。

## 配置项

每项包含三个字段：

| 字段 | 必填 | 说明 |
| --- | --- | --- |
| `name` | 是 | 指令名称，无默认值 |
| `image` | 是 | 回复图片的 URL 或本地路径 |
| `enabled` | 否 | 是否启用，默认 `true` |

### 指令名称

- 可用文字、数字或符号开头，例如 `规则`、`price`、`!help`、`#规则`；不能包含空白、引号、`<>[]`、`.`、`/`，也不能以 `-` 开头。
- 名称按原样匹配消息开头。宿主若配置了同一符号作为指令前缀（如 `!`），`!help` 会被解析为前缀加 `help`，此时请换用其他符号。
- 不区分大小写，下划线与连字符等价，例如 `Guide_Book` 与 `guide-book` 视为同一名称。
- 启用项之间不能重名；除 `help` 外，也不能与已有指令或别名冲突。出现冲突时整份配置拒绝加载，不会覆盖其他插件的指令。
- 关闭的项保留在配置中，但不注册指令，也不参与重名检查。

### 回复图片

- **HTTP(S) URL**：作为图片元素交给平台适配器获取，URL 需能被适配器或平台直接访问。
- **本地绝对路径**：如 `/srv/chatluna/data/rules.png`，Windows 上可写 `D:/chatluna/data/rules.png`。
- **相对路径**：相对于 ChatLuna 配置文件所在目录（不是插件源码目录）；上下文没有 `baseUrl` 时使用进程工作目录。
- **`file://` URL**：按本地文件处理。

路径中的反斜杠会自动转换为正斜杠。本地文件须位于 **ChatLuna 进程所在的机器或容器内**，且进程有读取权限。

本地图片按扩展名识别格式，支持 PNG、JPG/JPEG、GIF、WebP、BMP、AVIF、SVG、ICO、TIF/TIFF；最终能否显示及大小限制由聊天平台决定，推荐使用 PNG、JPEG 或 WebP。

## 指令行为

| 输入 | 结果 |
| --- | --- |
| 自定义名称，如 `规则`、`price` | 发送该项的图片 |
| 自定义指令带额外参数或未知选项 | 由宿主提示参数错误，不发送图片 |
| `help`、`/help` 及 help 的别名（已启用 help 项） | 发送 help 项的图片，不附带文字菜单 |
| `help ping`、`ping -h`、`ping --help` | 原生指令帮助 |
| `help -H`、`help --help` | 原生隐藏指令列表 / help 自身帮助 |
| 其他指令或普通聊天 | 不受影响 |

- 指令触发仍遵循宿主的前缀、群聊称呼和作用域设置，插件不额外截获普通消息。
- 宿主快捷调用优先于同名自定义指令。例如内置「帮助」快捷调用启用时，裸输入 `帮助` 仍走原生帮助；需要用 `/帮助` 等带前缀的形式调用同名自定义指令，或换一个名称。
- 使用 `help` 项时需保留宿主内置的 `help` 插件，并让本插件与它处于同一 `koishi` 服务作用域。
- 本地图片每次触发时重新读取，替换文件后无需重载插件。读取失败时记录日志，并回复「图片加载失败，图片配置或本地文件不可用。」，不会在聊天中暴露文件路径；单项失败不影响其他指令。
- URL 图片的下载与发送由适配器负责，失败时由宿主报告。
- 停用插件后，自定义指令随之移除，`help` 恢复原生行为。插件不修改宿主源码或内置指令。

## 已知问题

- `help --help` 在当前宿主中即使不启用本插件，也会报 `cannot get property "chain" without inject`。这是宿主原生问题，不影响普通 `help` 图片回复。
- 独立宿主冷启动时，内置 help 可能先于 Koishi 服务启动并报 `cannot get property "i18n" without inject`，导致 help 指令未注册。可在**已有的**内置 help 条目中补充依赖：

  ```yaml
  - name: '@koishijs/plugin-help'
    inject: ['koishi']
  ```

## 从旧版本升级

- 本插件原名 `chatluna-plugin-help-image`。升级时将配置文件中的插件名改为 `chatluna-plugin-image-command`，`commands` 列表可原样保留。
- 更早版本使用顶层 `image` 字段配置帮助图片，现已移除。请改为在 `commands` 中添加 `name: help` 的一项，填入原图片地址。

## 本地开发

源码仓库不安装依赖，依赖解析、构建和测试都在 ChatLuna v2 workspace 中进行。

```sh
# 在本插件源码目录：同步到 v2 仓库（也可通过 CHATLUNA_V2_ROOT 指定）
node scripts/sync-to-v2.mjs /path/to/chatluna-v2

# 在 v2 仓库根目录
yarn install
yarn build image-command
yarn workspace chatluna-plugin-image-command typecheck
yarn workspace chatluna-plugin-image-command test
```

- 同步脚本默认目标为源码目录相对的 `../../chatluna-v2-mirror/external/image-command`，只单向覆盖清单内文件，不删除目标独有文件；删除或重命名源码文件后需手动清理副本中的旧文件。
- 测试使用真实的 Cordis/Koishi 指令管线和模拟发送端，不读取实例配置，也不向真实用户发送消息。
- 发布前清理副本的 `lib`、`dist`、`tsconfig.tsbuildinfo`，重新构建后用 `yarn pack` 打包。

## 协议

[MIT](./LICENSE)

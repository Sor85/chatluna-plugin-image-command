import type { Context } from 'cordis'
import { Schema } from '@chatluna/schema'
import type {} from '@chatluna/ui-server'
import { registerImageCommands } from './commands'

export const name = 'chatluna-image-command'

export interface ImageCommand {
    name: string
    enabled?: boolean
    image: string
}

export interface Config {
    commands?: ImageCommand[]
}

export const Config: Schema<Config> = Schema.object({
    commands: Schema.array(Schema.object({
        name: Schema.string()
            // 空白、引号和尖/方括号会被指令解析器特殊处理，. 与 / 会被拆成子指令，- 开头会被当作选项。
            .pattern(/^(?!-)[^\s./"'<>[\]]+$/u)
            .required()
            .label('指令名称')
            .description('可用文字、数字或符号开头，如 规则、!help；不含空白、引号、. 和 /，不以 - 开头。填写 help 时替换默认帮助菜单。'),
        enabled: Schema.boolean().default(true).label('启用'),
        image: Schema.string().pattern(/\S/).required().label('回复图片')
            .description('图片的 HTTP(S) URL 或本地文件路径，相对路径基于 ChatLuna 配置文件所在目录。'),
    }))
        .default([])
        .role('image-command:commands')
        .label('图片指令')
        .description('每项对应一个指令及其回复图片。名称不区分大小写，下划线与连字符等价；启用项之间不可重名，除 help 外也不可与已有指令或别名冲突。'),
}).description('为自定义指令回复预设图片，可选替换默认帮助菜单。')

export const inject = ['koishi']

export function apply(ctx: Context, config: Config) {
    ctx.inject(['chatluna_webui'], ctx => {
        ctx.chatluna_webui.addEntry({
            baseUrl: import.meta.url,
            source: '../client/index.ts',
            bundle: '../dist/client.js',
        })
    })
    registerImageCommands(ctx, config.commands ?? [])
}

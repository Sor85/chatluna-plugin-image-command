import type { Context } from 'cordis'
import { Command } from 'koishi'
import { resolveFromBaseUrl } from '@chatluna/utils'
import type { ImageCommand } from './index'
import { loadImage } from './image'

const HELP = 'help'
const LOAD_FAILED = '图片加载失败，图片配置或本地文件不可用。'

// 先完整校验再注册，冲突时整份配置拒绝加载，不留下部分指令。
function collectEnabled(ctx: Context, commands: readonly ImageCommand[]) {
    const images = new Map<string, string>()
    for (const entry of commands) {
        if (entry.enabled === false) continue
        const name = Command.normalize(entry.name)
        if (images.has(name)) throw new Error(`图片指令名称重复：${entry.name}`)
        if (name !== HELP && ctx.koishi.commander.get(name)) {
            throw new Error(`图片指令名称与已有指令或别名冲突：${entry.name}`)
        }
        images.set(name, entry.image)
    }
    return images
}

export function registerImageCommands(ctx: Context, commands: readonly ImageCommand[]) {
    const images = collectEnabled(ctx, commands)
    const baseDir = resolveFromBaseUrl(ctx.baseUrl, '.')
    const reply = async (name: string, image: string) => {
        try {
            return await loadImage(image, baseDir)
        } catch (error) {
            ctx.logger.warn('Failed to load image for command %s: %s', name, error instanceof Error ? error.message : String(error))
            return LOAD_FAILED
        }
    }

    for (const [name, image] of images) {
        if (name === HELP) {
            // 只接管无参数、无选项的菜单，具体指令帮助和 help 自身选项仍走原生逻辑。
            ctx.on('command/before-execute', ({ command, args, options }) => {
                if (command?.name !== HELP || args?.length || Object.keys(options ?? {}).length) return
                return reply(name, image)
            })
        } else {
            ctx.command(name, '发送预设图片', { authority: 0, checkArgCount: true, checkUnknown: true })
                .action(() => reply(name, image))
        }
    }
}

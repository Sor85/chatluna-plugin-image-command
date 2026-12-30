import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Context, type Fiber } from 'cordis'
import Fs from '@cordisjs/fs'
import NodeFs from '@cordisjs/fs-node'
import { installNamespace } from 'chatluna/namespace'
import { h, Session } from '@satorijs/core'
import permission from '@chatluna/permission'
import database from '@cordisjs/database'
import koishi from 'koishi'
import * as help from '@koishijs/plugin-help'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import * as imageCommand from '../src/index'

const imageUrl = 'https://example.com/help.png'
let ctx: Context
let helpFiber: Fiber
let koishiFiber: Fiber
let directory: string
let sent: h[][]
let messageId = 0

beforeEach(async () => {
    directory = await mkdtemp(join(tmpdir(), 'image-command-'))
    ctx = installNamespace(new Context())
    await ctx.plugin(Fs, { baseUrl: directory })
    await ctx.plugin(NodeFs)
    await ctx.plugin(permission, {})
    await ctx.plugin(database)
    koishiFiber = ctx.plugin(koishi, { prefix: ['/', ''], autoAuthorize: 1 })
    await koishiFiber
    helpFiber = ctx.plugin(help, { shortcut: true })
    await helpFiber
    ctx.command('ping', '测试指令').action(() => 'pong')
    ctx.koishi.commander.get('help')?.alias('menu')
    sent = []
})
afterEach(async () => {
    await ctx.fiber.dispose()
    await rm(directory, { recursive: true, force: true })
})

function session(content: string) {
    const bot = {
        ctx,
        platform: 'onebot',
        selfId: 'test-bot',
        async sendMessage(_channelId: string, elements: h.Fragment) {
            sent.push(h.normalize(elements))
            return ['sent-test-message']
        },
    }
    // @ts-expect-error The fake provides only the sender contract exercised by Session.
    const result = new Session(bot, {
        type: 'message',
        selfId: bot.selfId,
        platform: bot.platform,
        user: { id: 'test-user', name: '测试用户' },
        channel: { id: 'test-channel', type: 1 },
        message: { id: `test-message-${++messageId}` },
    })
    result.content = content
    return result
}

async function receive(content: string) {
    const current = session(content)
    const done = new Promise<void>((resolve) => {
        const off = ctx.on('middleware', (event: Session) => {
            if (event.id !== current.id) return
            off()
            resolve()
        })
    })
    ctx.emit('message', current)
    await done
}

function parseConfig(value: unknown) {
    const parsed = imageCommand.Config.safeParse(value)
    if (!parsed.success) throw parsed.error
    return parsed.data
}

describe('help 图片命令', () => {
    it.each(['help', '/help', '  /help  ', '/menu'])('%s 只发送一张图片', async (content) => {
        await ctx.plugin(imageCommand, { commands: [{ name: 'help', image: imageUrl }] })
        await receive(content)
        expect(sent).toHaveLength(1)
        expect(sent[0]).toHaveLength(1)
        expect(sent[0][0].type).toBe('img')
        expect(sent[0][0].attrs.src).toBe(imageUrl)
    })

    it.each(['/help ping', '/ping -h', '/ping --help', '/help -H'])('%s 保留原帮助', async (content) => {
        await ctx.plugin(imageCommand, { commands: [{ name: 'help', image: imageUrl }] })
        await receive(content)
        expect(sent).toHaveLength(1)
        expect(sent[0].some(element => element.type === 'img')).toBe(false)
        expect(sent[0].join('')).toContain(content.includes('ping') ? 'ping' : 'help')
    })

    it('help --help 与未加载插件时完全一致', async () => {
        await receive('/help --help')
        const original = sent[0].join('')
        sent = []
        await ctx.plugin(imageCommand, { commands: [{ name: 'help', image: imageUrl }] })
        await receive('/help --help')
        expect(sent).toHaveLength(1)
        expect(sent[0].join('')).toBe(original)
        expect(sent[0].some(element => element.type === 'img')).toBe(false)
    })

    it('其他命令不受影响', async () => {
        await ctx.plugin(imageCommand, { commands: [{ name: 'help', image: imageUrl }] })
        await receive('/ping')
        expect(sent[0].join('')).toBe('pong')
    })

    it('捕获执行结果时不提前发送消息', async () => {
        await ctx.plugin(imageCommand, { commands: [{ name: 'help', image: imageUrl }] })
        const result = await session('').execute('help', true)
        expect(result[0].type).toBe('img')
        expect(sent).toHaveLength(0)
    })

    it('卸载后恢复原 help，再加载时不重复发送', async () => {
        const fiber = ctx.plugin(imageCommand, { commands: [{ name: 'help', image: imageUrl }] })
        await fiber
        await receive('/help')
        await fiber.dispose()
        await receive('/help')
        await ctx.plugin(imageCommand, { commands: [{ name: 'help', image: imageUrl }] })
        await receive('/help')
        expect(sent).toHaveLength(3)
        expect(sent[0][0].type).toBe('img')
        expect(sent[1].some(element => element.type === 'img')).toBe(false)
        expect(sent[2]).toHaveLength(1)
        expect(sent[2][0].type).toBe('img')
    })

    it('先于内置 help 加载时仍可拦截', async () => {
        await helpFiber.dispose()
        await koishiFiber.dispose()
        koishiFiber = ctx.plugin(koishi, { prefix: ['/', ''] })
        await koishiFiber
        await ctx.plugin(imageCommand, { commands: [{ name: 'help', image: imageUrl }] })
        helpFiber = ctx.plugin(help, { shortcut: false })
        await helpFiber
        await receive('/help')
        expect(sent).toHaveLength(1)
        expect(sent[0][0].type).toBe('img')
    })

    it('Koishi 服务重新加载后仅保留一个有效监听器', async () => {
        await ctx.plugin(imageCommand, { commands: [{ name: 'help', image: imageUrl }] })
        await receive('/help')
        await helpFiber.dispose()
        await koishiFiber.dispose()
        koishiFiber = ctx.plugin(koishi, { prefix: ['/', ''] })
        await koishiFiber
        helpFiber = ctx.plugin(help, { shortcut: false })
        await helpFiber
        await receive('/help')
        expect(sent).toHaveLength(2)
        expect(sent[1]).toHaveLength(1)
        expect(sent[1][0].type).toBe('img')
    })

    it('相对本地路径基于配置文件目录', async () => {
        await writeFile(join(directory, '帮助 #1.PNG'), Buffer.from('test-image'))
        await ctx.plugin(imageCommand, { commands: [{ name: 'help', image: '帮助 #1.PNG' }] })
        await receive('/help')
        expect(sent[0][0].attrs.src).toBe(`data:image/png;base64,${Buffer.from('test-image').toString('base64')}`)
    })

    it('文件读取失败只返回简明错误，不泄漏路径或重复发送默认 help', async () => {
        await ctx.plugin(imageCommand, { commands: [{ name: 'help', image: 'private-missing.png' }] })
        await receive('/help')
        expect(sent).toHaveLength(1)
        expect(sent[0].join('')).toBe('图片加载失败，图片配置或本地文件不可用。')
        expect(sent[0].join('')).not.toContain(directory)
    })

    it('不绕过先注册的命令拦截器', async () => {
        ctx.on('command/before-execute', () => 'blocked')
        await ctx.plugin(imageCommand, { commands: [{ name: 'help', image: imageUrl }] })
        await receive('/help')
        expect(sent[0].join('')).toBe('blocked')
    })

    it('旧版顶层 image 不再隐式启用帮助图片', async () => {
        await ctx.plugin(imageCommand, parseConfig({ image: imageUrl }))
        await receive('/help')
        expect(sent[0].some(element => element.type === 'img')).toBe(false)
        expect(Object.keys(imageCommand.Config.dict ?? {})).toEqual(['commands'])
    })
})

describe('多项自定义图片指令', () => {
    it('关闭 help 项时保留原生帮助，其他启用项正常发送图片', async () => {
        await ctx.plugin(imageCommand, { commands: [
            { name: 'help', image: imageUrl, enabled: false },
            { name: 'rules', image: imageUrl, enabled: true },
        ] })
        await receive('/help')
        await receive('/rules')
        expect(sent[0].some(element => element.type === 'img')).toBe(false)
        expect(sent[1][0].attrs.src).toBe(imageUrl)
    })

    it('关闭的自定义项不注册、不读取图片、不参与名称冲突检查', async () => {
        await ctx.plugin(imageCommand, { commands: [
            { name: 'rules', image: 'missing.png', enabled: false },
            { name: 'ping', image: imageUrl, enabled: false },
            { name: 'HELP', image: imageUrl, enabled: false },
            { name: 'help', image: imageUrl, enabled: true },
        ] })
        expect(ctx.koishi.commander.get('rules')).toBeUndefined()
        await receive('/rules')
        expect(sent).toHaveLength(0)
        await receive('/ping')
        expect(sent[0].join('')).toBe('pong')
        await receive('/help')
        expect(sent[1][0].attrs.src).toBe(imageUrl)
    })

    it('保存开关状态后可停用再启用，且不遗留命令', async () => {
        let fiber = ctx.plugin(imageCommand, { commands: [{ name: 'rules', image: imageUrl, enabled: true }] })
        await fiber
        await receive('/rules')
        await fiber.dispose()
        fiber = ctx.plugin(imageCommand, { commands: [{ name: 'rules', image: imageUrl, enabled: false }] })
        await fiber
        expect(ctx.koishi.commander.get('rules')).toBeUndefined()
        await receive('/rules')
        expect(sent).toHaveLength(1)
        await fiber.dispose()
        await ctx.plugin(imageCommand, { commands: [{ name: 'rules', image: imageUrl, enabled: true }] })
        await receive('/rules')
        expect(sent).toHaveLength(2)
        expect(sent.every(elements => elements.length === 1 && elements[0].type === 'img')).toBe(true)
    })

    it('保留原生帮助快捷调用，同名自定义指令通过前缀调用', async () => {
        await ctx.plugin(imageCommand, { commands: [{ name: '帮助', image: imageUrl }] })
        await receive('帮助')
        await receive('/帮助')
        expect(sent).toHaveLength(2)
        expect(sent[0].some(element => element.type === 'img')).toBe(false)
        expect(sent[0].join('')).toContain('help')
        expect(sent[1][0].attrs.src).toBe(imageUrl)
    })

    it('不同指令分别发送对应图片，包括 help 与中文名称', async () => {
        const commands = [
            { name: 'help', image: imageUrl },
            { name: '规则', image: 'https://example.com/rules.png' },
            { name: 'price', image: 'https://example.com/price.jpg' },
        ]
        await ctx.plugin(imageCommand, { commands })
        for (const command of commands) await receive(`/${command.name}`)
        expect(sent).toHaveLength(commands.length)
        expect(sent.map(elements => elements.length)).toEqual([1, 1, 1])
        expect(sent.map(elements => elements[0].attrs.src)).toEqual(commands.map(command => command.image))
    })

    it('只配置自定义指令时不替换原生 help', async () => {
        await ctx.plugin(imageCommand, { commands: [{ name: '规则', image: imageUrl }] })
        await receive('/help')
        expect(sent[0].some(element => element.type === 'img')).toBe(false)
        expect(sent[0].join('')).toContain('规则')
    })

    it.each(['/GUIDE_BOOK', '/guide-book', '/guide_book'])('按宿主规则规范化名称：%s', async (content) => {
        await ctx.plugin(imageCommand, { commands: [{ name: 'Guide_Book', image: imageUrl }] })
        await receive(content)
        expect(sent).toHaveLength(1)
        expect(sent[0][0].attrs.src).toBe(imageUrl)
    })

    it('旧版顶层字段不影响已配置的图片指令', async () => {
        await ctx.plugin(imageCommand, parseConfig({
            image: imageUrl,
            commands: [{ name: 'rules', image: 'https://example.com/rules.png' }],
        }))
        await receive('/help')
        await receive('/rules')
        expect(sent[0].some(element => element.type === 'img')).toBe(false)
        expect(sent[1][0].attrs.src).toBe('https://example.com/rules.png')
    })

    it('空列表不读取旧版顶层 image', async () => {
        await ctx.plugin(imageCommand, parseConfig({ commands: [], image: imageUrl }))
        await receive('/help')
        expect(sent[0].some(element => element.type === 'img')).toBe(false)
    })

    it('空配置不注册图片指令，也不修改 help', async () => {
        await ctx.plugin(imageCommand, {})
        await receive('/help')
        expect(sent[0].some(element => element.type === 'img')).toBe(false)
        expect(imageCommand.Config().commands).toEqual([])
    })

    it.each([['rules', 'RULES'], ['guide_book', 'guide-book'], ['help', 'HELP']])('拒绝重复名称 %s / %s，且不留下部分注册', async (first, second) => {
        await expect(ctx.plugin(imageCommand, { commands: [
            { name: 'new-command', image: imageUrl },
            { name: first, image: imageUrl },
            { name: second, image: imageUrl },
        ] })).rejects.toThrow('图片指令名称重复')
        expect(ctx.koishi.commander.get('new-command')).toBeUndefined()
    })

    it.each(['ping', 'PING', 'menu'])('拒绝已有指令或别名 %s，不影响原命令', async (name) => {
        const ping = ctx.koishi.commander.get('ping')
        await expect(ctx.plugin(imageCommand, { commands: [
            { name: 'new-command', image: imageUrl },
            { name, image: imageUrl },
        ] })).rejects.toThrow('图片指令名称与已有指令或别名冲突')
        expect(ctx.koishi.commander.get('new-command')).toBeUndefined()
        expect(ctx.koishi.commander.get('ping')).toBe(ping)
        await receive('/ping')
        expect(sent[0].join('')).toBe('pong')
    })

    it.each(['', '/rules', 'rules.part', 'rules/sub', 'two words', '-rules', '[rules]', '"rules"', '<rules>'])('拒绝非法名称：%s', (name) => {
        expect(() => imageCommand.Config({ commands: [{ name, image: imageUrl }] })).toThrow()
    })

    it('支持符号开头的名称，与原生 help 互不影响', async () => {
        const commands = [
            { name: '!help', image: 'https://example.com/admin.png' },
            { name: '#规则', image: 'https://example.com/rules.png' },
            { name: '！菜单', image: 'https://example.com/menu.png' },
        ]
        await ctx.plugin(imageCommand, imageCommand.Config({ commands }))
        for (const command of commands) await receive(command.name)
        await receive('help')
        await receive('!help extra')
        expect(sent.slice(0, 3).map(elements => elements[0].attrs.src)).toEqual(commands.map(command => command.image))
        expect(sent[3].some(element => element.type === 'img')).toBe(false)
        expect(sent[3].join('')).toContain('!help')
        expect(sent[4].some(element => element.type === 'img')).toBe(false)
    })

    it('名称与图片均必填，不预设 help，图片不能全为空白', () => {
        expect(imageCommand.Config.safeParse({ commands: [{ image: imageUrl }] }).success).toBe(false)
        expect(imageCommand.Config.safeParse({ commands: [{ name: 'rules' }] }).success).toBe(false)
        expect(() => imageCommand.Config({ commands: [{ name: 'rules', image: '' }] })).toThrow()
        expect(() => imageCommand.Config({ commands: [{ name: 'rules', image: '  ' }] })).toThrow()
    })

    it.each(['/rules extra', '/rules --unknown', '/rules -h', '/help rules'])('%s 不误发图片', async (content) => {
        await ctx.plugin(imageCommand, { commands: [{ name: 'rules', image: imageUrl }] })
        await receive(content)
        expect(sent).toHaveLength(1)
        expect(sent[0].some(element => element.type === 'img')).toBe(false)
    })

    it('卸载时删除自定义指令，重新加载不遗留重复注册', async () => {
        const config = { commands: [{ name: 'rules', image: imageUrl }] }
        const fiber = ctx.plugin(imageCommand, config)
        await fiber
        await receive('/rules')
        await fiber.dispose()
        expect(ctx.koishi.commander.get('rules')).toBeUndefined()
        expect(ctx.koishi.commander.get('ping')).toBeDefined()
        await ctx.plugin(imageCommand, config)
        await receive('/rules')
        expect(sent).toHaveLength(2)
        expect(sent.every(elements => elements.length === 1 && elements[0].type === 'img')).toBe(true)
    })

    it('Koishi 重载后恢复多项指令', async () => {
        await ctx.plugin(imageCommand, { commands: [{ name: 'help', image: imageUrl }, { name: 'rules', image: imageUrl }] })
        await helpFiber.dispose()
        await koishiFiber.dispose()
        koishiFiber = ctx.plugin(koishi, { prefix: ['/', ''] })
        await koishiFiber
        helpFiber = ctx.plugin(help, { shortcut: false })
        await helpFiber
        await receive('/help')
        await receive('/rules')
        expect(sent).toHaveLength(2)
        expect(sent.every(elements => elements.length === 1 && elements[0].type === 'img')).toBe(true)
    })

    it('一项本地图片读取失败不影响其他项', async () => {
        await ctx.plugin(imageCommand, { commands: [
            { name: 'broken', image: 'missing.png' },
            { name: 'rules', image: imageUrl },
        ] })
        await receive('/broken')
        await receive('/rules')
        expect(sent[0].join('')).toBe('图片加载失败，图片配置或本地文件不可用。')
        expect(sent[1][0].attrs.src).toBe(imageUrl)
    })
})

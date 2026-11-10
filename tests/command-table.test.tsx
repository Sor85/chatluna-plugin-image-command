// @vitest-environment jsdom
import { readFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { act, useState } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { Context } from 'cordis'
import { Schema } from '@chatluna/schema'
import { extensionOf, registerReactFormExtension, SchemaForm } from '@chatluna/ui-schema-form/client'
import { afterAll, afterEach, describe, expect, it, vi } from 'vitest'
import apply from '../client'
import { CommandTable } from '../client/command-table'
import { Config } from '../src/index'

vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
vi.stubGlobal('ResizeObserver', class {
    observe() {}
    unobserve() {}
    disconnect() {}
})
afterAll(() => vi.unstubAllGlobals())

let root: Root | undefined
let dispose: (() => void) | undefined
let container: HTMLDivElement
const commandSchema = Config.dict?.commands
if (!commandSchema) throw new Error('图片指令 Schema 缺失')

afterEach(async () => {
    await act(async () => root?.unmount())
    root = undefined
    dispose?.()
    dispose = undefined
    container?.remove()
})

async function mount(value: Record<string, unknown> = {}, schema: Schema = Config) {
    dispose = registerReactFormExtension({ type: 'array', role: 'image-command:commands', component: CommandTable, priority: 30 })
    container = document.createElement('div')
    document.body.append(container)
    root = createRoot(container)
    let current = value
    function Form() {
        const [draft, setDraft] = useState(value)
        current = draft
        return <SchemaForm schema={schema} value={draft} initial={value} onChange={setDraft} />
    }
    await act(async () => root?.render(<Form />))
    return () => current
}

function table() {
    const element = container.querySelector('table[aria-label="图片指令"]')
    if (!(element instanceof HTMLTableElement)) throw new Error('图片指令表格缺失')
    return element
}

function button(label: string) {
    const element = container.querySelector(`button[aria-label="${label}"]`)
    if (!(element instanceof HTMLButtonElement)) throw new Error(`按钮缺失：${label}`)
    return element
}

function addButton() {
    const element = [...container.querySelectorAll('button')].find(item => item.textContent?.includes('添加一项'))
    if (!element) throw new Error('添加按钮缺失')
    return element
}

async function click(element: Element) {
    await act(async () => element.dispatchEvent(new MouseEvent('click', { bubbles: true })))
}

async function input(row: number, field: string, value: string) {
    const element = table().querySelector(`[id="commands.${row}.${field}"]`)
    if (!(element instanceof HTMLInputElement)) throw new Error(`输入框缺失：${row}.${field}`)
    await act(async () => {
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(element, value)
        element.dispatchEvent(new Event('input', { bubbles: true }))
    })
}

const first = { name: 'help', image: 'https://example.com/help.png' }
const second = { name: '规则', image: './data/rules.png' }

describe('图片指令表格', () => {
    it('文本控件占满对应单元格，开关不受宽度覆盖影响', async () => {
        await mount({ commands: [first, second] })
        const style = document.createElement('style')
        style.textContent = await readFile(resolve(dirname(fileURLToPath(import.meta.url)), '../client/command-table.css'), 'utf8')
        document.head.append(style)
        try {
            const controls = table().querySelectorAll('.image-command-inline-text > .min-w-0 > .flex.justify-end > .w-56')
            expect(controls).toHaveLength(4)
            expect([...controls].map(control => getComputedStyle(control).width)).toEqual(['100%', '100%', '100%', '100%'])
            expect(table().querySelectorAll('.image-command-inline-text [role="switch"]')).toHaveLength(0)
            expect(table().querySelectorAll('[role="switch"]')).toHaveLength(2)
        } finally {
            style.remove()
        }
    })

    it('旧条目默认启用，切换只更新本行开关并保留图片', async () => {
        const original = { commands: [{ ...first, extra: '保留' }, second] }
        const current = await mount(original)
        const toggle = () => {
            const element = table().tBodies[0].rows[0].querySelector('[role="switch"]')
            if (!element) throw new Error('启用开关缺失')
            return element
        }
        expect(toggle().getAttribute('aria-checked')).toBe('true')
        expect(current()).toEqual(original)
        await click(toggle())
        expect(toggle().getAttribute('aria-checked')).toBe('false')
        expect(current().commands).toEqual([{ ...first, extra: '保留', enabled: false }, second])
        expect(original.commands[0]).toEqual({ ...first, extra: '保留' })
        await click(toggle())
        expect(current().commands).toEqual([{ ...first, extra: '保留', enabled: true }, second])
    })

    it('排序后启用状态和图片保持同一行，重新打开能还原关闭状态', async () => {
        const current = await mount({ commands: [{ ...first, enabled: false }, { ...second, enabled: true }] })
        expect([...table().querySelectorAll('[role="switch"]')].map(element => element.getAttribute('aria-checked'))).toEqual(['false', 'true'])
        await click(button('下移：help'))
        expect(current().commands).toEqual([{ ...second, enabled: true }, { ...first, enabled: false }])
        expect([...table().querySelectorAll('[role="switch"]')].map(element => element.getAttribute('aria-checked'))).toEqual(['true', 'false'])
    })

    it('配置页不再渲染旧版帮助图片字段', async () => {
        await mount({ commands: [], image: 'https://example.com/old.png' })
        expect(container.textContent).not.toContain('旧版帮助图片')
        expect(container.querySelector('[id="image"]')).toBeNull()
        expect(Object.keys(Config.dict ?? {})).toEqual(['commands'])
    })

    it('显示四列表格，行内使用宿主控件并保留字段说明', async () => {
        const original = { commands: [first, second] }
        const current = await mount(original)
        expect([...table().querySelectorAll('th')].map(cell => cell.textContent)).toEqual(['指令名称', '启用', '回复图片', '操作'])
        expect(table().tBodies[0].rows).toHaveLength(2)
        expect(table().querySelectorAll<HTMLInputElement>('input:not([type="checkbox"]):not([type="hidden"])')).toHaveLength(4)
        expect(table().querySelectorAll('[data-schema-field]')).toHaveLength(0)
        expect(current()).toEqual(original)
        expect(button('上移：help').disabled).toBe(true)
        expect(button('下移：规则').disabled).toBe(true)
        expect(container.textContent).toContain('相对路径基于 ChatLuna 配置文件所在目录')
        expect(container.querySelector('[data-image-command-table]')?.className).toContain('text-sm leading-5')
    })

    it('编辑名称与图片时保留其他行及未知字段', async () => {
        const original = { commands: [{ ...first, extra: '保留' }, second], unrelated: '保留' }
        const current = await mount(original)
        await input(0, 'name', '菜单')
        await input(0, 'image', './data/menu.png')
        expect(current()).toEqual({ commands: [{ name: '菜单', image: './data/menu.png', extra: '保留' }, second], unrelated: '保留' })
        expect(original.commands[0]).toEqual({ ...first, extra: '保留' })
    })

    it('上下移动后名称与图片不串行', async () => {
        const current = await mount({ commands: [first, second] })
        await input(0, 'image', './data/updated.png')
        await click(button('下移：help'))
        expect(current().commands).toEqual([second, { ...first, image: './data/updated.png' }])
        expect([...table().querySelectorAll<HTMLInputElement>('input:not([type="checkbox"]):not([type="hidden"])')].map(element => element.value)).toEqual(['规则', './data/rules.png', 'help', './data/updated.png'])
        await click(button('上移：help'))
        expect(current().commands).toEqual([{ ...first, image: './data/updated.png' }, second])
    })

    it('删除保留其他行及其图片，允许清空列表', async () => {
        const current = await mount({ commands: [first, second] })
        await click(button('删除：help'))
        expect(current().commands).toEqual([second])
        expect([...table().querySelectorAll<HTMLInputElement>('input:not([type="checkbox"]):not([type="hidden"])')].map(element => element.value)).toEqual(['规则', './data/rules.png'])
        await click(button('删除：规则'))
        expect(current().commands).toEqual([])
        expect(table().textContent).toContain('暂无图片指令')
    })

    it('空配置不被自动改写，新增项名称与图片留空待填写', async () => {
        const current = await mount()
        expect(current()).toEqual({})
        expect(table().textContent).toContain('暂无图片指令')
        await click(addButton())
        expect(current().commands).toEqual([{ name: '', enabled: true, image: '' }])
        expect(Config.safeParse(current()).success).toBe(false)
        await input(0, 'image', './data/rules.png')
        expect(Config.safeParse(current()).success).toBe(false)
        await input(0, 'name', 'rules')
        expect(Config.safeParse(current()).success).toBe(true)
    })

    it('重新打开已保存配置时保留顺序与字段值', async () => {
        await mount({ commands: [second, first] })
        expect([...table().querySelectorAll<HTMLInputElement>('input:not([type="checkbox"]):not([type="hidden"])')].map(element => element.value)).toEqual(['规则', './data/rules.png', 'help', 'https://example.com/help.png'])
    })

    it('尊重 Schema 的数组长度边界', async () => {
        const inner = commandSchema.inner
        if (!inner) throw new Error('数组项 Schema 缺失')
        const schema = Schema.object({ commands: Schema.array(inner).role('image-command:commands').label('图片指令').min(1).max(1) })
        await mount({ commands: [first] }, schema)
        expect(addButton().disabled).toBe(true)
        expect(button('删除：help').disabled).toBe(true)
    })

    it('整组恢复默认仍由宿主菜单处理，不删除无关字段', async () => {
        const current = await mount({ commands: [first], unrelated: '保留' })
        await click(button('图片指令更多操作'))
        const restore = [...document.querySelectorAll('[role="menuitem"]')].find(element => element.textContent?.includes('恢复默认'))
        if (!restore) throw new Error('恢复默认菜单缺失')
        await click(restore)
        expect(current().commands).toBeUndefined()
        expect(current().unrelated).toBe('保留')
        expect(table().textContent).toContain('暂无图片指令')
    })

    it('客户端卸载后注销专属渲染器，不影响其他数组', async () => {
        const ordinary = Schema.array(Schema.object({ name: Schema.string() })).role('table')
        const before = extensionOf(ordinary, [])?.component
        const ctx = new Context()
        await ctx.plugin(apply)
        try {
            expect(extensionOf(commandSchema, [])?.component).toBe(CommandTable)
            expect(extensionOf(ordinary, [])?.component).toBe(before)
        } finally {
            await ctx.fiber.dispose()
        }
        expect(extensionOf(commandSchema, [])?.component).not.toBe(CommandTable)
    })
})

import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { loadImage } from '../src/image'

const png = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=',
    'base64',
)
let directory: string

beforeEach(async () => {
    directory = await mkdtemp(join(tmpdir(), 'chatluna-image-command-'))
})
afterEach(async () => {
    await rm(directory, { recursive: true, force: true })
})

describe('loadImage', () => {
    it.each(['https://example.com/help.png?a=1&b=2', 'http://example.com/help.jpg'])('保留图片 URL：%s', async (url) => {
        const image = await loadImage(`  ${url}  `, directory)
        expect(image.type).toBe('img')
        expect(image.attrs.src).toBe(url)
    })

    it('将相对路径读取为图片数据，而非传给远端适配器的本机路径', async () => {
        await writeFile(join(directory, 'help.png'), png)
        const image = await loadImage('help.png', directory)
        expect(image.attrs.src).toBe(`data:image/png;base64,${png.toString('base64')}`)
    })

    it('支持包含中文、空格、井号与百分号的绝对路径', async () => {
        const file = join(directory, '帮助 #100%.PNG')
        await writeFile(file, png)
        const image = await loadImage(file, '/unused')
        expect(image.attrs.src).toBe(`data:image/png;base64,${png.toString('base64')}`)
    })

    it('支持反斜杠相对路径', async () => {
        await mkdir(join(directory, 'images'))
        await writeFile(join(directory, 'images/help.png'), png)
        expect((await loadImage('images\\help.png', directory)).type).toBe('img')
    })

    it('支持 file URL', async () => {
        const file = join(directory, '帮助 #1.png')
        await writeFile(file, png)
        expect((await loadImage(pathToFileURL(file).href, directory)).attrs.src)
            .toBe(`data:image/png;base64,${png.toString('base64')}`)
    })

    it('每次读取当前文件内容，不缓存旧图片', async () => {
        const file = join(directory, 'help.png')
        await writeFile(file, png)
        const first = await loadImage(file, directory)
        const updated = Buffer.concat([png, Buffer.from('updated')])
        await writeFile(file, updated)
        expect((await loadImage(file, directory)).attrs.src).not.toBe(first.attrs.src)
    })

    it.each(['ftp://example.com/help.png', 'data:image/png;base64,AAAA', 'javascript:alert(1)'])('拒绝不支持的协议：%s', async (source) => {
        await expect(loadImage(source, directory)).rejects.toThrow('Only HTTP(S)')
    })

    it('拒绝损坏的 HTTP URL', async () => {
        await expect(loadImage('https://', directory)).rejects.toThrow()
    })

    it('拒绝不支持的文件扩展名', async () => {
        await writeFile(join(directory, 'secret.txt'), 'not an image')
        await expect(loadImage('secret.txt', directory)).rejects.toThrow('Unsupported local image extension')
    })

    it('文件不存在时抛出错误供命令边界处理', async () => {
        await expect(loadImage('missing.png', directory)).rejects.toThrow()
    })
})

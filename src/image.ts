import { readFile } from 'node:fs/promises'
import { extname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { h } from '@satorijs/core'

const imageTypes: Record<string, string> = {
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.gif': 'image/gif',
    '.webp': 'image/webp',
    '.bmp': 'image/bmp',
    '.avif': 'image/avif',
    '.svg': 'image/svg+xml',
    '.ico': 'image/x-icon',
    '.tif': 'image/tiff',
    '.tiff': 'image/tiff',
}

const httpUrl = /^https?:\/\//i
const fileUrl = /^file:\/\//i
const scheme = /^[a-z][a-z\d+.-]*:/i
const windowsDrive = /^[a-z]:\//i

export async function loadImage(source: string, baseDir: string) {
    const input = source.trim().replaceAll('\\', '/')
    if (httpUrl.test(input)) return h.image(new URL(input).href)
    if (scheme.test(input) && !fileUrl.test(input) && !windowsDrive.test(input)) {
        throw new Error('Only HTTP(S) URLs and local image files are supported.')
    }

    const file = fileUrl.test(input) ? fileURLToPath(new URL(input)) : resolve(baseDir, input)
    const type = imageTypes[extname(file).toLowerCase()]
    if (!type) throw new Error('Unsupported local image extension.')
    return h.image(await readFile(file), type)
}

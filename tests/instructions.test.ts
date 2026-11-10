import { readdir, readFile } from 'node:fs/promises'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect, it } from 'vitest'

it('所有子目录说明均在根清单登记，且清单路径存在', async () => {
    const root = fileURLToPath(new URL('..', import.meta.url))
    const instructions = await readFile(join(root, 'AGENTS.md'), 'utf8')
    const listed = [...instructions.matchAll(/^- `([^`]+\/AGENTS\.md)`/gm)].map(match => match[1]).sort()
    const found: string[] = []
    const ignored = new Set(['node_modules', 'lib', 'dist', '.git', '.claude', 'coverage'])
    const visit = async (directory: string) => {
        for (const entry of await readdir(directory, { withFileTypes: true })) {
            if (ignored.has(entry.name)) continue
            const path = join(directory, entry.name)
            if (entry.isDirectory()) await visit(path)
            else if (entry.name === 'AGENTS.md' && directory !== root) {
                found.push(relative(root, path).replaceAll('\\', '/'))
            }
        }
    }
    await visit(root)
    expect(found.sort()).toEqual(listed)
})

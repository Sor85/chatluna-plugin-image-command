import type { Context } from 'cordis'
import { registerReactFormExtension } from '@chatluna/ui-schema-form/client'
import { CommandTable } from './command-table'

export default function apply(ctx: Context) {
    ctx.effect(() => registerReactFormExtension({
        type: 'array',
        role: 'image-command:commands',
        component: CommandTable,
        priority: 30,
    }))
}

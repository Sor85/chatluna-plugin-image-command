import { defineConfig } from 'vitest/config'
import unyaml from '@cordisjs/unyaml/vite'

export default defineConfig({
    // 宿主 ui-client 与 schema-form 入口导入 locales/*.yml，测试按宿主方式加载真实文案
    plugins: [unyaml()],
    test: {
        include: ['tests/**/*.test.{ts,tsx}'],
    },
})

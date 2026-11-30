// src 经 @chatluna/ui-server 引入 @chatluna/ui-client/client 入口，入口导入 locales/*.yml；
// 主 tsconfig 与 tsconfig.client.json 都包含 src，共用这份声明
declare module '*.yml' {
    const messages: Record<string, string>
    export default messages
}

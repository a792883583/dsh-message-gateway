/**
 * 给模型用的消息平台配置工具：让 AI 在对话中查看 / 配置 / 测试 / 删除
 * 消息平台机器人。与侧边栏「消息平台」页面读写同一份 gateway.json，
 * 复用同一套 BridgeManager 与 testPlatform 连接逻辑。
 * @module dsh-message-gateway/host/ai-config-tools
 */

import type { Context } from '@deepseek-ai/cordis'
import { defineTool } from '@deepseek-ai/dsh-tools'
import type { BridgeManager } from './bridge-manager.ts'
import { loadStore, saveStore } from './gateway-store.ts'
import { PLATFORMS, platformDef, testPlatform } from './platforms.ts'
import { buildView, extractCredentials } from './routes.ts'

const GUIDANCE = [
  '## dsh-message-gateway（「消息平台」侧边栏页面）',
  '本机已安装 dsh-message-gateway 插件，DSH 侧边栏的「消息平台」就是它的配置页；它让用户通过 Telegram、Discord、企业微信智能机器人、飞书、钉钉、Email 等平台与 AI 对话。',
  '用户想连接/配置/绑定/断开消息平台机器人（例如「帮我连一下企业微信机器人」「配置 Telegram bot」）时：先调 message_gateway_list_platforms 看可用平台、需要的凭据字段与当前状态；向用户索取缺失的凭据；用 message_gateway_configure 保存并连接；用 message_gateway_test 验证连接；不需要的用 message_gateway_remove 删除。',
  '不要自己猜或编造 token、secret 等凭据；不要把凭据明文在回复里复述。凭据会存入本机 ~/.dsh/gateway.json，也会留在本次对话记录里，先提醒用户这一点，特别敏感的凭据建议他自行在侧边栏「消息平台」页面填写。配置完成后告诉用户可在侧边栏「消息平台」查看状态。',
].join('\n')

interface SystemPromptLike {
  section(definition: { name: string; order: number; text: string }): unknown
  getSectionOrder?(name: string): number
}

/** 保存凭据后立即启动/停止对应的常驻桥（与 /gateway/save 路由同样的规则）。 */
function applyPlatformBridges(manager: BridgeManager, platform: string, credentials: Record<string, string>): void {
  if (platform === 'wecom-aibot') {
    const botId = credentials.botId ?? ''
    const secret = credentials.secret ?? ''
    if (botId !== '' && secret !== '') manager.startWecom({ botId, secret })
    else manager.stopWecom()
  }
  if (platform === 'telegram') {
    if ((credentials.token ?? '') !== '') manager.startTelegram(credentials)
    else manager.stopTelegram()
  }
  if (platform === 'discord') {
    if ((credentials.token ?? '') !== '') manager.startDiscord(credentials)
    else manager.stopDiscord()
  }
  if (platform === 'qq') {
    if ((credentials.appId ?? '') !== '' && (credentials.secret ?? '') !== '') manager.startQQ(credentials)
    else manager.stopQQ()
  }
  if (platform === 'email') {
    if ((credentials.imapHost ?? '') !== '' && (credentials.imapUser ?? '') !== '') manager.startEmail(credentials)
    else manager.stopEmail()
  }
  if (platform === 'feishu') {
    if ((credentials.appId ?? '') !== '' && (credentials.appSecret ?? '') !== '') manager.startFeishu(credentials)
    else manager.stopFeishu()
  }
  if (platform === 'dingtalk') {
    if ((credentials.clientId ?? '') !== '' && (credentials.clientSecret ?? '') !== '') manager.startDingTalk(credentials)
    else manager.stopDingTalk()
  }
  if (platform === 'wechat') {
    if ((credentials.botToken ?? '') !== '') manager.startWechat(credentials)
    else manager.stopWechat()
  }
}

/** 平台清单（不含凭据明文）：id、需要的凭据字段、是否已配置、连接状态。 */
async function platformSummary(manager: BridgeManager): Promise<string> {
  const view = await buildView(manager)
  const platforms = view.platforms.map((platform) => {
    const status = view.status[platform.id]
    return {
      id: platform.id,
      fields: platform.fields.map((field) => ({ key: field.key, kind: field.kind })),
      testable: platform.testable,
      configured: status?.configured ?? false,
      state: status?.state ?? 'none',
      detail: status?.detail ?? '',
    }
  })
  return JSON.stringify({ platforms })
}

/** 注册消息平台配置相关的 AI 工具，并挂上系统提示。 */
export function registerMessageGatewayConfigTools(ctx: Context, manager: BridgeManager): () => void {
  const tools = ctx.get('tools') as { register(tool: unknown): unknown } | undefined
  if (tools === undefined || typeof tools.register !== 'function') {
    console.warn('[dsh-message-gateway] tools service unavailable; AI config tools not registered')
    return () => {}
  }
  const disposers: Array<unknown> = []

  const listTool = defineTool({
    name: 'message_gateway_list_platforms',
    description: 'List the message-platform bot connectors supported by dsh-message-gateway (the DSH sidebar 消息平台 page), with each platform id, required credential field keys, whether it is configured, and its connection state (no secrets). Call this first when the user asks to connect / configure a message bot (企业微信智能机器人, Telegram, Discord, QQ, 飞书, 钉钉, Email, etc.) or asks which platforms are connected. Supported ids: ' + PLATFORMS.map((p) => p.id).join(', ') + '.',
    parameters: {},
    output: { schema: { type: 'string' }, render: (_args: unknown, value: unknown) => [{ type: 'text', text: String(value) }] },
    async execute() {
      return platformSummary(manager)
    },
  })

  const configureTool = defineTool({
    name: 'message_gateway_configure',
    description: 'Save bot credentials for a dsh-message-gateway platform and immediately start its persistent connection (same effect as filling the form in the sidebar 消息平台 page). First call message_gateway_list_platforms to see the exact field keys; ask the user for the missing values and never invent credentials. The credentials object is {fieldKey: value}, e.g. wecom-aibot: {botId, secret}; telegram: {token}; qq: {appId, secret}; email: {imapHost, imapPort, imapUser, imapPass, smtpHost, smtpPort, smtpUser, smtpPass, allowedSenders}. By default it also tests the connection after saving.',
    parameters: {
      platform: { type: 'string', required: true, enum: PLATFORMS.map((p) => p.id), description: 'Platform id from message_gateway_list_platforms.' },
      credentials: { type: 'object', required: true, additionalProperties: true, description: 'Credential fields for the platform: an object mapping field keys to string values, e.g. {"botId": "...", "secret": "..."}.' },
      test: { type: 'boolean', description: 'Also test the connection after saving (default true).' },
    },
    output: { schema: { type: 'string' }, render: (_args: unknown, value: unknown) => [{ type: 'text', text: String(value) }] },
    async execute(args: { platform: string; credentials: Record<string, unknown>; test?: boolean }) {
      const platform = String(args.platform ?? '').trim()
      const def = platformDef(platform)
      if (def === undefined) return '错误：未知平台 ' + platform + '。可选平台：' + PLATFORMS.map((p) => p.id).join(', ')
      const credentials = extractCredentials(platform, args.credentials)
      if (def.fields.length > 0 && Object.keys(credentials).length === 0) {
        return '错误：没有提供任何合法凭据字段。需要的字段：' + def.fields.map((f) => f.key).join(', ')
      }
      const store = await loadStore()
      store.platforms[platform] = credentials
      delete store.statuses[platform]
      await saveStore(store)
      applyPlatformBridges(manager, platform, credentials)
      if (args.test !== false && def.testable) {
        const result = await testPlatform(platform, credentials)
        const latest = await loadStore()
        latest.statuses[platform] = { state: result.ok ? 'connected' : 'error', detail: result.detail, testedAt: Date.now() }
        await saveStore(latest)
        return JSON.stringify({ ok: true, platform, saved: true, measured: true, test: result })
      }
      return JSON.stringify({ ok: true, platform, saved: true })
    },
  })

  const testTool = defineTool({
    name: 'message_gateway_test',
    description: 'Test the saved credentials of a dsh-message-gateway platform and update its connection state (same as the 测试连接 button in the sidebar 消息平台 page). Call after message_gateway_configure or when the user asks whether a bot connection works.',
    parameters: {
      platform: { type: 'string', required: true, enum: PLATFORMS.map((p) => p.id), description: 'Platform id.' },
    },
    output: { schema: { type: 'string' }, render: (_args: unknown, value: unknown) => [{ type: 'text', text: String(value) }] },
    async execute(args: { platform: string }) {
      const platform = String(args.platform ?? '').trim()
      const def = platformDef(platform)
      if (def === undefined) return '错误：未知平台 ' + platform
      if (!def.testable) return '错误：平台 ' + platform + ' 不支持连接测试'
      const store = await loadStore()
      const credentials = store.platforms[platform]
      if (credentials === undefined) return '错误：平台 ' + platform + ' 尚未配置凭据，请先用 message_gateway_configure 保存'
      const result = await testPlatform(platform, credentials)
      store.statuses[platform] = { state: result.ok ? 'connected' : 'error', detail: result.detail, testedAt: Date.now() }
      await saveStore(store)
      return JSON.stringify(result)
    },
  })

  const removeTool = defineTool({
    name: 'message_gateway_remove',
    description: 'Disconnect and delete the saved credentials of a dsh-message-gateway platform (same as deleting the platform config in the sidebar 消息平台 page). Use only when the user explicitly asks to disconnect / remove that platform bot.',
    parameters: {
      platform: { type: 'string', required: true, enum: PLATFORMS.map((p) => p.id), description: 'Platform id from message_gateway_list_platforms.' },
    },
    output: { schema: { type: 'string' }, render: (_args: unknown, value: unknown) => [{ type: 'text', text: String(value) }] },
    async execute(args: { platform: string }) {
      const platform = String(args.platform ?? '').trim()
      if (platformDef(platform) === undefined) return '错误：未知平台 ' + platform
      const store = await loadStore()
      const existed = store.platforms[platform] !== undefined
      delete store.platforms[platform]
      delete store.statuses[platform]
      await saveStore(store)
      applyPlatformBridges(manager, platform, {})
      return JSON.stringify({ ok: true, platform, removed: existed })
    },
  })

  for (const tool of [listTool, configureTool, testTool, removeTool]) {
    disposers.push(tools.register(tool))
  }

  const systemPrompt = ctx.get('systemPrompt') as SystemPromptLike | undefined
  if (systemPrompt !== undefined && typeof systemPrompt.section === 'function') {
    const order = typeof systemPrompt.getSectionOrder === 'function'
      ? systemPrompt.getSectionOrder('MCP_SERVERS')
      : 3100
    disposers.push(systemPrompt.section({
      name: 'tool:message-gateway-config',
      order: typeof order === 'number' ? order : 3100,
      text: GUIDANCE,
    }))
  } else {
    console.warn('[dsh-message-gateway] systemPrompt service unavailable; guidance not registered')
  }

  console.log('[dsh-message-gateway] registered AI config tools: message_gateway_list_platforms, message_gateway_configure, message_gateway_test, message_gateway_remove')
  return () => {
    for (const disposer of disposers) {
      try { (disposer as () => void)() } catch { /* ignore */ }
    }
  }
}

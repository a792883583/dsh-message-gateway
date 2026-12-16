/**
 * 离线测试：message_gateway_* AI 配置工具（list / configure / remove / 异常路径）。
 * 用临时 HOME，绝不读写真实的 ~/.dsh/gateway.json。
 * 运行：node scripts/ai-config-tools-test.mjs
 */
import { mkdtempSync, existsSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

let failures = 0
function check(name, cond, extra = '') {
  if (cond) console.log('  ✅ ' + name)
  else { failures += 1; console.error('  ❌ ' + name + (extra ? ' — ' + extra : '')) }
}

const home = mkdtempSync(join(tmpdir(), 'dsh-gateway-ai-'))
process.env.HOME = home

const { registerMessageGatewayConfigTools } = await import('../lib/index.js')

const registered = []
const sections = []
const disposed = []
const ctx = {
  get(name) {
    if (name === 'tools') return { register(tool) { registered.push(tool); return () => disposed.push('tool:' + tool.name) } }
    if (name === 'systemPrompt') {
      return {
        section(def) { sections.push(def); return () => disposed.push('section:' + def.name) },
        getSectionOrder() { return 3100 },
      }
    }
    return undefined
  },
}

const managerCalls = []
const manager = {
  mergeStatus() { return { state: 'connected', detail: '', testedAt: 1 } },
  startWecom(cred) { managerCalls.push(['startWecom', cred]) },
  stopWecom() { managerCalls.push(['stopWecom']) },
  startTelegram() { managerCalls.push(['startTelegram']) },
  stopTelegram() { managerCalls.push(['stopTelegram']) },
  startDiscord() {}, stopDiscord() {}, startQQ() {}, stopQQ() {}, startEmail() {}, stopEmail() {},
  startFeishu() {}, stopFeishu() {}, startDingTalk() {}, stopDingTalk() {}, startWechat() {}, stopWechat() {},
}

const dispose = registerMessageGatewayConfigTools(ctx, manager)
const byName = Object.fromEntries(registered.map((tool) => [tool.name, tool]))

console.log('注册与 guidance')
check('注册 4 个 message_gateway_* 工具', registered.length === 4 && ['message_gateway_list_platforms', 'message_gateway_configure', 'message_gateway_test', 'message_gateway_remove'].every((n) => byName[n] !== undefined), registered.map((t) => t.name).join(','))
check('guidance section 已注册且 order 为数字', sections.length === 1 && sections[0].name === 'tool:message-gateway-config' && typeof sections[0].order === 'number' && sections[0].text.includes('message_gateway_configure'))

console.log('list_platforms（未配置状态）')
const before = JSON.parse(await byName.message_gateway_list_platforms.execute({}))
const wecomBotBefore = before.platforms.find((p) => p.id === 'wecom-aibot')
check('返回平台表且含 wecom-aibot', before.platforms.length === 14 && wecomBotBefore !== undefined)
check('wecom-aibot 需要 botId + secret 字段', JSON.stringify(wecomBotBefore.fields.map((f) => f.key)) === JSON.stringify(['botId', 'secret']))
check('初始 configured=false', wecomBotBefore.configured === false)

console.log('configure（正常路径，test=false 避免联网）')
const configured = JSON.parse(await byName.message_gateway_configure.execute({ platform: 'wecom-aibot', credentials: { botId: 'b1', secret: 's1' }, test: false }))
check('返回 ok/saved', configured.ok === true && configured.saved === true)
check('工具输出不含凭据明文', !JSON.stringify(configured).includes('s1'))
check('BridgeManager.startWecom 被调用且传参正确', managerCalls.some((c) => c[0] === 'startWecom' && c[1].botId === 'b1' && c[1].secret === 's1'))
check('gateway.json 已写入临时 HOME', existsSync(join(home, '.dsh', 'gateway.json')) && readFileSync(join(home, '.dsh', 'gateway.json'), 'utf8').includes('"botId": "b1"'))
const after = JSON.parse(await byName.message_gateway_list_platforms.execute({}))
check('configure 之后 configured=true', after.platforms.find((p) => p.id === 'wecom-aibot').configured === true)
check('list 输出不含凭据明文', !JSON.stringify(after).includes('s1'))

console.log('异常路径')
const unconfiguredTest = await byName.message_gateway_test.execute({ platform: 'telegram' })
check('test 未配置平台 → 明确报错', typeof unconfiguredTest === 'string' && unconfiguredTest.includes('尚未配置'))
let badPlatform = ''
try { badPlatform = await byName.message_gateway_configure.execute({ platform: 'no-such-platform', credentials: { a: 'b' } }) } catch (e) { badPlatform = String(e.message) }
check('configure 未知平台 → 被 enum 校验拒绝', badPlatform.includes('must be one of') || badPlatform.includes('未知平台'))
const emptyCred = await byName.message_gateway_configure.execute({ platform: 'wecom-aibot', credentials: {} })
check('configure 空凭据 → 明确报错', emptyCred.includes('没有提供任何合法凭据字段'))
const removedMissing = JSON.parse(await byName.message_gateway_remove.execute({ platform: 'telegram' }))
check('remove 未配置平台 → removed=false', removedMissing.ok === true && removedMissing.removed === false)

console.log('remove（正常路径）')
const removed = JSON.parse(await byName.message_gateway_remove.execute({ platform: 'wecom-aibot' }))
check('remove 返回 removed=true', removed.removed === true)
check('BridgeManager.stopWecom 被调用', managerCalls.some((c) => c[0] === 'stopWecom'))
const afterRemove = JSON.parse(await byName.message_gateway_list_platforms.execute({}))
check('remove 后 configured=false', afterRemove.platforms.find((p) => p.id === 'wecom-aibot').configured === false)

console.log('dispose')
dispose()
check('dispose 调用 4 个工具 + 1 个 section 的清理', disposed.length === 5, disposed.join(','))

rmSync(home, { recursive: true, force: true })
if (failures > 0) {
  console.error('\n❌ ' + failures + ' 个检查失败')
  process.exit(1)
}
console.log('\n🎉 message_gateway_* AI 配置工具测试全部通过')

/**
 * /gateway 路由的集成测试：用假 webServer 捕获 handler、假 manager、临时 HOME。
 * 覆盖 list / save / delete / test / send / push / wechat-status / webhook 签名 / 错误分支，不联网。
 */
import { Readable } from 'node:stream'
import { createHmac } from 'node:crypto'
import { mkdtempSync, existsSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const home = mkdtempSync(join(tmpdir(), 'dsh-gateway-routes-'))
process.env.HOME = home

const { registerGatewayRoutes } = await import('../lib/index.js')

let failures = 0
function check(name, ok, extra = '') {
  if (ok) console.log('  ✅ ' + name)
  else { failures += 1; console.error('  ❌ ' + name + (extra ? ' — ' + extra : '')) }
}

const calls = []
let pushReply = { ok: true, detail: '' }
let sendReply = true
let awaitReply = { ok: true, reply: 'pong' }

const manager = {
  mergeStatus(stored) { return { state: 'connected', detail: 'mock-live', testedAt: 42 } },
  startWecom(c) { calls.push(['startWecom', c]) },
  stopWecom() { calls.push(['stopWecom']) },
  startTelegram(c) { calls.push(['startTelegram', c]) },
  stopTelegram() { calls.push(['stopTelegram']) },
  startDiscord() {}, stopDiscord() {}, startQQ() {}, stopQQ() {}, startEmail() {}, stopEmail() {},
  startFeishu() {}, stopFeishu() {}, startDingTalk() {}, stopDingTalk() {}, startWechat() {}, stopWechat() {},
  async pushMessage(platform, target, message, opts) { calls.push(['pushMessage', platform, target, message, opts]); return pushReply },
  async pushImage() { return { ok: true, detail: '' } },
  async sendToChat(chatid, content) { calls.push(['sendToChat', chatid, content]); return sendReply },
  async sendAndWait(text) { calls.push(['sendAndWait', text]); return awaitReply },
}

let route
let disposed = false
const dispose = registerGatewayRoutes({ webServer: { register(r) { route = r; return () => { disposed = true } } } }, manager)

check('向 webServer 注册的是 /gateway 前缀路由', route !== undefined && route.kind === 'prefix' && route.path === '/gateway' && typeof route.handler === 'function')
check('返回 disposer 函数', typeof dispose === 'function')

function makeReq(method, url, body, headers = {}) {
  const chunks = body === undefined ? [] : [Buffer.from(typeof body === 'string' ? body : JSON.stringify(body))]
  const req = Readable.from(chunks)
  req.method = method
  req.url = url
  req.headers = headers
  return req
}

async function call(method, url, body, headers = {}) {
  const res = { status: 200, body: '', writeHead(s) { this.status = s; return this }, end(chunk) { if (chunk !== undefined) this.body += String(chunk); return this }, setHeader() {}, getHeader() { return undefined } }
  await route.handler(makeReq(method, url, body, headers), res)
  let parsed = null
  try { parsed = JSON.parse(res.body) } catch {}
  return { status: res.status, json: parsed, raw: res.body }
}

console.log('列表与保存')
let r = await call('POST', '/gateway/list', {})
check('POST /gateway/list 返回 14 个平台', r.status === 200 && r.json?.ok === true && r.json.value.platforms.length === 14, String(r.json?.value?.platforms?.length))
check('初始 wecom-aibot 未配置', r.json?.value?.status?.['wecom-aibot']?.configured === false)
check('平台清单带所需凭据字段定义（botId, secret）', r.json?.value?.platforms?.find((p) => p.id === 'wecom-aibot')?.fields?.map((f) => f.key).join(',') === 'botId,secret')

r = await call('POST', '/gateway/save', { platform: 'wecom-aibot', botId: 'test-bot', secret: 'test-secret' })
check('保存 wecom-aibot 成功', r.json?.ok === true && r.json.value.status['wecom-aibot'].configured === true)
check('保存后调用 manager.startWecom', calls.some((c) => c[0] === 'startWecom' && c[1].botId === 'test-bot' && c[1].secret === 'test-secret'))
check('保存响应不回显 secret', !r.raw.includes('test-secret'))
check('gateway.json 写入临时 HOME', existsSync(join(home, '.dsh', 'gateway.json')) && readFileSync(join(home, '.dsh', 'gateway.json'), 'utf8').includes('test-bot'))
check('保存后状态合并为 connected', r.json?.value?.status?.['wecom-aibot']?.state === 'connected')

r = await call('POST', '/gateway/save', { platform: 'not-a-platform', x: 'y' })
check('未知平台保存返回错误', r.json?.ok === false && String(r.json?.error?.message).includes('unknown platform'), r.raw.slice(0, 200))
r = await call('POST', '/gateway/save', { platform: 'wecom-aibot' })
check('空凭据保存返回错误', r.json?.ok === false && String(r.json?.error?.message).includes('empty credentials'), r.raw.slice(0, 200))
r = await call('POST', '/gateway/save', {})
check('缺 platform 返回错误', r.json?.ok === false && String(r.json?.error?.message).includes('missing platform'))

console.log('测试连接与推送')
r = await call('POST', '/gateway/test', { platform: 'wechat' })
check('/gateway/test 对默认分支平台走 testPlatform 并返回 ok', r.json?.ok === true && r.json.value.ok === true, r.raw.slice(0, 200))
r = await call('POST', '/gateway/test', {})
check('/gateway/test 缺 platform 返回错误', r.json?.ok === false && String(r.json?.error?.message).includes('missing platform'))

r = await call('POST', '/gateway/send', { chatid: 'u1', content: 'hi' })
check('/gateway/send 成功调用 manager.sendToChat', r.json?.ok === true && r.json.value.sent === true && calls.some((c) => c[0] === 'sendToChat' && c[1] === 'u1'))
r = await call('POST', '/gateway/send', { chatid: 'u1' })
check('/gateway/send 缺 content → 400', r.status === 400 && r.json?.ok === false)
sendReply = false
r = await call('POST', '/gateway/send', { chatid: 'u1', content: 'hi' })
check('/gateway/send 桥未连接 → 409', r.status === 409 && r.json?.ok === false)
sendReply = true

r = await call('POST', '/gateway/push', { platform: 'telegram', target: '1', content: 'hello' })
check('/gateway/push 成功调用 manager.pushMessage', r.json?.ok === true && r.json.value.sent === true && calls.some((c) => c[0] === 'pushMessage'))
pushReply = { ok: false, detail: 'no bridge' }
r = await call('POST', '/gateway/push', { platform: 'telegram', target: '1', content: 'hello' })
check('/gateway/push 失败 → 409 传回 detail', r.status === 409 && String(r.json?.error?.message).includes('no bridge'))
r = await call('POST', '/gateway/push', { platform: 'telegram' })
check('/gateway/push 缺 target/content → 400', r.status === 400 && r.json?.ok === false)
pushReply = { ok: true, detail: '' }

console.log('webhook 入站与签名')
r = await call('POST', '/gateway/webhook/in', { text: 'ping' })
check('/gateway/webhook/in 注入 manager.sendAndWait 并返回回复', r.json?.ok === true && r.json.value.reply === 'pong')
r = await call('POST', '/gateway/webhook/in', { nothing: true })
check('/gateway/webhook/in 缺 text → 400', r.status === 400 && r.json?.ok === false)
awaitReply = { ok: false, reply: 'agent down' }
r = await call('POST', '/gateway/webhook/in', { text: 'ping' })
check('/gateway/webhook/in agent 失败 → 409', r.status === 409)
awaitReply = { ok: true, reply: 'pong' }

r = await call('POST', '/gateway/save', { platform: 'webhooks', secret: 's3cret' })
check('保存 webhooks 签名密钥', r.json?.ok === true)
const raw = JSON.stringify({ text: 'signed ping' })
r = await call('POST', '/gateway/webhook/in', raw)
check('webhooks 配密钥后无签名 → 401', r.status === 401 && String(r.json?.error?.message).includes('invalid signature'))
r = await call('POST', '/gateway/webhook/in', raw, { 'x-gateway-signature': 'deadbeef' })
check('错误签名 → 401', r.status === 401)
const good = createHmac('sha256', 's3cret').update(raw, 'utf8').digest('hex')
r = await call('POST', '/gateway/webhook/in', raw, { 'x-gateway-signature': good })
check('正确 HMAC-SHA256 签名 → 200', r.status === 200 && r.json?.ok === true && r.json.value.reply === 'pong')

console.log('微信状态、404/405、删除')
r = await call('POST', '/gateway/wechat-status', {})
check('/gateway/wechat-status 未配置时返回 configured:false', r.json?.ok === true && r.json.value.configured === false)
r = await call('POST', '/gateway/does-not-exist', {})
check('未知路由 → 404', r.status === 404 && r.json?.ok === false)
r = await call('GET', '/gateway/list')
check('非 POST → 405', r.status === 405)

r = await call('POST', '/gateway/delete', { platform: 'wecom-aibot' })
check('删除 wecom-aibot 成功并 stopWecom', r.json?.ok === true && calls.some((c) => c[0] === 'stopWecom'))
check('删除后 configured=false', r.json?.value?.status?.['wecom-aibot']?.configured === false)
r = await call('POST', '/gateway/list', {})
check('删除后 list 也显示未配置', r.json?.value?.status?.['wecom-aibot']?.configured === false)

dispose()
check('dispose 被调用转发到 webServer disposer', disposed === true)

rmSync(home, { recursive: true, force: true })
if (failures > 0) { console.error('\n❌ ' + failures + ' 项失败'); process.exit(1) }
console.log('\n🎉 /gateway 路由集成测试全部通过')

/** 脱敏 / MIME 解析 / 配置默认值等纯函数的单元测试（离线）。 */
import { readFileSync } from 'node:fs'
import { sanitizeSecrets, sanitizeFilename, parseBodyStructure, flattenParts, decodeBody, Config, MessageGatewayService, filterPlatforms } from '../lib/index.js'

let failures = 0
function check(name, ok, extra = '') {
  if (ok) console.log('  ✅ ' + name)
  else { failures += 1; console.error('  ❌ ' + name + (extra ? ' — ' + extra : '')) }
}

console.log('sanitizeSecrets')
const sk = 'sk-' + 'a'.repeat(20)
const masked = sanitizeSecrets('my key is ' + sk + ' done')
check('sk- 密钥被遮蔽且保留可读前缀', masked.includes('***') && !masked.includes(sk), masked)
check('普通文本不被误伤', sanitizeSecrets('hello world, 12345') === 'hello world, 12345')
check('空字符串原样返回', sanitizeSecrets('') === '')
const pat = 'ghp_' + 'b'.repeat(24)
check('GitHub PAT 被遮蔽', !sanitizeSecrets('token ' + pat).includes(pat))
const bearer = 'Bearer ' + 'c'.repeat(24)
check('Bearer token 被遮蔽', !sanitizeSecrets('Authorization: ' + bearer).includes('c'.repeat(24)))
check('key=value 赋值密钥被遮蔽', !sanitizeSecrets('api_key=abcdef1234567890xyz').includes('abcdef1234567890xyz'))
const pem = '-----BEGIN RSA PRIVATE KEY-----\nMIIBOgIBAAJBAKj34GkxFhD90vcNLYLInFEX6Ppy1tPf9Cnzj4p4WGeKLs1Pt8Qu\n-----END RSA PRIVATE KEY-----'
const pemOut = sanitizeSecrets(pem)
check('PEM 私钥块被整体遮蔽', !pemOut.includes('MIIBOgIBAAJBAKj34Gk') && pemOut.includes('***'))
check('脱敏幂等（二次处理结果不变）', sanitizeSecrets(masked) === masked, sanitizeSecrets(masked))

console.log('sanitizeFilename')
check('POSIX 路径只取文件名', sanitizeFilename('/a/b/c.pdf') === 'c.pdf')
check('Windows 路径只取文件名', sanitizeFilename('C:\\x\\y.txt') === 'y.txt')
check('去掉控制字符', sanitizeFilename('a\u0000b\nc.txt') === 'abc.txt', JSON.stringify(sanitizeFilename('a\u0000b\nc.txt')))
check('空名回退 attachment', sanitizeFilename('   ') === 'attachment')
check('路径穿越只留最后一段', sanitizeFilename('../../etc/passwd') === 'passwd')

console.log('decodeBody')
const dec = (b) => new TextDecoder().decode(b)
check('base64 解码', dec(decodeBody('aGVsbG8=', 'base64')) === 'hello')
check('base64 忽略换行/空白', dec(decodeBody('aGVs\nbG8=', 'base64')) === 'hello')
check('quoted-printable 十六进制', dec(decodeBody('a=3Db', 'quoted-printable')) === 'a=b')
check('quoted-printable 软换行', dec(decodeBody('line1=\r\nline2', 'quoted-printable')) === 'line1line2')
check('7bit 原样返回', dec(decodeBody('plain', '7bit')) === 'plain')
check('非法 = 序列不吞字符', dec(decodeBody('a=ZZb', 'quoted-printable')) === 'a=ZZb')

console.log('BODYSTRUCTURE 解析')
const single = parseBodyStructure('("TEXT" "PLAIN" ("CHARSET" "UTF-8") NIL NIL "BASE64" 12 NIL NIL NIL)')
check('简单单部件解析', single !== null && single.type === 'text' && single.subtype === 'plain' && single.encoding === 'base64' && single.octets === 12, JSON.stringify(single))
check('单部件无 children', Array.isArray(single?.children) && single.children.length === 0)
check('畸形 BODYSTRUCTURE 返回 null', parseBodyStructure('(("TEXT" "PLAIN"') === null)
const multi = parseBodyStructure('(("TEXT" "PLAIN" ("CHARSET" "utf-8") NIL NIL "7BIT" 10 NIL NIL NIL)("APPLICATION" "PDF" ("NAME" "a.pdf") NIL NIL "BASE64" 100 NIL ("ATTACHMENT" ("FILENAME" "a.pdf")) NIL) "MIXED" ("BOUNDARY" "xx") NIL NIL)')
const parts = flattenParts(multi)
check('multipart 解析出两个叶子部件', multi?.type === 'multipart' && multi.children.length === 2 && parts.length === 2, JSON.stringify(multi?.children?.length))
check('multipart 子部件编号 1 / 2', parts[0]?.part === '1' && parts[1]?.part === '2', parts.map((p) => p.part).join(','))
check('附件 filename 解析', parts[1]?.filename === 'a.pdf' && parts[1]?.disposition === 'attachment', JSON.stringify({ fn: parts[1]?.filename, d: parts[1]?.disposition }))
check('非 multipart 的 flatten 只给自身', flattenParts(single).length === 1)
check('flattenParts(null) 是空数组', flattenParts(null).length === 0)
check('附件文件名去路径', sanitizeFilename(parts[1]?.filename ?? '') === 'a.pdf')

console.log('Config 默认值')
const cfg = Config({})
check('botLocale 默认 zh', cfg.botLocale === 'zh')
check('maxChatAgents 默认 40', cfg.maxChatAgents === 40)
check('groupReply 默认 true', cfg.groupReply === true)
check('autoStart 相关默认 true', cfg.autoStartWecom === true && cfg.autoStartTelegram === true)
check('botModel 默认空', cfg.botModel === undefined)

console.log('MessageGatewayService.pushablePlatforms')
const mkManager = (states) => ({ bridgeStatus: (id) => ({ state: states[id] ?? 'idle', detail: '', connectedAt: null }), wecomStatus: () => ({ state: states['wecom-aibot'] ?? 'idle', detail: '', connectedAt: null }) })
const connectedPlatforms = MessageGatewayService.prototype.pushablePlatforms.call({ manager: mkManager({ telegram: 'connected', 'wecom-aibot': 'connected', discord: 'connecting', email: 'idle' }) })
check('仅返回已连接渠道', JSON.stringify(connectedPlatforms) === JSON.stringify(['telegram', 'wecom-aibot']), JSON.stringify(connectedPlatforms))
const idlePlatforms = MessageGatewayService.prototype.pushablePlatforms.call({ manager: mkManager({}) })
check('全部未连接返回空数组', Array.isArray(idlePlatforms) && idlePlatforms.length === 0, JSON.stringify(idlePlatforms))
const emailOnly = MessageGatewayService.prototype.pushablePlatforms.call({ manager: mkManager({ email: 'connected' }) })
check('仅邮件已连接时返回 email', JSON.stringify(emailOnly) === JSON.stringify(['email']))

console.log('filterPlatforms')
const searchable = [
  { id: 'telegram', name: 'Telegram', hint: 'Bot Token', status: '未配置' },
  { id: 'wechat', name: '微信智能机器人', hint: '扫码登录', status: '已连接' },
  { id: 'wecom-aibot', name: '企业微信 · 智能机器人', hint: 'Bot ID + Secret', status: '未配置' },
]
const emptyResult = filterPlatforms(searchable, '')
check('空查询返回全部（新数组）', emptyResult.length === 3 && emptyResult !== searchable)
check('纯空白查询视为无筛选', filterPlatforms(searchable, '   ').length === 3)
check('大小写不敏感匹配名称', filterPlatforms(searchable, 'TELEGRAM').length === 1 && filterPlatforms(searchable, 'telegram')[0].id === 'telegram')
check('全角输入经 NFKC 也能匹配', filterPlatforms(searchable, 'ｔｅｌｅｇｒａｍ').length === 1)
check('多关键词 AND：微信 + 已连接 只命中微信智能机器人', JSON.stringify(filterPlatforms(searchable, '微信 已连接').map((x) => x.id)) === '["wechat"]')
check('按状态文案搜索', JSON.stringify(filterPlatforms(searchable, '未配置').map((x) => x.id)) === '["telegram","wecom-aibot"]')
check('按平台 id 别名搜索（wecom-aibot）', JSON.stringify(filterPlatforms(searchable, 'wecom-aibot').map((x) => x.id)) === '["wecom-aibot"]')
check('按提示文案搜索（Bot Token）', filterPlatforms(searchable, 'bot token').map((x) => x.id).join(',') === 'telegram')
check('无匹配返回空数组', filterPlatforms(searchable, '不存在的平台xyz').length === 0)
check('异常查询值（undefined / 超长）安全降级', filterPlatforms(searchable, undefined).length === 3 && filterPlatforms(searchable, 'x'.repeat(500)).length === 0)

const clientBundle = readFileSync(new URL('../lib/client.js', import.meta.url), 'utf8')
check('客户端构建产物在弹窗根节点隔离 wheel 冒泡（修复列表无法滚动）', clientBundle.includes('wheel') && clientBundle.includes('stopPropagation'))
check('客户端构建包含渠道搜索框与空状态', clientBundle.includes('dsh-gw-search') && clientBundle.includes('gateway.search.placeholder') && clientBundle.includes('gateway.search.empty'))
check('客户端构建包含 dialog 语义与焦点管理', clientBundle.includes('aria-modal') && clientBundle.includes('getClientRects'))

if (failures > 0) { console.error('\n❌ ' + failures + ' 项失败'); process.exit(1) }
console.log('\n🎉 helpers 单元测试全部通过')

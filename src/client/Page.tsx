/**
 * 消息平台页面：覆盖在对话区之上的全屏页面。左栏为平台列表（图标 + 状态），
 * 右栏为选中平台的凭据表单（保存 / 测试连接 / 删除 / 状态详情）。
 * @module dsh-message-gateway/client/Page
 */

import { createElement, useCallback, useEffect, useRef, useState } from 'react'
import type { GatewayView, PlatformDef, PlatformStatus } from '../core/types.ts'
import { filterPlatforms } from '../core/platform-filter.ts'
import type { GatewayApi } from './api.ts'
import { useT } from './i18n.ts'
import { InboxIcon, PlatformIcon } from './icons.tsx'

const STYLE = `
.dsh-gw {
  --gw-fg:#1d2433; --gw-muted:#6b7485; --gw-subtle:#98a1b0; --gw-border:rgba(23,34,59,0.10);
  --gw-line:rgba(23,34,59,0.07); --gw-hover:rgba(23,34,59,0.045); --gw-bg:#ffffff;
  --gw-panel:#f6f7fa; --gw-panel-strong:#eef1f6; --gw-accent:#2563eb; --gw-accent-soft:rgba(37,99,235,0.09);
  --gw-ok:#14804a; --gw-ok-soft:rgba(20,128,74,0.10); --gw-err:#cc3d3d; --gw-err-soft:rgba(204,61,61,0.09);
  --gw-warn:#9a6700; --gw-warn-soft:rgba(154,103,0,0.10);
  position:fixed; inset:0; z-index:1200; padding:24px; background:rgba(16,22,34,0.36);
  -webkit-backdrop-filter:blur(10px) saturate(1.15); backdrop-filter:blur(10px) saturate(1.15);
  display:flex; align-items:center; justify-content:center; color:var(--gw-fg); font-size:13px; line-height:1.5;
  font-family:-apple-system,BlinkMacSystemFont,"SF Pro Text","Segoe UI","PingFang SC","Hiragino Sans GB","Microsoft YaHei",sans-serif;
  -webkit-font-smoothing:antialiased; animation:dshGwFade .18s ease-out;
}
[data-ds-dark-theme] .dsh-gw { --gw-fg:#e6e9ef; --gw-muted:#9aa4b5; --gw-subtle:#6f7a8c; --gw-border:rgba(255,255,255,0.10);
  --gw-line:rgba(255,255,255,0.07); --gw-hover:rgba(255,255,255,0.06); --gw-bg:#1c2029; --gw-panel:#171b23;
  --gw-panel-strong:#11151c; --gw-accent:#7aa7ff; --gw-accent-soft:rgba(122,167,255,0.12);
  --gw-ok:#4cc58a; --gw-ok-soft:rgba(76,197,138,0.12); --gw-err:#ff7b72; --gw-err-soft:rgba(255,123,114,0.12);
  --gw-warn:#e3b341; --gw-warn-soft:rgba(227,179,65,0.12); background:rgba(0,0,0,0.5); }
.dsh-gw * { box-sizing:border-box; }
.dsh-gw button, .dsh-gw input { font:inherit; }
.dsh-gw-page { width:min(980px, 94vw); height:min(640px, 88vh); background:var(--gw-bg);
  border:1px solid var(--gw-border); border-radius:20px; overflow:hidden; display:flex; flex-direction:column;
  box-shadow:0 0 0 1px rgba(255,255,255,0.55) inset, 0 32px 80px -20px rgba(11,18,32,0.45), 0 8px 24px rgba(11,18,32,0.14);
  animation:dshGwRise .24s cubic-bezier(.2,.8,.2,1); }
[data-ds-dark-theme] .dsh-gw-page { box-shadow:0 0 0 1px rgba(255,255,255,0.06) inset, 0 32px 80px -20px rgba(0,0,0,0.65); }
@keyframes dshGwFade { from { opacity:0; } to { opacity:1; } }
@keyframes dshGwRise { from { opacity:0; transform:translateY(10px) scale(.985); } to { opacity:1; transform:none; } }
@media (prefers-reduced-motion: reduce) { .dsh-gw, .dsh-gw-page { animation:none; } }
.dsh-gw-head { display:flex; align-items:center; gap:12px; padding:20px 24px 18px; flex:none; }
.dsh-gw-brand { display:flex; align-items:center; gap:12px; min-width:0; }
.dsh-gw-brand-icon { width:36px; height:36px; flex:none; display:flex; align-items:center; justify-content:center;
  border-radius:11px; color:#fff; background:linear-gradient(145deg,#3b82f6,#1d4ed8);
  box-shadow:0 4px 10px -3px rgba(37,99,235,0.45), inset 0 1px 0 rgba(255,255,255,0.25); }
.dsh-gw-brand-text { display:flex; flex-direction:column; gap:2px; min-width:0; }
.dsh-gw-brand-text strong { font-size:17px; font-weight:650; letter-spacing:-0.015em; line-height:1.25; }
.dsh-gw-brand-text span { font-size:12px; color:var(--gw-muted); line-height:1.4; }
.dsh-gw-head .spacer { flex:1; }
.dsh-gw-close { border:none; background:transparent; color:var(--gw-muted); cursor:pointer; width:32px; height:32px; flex:none;
  border-radius:10px; display:flex; align-items:center; justify-content:center; padding:0; transition:background .15s, color .15s; }
.dsh-gw-close:hover { background:var(--gw-hover); color:var(--gw-fg); }
.dsh-gw-close:focus-visible, .dsh-gw-btn:focus-visible, .dsh-gw-item:focus-visible { outline:2px solid var(--gw-accent); outline-offset:2px; }
.dsh-gw-body { flex:1; display:flex; min-height:0; border-top:1px solid var(--gw-line); }
.dsh-gw-list { width:260px; flex:none; background:var(--gw-panel); border-right:1px solid var(--gw-line); overscroll-behavior:contain;
  overflow-y:auto; padding:14px 10px 16px; display:flex; flex-direction:column; gap:2px; }
.dsh-gw-list-label { padding:2px 12px 8px; font-size:11px; font-weight:600; letter-spacing:.06em; text-transform:uppercase; color:var(--gw-subtle); }
.dsh-gw-search { position:sticky; top:-14px; z-index:2; margin:-14px -10px 0; padding:14px 12px 8px; background:var(--gw-panel); }
.dsh-gw-search-box { position:relative; }
.dsh-gw-search .ic { position:absolute; left:10px; top:50%; width:14px; height:14px; transform:translateY(-50%); color:var(--gw-subtle); pointer-events:none; }
.dsh-gw-search input { width:100%; height:32px; padding:0 30px; font-size:12.5px; color:var(--gw-fg); background:var(--gw-bg);
  border:1px solid var(--gw-border); border-radius:9px; outline:none; transition:border-color .15s, box-shadow .15s; }
.dsh-gw-search input::placeholder { color:var(--gw-subtle); }
.dsh-gw-search input:hover { border-color:rgba(23,34,59,0.2); }
[data-ds-dark-theme] .dsh-gw-search input:hover { border-color:rgba(255,255,255,0.2); }
.dsh-gw-search input:focus { border-color:var(--gw-accent); box-shadow:0 0 0 3px var(--gw-accent-soft); }
.dsh-gw-search-clear { position:absolute; right:5px; top:50%; width:22px; height:22px; transform:translateY(-50%); border:none; border-radius:7px;
  background:transparent; color:var(--gw-muted); cursor:pointer; display:flex; align-items:center; justify-content:center; padding:0; }
.dsh-gw-search-clear:hover { background:var(--gw-hover); color:var(--gw-fg); }
.dsh-gw-search-clear:focus-visible { outline:2px solid var(--gw-accent); outline-offset:1px; }
.dsh-gw-search-empty { display:flex; flex-direction:column; align-items:center; gap:9px; padding:26px 10px 20px; color:var(--gw-muted); font-size:12px; text-align:center; }
.dsh-gw-search-empty .dsh-gw-btn { height:30px; padding:0 12px; font-size:12px; }
.dsh-gw-item { display:flex; align-items:center; gap:11px; padding:9px 11px; border-radius:11px; cursor:pointer;
  border:1px solid transparent; transition:background .14s, border-color .14s, box-shadow .14s; }
.dsh-gw-item:hover { background:var(--gw-hover); }
.dsh-gw-item.active { background:var(--gw-bg); border-color:var(--gw-border);
  box-shadow:0 1px 2px rgba(16,24,40,0.05), 0 2px 6px -2px rgba(16,24,40,0.06); }
.dsh-gw-item .icon { width:32px; height:32px; flex:none; display:flex; align-items:center; justify-content:center;
  border-radius:9px; background:var(--gw-bg); border:1px solid var(--gw-line); color:#4b5768; transition:color .14s, border-color .14s; }
.dsh-gw-item.active .icon { color:var(--gw-accent); border-color:var(--gw-border); }
[data-ds-dark-theme] .dsh-gw-item .icon { color:#aab4c4; }
[data-ds-dark-theme] .dsh-gw-item.active .icon { color:var(--gw-accent); }
.dsh-gw-item .meta { flex:1; min-width:0; display:flex; flex-direction:column; gap:2px; }
.dsh-gw-item .name { min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; font-size:13.5px; font-weight:550; color:var(--gw-fg); letter-spacing:-0.005em; }
.dsh-gw-item .sub { display:flex; align-items:center; gap:6px; min-width:0; }
.dsh-gw-item .dot { flex:none; width:6px; height:6px; border-radius:50%; background:#a3acb9; }
.dsh-gw-item .dot.connected { background:#1f9d61; box-shadow:0 0 0 2.5px var(--gw-ok-soft); }
.dsh-gw-item .dot.connecting, .dsh-gw-item .dot.manual { background:#d19a26; box-shadow:0 0 0 2.5px var(--gw-warn-soft); }
.dsh-gw-item .dot.error { background:#e05252; box-shadow:0 0 0 2.5px var(--gw-err-soft); }
.dsh-gw-item .dot.none { background:#a3acb9; }
.dsh-gw-item .st { font-size:11px; color:var(--gw-muted); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
.dsh-gw-item .dot.connected + .st { color:var(--gw-ok); }
.dsh-gw-item .dot.error + .st { color:var(--gw-err); }
.dsh-gw-item .dot.connecting + .st, .dsh-gw-item .dot.manual + .st { color:var(--gw-warn); }
.dsh-gw-detail { flex:1; min-width:0; overflow-y:auto; overscroll-behavior:contain; padding:30px 36px 32px; }
.dsh-gw-hero { display:flex; align-items:flex-start; gap:14px; margin-bottom:12px; }
.dsh-gw-platform-icon { width:44px; height:44px; flex:none; display:flex; align-items:center; justify-content:center; border-radius:13px;
  color:var(--gw-accent); background:var(--gw-accent-soft); border:1px solid rgba(37,99,235,0.10); }
[data-ds-dark-theme] .dsh-gw-platform-icon { border-color:rgba(122,167,255,0.18); }
.dsh-gw-hero-text { min-width:0; padding-top:1px; }
.dsh-gw-detail h3 { margin:0; font-size:20px; font-weight:650; letter-spacing:-0.02em; line-height:1.35; }
.dsh-gw-detail .hint { color:var(--gw-muted); font-size:12.5px; line-height:1.65; margin:3px 0 0; max-width:480px; }
.dsh-gw-status { display:inline-flex; align-items:center; gap:7px; padding:4px 11px 4px 10px; border-radius:999px; font-size:11.5px; font-weight:550; margin:0 0 22px 58px; max-width:calc(100% - 58px); overflow-wrap:anywhere; }
.dsh-gw-status::before { content:""; width:6px; height:6px; flex:none; border-radius:50%; background:currentColor; }
.dsh-gw-status.connected { background:var(--gw-ok-soft); color:var(--gw-ok); }
.dsh-gw-status.connecting, .dsh-gw-status.manual { background:var(--gw-warn-soft); color:var(--gw-warn); }
.dsh-gw-status.error { background:var(--gw-err-soft); color:var(--gw-err); }
.dsh-gw-status.none { background:var(--gw-panel-strong); color:var(--gw-muted); }
.dsh-gw-field { margin-bottom:16px; max-width:480px; }
.dsh-gw-field label { display:block; font-size:12px; font-weight:550; color:#495569; margin-bottom:6px; letter-spacing:0.005em; }
[data-ds-dark-theme] .dsh-gw-field label { color:#aab4c4; }
.dsh-gw-input { width:100%; height:40px; padding:8px 12px; font-size:13px; color:var(--gw-fg); background:var(--gw-bg);
  border:1px solid var(--gw-border); border-radius:10px; outline:none; box-shadow:0 1px 1px rgba(16,24,40,0.03);
  transition:border-color .15s, box-shadow .15s; }
.dsh-gw-input::placeholder { color:var(--gw-subtle); }
.dsh-gw-input:hover { border-color:rgba(23,34,59,0.2); }
[data-ds-dark-theme] .dsh-gw-input:hover { border-color:rgba(255,255,255,0.2); }
.dsh-gw-input:focus { border-color:var(--gw-accent); box-shadow:0 0 0 3.5px var(--gw-accent-soft); }
.dsh-gw-input.mono { font-family:ui-monospace,SFMono-Regular,Menlo,monospace; font-size:12.5px; letter-spacing:0.005em; }
.dsh-gw-actions { display:flex; flex-wrap:wrap; gap:9px; margin-top:24px; align-items:center; max-width:480px; }
.dsh-gw-btn { height:36px; border:1px solid var(--gw-border); background:var(--gw-bg); color:var(--gw-fg); border-radius:9px; padding:0 15px;
  font-size:12.5px; font-weight:550; cursor:pointer; transition:background .14s, border-color .14s, box-shadow .14s, transform .08s;
  box-shadow:0 1px 2px rgba(16,24,40,0.04); white-space:nowrap; }
.dsh-gw-btn:hover { background:var(--gw-hover); border-color:rgba(23,34,59,0.18); }
.dsh-gw-btn:active { transform:translateY(0.5px); }
.dsh-gw-btn.primary { background:#1b2535; border-color:#1b2535; color:#fff; box-shadow:0 1px 2px rgba(16,24,40,0.12), inset 0 1px 0 rgba(255,255,255,0.10); }
.dsh-gw-btn.primary:hover { background:#111a28; border-color:#111a28; }
[data-ds-dark-theme] .dsh-gw-btn.primary { background:#e8ecf4; border-color:#e8ecf4; color:#141a24; }
[data-ds-dark-theme] .dsh-gw-btn.primary:hover { background:#fff; border-color:#fff; }
.dsh-gw-btn.danger { color:var(--gw-err); margin-left:auto; border-color:transparent; background:transparent; box-shadow:none; }
.dsh-gw-btn.danger:hover { background:var(--gw-err-soft); border-color:transparent; }
.dsh-gw-btn:disabled { opacity:0.48; cursor:default; transform:none; }
.dsh-gw-msg { flex:1 1 100%; order:9; margin-top:4px; font-size:12px; line-height:1.55; white-space:pre-wrap; word-break:break-word; padding:8px 11px; border-radius:8px; }
.dsh-gw-msg.ok { color:var(--gw-ok); background:var(--gw-ok-soft); }
.dsh-gw-msg.err { color:var(--gw-err); background:var(--gw-err-soft); }
.dsh-gw-detail-empty { color:var(--gw-muted); padding:40px; text-align:center; }
.dsh-gw-test-result { margin-top:18px; }
.dsh-gw-test-result label { color:var(--gw-muted); font-weight:500; }
.dsh-gw-wechat { max-width:480px; margin-bottom:18px; }
.dsh-gw-wechat-bar { display:flex; gap:10px; align-items:center; margin-bottom:12px; }
.dsh-gw-wechat-status { font-size:12px; color:var(--gw-accent); font-weight:550; }
.dsh-gw-qr { padding:16px; background:var(--gw-panel); border:1px solid var(--gw-line); border-radius:14px; display:inline-flex; flex-direction:column; align-items:center; gap:10px; }
.dsh-gw-qr-img { width:190px; height:190px; border-radius:8px; background:#fff; padding:5px; }
.dsh-gw-qr-hint { font-size:12px; color:var(--gw-muted); }
.dsh-gw-list::-webkit-scrollbar, .dsh-gw-detail::-webkit-scrollbar { width:8px; }
.dsh-gw-list::-webkit-scrollbar-thumb, .dsh-gw-detail::-webkit-scrollbar-thumb { background:rgba(128,138,155,0.25); border-radius:8px; border:2px solid transparent; background-clip:padding-box; }
.dsh-gw-list::-webkit-scrollbar-track, .dsh-gw-detail::-webkit-scrollbar-track { background:transparent; }
@media (max-width:720px) {
  .dsh-gw { padding:12px; } .dsh-gw-page { width:100%; height:94vh; border-radius:16px; }
  .dsh-gw-list { width:190px; padding:10px 8px; } .dsh-gw-detail { padding:22px 20px; }
  .dsh-gw-search { top:-10px; margin:-10px -8px 0; padding:10px 8px 8px; }
  .dsh-gw-search input { padding:0 26px 0 28px; font-size:12px; }
  .dsh-gw-head { padding:16px 16px 14px; } .dsh-gw-brand-text span { display:none; }
}
@media (max-height:620px) {
  .dsh-gw-actions { position:sticky; bottom:-32px; z-index:2; max-width:none; margin:24px -36px -32px; padding:12px 36px 14px; background:var(--gw-bg); border-top:1px solid var(--gw-line); }
  .dsh-gw-actions::before { content:""; position:absolute; left:0; right:0; bottom:100%; height:18px; background:linear-gradient(to top, var(--gw-bg), transparent); pointer-events:none; }
}
@media (max-height:620px) and (max-width:720px) {
  .dsh-gw-actions { bottom:-22px; margin:24px -20px -22px; padding:12px 20px 14px; }
}
`

let styleInjected = false
function ensureStyle(): void {
  if (styleInjected) return
  styleInjected = true
  const tag = document.createElement('style')
  tag.dataset.plugin = 'dsh-message-gateway'
  tag.textContent = STYLE
  document.head.appendChild(tag)
}

/** 页面 props。 */
export function GatewayPage(props: { api: GatewayApi; onClose: () => void }): React.ReactElement {
  const { api, onClose } = props
  const t = useT()
  const [view, setView] = useState<GatewayView | null>(null)
  const [selected, setSelected] = useState<string>('telegram')
  const [query, setQuery] = useState('')
  const [form, setForm] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<{ text: string; kind: 'ok' | 'err' } | null>(null)
  const [testing, setTesting] = useState(false)
  const [testResult, setTestResult] = useState<{ ok: boolean; detail: string } | null>(null)
  const [wechatQr, setWechatQr] = useState<{ qrcode: string; qrcodeUrl: string } | null>(null)
  const [wechatQrLoading, setWechatQrLoading] = useState(false)
  const [wechatScanStatus, setWechatScanStatus] = useState<string | null>(null)
  const rootRef = useRef<HTMLDivElement>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const searchRef = useRef<HTMLInputElement>(null)
  const openerRef = useRef<HTMLElement | null>(null)
  const userPickedRef = useRef(false)
  const autoPickedRef = useRef(false)

  // 打开时把焦点移入搜索框，关闭后归还触发按钮，避免输入仍落在底层对话输入框。
  useEffect(() => {
    openerRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
    searchRef.current?.focus()
    return () => {
      if (openerRef.current?.isConnected) openerRef.current.focus()
    }
  }, [])

  // 弹窗 DOM 位于 DSH 侧栏滚动区域内，阻止 wheel 冒泡被官方滚动交接逻辑 preventDefault 吞掉。
  useEffect(() => {
    const el = rootRef.current
    if (el === null) return
    const onWheel = (event: WheelEvent): void => { event.stopPropagation() }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [])

  const load = useCallback(async (): Promise<void> => {
    const result = await api.list()
    if (result.ok) {
      setView(result.value)
      // 预填当前选中平台的已存凭据（表单初始为空，占位显示）。
    } else {
      setMessage({ text: result.error.message, kind: 'err' })
    }
  }, [api])

  useEffect(() => {
    void load()
    // 当弹窗打开且有平台处于 connecting 连接中时，自动轮询刷新
    const interval = setInterval(() => {
      void load()
    }, 3000)
    return () => clearInterval(interval)
  }, [load])

  // 首次打开时若默认选中的 Telegram 未配置，但有其它已连接渠道，则自动切到它（如已连接的微信机器人）。
  useEffect(() => {
    if (view === null || userPickedRef.current || autoPickedRef.current) return
    autoPickedRef.current = true
    if (view.status[selected]?.state === 'connected') return
    const firstConnected = view.platforms.find((def) => view.status[def.id]?.state === 'connected')
    if (firstConnected === undefined) return
    setSelected(firstConnected.id)
    setForm({})
    setMessage(null)
    setTestResult(null)
    setWechatQr(null)
    setWechatScanStatus(null)
  }, [view, selected])

  // 启用搜索时从结果顶部展示；否则把当前选中项滚入视野。
  useEffect(() => {
    const list = listRef.current
    if (list === null) return
    if (query !== '') { list.scrollTop = 0; return }
    const active = list.querySelector<HTMLElement>('.dsh-gw-item.active')
    active?.scrollIntoView({ block: 'nearest' })
  }, [selected, query])

  // 有搜索词时 ESC 先清空并回到搜索框，再按一次才关闭弹窗。
  useEffect(() => {
    const onKey = (event: KeyboardEvent): void => {
      if (event.key === 'Tab') {
        const root = rootRef.current
        if (root !== null) {
          const focusable = [...root.querySelectorAll<HTMLElement>('button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')]
            .filter((el) => el.getClientRects().length > 0)
          if (focusable.length > 0) {
            const first = focusable[0]
            const last = focusable[focusable.length - 1]
            const active = document.activeElement
            if (event.shiftKey && (active === first || !root.contains(active))) {
              event.preventDefault()
              last.focus()
            } else if (!event.shiftKey && (active === last || !root.contains(active))) {
              event.preventDefault()
              first.focus()
            }
          }
        }
        return
      }
      if (event.key !== 'Escape' || event.isComposing) return
      if (query !== '') {
        event.preventDefault()
        setQuery('')
        searchRef.current?.focus()
        return
      }
      onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose, query])

  ensureStyle()

  const statusOf = (id: string): PlatformStatus | undefined => view?.status[id]
  const defOf = (id: string): PlatformDef | undefined => view?.platforms.find((p) => p.id === id)

  const select = (id: string): void => {
    userPickedRef.current = true
    setSelected(id)
    setForm({})
    setMessage(null)
    setTestResult(null)
    setWechatQr(null)
    setWechatScanStatus(null)
  }

  const getWechatQrCode = async (): Promise<void> => {
    setWechatQrLoading(true)
    setWechatScanStatus(null)
    setMessage(null)
    const res = await api.getWechatQr()
    setWechatQrLoading(false)
    if (!res.ok) {
      setMessage({ text: res.error.message, kind: 'err' })
      return
    }
    setWechatQr(res.value)
    setWechatScanStatus(t('gateway.wechat.scanning'))

    // 启动轮询检查扫码确认状态
    const qrcode = res.value.qrcode
    let active = true
    const poll = async () => {
      while (active) {
        await new Promise((r) => setTimeout(r, 2000))
        if (!active) break
        const stRes = await api.pollWechatQr(qrcode)
        if (stRes.ok) {
          const st = stRes.value.status
          if (st === 'scaned') {
            setWechatScanStatus('已扫码，请在手机微信上点击确认登录…')
          } else if (st === 'confirmed') {
            setWechatScanStatus(t('gateway.wechat.scanSuccess'))
            setWechatQr(null)
            active = false
            await load()
            break
          } else if (st === 'expired') {
            setWechatScanStatus('二维码已过期，请重新获取')
            setWechatQr(null)
            active = false
            break
          }
        }
      }
    }
    void poll()
  }

  const save = async (): Promise<void> => {
    const def = defOf(selected)
    if (def === undefined) return
    if (def.fields.length > 0 && def.fields.every((f) => (form[f.key] ?? '').trim() === '')) {
      setMessage({ text: t('field.token.ph'), kind: 'err' })
      return
    }
    setBusy(true)
    setMessage(null)
    setTestResult(null)
    const result = await api.save(selected, form)
    setBusy(false)
    if (result.ok) {
      setView(result.value)
      setMessage({ text: t('gateway.saved'), kind: 'ok' })
      // 保存后启动高频轮询（每 800ms 刷新一次，最多轮询 8 次），连接一旦从 connecting 变为 connected 立即响应
      let count = 0
      const timer = setInterval(async () => {
        count += 1
        const res = await api.list()
        if (res.ok) {
          setView(res.value)
          const curr = res.value.status[selected]
          if (curr && curr.state !== 'connecting') {
            clearInterval(timer)
          }
        }
        if (count >= 8) clearInterval(timer)
      }, 800)
    } else {
      setMessage({ text: result.error.message, kind: 'err' })
    }
  }

  const runTest = async (): Promise<void> => {
    setTesting(true)
    setTestResult(null)
    // 直接用当前表单值测试（只测不存）；保存才是持久化。
    const def = defOf(selected)
    const result = await api.test(selected, def !== undefined && def.fields.length > 0 ? form : undefined)
    setTesting(false)
    if (result.ok) {
      setTestResult(result.value)
      void load()
    } else {
      setTestResult({ ok: false, detail: result.error.message })
    }
  }

  const remove = async (): Promise<void> => {
    setBusy(true)
    setMessage(null)
    const result = await api.delete(selected)
    setBusy(false)
    if (result.ok) {
      setView(result.value)
      setForm({})
      setTestResult(null)
      setMessage({ text: t('gateway.deleted'), kind: 'ok' })
    } else {
      setMessage({ text: result.error.message, kind: 'err' })
    }
  }

  const selectedDef = defOf(selected)
  const selectedStatus = statusOf(selected)
  const platformItems = view === null ? [] : view.platforms.map((def) => {
    const state = view.status[def.id]?.state ?? 'none'
    return { id: def.id, name: t(def.nameKey), hint: def.hintKey !== undefined ? t(def.hintKey) : '', status: t(`gateway.status.${state}`), def, state }
  })
  const visiblePlatforms = filterPlatforms(platformItems, query)

  return (
    <div className="dsh-gw" ref={rootRef} onClick={onClose}>
      <div className="dsh-gw-page" role="dialog" aria-modal="true" aria-label={t('gateway.title')} onClick={(event) => event.stopPropagation()}>
        <div className="dsh-gw-head">
          <span className="dsh-gw-brand">
            <span className="dsh-gw-brand-icon"><InboxIcon size={18} /></span>
            <span className="dsh-gw-brand-text">
              <strong>{t('gateway.title')}</strong>
              <span>{t('gateway.subtitle')}</span>
            </span>
          </span>
          <span className="spacer" />
          <button type="button" className="dsh-gw-close" title={t('gateway.close')} aria-label={t('gateway.close')} onClick={onClose}>
            <svg viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor"
              strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
              <path d="M3 3l10 10M13 3L3 13" />
            </svg>
          </button>
        </div>
        <div className="dsh-gw-body">
          <div className="dsh-gw-list" ref={listRef}>
            <div className="dsh-gw-search">
              <div className="dsh-gw-search-box">
                <svg className="ic" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
                  <circle cx="7" cy="7" r="4.4" /><path d="M10.3 10.3L14 14" />
                </svg>
                <input ref={searchRef} type="text" role="searchbox" maxLength={64} value={query}
                  placeholder={t('gateway.search.placeholder')} aria-label={t('gateway.search.label')}
                  onChange={(event) => setQuery(event.target.value)} />
                {query !== '' ? (
                  <button type="button" className="dsh-gw-search-clear" title={t('gateway.search.clear')} aria-label={t('gateway.search.clear')}
                    onClick={() => { setQuery(''); searchRef.current?.focus() }}>
                    <svg viewBox="0 0 16 16" width="11" height="11" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8" /></svg>
                  </button>
                ) : null}
              </div>
            </div>
            <div className="dsh-gw-list-label">{t('gateway.platforms')}</div>
            {view === null
              ? null
              : visiblePlatforms.length === 0 ? (
                  <div className="dsh-gw-search-empty" role="status">
                    <span>{t('gateway.search.empty')}</span>
                    <button type="button" className="dsh-gw-btn" onClick={() => { setQuery(''); searchRef.current?.focus() }}>{t('gateway.search.clear')}</button>
                  </div>
                ) : visiblePlatforms.map(({ def, state }) => {
                  return (
                    <div key={def.id} role="button" tabIndex={0} aria-pressed={def.id === selected}
                      className={`dsh-gw-item${def.id === selected ? ' active' : ''}`}
                      onClick={() => select(def.id)}
                      onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); select(def.id) } }}>
                      <span className="icon">{createElement(PlatformIcon, { platform: def.id, size: 17 })}</span>
                      <span className="meta">
                        <span className="name">{t(def.nameKey)}</span>
                        <span className="sub"><span className={`dot ${state}`} /><span className="st">{t(`gateway.status.${state}`)}</span></span>
                      </span>
                    </div>
                  )
                })}
          </div>
          <div className="dsh-gw-detail">
            {selectedDef === undefined ? (
              <div className="dsh-gw-detail-empty">…</div>
            ) : (
              <>
                <div className="dsh-gw-hero">
                  <span className="dsh-gw-platform-icon">{createElement(PlatformIcon, { platform: selectedDef.id, size: 21 })}</span>
                  <div className="dsh-gw-hero-text">
                    <h3>{t(selectedDef.nameKey)}</h3>
                    {selectedDef.hintKey !== undefined ? (
                      <div className="hint">{t(selectedDef.hintKey)}</div>
                    ) : null}
                  </div>
                </div>
                {selectedStatus !== undefined ? (
                  <span className={`dsh-gw-status ${selectedStatus.state}`}>
                    {t(`gateway.status.${selectedStatus.state}`)}
                    {selectedStatus.state === 'connected' && selectedStatus.detail !== ''
                      ? ` · ${selectedStatus.detail}`
                      : ''}
                    {selectedStatus.state === 'connecting' && selectedStatus.detail !== ''
                      ? ` · ${selectedStatus.detail}`
                      : ''}
                    {selectedStatus.state === 'error' && selectedStatus.detail !== ''
                      ? ` · ${selectedStatus.detail}`
                      : ''}
                  </span>
                ) : null}

                {selectedDef.id === 'wechat' ? (
                  <div className="dsh-gw-wechat">
                    <div className="dsh-gw-wechat-bar">
                      <button
                        type="button"
                        className="dsh-gw-btn primary"
                        disabled={wechatQrLoading}
                        onClick={() => void getWechatQrCode()}
                      >
                        {wechatQrLoading ? '正在获取…' : t('gateway.wechat.getQr')}
                      </button>
                      {wechatScanStatus ? (
                        <span className="dsh-gw-wechat-status">
                          {wechatScanStatus}
                        </span>
                      ) : null}
                    </div>

                    {wechatQr ? (
                      <div className="dsh-gw-qr">
                        <img className="dsh-gw-qr-img" src={wechatQr.qrcodeUrl} alt="WeChat QR Code" />
                        <div className="dsh-gw-qr-hint">{t('gateway.wechat.qrHint')}</div>
                      </div>
                    ) : null}
                  </div>
                ) : null}

                {selectedDef.fields.map((field) => (
                  <div key={field.key} className="dsh-gw-field">
                    <label>{t(field.labelKey)}</label>
                    <input
                      className={`dsh-gw-input mono`}
                      type={field.kind === 'secret' ? 'password' : field.kind === 'number' ? 'number' : 'text'}
                      value={form[field.key] ?? ''}
                      placeholder={field.placeholderKey !== undefined ? t(field.placeholderKey) : ''}
                      autoComplete="off"
                      spellCheck={false}
                      onChange={(event) => setForm((prev) => ({ ...prev, [field.key]: event.target.value }))}
                    />
                  </div>
                ))}

                <div className="dsh-gw-actions">
                  {selectedDef.fields.length > 0 ? (
                    <>
                      <button type="button" className="dsh-gw-btn primary" disabled={busy}
                        onClick={() => void save()}>{t('gateway.save')}</button>
                      {selectedDef.testable ? (
                        <button type="button" className="dsh-gw-btn" disabled={busy || testing}
                          onClick={() => void runTest()}>
                          {testing ? t('gateway.testing') : t('gateway.test')}
                        </button>
                      ) : null}
                      {selectedStatus?.configured === true ? (
                        <button type="button" className="dsh-gw-btn danger" disabled={busy}
                          onClick={() => void remove()}>{t('gateway.delete')}</button>
                      ) : null}
                    </>
                  ) : (
                    <>
                      {selectedStatus?.configured === true ? (
                        <button type="button" className="dsh-gw-btn danger" disabled={busy}
                          onClick={() => void remove()}>{t('gateway.delete')}</button>
                      ) : null}
                    </>
                  )}
                  {message !== null ? <span className={`dsh-gw-msg ${message.kind}`}>{message.text}</span> : null}
                </div>

                {testResult !== null ? (
                  <div className="dsh-gw-field dsh-gw-test-result">
                    <label>{t('gateway.testing.result')}</label>
                    <div className={`dsh-gw-msg ${testResult.ok ? 'ok' : 'err'}`}>{testResult.detail}</div>
                  </div>
                ) : null}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

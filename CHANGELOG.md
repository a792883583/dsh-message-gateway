# Changelog

本文件记录 `dsh-message-gateway` 的版本变更。格式遵循 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/)，版本号遵循 [Semantic Versioning](https://semver.org/lang/zh-CN/)。

## [0.1.53] - 2026-12-30

### Changed

- **适配 DSH 0.4**：`peerDependencies`（`dsh-agent` / `dsh-client-locale` / `dsh-host-webserver` / `dsh-llm` / `dsh-session` / `dsh-tools`）上界从 `<0.4.0` 放宽到 `<0.5.0`，package-lock 同步；功能逻辑未改。
- 隔离 DSH `0.4.0-rc.1` 实测：host 注册 `message_gateway_*` 配置工具；client 正常加载消息平台弹窗（14 个渠道、搜索框自动聚焦、`dialog` 属性与样式完整），无界面异常；已有 207 项测试通过。

## [0.1.52] - 2026-12-28

### Added

- **连续失败次数与阈值行动指引**：同一聊天失败次数累计（`/status` 显示「连续失败 N 次」）；达到 3 次时失败提示追加 `🔁 已连续失败 N 次；发送 /status 查看，或 /new 重置会话`，帮助识别模型/凭据持续异常。下一次成功回复、`/new`、会话淘汰、插件卸载时清零。
- 中文 / English / Español 三语 Bot 文案补齐；smoke 测试 204 → 207：新增连续 3 次失败后提示带计数与 `/status` 指引、`/status` 显示连续失败次数、成功回复后清零三项断言。
## [0.1.51] - 2026-12-26

### Added

- **`/retry` 重试上一条失败文本**：错误/空回复/超时失败提示附加本地化 `/retry` 指引；发送 `/retry` 或「重试」会重发本聊天最近一次失败的纯文本，无需重新输入。只保存在内存中，带附件的消息不缓存也不重发；原消息仍在处理时提示忙碌且不重复提交；成功回复、`/new`、会话淘汰、插件卸载时清除。
- 三语 Bot help / 失败提示 / 无待重试文案补齐；smoke 测试 199 → 204，新增假 Agent 一次性失败验证提示带 `/retry`、原文本重发成功、成功后失败状态清除、无失败可重试提示、处理中 busy 不重复发送。

### Fixed

- **矮窗口长凭据表单操作栏不可见**：`max-height:620px` 时将保存/测试连接/删除操作栏 sticky 吸底，顶部加 18px 背景淡出过渡，避免字段在硬边处割裂；隔离 DSH 0.3.0-rc.4 在 1024×560 实测 WeCom 五字段表单：原先按钮位于 y=704（视口 560）不可见，修复后操作栏 y=462–525 持续可见，真实滚轮 `scrollTop 0→241(max)→0`，`window.scrollY=0`，无横向溢出。
## [0.1.50] - 2026-12-25

### Added

- **`/status` 显示当前聊天最近一次回复失败**：记录时间与类型（Agent 报错 / 已中止 / 未返回文本 / 回复超时），下一次成功回复自动清除；`/new` 重置、会话淘汰与插件卸载时同步清理。只保存类型与时间戳，不落盘、不返回原始错误内容或聊天正文。
- 三语 Bot 文案新增最近失败和四类失败标签；smoke 测试新增 4 项：失败后 `/status` 显示类型且不泄露原始错误、成功回复后清除、空回复与超时各自记录；全量 199 项断言通过。

### Fixed

- **720px 窄窗口搜索占位文案被截断**：媒体查询下收紧搜索框水平内边距与字号，完整显示「搜索平台名称或状态」，并保持图标/清除按钮不重叠；在隔离 DSH 0.3.0-rc.4 的 720×800 与 1440×900 暗色主题实拍复测。

## [0.1.49] - 2026-12-23

### Fixed

- **Agent 报错 / 空回复 / 超时不再静默**：`turn/end` 为 error / aborted、正常结束但无文本，或 90 秒无进展时，所有入站平台都会收到本地化的失败/超时提示，并立即清理 pending，避免同一聊天后续消息被「还在处理」挡住 90 秒；已产出的半段回复会保留并在结尾追加提示。Webhook 同步请求遇到 Agent 报错时立即返回 409/错误，不再空等到超时。
- **消息平台弹窗的键盘焦点落到背后输入框**：补 `role=dialog` + `aria-modal`，打开时聚焦搜索框，Tab / Shift+Tab 焦点陷阱不逃出弹窗，关闭后把焦点还给触发按钮；关闭按钮补 `aria-label`。
- 测试新增 Agent 报错、空回复、部分回复后报错、90 秒超时、Webhook 快速失败与客户端 dialog 构建断言；在 DSH 0.3.0-rc.4 隔离环境实测焦点/陷阱/ESC/滚轮滚动与搜索。
## [0.1.48] - 2026-12-22

### Fixed

- **DSH 0.3.0-rc.4 下所有平台消息被静默拒绝**：入站消息仍使用旧 `source.kind = 'plugin'` 包装，DSH 0.3 的 v4 会话格式在线路请求前直接报 `format v4 message requires a producer-owned source kind`，Agent 轮次瞬间结束且不产出任何回复。统一入站入口 `handleExternalMessage`（微信 iLink / 企业微信 / Telegram / Discord / QQ / Email / 飞书 / 钉钉 / WhatsApp 等）与 Webhook 同步入口 `sendAndWait` 均改为生产者自有 `kind = 'plugin:dsh-message-gateway'`（保留 `form = 'relay'`）；兼容旧版 DSH 的协议边界不变。
- **DSH peer 依赖范围未覆盖 0.3.x**：`@deepseek-ai/dsh-agent / dsh-client-locale / dsh-host-webserver / dsh-llm / dsh-session / dsh-tools` 的 peer 上限从 `<0.3.0` 放宽到 `<0.4.0`。
- 回归测试新增统一入站 `handleExternalMessage` 与同步 `sendAndWait` 的 source kind 断言；验证 0.3.0-rc.4 隔离环境端到端：Webhook 同步请求返回 `FAKE_REPLY_OK`，WhatsApp 回调入站触发流式推送并定稿。
## [0.1.47] - 2026-12-20

### Fixed

- **窄屏 720px 下搜索框横向溢出 2px**：移动端列表 padding 收窄为 8px，但 sticky 搜索框仍沿用 -10px 负外边距，产生隐藏横向滚动区（`scrollWidth - clientWidth = 2`）。移动端媒体查询改为 `top:-10px; margin:-10px -8px 0; padding:10px 8px 8px`，实测 `overflowX = 0`，搜索框上下与列表对齐。

## [0.1.46] - 2026-12-20

### Fixed

- **窄窗口 / 侧栏收起时管理弹窗被挤压裁切**：此前 `GatewayPage` 直接渲染在侧栏工作区行内，DSH 在小视口下平移/裁剪侧栏祖先，`position:fixed` 弹窗的包含块也变为侧栏宽度——720×800 实测弹窗只剩 280px 宽且中心跑到屏幕外，搜索框被截断。现改为 `createPortal` 挂载到 `document.body`，脱离侧栏变换与 overflow 裁剪；窄视口重新实测弹窗全宽正常、搜索框完整、内容可滚动。

## [0.1.45] - 2026-12-20

### Added

- **消息平台管理页支持实时搜索与状态过滤**：渠道列表顶部新增常驻搜索框（列表滚动时以 sticky 固定在顶部），可按名称、平台 id 别名、说明提示或当前状态文案（「已连接」「未配置」等）过滤；大小写/全半角不敏感，多关键词空格分隔按 AND 组合（如「微信 已连接」）。搜索时列表滚回顶部；无匹配显示空状态与「清除搜索」按钮；按 ESC 先清空搜索并聚焦输入框，再按一次才关闭页面。新增纯函数 `filterPlatforms`、三语文案；补齐 11 项断言（多关键词/全角/状态/id/提示/空结果/异常值/构建产物）共 184 项全部通过。


## [0.1.44] - 2026-12-18

### Changed

- **体验打磨**：首次打开管理页时若默认的 Telegram 未配置但存在其它已连接渠道（如已连接的微信机器人），自动切换到该渠道并滚到可见位置，不再停在未配置的 Telegram；用户手动选过平台后不再自动切换。

## [0.1.43] - 2026-12-18

### Fixed

- **消息平台弹窗内渠道列表 / 详情无法滚动**：弹窗 DOM 实际位于 DSH 侧栏滚动区域内，滚轮事件冒泡到官方 side bar scroll handoff 后被 `preventDefault` 拦截并改为滚动侧栏。现在在弹窗根节点用原生 `wheel` 监听 `stopPropagation()` 隔离（仅阻止冒泡、不阻止浏览器默认滚动），并给列表和详情加 `overscroll-behavior: contain`；隔离环境 rc.4 实测列表 `scrollTop` 随滚轮从 0 变 260。

### Added

- `MessageGatewayService.pushablePlatforms()`：返回当前已连接、可主动推送的网关平台 id（telegram / discord / wecom-aibot / email），供 dsh-cron-panel 等插件判断通知渠道是否可用；不暴露任何凭据。旧调用方不受影响。
- 测试补充 `pushablePlatforms`（仅返回已连接、全未连接、仅 email）及客户端构建产物 wheel 隔离断言。

## [0.1.42] - 2026-12-18

### Changed

- **消息平台管理弹窗 UI 重设计**：磨砂遮罩 + 20px 圆角面板；品牌头部加入渐变图标、标题与副标题；左侧渠道列表改为带图标块的卡片式条目（名称 / 状态点 + 状态文案两层）；右侧详情加入平台图标、标题说明与药丸状状态徽标；输入框与按钮统一高度、圆角、聚焦环、悬停与按压反馈；完整适配深色主题、窄屏与 `prefers-reduced-motion`。
- 三语新增分组/副标题文案；三语 README 同步更新，界面截图更新为新版。

## [0.1.41] - 2026-12-16

### Fixed

- 补齐未声明的运行时依赖 `undici`（`discord-bridge.ts` / `proxy.ts` 直接 import）：此前本机靠上层 node_modules 侥幸通过 typecheck，GitHub Actions 的干净环境（npm ci）则报 TS2307。现在 `dependencies.undici: ^8.14.1`。

## [0.1.40] - 2026-12-16

### Added

- 新增 `scripts/gateway-routes-test.mjs`：用假 webServer / manager 与临时 HOME 测 /gateway 路由集成（list / save / delete / test / send / push / wechat-status / webhook 签名 / 404 / 405 等）。
- 新增 `scripts/helpers-test.mjs`：脱敏、文件名清洗、BODYSTRUCTURE 及附件解析、Config 默认值的单元测试；`npm test` 现在 4 个套件共 169 项断言（之前 2 个套件）。README 三语新增「开发与测试」章节。
- 新增 `.github/workflows/test.yml`（Node 22：npm ci → typecheck → npm test）。

### Fixed

- `parseBodyStructure` 对未闭合括号的畸形 BODYSTRUCTURE 现在返回 null（之前会静默返回残缺节点，可能误读附件结构）。
- 同步 `package-lock.json` 的版本号（此前停在 0.1.36）。

## [0.1.39] - 2026-12-16

### Changed

- guidance 增加提示：AI 在对话中收集的凭据会存入本机 ~/.dsh/gateway.json，也会留在本次对话记录里；特别敏感的凭据应建议用户自行在侧边栏「消息平台」填写。
- 新增 scripts/ai-config-tools-test.mjs：覆盖 message_gateway_* 的 list / configure / remove 正常路径与未配置平台、未知平台、空凭据等异常路径（使用临时 HOME，不碰真实配置）。

## [0.1.38] - 2026-12-16

### Added

- **AI 可在对话中配置消息平台机器人**：新增 4 个模型可见工具 `message_gateway_list_platforms` / `message_gateway_configure` / `message_gateway_test` / `message_gateway_remove`，并注入 `systemPrompt.section` 的 guidance（DSH 0.2 / 0.3 均生效）。用户说「帮我连一下企业微信机器人」时，AI 会先列平台与所需凭据字段、向用户索取凭据、保存后自动建立连接并测试；与侧边栏「消息平台」页面共用同一份 `gateway.json` 与 `BridgeManager`。

## [0.1.37] - 2026-11-23

### Added

- 新增宿主服务 `ctx.messageGateway`，供其它插件复用：
  - `push(platform, target, message, { title })`：走已配置的平台桥主动推送；
  - `ask(prompt, timeoutMs?)`：把一次提示交给网关专用 agent 并等待完整回复。
  cron-panel 的执行结果推送与 git-panel 的 AI 提交文案都基于这两个方法。

## [0.1.36] - 2026-11-21

### Fixed

- **DSH 0.2.x 流式回发失效**：0.2 移除了持久化的 `assistant/chunk` 事件，流式增量改为 agent 作用域瞬态帧 `agent/assistant-stream`。桥接层现在全局订阅该事件，按会话 id 把文本增量接入原有节流推送管线，并按 chunk 滑动续期空闲超时；0.1 的旧事件路径保留。
- **模型选择注入签名变更**：0.2 的 `installModelSelection` 只剩一个参数，模型路由由 `agentOptions` 固定；按函数 arity 兼容新旧签名，避免 0.1 上提示词组装抛错。
- **客户端注入清理**：移除 0.2 已不再提供的 `@deepseek-ai/dsh-client-runtime` 注入与 peer 声明。
- 新增 `DSH_GATEWAY_DISABLE_PROXY=1`，显式关闭境外平台自动代理探测（离线测试与直连场景使用）。

## [0.1.35] - 2026-09-17

### Changed

- **侧边栏入口位置迁移（补记）**：入口已从「新会话」按钮下方迁移到**侧边栏「工作区」行、紧贴搜索图标左侧**，与官方的搜索 / 视图 / 添加工作区图标排成一行；宽栏对齐官方 `searchButton`（28×28 圆形），收起（rail）态对齐官方 36×36 圆形规格，并新增样式化悬停提示。该改动随 0.1.34 一并发布，此前 CHANGELOG 未记录，本版补记

### Fixed

- **三语 README 中的入口位置描述过时**：简介、功能列表与使用步骤仍写着「侧边栏『新会话』按钮下方」，与实际位置不符。中 / 英 / 西三份 README 共 9 处描述已全部更正为「侧边栏『工作区』行、紧贴搜索图标左侧」

## [0.1.34] - 2026-09-17

### Added

- **图片与文件附件接收（全平台）**：此前所有平台**只处理纯文本**，用户发图片或文件会被静默丢弃、毫无回复。现按各平台官方文档实现附件接收：
  - **图片** → 经 `ctx.attachments.saveImage` 存为 `ImageBlock`，以**多模态**交给模型（真正"看见"图片）；平台 MIME 不在支持集合（png / jpeg / webp / gif）或字节校验失败时自动退化为文件块
  - **其它文件**（PDF / Excel / Word / 压缩包等任意类型）→ 经 `saveFile` 存为 `FileBlock`，请求组装时投影为「文件名 + 字节数 + 只读路径」句柄，Agent 用文件工具读取处理
  - 新增 `host/incoming.ts`（跨平台附件模型 + 有界下载）、`host/email-mime.ts`（纯 RFC 的 MIME 解析器）
  - 各平台接入明细：
    - **企业微信智能机器人**：`message.image` / `message.file` / `message.video` / `message.mixed`（群聊配图路径）/ `message.voice`；用官方 SDK `downloadFile(url, aeskey)` 完成 AES-256-CBC 解密
    - **飞书**：`image` / `file` / `audio` / `media` / 富文本 `post`；走官方「获取消息中的资源文件」`messageResource.get`（**不是** `im/v1/images`，后者只能下载机器人自己上传的图）
    - **钉钉**：`picture` / `richText` / `audio` / `video` / `file`；两步下载（`robot/messageFiles/download` 换 URL → GET），音频取官方 `recognition` 识别文本
    - **Telegram**：`photo`（显式挑最大尺寸）/ `document` / `animation` / `video` / `voice` / `audio` / `video_note` / `sticker`，并支持附件说明文字 `caption`；`getFile` → file URL 下载，遵守官方 20MB 上限
    - **Discord**：`attachments[]`（官方要求合法 `User-Agent`，401/403 时带 Bot 鉴权重试）；`embeds` 仅取标题与链接**不抓取外链**（避免 SSRF）
    - **QQ 机器人**：`attachments[]` 直连下载；语音 `asr_refer_text` 作文本；引用消息 `msg_elements[].attachments` 递归处理
    - **微信 iLink**：按官方 `item_list[].type`（1 文本 / 2 图片 / 3 语音 / 4 文件 / 5 视频）分支，`CDNMedia` 下载后 **AES-128-ECB 解密**（兼容两种 `aes_key` 编码，图片优先 `image_item.aeskey` 十六进制）
    - **Email**：`BODYSTRUCTURE` 解析 MIME 树取 text/plain 正文，附件按 `Content-Disposition`（未知类型按 attachment）识别；支持 RFC 2231 `filename*` 与 RFC 2047 encoded-word 中文文件名、base64（忽略字母表外字符）/ quoted-printable 解码；拉取统一用 `BODY.PEEK` 不置已读
- **绝不静默丢弃**：所有平台对未识别的消息类型一律给出**用户可见的回复**（如「收到钉钉『video』类型消息，暂不支持处理」），不再出现"发了消息却毫无响应"；纯附件邮件（无正文）同样进入 Agent
- README 新增「**各平台官方限制（非本插件缺陷）**」章节（中/英/西三语），逐条列明官方能力边界（企微图片仅单聊、钉钉群聊收不到音视频文件、Telegram 20MB、Discord 需 `MESSAGE_CONTENT` 意图、音视频只能以文件形式交付等）

### Fixed

- **深色模式下侧边栏悬停提示不可见**：`dsh-gw-tip` 误用不存在的 `--dsw-alias-bg-elevated` → 回退为白底，而深色主题的 `--dsw-alias-label-primary` 是浅色，形成「白底 + 浅字」而看不见。改用官方侧边栏 tooltip token `--dsw-specific-tip`（浅色 `#f5f6f7` / 深色 `#353638`），与 `--dsw-alias-label-primary` 正确配对

## [0.1.33] - 2026-09-08

### Added

- **腾讯官方微信智能机器人（iLink 协议）原生完整支持**：
  - 基于腾讯官方微信智能机器人（`ilinkai.weixin.qq.com`）协议原生实现双向通信，无需第三方框架，彻底摆脱 OpenClaw 等繁琐中间层
  - **纯前端极简扫码绑定**：前端点击「获取微信扫码登录二维码」，服务端动态拉取腾讯小程序落地页并实时转为高清 Base64 二维码图片，手机微信扫一扫即可一键授权登录
  - **「对方正在输入…」实时打字态心跳**：用户在微信发消息后立即自动调用 `getconfig` 获取 `typing_ticket` 并通过 `sendtyping`（带 `ilink_user_id`）触发微信客户端打字态，且在 Agent 思考与多工具执行期间保持 4.5 秒心跳续期，彻底告别盲等焦虑
  - **极简卡片式 UI 重构**：微信平台彻底移除冗余空白的 Token / 用户 ID 表单输入框与多余的「保存」按钮，未连接时纯净扫码，已连接后直接呈现微信身份徽章与「删除配置 / 退出登录」按钮
  - **最新全功能控制台实机截图同步**：更新 `assets/screenshot.png` 官方项目截图，完美呈现微信、企微、钉钉、飞书全量主流平台一体化连接状态

### Fixed

- **腾讯 `sendmessage` 报文结构与 `client_id` 对齐**：将回复报文严格封装在 `{ msg: { ... } }` 对象中，并在底层自动注入唯一 `client_id`，保证回复文本在微信客户端平稳渲染
- **腾讯 `sendtyping` 字段对齐**：将打字态参数更正为腾讯规范的 `ilink_user_id`，修复返回 `ret: -2` 导致的打字态未点亮缺陷

## [0.1.32] - 2026-09-08

### Added

- **境外平台智能代理通道支持 (Discord / Telegram)**：
  - 自动探测本机科学上网代理端口（如 `127.0.0.1:7890` Clash / 7897 / 10808 等）与系统环境变量，解决国内防火墙对 Discord/Telegram API 及 Gateway WebSocket 的连接阻断（`fetch failed` / `SSL_ERROR_SYSCALL`）
  - 接入 `undici` 现代网络引擎，通过 `ProxyAgent` 实现 REST 请求与 WebSocket 全链路透明代理
  - 境内平台（钉钉、企业微信、飞书等）智能保持直连，零额外开销

### Fixed

- **只测不存与删除按钮展示逻辑**：在空白表单点击「测试连接」时不再误将全局状态持久化为「已连接」，确保仅在用户明确点击「保存」后才固化凭据与显示「删除配置」
- **长连接保存后状态自动轮询过渡**：前端在点击保存后自动开启轻量自适应轮询，长连接在后台完成握手后（`READY` 信号）自动平滑由「连接中」切换为「已连接 · @roboot」并点亮绿色圆点，无需关闭重开弹窗

## [0.1.31] - 2026-09-08

### Added

- **钉钉开放平台企业自建应用 Stream 模式长连接全面支持**：
  - 基于钉钉官方 `dingtalk-stream` SDK（`DWClient`）接入 WebSocket 长连接模式，无需公网 IP 与内网穿透
  - 支持单聊私信与群聊 `@机器人` 自动识别与独立 Agent 会话对接
  - 接入会话 Webhook 实现标准 Markdown 语法回复，排版清晰美观
  - 收到消息自动以 `socketCallBackResponse` 响应服务端，防止钉钉平台在 60 秒内无应答反复重试
  - 前端面板升级为钉钉官方规范的 `Client ID (AppKey)`、`Client Secret (AppSecret)` 与 `RobotCode` 表单，并新增专属闪电翼矢量图标

### Fixed

- **钉钉连接状态识别与视觉指示修复**：修复官方 SDK 在 `connect()` resolve 时代替自定义事件触发的问题，保证长连接建立后即刻切换为绿色圆点与「已连接」状态
- **多语言状态字典补全**：新增中、英、西三语的 `gateway.status.connecting` 状态文案，并支持过渡状态样式
- **外部化依赖与构建安全**：将 `dingtalk-stream` 纳入 `scripts/build.mjs` 的 host external 列表，杜绝 ESM 动态加载 CJS 模块引发运行时崩溃
- **生命周期断开保障**：在配置删除与插件卸载时安全调用 `stopDingTalk()`，彻底清理 WebSocket 长连接

## [0.1.30] - 2026-09-08

### Added

- **飞书开放平台企业自建应用原生支持**：
  - 基于官方 `@larksuiteoapi/node-sdk` 的 `WSClient` 接入 WebSocket 长连接事件订阅，无需公网 IP 或内网穿透
  - 支持飞书单聊私聊与群聊 `@机器人` 自动识别与独立 Agent 会话接入
  - 支持流式结束时的富文本与引用回复机制（`im.message.reply` / `im.message.create`）
  - 前端面板提供专用 App ID 与 App Secret 配置表单，并支持中、英、西三语无缝国际化
  - 增强构建脚本，正确将 `@larksuiteoapi/node-sdk` 外部化以防止 ESM 动态加载 CJS 的 `util` 模块崩溃

### Fixed

- **飞书配置删除生命周期修复**：在 Web 界面点击「删除配置」时同步调用 `manager.stopFeishu()`，彻底销毁内存中的 WebSocket 长连接，杜绝凭据已删而长连接仍假死存活的状态不一致问题
- **飞书主动消息推送适配**：适配 `send_chat_message` 工具的主动推送逻辑，支持通过飞书自建应用 API 向指定的 `chat_id` / `open_id` 发送主动通知消息

## [0.1.29] - 2026-09-08

### Added

- **全外部消息通道自主免审批授权机制**：为企业微信、Telegram、Discord、Email、Webhook 等无头消息通道注入专属 `approval/policy: 'never'` 策略，彻底解除调用本地命令与开发工具时因网页端无人审批而无限死锁挂起的阻断，实现全自动化工具调用与执行闭环
- **长程任务滑动保活机制 (Sliding Idle Timeout)**：将旧版死板的 2 分钟固定超时重构为滑动保活模型，只要 Agent 持续有事件推进即自动顺延 90 秒静默超时，保障多工具复杂长程任务平稳执行至终局

### Fixed

- **多步骤流式消息累加防覆盖优化**：重构 `PendingReply` 流式聚合模型，各阶段思考与工具分析结论按步骤段落累加，杜绝后文覆盖冲刷前文历史
- **三语动态状态指示**：中间步骤停顿时动态展示状态感知提示（中：`⏳ 正在处理中，请稍候…` / 英：`⏳ Processing, please wait…` / 西：`⏳ Procesando, por favor espere…`），定稿时自动无痕剥离
- **全平台优雅关机与秒速重连**：系统级捕获退出信号向各平台远端主动发送 Close 帧，消除 30 秒连接互斥排队锁，实现 1~2 秒秒速重新上线

## [0.1.28] - 2026-09-08

### Added

- **多步骤动态进度感知与三语支持**：在复杂长程任务（如调研、代码重构、多工具联动）执行期间，AI 在中间步骤停顿等待工具执行时，流式输出底部自动展示优雅的斜体状态感知提示（中：`⏳ 正在处理中，请稍候…` / 英：`⏳ Processing, please wait…` / 西：`⏳ Procesando, por favor espere…`），任务完全收敛定稿（`turn/end`）时自动无痕剥离，杜绝用户误判 AI 已中断或卡死

### Fixed

- **跨步骤流式消息累加防覆盖修复**：重构 `PendingReply` 流式聚合模型，引入 `stepMessages` 步骤数组机制；AI 在各阶段输出的中间思考过程与后续工具分析结论分段持久化累加，彻底根除后续消息覆盖冲刷掉前文历史的问题
- **全平台进程级优雅退出与秒速重连**：注册系统退出信号监听（`SIGTERM` / `SIGINT` / `beforeExit`），在重启或关闭时全量平台（企业微信、Telegram、Discord、Email、QQ）并发主动发送断开握手帧，瞬间释放第三方服务端的连接互斥锁，彻底告别重启后长达 30 秒的僵尸连接排队等待期，实现 1~2 秒内秒速上线

## [0.1.27] - 2026-09-08

### Fixed

- **会话事件流适配官方 `snapshotEvents()` 接口**：DSH 内部 `Session` 实例无 `session.events` 属性，应调用官方 `session.snapshotEvents()` 读取不可变事件快照；修复后企微机器人能即时感知 AI 思考及回复流，彻底恢复秒级响应与正常回传

## [0.1.26] - 2026-09-08

### Fixed

- **企微机器人消息轮询崩溃修复**：`pollPending` 在会话刚初始化或异步未就绪时直接读取 `session.events.length` 导致 `TypeError: Cannot read properties of undefined (reading 'length')`，进而在未捕获异步定时器中导致 Node.js 主进程崩溃重启；现增加安全空值断言、类型收窄与定时器内部 `try...catch` 兜底保护，彻底根治发消息触发 dsh web 重启问题

## [0.1.25] - 2026-09-07

### Fixed

- **typecheck 修复**：`wecom_create_smartsheet` 工具向 `WecomSmartsheetClient` 传入了其构造函数签名中不存在的 `corpId`，导致 `npm run typecheck` 报错；现移除该多余属性，并对仅配置自建应用（corpId）凭据的情况返回明确的中文错误提示（当前底层 `@wecom/cli` 仅支持智能机器人 botId + secret 授权）

## [0.1.24] - 2026-09-04

### Fixed

- **构建产物与宿主 dsh API 兼容修复**：`@deepseek-ai/dsh-tools` 改为运行时 external 依赖，产物不再内联旧版 dsh-tools 代码（曾引用已从 `dsh-llm`/`dsh-session` 移除的 `CallId`/`assertNever` 等符号），宿主升级后 bundle 加载报 `SyntaxError`、dsh web 无法启动；改为由宿主运行时解析后与宿主 `0.1.2-rc.1` API 天然配套

## [0.1.23] - 2026-09-02

### Fixed

- client：主题色继承（inherit color），适配深色/浅色主题

## [0.1.22] - 2026-08-31

- `wecom_create_smartsheet` 工具参数 schema 细化：结构化字段定义（`fields.items`）与动态行记录（`records.items`），提升 LLM 工具调用遵循度

## [0.1.21] - 2026-08-31

- 重写企业微信智能表格客户端：改用官方 `@wecom/cli` 认证（botId + secret），修正原 corpId/gettoken 路径的 40013 问题

## [0.1.20] - 2026-08-31

### Added

- 新增 `wecom_create_smartsheet` Agent 工具（原生 fetch REST 实现，零外部依赖）

## [0.1.19] - 2026-08-29

### Fixed

- bridge-manager：消息流超时与收尾问题（turn/end 事件处理、fallback 超时缩短至 2m）

## [0.1.14] - 2026-08-27

### Fixed

- dispose：增加 1.5s 超时解耦，修复插件 reload 死锁；立即断开全部 bridge 监听

## [0.1.6] - 2026-08-19

### Fixed

- QQ bridge 启动重试：token / 网关拉取失败自动恢复

## [0.1.5] - 2026-08-19

### Fixed

- QQ bridge 断线重连健壮性：离线 bot 自动恢复

## [0.1.4] - 2026-08-19

### Added

- QQ C2C 流式回复：`stream_messages` 渐进输出

## [0.1.3] - 2026-08-19

### Added

- QQ webhook 回调模式；token 自动刷新

## [0.1.2] - 2026-08-19

### Fixed

- QQ bridge v2 协议（C2C / 群）+ 状态合并

## [0.1.1] - 2026-08-19

### Fixed

- 修复 QQ / Discord websocket `onerror` 崩溃

## [0.1.0] - 2026-08-19

- 首个版本：通用消息平台网关 —— 企业微信智能机器人 / Telegram / Discord / QQ / Email；每聊天独立 agent 会话 + 上下文自动压缩

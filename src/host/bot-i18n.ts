/**
 * 机器人回复文案（host 侧 i18n）：语言由插件配置 botLocale 决定，
 * 让任何语言环境的安装者都能使用本插件。
 * @module dsh-message-gateway/host/bot-i18n
 */

import type { BotLocale } from '../core/config.ts'

type Messages = Record<string, string>

const MSGS: Record<BotLocale, Messages> = {
  zh: {
    ack: '正在处理…',
    busy: '⏳ 上一条消息还在处理中，请稍后再试',
    noAgent: '⚠️ DSH 助手暂不可用，请稍后再试',
    welcome:
      '您好！我是智能助手 🤖\n\n' +
      '- 直接发消息和我 AI 对话\n' +
      '- 每个聊天自动拥有独立会话，上下文超长自动压缩，和 Web 对话一致\n' +
      '- 输入 /help 查看全部指令',
    help:
      '🤖 **智能助手指令**\n' +
      '- 直接发消息 → AI 对话（与 Web 一致：独立会话 + 自动压缩）\n' +
      '- `/new` 或 `/clear` → 开启新会话（清空本聊天上下文）\n' +
      '- `/time` → 当前时间\n' +
      '- `/status` → 查看机器人状态\n' +
      '- `/retry` → 重试上一条失败的文本消息（不会重发附件）\n' +
      '- `/help` → 查看指令',
    newOk: '✅ 已开启新会话，之前的对话上下文已清空',
    newIdle: 'ℹ️ 当前会话已是新会话',
    retryNone: 'ℹ️ 没有可重试的失败消息',
    retryHint: '↩️ 发送 /retry 可重试上一条',
    failureStreakHint: '🔁 已连续失败 {n} 次；发送 /status 查看，或 /new 重置会话',
    statusFailureStreak: '连续失败 {n} 次',
    timeout: '⚠️ 回复超时了，请稍后再试一次',
    failed: '⚠️ 处理消息时出错了，请稍后重试',
    statusTitle: '📡 **机器人状态**',
    statusOnline: '✅ 在线',
    statusOffline: '❌ 离线',
    statusBotId: 'BotID',
    statusChats: '活跃会话',
    statusAgent: 'DSH 助手',
    statusTime: '时间',
    statusAvailable: '可用',
    statusUnavailable: '不可用',
    statusLastFailure: '最近回复失败',
    statusLastFailureNone: '无',
    failKindError: 'Agent 报错',
    failKindAborted: '回复已中止',
    failKindEmpty: '未返回文本',
    failKindTimeout: '回复超时',
    timePrefix: '🕐',
    stepLoading: '⏳ 正在处理中，请稍候…',
  },
  en: {
    ack: 'Processing…',
    busy: '⏳ Still processing your previous message, please wait',
    noAgent: '⚠️ DSH assistant is unavailable, please try again later',
    welcome:
      'Hi! I am your AI assistant 🤖\n\n' +
      '- Chat with me directly\n' +
      '- Each chat gets its own session; long contexts are auto-compressed, same as the web\n' +
      '- Type /help for all commands',
    help:
      '🤖 **Assistant commands**\n' +
      '- Send a message → AI chat (same as web: own session + auto compression)\n' +
      '- `/new` or `/clear` → start a new session (clear this chat context)\n' +
      '- `/time` → current time\n' +
      '- `/status` → bot status\n' +
      '- `/retry` → retry your last failed text message (attachments are not resent)\n' +
      '- `/help` → this help',
    newOk: '✅ New session started, previous context cleared',
    newIdle: 'ℹ️ This chat already has a fresh session',
    retryNone: 'ℹ️ No failed text message to retry',
    retryHint: '↩️ Send /retry to try your last message again',
    failureStreakHint: '🔁 {n} consecutive failures; send /status to inspect or /new to reset the chat',
    statusFailureStreak: '{n} consecutive failures',
    timeout: '⚠️ Reply timed out, please try again in a moment',
    failed: '⚠️ Something went wrong while processing your message. Please try again.',
    statusTitle: '📡 **Bot status**',
    statusOnline: '✅ Online',
    statusOffline: '❌ Offline',
    statusBotId: 'Bot ID',
    statusChats: 'Active chats',
    statusAgent: 'DSH assistant',
    statusTime: 'Time',
    statusAvailable: 'available',
    statusUnavailable: 'unavailable',
    statusLastFailure: 'Last reply failure',
    statusLastFailureNone: 'none',
    failKindError: 'Agent error',
    failKindAborted: 'Reply aborted',
    failKindEmpty: 'No text returned',
    failKindTimeout: 'Reply timed out',
    timePrefix: '🕐',
    stepLoading: '⏳ Processing, please wait…',
  },
  es: {
    ack: 'Procesando…',
    busy: '⏳ Todavía se está procesando su mensaje anterior, por favor espere',
    noAgent: '⚠️ El asistente de DSH no está disponible en este momento',
    welcome:
      '¡Hola! Soy su asistente de IA 🤖\n\n' +
      '- Chatea conmigo directamente\n' +
      '- Cada chat tiene su propia sesión con compresión automática\n' +
      '- Escriba /help para ver los comandos',
    help:
      '🤖 **Comandos del Asistente**\n' +
      '- Enviar mensaje → Chat con IA\n' +
      '- `/new` o `/clear` → Iniciar nueva sesión\n' +
      '- `/time` → Hora actual\n' +
      '- `/status` → Estado del bot\n' +
      '- `/retry` → reintentar su último mensaje de texto fallido (los adjuntos no se reenvían)\n' +
      '- `/help` → Ayuda',
    newOk: '✅ Nueva sesión iniciada, contexto anterior borrado',
    newIdle: 'ℹ️ Este chat ya tiene una sesión limpia',
    retryNone: 'ℹ️ No hay ningún mensaje de texto fallido para reintentar',
    retryHint: '↩️ Envíe /retry para reintentar su último mensaje',
    failureStreakHint: '🔁 {n} fallos consecutivos; envíe /status para revisar o /new para reiniciar el chat',
    statusFailureStreak: '{n} fallos consecutivos',
    timeout: '⚠️ Se agotó el tiempo de espera, intente de nuevo',
    failed: '⚠️ Ocurrió un error al procesar su mensaje. Inténtelo de nuevo.',
    statusTitle: '📡 **Estado del Bot**',
    statusOnline: '✅ En línea',
    statusOffline: '❌ Desconectado',
    statusBotId: 'ID del Bot',
    statusChats: 'Chats activos',
    statusAgent: 'Asistente DSH',
    statusTime: 'Hora',
    statusAvailable: 'disponible',
    statusUnavailable: 'no disponible',
    statusLastFailure: 'Último fallo de respuesta',
    statusLastFailureNone: 'ninguno',
    failKindError: 'Error del Agente',
    failKindAborted: 'Respuesta cancelada',
    failKindEmpty: 'Sin texto devuelto',
    failKindTimeout: 'Tiempo de respuesta agotado',
    timePrefix: '🕐',
    stepLoading: '⏳ Procesando, por favor espere…',
  },
}

/** 取当前语言的文案。 */
export function botText(locale: BotLocale, key: string): string {
  return MSGS[locale][key] ?? MSGS.zh[key] ?? key
}

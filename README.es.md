# dsh-message-gateway

[中文](README.md) · [English](README.en.md)

![Vista previa de dsh-message-gateway](assets/screenshot.png)

Un plugin de pasarela de mensajería para la GUI web de DSH: una entrada "Plataformas de mensajería" en la fila "Espacios de trabajo" de la barra lateral, justo a la izquierda del icono de búsqueda, abre un gestor a pantalla completa para conectores de mensajería multiplataforma — guardado de credenciales, pruebas de conexión, monitoreo de estado — más un puente persistente integrado para el bot de IA de WeCom: los mensajes externos impulsan al asistente de DSH a través de una sesión de agente dedicada, y las respuestas se transmiten token a token. También proporciona una API universal de push proactivo que admite texto Markdown e imágenes nativas.

## Características

- **Entrada en la barra lateral**: un botón de icono "📮 Plataformas de mensajería" en la fila "Espacios de trabajo", **justo a la izquierda del icono de búsqueda** (alineado con los botones oficiales de búsqueda / vista / añadir), abre el gestor a pantalla completa (cierre con ESC o haciendo clic en el fondo)
- **Búsqueda de canales y filtro por estado (nuevo en v0.1.45)**: el campo de búsqueda fijo en la parte superior de la lista de canales (permanece visible al desplazar) filtra en tiempo real por nombre, id de plataforma, descripción o estado (p. ej. Conectado / No configurado). No distingue mayúsculas ni ancho completo, y varias palabras separadas por espacios se combinan con AND (p. ej. "wechat conectado"). Al buscar los resultados empiezan arriba; si no hay coincidencias se muestra un estado vacío con botón Borrar búsqueda. ESC primero limpia la búsqueda manteniendo el foco en el campo y solo cierra el diálogo al pulsarlo de nuevo. El modal se monta en body mediante portal para que las ventanas estrechas o la barra lateral contraída no lo recorten.
- **Interfaz de gestión refinada (v0.1.42)**: el modal usa un fondo esmerilado y un panel redondeado de 20px, cabecera de marca con icono y subtítulo, una lista de canales en tarjetas con iconos y estado en dos líneas, y un panel de detalle con icono, descripción y distintivo de estado. Los campos y botones comparten radios, anillos de foco y transiciones; incluye tema oscuro y adaptación a pantallas estrechas.
- **Conectores multiplataforma**: Telegram / Discord / Bot de QQ / WeCom / Bot de IA de WeCom / WeChat (pasarela Wechaty externa) / Cuenta oficial de WeChat / WhatsApp / Email / DingTalk / Feishu / Bark / ServerChan / Webhooks
  - **Bot de IA de WeCom**: rellene `botId + secret` para conexión WebSocket persistente; admite respuestas en streaming, subida de medios y **envío proactivo de imágenes/archivos**
  - **Bot de Telegram**: guarde un Bot Token para sondeo largo, admite streaming y `sendPhoto` para **envío proactivo de imágenes**
  - **Bot de Discord**: guarde un Bot Token para conectar vía Gateway, admite canales/DMs y adjuntos `files` para **envío proactivo de imágenes**
  - **Bot de DingTalk**: configure Webhook y Secret opcional; admite Markdown y URL de imagen pública
  - **Bot de Feishu / Lark**: configure Webhook y Secret opcional para entrega de mensajes y tarjetas
  - **Bark (iOS)**: ingrese la Device Key para notificaciones instantáneas con banners de imágenes ricas (URL pública)
  - **ServerChan**: configure SendKey para notificaciones a WeChat con URLs de imágenes en Markdown
  - **Bot de QQ**: guarde appId + secret para conectar a la plataforma abierta; respuestas pasivas + edición en streaming
  - **App de WeCom**: rellene CorpID/AgentID/Secret más Token/EncodingAESKey de callback
  - **Cuenta oficial de WeChat**: rellene AppID/Secret más Token de callback
  - **WhatsApp**: rellene Token + Phone Number ID para webhooks de WhatsApp
  - **Email**: rellene IMAP (993/143) + SMTP (465/587/25) para correos en hilos
- **Canal de push proactivo universal**: `POST /gateway/push` (para tareas programadas, scripts de automatización y pipelines):
  - Cuerpo de la petición:
    - `platform`: plataforma destino (`wecom-aibot` / `telegram` / `discord` / `dingtalk` / `feishu` / `bark` / `serverchan` / `email`)
    - `target`: destino (userid o grupo para `wecom-aibot`; chatId numérico para `telegram`; channelId para `discord`; deviceKey para `bark`, etc.)
    - `content`: texto opcional (admite Markdown)
    - `title`: título opcional (asunto de correo o prefijo de notificación)
    - `image`: imagen opcional (datos en **Base64** o URL accesible `http(s)://`)
    - `filename`: nombre de archivo opcional (por defecto `image.png`)
  - Destacados:
    - El texto y la imagen se pueden enviar juntos o por separado
    - `wecom-aibot`, `telegram` y `discord` admiten la carga directa de buffers binarios locales
    - `bark`, `dingtalk` y `serverchan` se adaptan automáticamente al modo de URL pública
- **Gestión de credenciales**: el texto plano se guarda solo en `~/.dsh/gateway.json` (modo 600, escritura atómica); `/gateway/list` nunca devuelve credenciales, solo un marcador `configured`
- **Redacción de secretos**: el contenido de los mensajes escrito en registros / consola se enmascara automáticamente ante posibles secretos
- **Pruebas de conexión**: comprobaciones reales por plataforma — Telegram/Discord vía Bot API, QQ vía access_token, WeCom vía gettoken, cuenta oficial vía cgi-bin/token, WhatsApp vía Graph API, Email vía banner TCP de IMAP, Bot de IA de WeCom vía la conexión larga del SDK oficial
- **Puente persistente del Bot de IA de WeCom**: conexión larga WebSocket del SDK oficial con reconexión por retroceso exponencial
  - **Acumulación de flujo multietapa sin sobrescritura**: en tareas complejas de múltiples pasos, las conclusiones y pensamientos anteriores se conservan limpiamente sin ser reemplazados; las pausas muestran un indicador de estado dinámico (`⏳ Procesando, por favor espere…`) que se retira al finalizar
  - **Cierre ordenado y reconexión inmediata**: captura las señales de apagado del sistema para cerrar las conexiones formalmente, eliminando los bloqueos por espera de 30 segundos y reconectando en 1–2 segundos
  - **Eliminación de menciones @ en grupos**
  - **Comandos de barra**: `/help` / `/time` / `/status` / `/stats`
  - **Mensaje de bienvenida opcional**
  - **Canal de envío proactivo**: `POST /gateway/send`
  - **Reglas de enrutado de mensajes** (`routes`)
  - **Herramienta de push para agentes** (`send_chat_message`): registra automáticamente una herramienta para que los agentes envíen resúmenes, resultados o alertas (incluyendo imágenes y capturas de pantalla)
- **Endpoint de recepción de webhooks**: `POST /gateway/webhook/in`
- **Recepción de imágenes y archivos adjuntos (todas las plataformas)**: cada plataforma analiza y descarga los adjuntos según su documentación oficial y los entrega al Agente
  - **Imágenes** → se guardan en el almacén de adjuntos y se pasan al modelo como **contenido multimodal** (el modelo ve realmente la imagen)
  - **Cualquier otro archivo** (PDF / Excel / Word / comprimidos…) → se entrega al Agente como un descriptor de «nombre + tamaño + **ruta de solo lectura**», que el Agente lee con sus herramientas de archivos
  - Cubierto: bot de WeCom (`image` / `file` / `video` / `mixed`), Feishu (`image` / `file` / `audio` / `media` / texto enriquecido `post`), DingTalk (`picture` / `richText` / `audio` / `video` / `file`), Telegram (`photo` / `document` / `animation` / `video` / `voice` / `audio` / `video_note` / `sticker`, con `caption`), Discord (`attachments[]`), bot de QQ (`attachments[]`, con recursión de mensajes citados y `asr_refer_text` de voz), WeChat iLink (`item_list` imagen / voz / archivo / vídeo, con descifrado AES del CDN), Email (adjuntos MIME estándar, nombres chinos RFC 2231, decodificación base64 / quoted-printable)
  - **Nunca se descarta en silencio**: cualquier tipo de mensaje no reconocido recibe un aviso visible (p. ej. «se recibió este tipo de mensaje, aún no compatible») — nunca enviarás algo sin recibir respuesta
  - **Los errores y tiempos de espera tampoco son silenciosos**: si el Agente falla, no devuelve texto o se queda 90 segundos sin progreso, la plataforma recibe un aviso localizado y el chat se libera de inmediato; las solicitudes webhook síncronas fallan sin esperar
  - **Historial de fallos bajo demanda**: `/status` muestra la hora y el tipo del último fallo de respuesta del chat actual (error del Agente / cancelada / sin texto / tiempo agotado); se limpia tras la siguiente respuesta correcta y solo guarda hora + tipo, nunca el error original.
  - **Reintento con un comando**: las respuestas de texto fallidas incluyen un aviso `/retry`; al enviar `/retry` se vuelve a ejecutar el último mensaje de texto fallido (los adjuntos nunca se reenvían). Si la solicitud original sigue en curso, el reintento se rechaza con un aviso de ocupado; el éxito borra el texto guardado.
  - **Aviso de fallos repetidos**: tras 3 respuestas fallidas consecutivas en el mismo chat, el aviso añade el número de fallos y sugerencias `/status` / `/new`; una respuesta correcta reinicia el contador y `/status` muestra la racha actual.
  - Cada plataforma tiene sus propios **límites oficiales** — ver «[Límites oficiales de las plataformas](#límites-oficiales-de-las-plataformas-no-son-un-fallo-del-plugin)» abajo
- **Multilingüe**: chino / inglés / español, siguiendo el idioma de la interfaz web de DSH
- Tema claro / oscuro siguiendo la GUI web de DSH

## Uso

1. Abra DSH Web (`dsh web`) y haga clic en el botón "Plataformas de mensajería" de la barra lateral
2. Elija una plataforma a la izquierda y complete las credenciales a la derecha
3. Haga clic en **Guardar**: las credenciales se persisten y se ejecuta automáticamente una prueba de conexión, actualizando el estado al instante
4. Haga clic en **Probar conexión**: prueba los valores actuales del formulario sin guardarlos
5. Guardar `botId + secret` del Bot de IA de WeCom establece el puente persistente de inmediato; eliminar la configuración lo desconecta

## Instalación

```sh
# Desde npm (plugin genérico, utilizable por cualquier usuario de DSH)
dsh plugin --profile web add dsh-message-gateway
```

Compatible con DSH 0.1.0-rc.6 hasta 0.4.x (incluido 0.4.0-rc.1); las fuentes de mensajes entrantes usan el formato de sesión v4 de DSH 0.3+.

Reinicie `dsh web`: el botón de icono "📮 Plataformas de mensajería" aparece en la fila "Espacios de trabajo" de la barra lateral, justo a la izquierda del icono de búsqueda. Abra la página, elija una plataforma, complete las credenciales y haga clic en **Guardar** — para el Bot de IA de WeCom, guardar `botId + secret` establece el puente persistente de inmediato y puede chatear con el bot en WeCom al momento (igual que en la web: sesiones por chat + compresión automática de contexto).

## Configuración

Todas las opciones tienen valores por defecto y el plugin funciona de inmediato; ajústelas vía `dsh plugin config` o el archivo de configuración del perfil:

| Opción | Tipo | Por defecto | Descripción |
| --- | --- | --- | --- |
| `botLocale` | `zh` \| `en` | `zh` | Idioma de las respuestas del bot |
| `maxChatAgents` | number | `40` | Máximo de sesiones de chat por bot; se elimina la más antigua al superarlo |
| `autoStartWecom` | boolean | `true` | Conectar automáticamente el Bot de IA de WeCom con las credenciales guardadas al iniciar |
| `groupReply` | boolean | `true` | Responder mensajes de grupo (false = solo chats individuales) |

## Límites oficiales de las plataformas (no son un fallo del plugin)

Todos los límites siguientes provienen de la **frontera de capacidad de la API oficial de cada plataforma** (verificable en su documentación). No son fallos de este plugin y **no se pueden evitar modificándolo**:

| Plataforma | Límite oficial | Notas |
| --- | --- | --- |
| Bot de WeCom | **Los mensajes de imagen solo funcionan en chat privado** | Documentación oficial: `image` solo en chat privado; en un **grupo, mencionar al bot con una imagen llega como `mixed`** (texto enriquecido + imagen). Este plugin admite ambos |
| Bot de WeCom | Las URL de medios valen **5 minutos**, `aeskey` es único por enlace | La documentación exige descargar de inmediato; si caduca, el usuario debe reenviarlo |
| Bot de WeCom | Límite de callback de archivo / vídeo **100MB** | Límite oficial |
| DingTalk | **Las menciones en grupo no reciben `audio` / `video` / `file`** | Documentación oficial: los grupos solo admiten `text` / `picture` / `richText`; voz, vídeo y archivos solo en **chat privado** |
| DingTalk | `downloadCode` caduca | Hay que canjearlo por una URL de descarga cuanto antes; si no, `invalidParameter.robotCode.downloadCode` |
| Feishu | **Los stickers (`sticker`) no se pueden descargar** | La documentación oficial no ofrece recursos de sticker; este plugin responde con un aviso visible |
| Feishu | Recursos de texto enriquecido / tarjetas y submensajes reenviados no se pueden descargar | Limitación oficial (devuelve `234043`) |
| Telegram | **Límite de descarga de 20MB** | Documentación oficial: los bots descargan hasta 20MB; más requiere un **Local Bot API Server** propio. Este plugin avisa de que no lo descargó |
| Discord | **Se requiere el intent privilegiado `MESSAGE_CONTENT`** | Documentación oficial: sin él, `content` / `embeds` / `attachments` están **siempre vacíos** y el plugin no ve los adjuntos. Solicítalo y espera aprobación en el portal de desarrolladores |
| Discord | Los embeds externos no se descargan | Por diseño este plugin **no descarga** enlaces externos proporcionados por el usuario (seguridad SSRF); solo pasa título y URL al Agente como texto |
| Bot de QQ | Los encabezados y la validez de la `url` de adjuntos **no están documentados** | Este plugin hace un GET HTTPS normal (la documentación no exige encabezados especiales ni indica caducidad) |
| WeChat iLink | **Sin documentación oficial pública** | Es una interfaz interna / semipública de Tencent; los nombres de campo y el descifrado provienen del **paquete npm oficial de Tencent**. Fiables, pero sin contrato documentado: la plataforma puede cambiar sin aviso |
| Todas | **El vídeo / la voz no se "ven" ni se "oyen"** | Los modelos no entienden audio o vídeo de forma nativa. Este plugin los entrega como **archivos** (nombre + ruta de solo lectura) para que el Agente los lea o transcriba con herramientas |
| Email | Los adjuntos con codificación `8bit` / `binary` se leen como literales de texto | La implementación IMAP obtiene las partes como literales de texto; `base64` / `quoted-printable` (la inmensa mayoría) se decodifican con exactitud, `8bit`/`binary` es un caso raro |

> Si lo que ves **no** aparece en esta tabla, probablemente sea un fallo del plugin — abre un [Issue](https://github.com/a792883583/dsh-message-gateway/issues).

## Documentación

- [Arquitectura y guía de extensión](docs/architecture.md) (cómo añadir un conector de plataforma)
- [Contrato del endpoint de recepción de webhooks](docs/webhooks.md)
- [Contrato de la pasarela HTTP de WeChat (Wechaty)](docs/wechaty-gateway.md)

## Arquitectura

- **Mitad host** (`lib/index.js`): rutas `/gateway/*` (list / save / delete / test / wechat-status) + `BridgeManager` (inyección de sesión de agente y sondeo del flujo de eventos) + `WecomBridge` (ciclo de vida de la conexión larga del SDK) + `gateway-store` (persistencia de credenciales)
- **Mitad cliente** (`lib/client.js`): montaje del botón de la barra lateral + gestor a pantalla completa (React, cargado vía el cierre de `__ModuleLoader__`)

## Desarrollo y pruebas

```sh
npm ci
npm run typecheck
npm test
```

Cuatro suites offline: `smoke-test.mjs` (pipeline de puentes / comandos / protocolos por plataforma), `ai-config-tools-test.mjs` (las herramientas de IA `message_gateway_*`, rutas normales y de error), `gateway-routes-test.mjs` (integración de rutas `/gateway` con un webServer falso: save / list / test / send / push / firmas webhook), y `helpers-test.mjs` (enmascarado de secretos, BODYSTRUCTURE y análisis de adjuntos, valores por defecto de config). 184 aserciones en total. Las pruebas usan un HOME temporal, nunca leen ni escriben tu `~/.dsh/gateway.json` real, y no acceden a la red. CI: `.github/workflows/test.yml`.


## Comentarios

¿Encontró un error o tiene una sugerencia? Abra un issue en [GitHub Issues](https://github.com/a792883583/dsh-message-gateway/issues) — sus comentarios nos ayudan a mejorar el plugin.

## Licencia

MIT
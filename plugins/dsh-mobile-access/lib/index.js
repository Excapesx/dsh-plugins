// dsh-mobile-access —— Host 半。
//
// 目标：让手机（同一局域网）访问只监听环回的 DSH Web GUI，并在界面左栏里可随时启停。
//
// 两件事：
//   1. 内嵌一个反向代理，监听 0.0.0.0:<proxyPort>，转发到 127.0.0.1:<DSH 真实端口>。
//      转发时把 Host / Origin 重写成环回 authority —— DSH 的 /api 信任围栏只认环回
//      或已 trusted 的 authority，重写后天然放行，无需改 DSH 任何配置、无需 --trusted-host。
//   2. 用本机凭据里的浏览器会话密钥现场签发一张 authority 绑定的 cookie 并注入每个
//      转发请求 —— 于是手机端完全不需要 token，打开即用。
//
// 控制面（注册在 DSH 自己的 webServer 上，供浏览器半调用）：
//   GET  /dsh-mobile-access/state   当前状态 + 手机该开的网址
//   POST /dsh-mobile-access/start   启动代理
//   POST /dsh-mobile-access/stop    停止代理
//
// 安全口径：代理端口一旦开启，任何能访问它的设备都获得对本机 DSH 的完全控制权
// （等于本机代码执行）。因此默认不自动启动，必须由用户在界面上显式点开，且面板上
// 常驻风险提示。插件被卸载/禁用时监听器随 effect 一并关闭。

import http from 'node:http'
import net from 'node:net'
import os from 'node:os'
import { createHash, createHmac } from 'node:crypto'

export const name = 'dsh-mobile-access'
export const inject = ['webServer', 'credentials']

/** 控制面路由前缀。 */
const BASE = '/dsh-mobile-access'
/** 代理默认监听端口。 */
const DEFAULT_PROXY_PORT = 3081
/** 凭据记录：DSH 浏览器会话签名密钥。 */
const AUTH_RECORD_KEY = 'client-connection/browser-session'
/** cookie 名前缀与版本，与 dsh-client-connection 保持一致。 */
const COOKIE_PREFIX = 'dsh-auth-'
const COOKIE_VERSION = 1
/** cookie 寿命：短于 DSH 默认的 30 天，留安全余量。 */
const COOKIE_LIFETIME_MS = 29 * 24 * 60 * 60 * 1000

const b64url = (buf) => Buffer.from(buf).toString('base64').replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/u, '')

/** 本机所有非内部 IPv4 地址，附带网卡名。 */
function localAddresses() {
  const found = []
  for (const [ifName, addrs] of Object.entries(os.networkInterfaces())) {
    for (const addr of addrs ?? []) {
      if (addr.family !== 'IPv4' || addr.internal) continue
      // 169.254.0.0/16 是链路本地占位地址（网卡没拿到 DHCP），手机连不上，必须滤掉。
      if (addr.address.startsWith('169.254.')) continue
      found.push({ ifName, address: addr.address })
    }
  }
  return found
}

export function apply(ctx) {
  const dshPort = ctx.webServer.port
  if (typeof dshPort !== 'number' || dshPort <= 0) {
    ctx.logger?.warn?.('dsh-mobile-access: webServer port unavailable; plugin inert')
    return
  }

  const authority = `127.0.0.1:${dshPort}`
  const origin = `http://${authority}`
  const cookieName = COOKIE_PREFIX + b64url(createHash('sha256').update(authority).digest())

  let proxyPort = DEFAULT_PROXY_PORT
  let server = null
  let lastError = null
  /** 缓存的签名密钥；凭据服务在 apply 时可能尚未就绪，故懒加载。 */
  let secretCache = null

  async function signingSecret() {
    if (secretCache !== null) return secretCache
    const record = await ctx.credentials.readRecord(AUTH_RECORD_KEY)
    const raw = record?.payload?.secret
    if (typeof raw !== 'string' || raw.length === 0) {
      throw new Error('未找到 client-connection/browser-session 凭据记录')
    }
    const secret = Buffer.from(raw.replaceAll('-', '+').replaceAll('_', '/'), 'base64')
    if (secret.byteLength !== 32) throw new Error(`签名密钥长度异常：${secret.byteLength}`)
    secretCache = secret
    return secret
  }

  function mintCookie(secret) {
    const issuedAt = Date.now()
    const payload = { version: COOKIE_VERSION, authority, issuedAt, expiresAt: issuedAt + COOKIE_LIFETIME_MS }
    const body = b64url(Buffer.from(JSON.stringify(payload), 'utf8'))
    const sig = b64url(createHmac('sha256', secret).update(body).digest())
    return `${cookieName}=v${COOKIE_VERSION}.${body}.${sig}`
  }

  function rewriteHeaders(headers, secret) {
    const out = { ...headers }
    out.host = authority
    if (out.origin !== undefined) out.origin = origin
    out.cookie = mintCookie(secret)
    return out
  }

  /** 启动代理监听；重复调用是幂等的。 */
  async function start(port) {
    if (server !== null) return state()
    const secret = await signingSecret()
    const target = Number.isInteger(port) && port > 0 ? port : proxyPort

    const created = http.createServer((req, res) => {
      const upstream = http.request(
        { host: '127.0.0.1', port: dshPort, method: req.method, path: req.url, headers: rewriteHeaders(req.headers, secret) },
        (pres) => {
          res.writeHead(pres.statusCode ?? 502, pres.headers)
          pres.pipe(res)
        },
      )
      upstream.on('error', (err) => {
        if (!res.headersSent) res.writeHead(502, { 'content-type': 'text/plain; charset=utf-8' })
        res.end(`proxy error: ${err?.message ?? err}\n`)
      })
      req.pipe(upstream)
    })

    // WebSocket / 任意 upgrade：重建请求行后裸管道双向透传（流式通道靠它）。
    created.on('upgrade', (req, socket, head) => {
      const upstream = net.connect(dshPort, '127.0.0.1', () => {
        let raw = `${req.method} ${req.url} HTTP/1.1\r\n`
        for (const [key, value] of Object.entries(rewriteHeaders(req.headers, secret))) {
          if (Array.isArray(value)) for (const item of value) raw += `${key}: ${item}\r\n`
          else if (value !== undefined) raw += `${key}: ${value}\r\n`
        }
        raw += '\r\n'
        upstream.write(raw)
        if (head?.length) upstream.write(head)
        upstream.pipe(socket)
        socket.pipe(upstream)
      })
      upstream.on('error', () => socket.destroy())
      socket.on('error', () => upstream.destroy())
    })

    await new Promise((resolve, reject) => {
      const onError = (err) => { created.off('listening', onListening); reject(err) }
      const onListening = () => { created.off('error', onError); resolve() }
      created.once('error', onError)
      created.once('listening', onListening)
      created.listen(target, '0.0.0.0')
    })

    server = created
    proxyPort = target
    lastError = null
    return state()
  }

  /** 停止代理监听；未启动时是空操作。 */
  function stop() {
    if (server === null) return state()
    const closing = server
    server = null
    try { closing.close() } catch { /* 已经关了 */ }
    return state()
  }

  function state() {
    const running = server !== null
    return {
      running,
      dshPort,
      proxyPort,
      urls: running ? localAddresses().map((entry) => ({ ...entry, url: `http://${entry.address}:${proxyPort}` })) : [],
      error: lastError,
    }
  }

  // 控制面：挂在本机 webServer 上，只有浏览器半（同源）会调它。
  const json = (res, status, value) => {
    const body = Buffer.from(JSON.stringify(value), 'utf8')
    res.statusCode = status
    res.setHeader('content-type', 'application/json; charset=utf-8')
    res.setHeader('cache-control', 'no-store')
    res.end(body)
  }

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: `${BASE}/state`,
    handler: (req, res) => {
      if (req.method !== 'GET') { res.statusCode = 405; res.setHeader('allow', 'GET'); res.end(); return }
      json(res, 200, state())
    },
  }), `dsh-mobile-access: GET ${BASE}/state`)

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: `${BASE}/start`,
    handler: async (req, res) => {
      if (req.method !== 'POST') { res.statusCode = 405; res.setHeader('allow', 'POST'); res.end(); return }
      try {
        json(res, 200, await start())
      } catch (error) {
        lastError = String(error?.message ?? error)
        json(res, 500, { ...state(), error: lastError })
      }
    },
  }), `dsh-mobile-access: POST ${BASE}/start`)

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: `${BASE}/stop`,
    handler: (req, res) => {
      if (req.method !== 'POST') { res.statusCode = 405; res.setHeader('allow', 'POST'); res.end(); return }
      json(res, 200, stop())
    },
  }), `dsh-mobile-access: POST ${BASE}/stop`)

  // 插件卸载 / DSH 退出时回收监听器。
  ctx.effect(() => () => { stop() }, 'dsh-mobile-access: close proxy on dispose')

  ctx.logger?.info?.(`dsh-mobile-access: ready (DSH on ${authority}; proxy stopped until started)`)
}

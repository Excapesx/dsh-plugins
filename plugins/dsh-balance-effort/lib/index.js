// DeepSeek 账户余额：Host 半。
//
// 在组合的 webServer 上挂一条只读路由 `GET /dsh-balance/balance`，返回给浏览器半一个
// 纯 JSON 快照。动态插件版当初要起一个 node 子进程去发 HTTPS（因为动态沙箱把 fetch
// 关掉了），真实宿主插件没有这层限制，所以这里直接用 Node 全局 fetch。
//
// 安全口径：只接受 GET、永不回显请求内容、响应 no-store；返回的是余额数字，
// 不含 API Key，也不接受任何入参（无法被当成 SSRF 跳板）。

export const name = 'dsh-balance-effort'
export const inject = ['webServer']

/** 浏览器半读取的路由。 */
const ROUTE = '/dsh-balance/balance'
/** 官方余额接口。 */
const BALANCE_URL = 'https://api.deepseek.com/user/balance'
/** 同一秒内的重复点击合并成一次请求。 */
const CACHE_MS = 5000
/** 单次请求的硬超时。 */
const TIMEOUT_MS = 20000

function finite(value) {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : null
}

function clockLabel(date) {
  const pad = (value) => (value < 10 ? '0' + value : String(value))
  return `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
}

function failure(message) {
  return { phase: 'error', message: String(message) }
}

export function apply(ctx) {
  let cache = null
  let inflight = null

  async function readCredential() {
    const credentials = ctx.get('credentials')
    if (credentials === undefined) return failure('the credential service is unavailable')
    let resolved
    try {
      resolved = await credentials.resolve('DEEPSEEK_API_KEY')
    } catch (error) {
      return failure(`credential lookup failed: ${error?.message ?? error}`)
    }
    if (resolved === undefined || typeof resolved.value !== 'string' || resolved.value.length === 0) {
      return { phase: 'no-key' }
    }
    return {
      phase: 'ready',
      value: resolved.value,
      source: typeof resolved.source === 'string' ? resolved.source : null,
    }
  }

  async function fetchBalance(credential) {
    let response
    try {
      response = await fetch(BALANCE_URL, {
        method: 'GET',
        headers: { authorization: `Bearer ${credential.value}`, accept: 'application/json' },
        signal: AbortSignal.timeout(TIMEOUT_MS),
      })
    } catch (error) {
      return failure(`balance request failed: ${error?.message ?? error}`)
    }

    let text = ''
    try {
      text = await response.text()
    } catch (error) {
      return failure(`balance response unreadable: ${error?.message ?? error}`)
    }

    if (response.status !== 200) {
      const detail = text.trim().length > 0 ? text.trim().slice(0, 160) : `HTTP ${response.status}`
      return failure(`DeepSeek 余额接口返回 HTTP ${response.status}：${detail}`)
    }

    let parsed
    try {
      parsed = JSON.parse(text)
    } catch {
      return failure('the balance response was not JSON')
    }

    const infos = Array.isArray(parsed.balance_infos) ? parsed.balance_infos : []
    if (infos.length === 0) return failure('the balance response carried no balance entries')

    let primary = infos[0]
    for (const entry of infos) {
      if (entry !== null && typeof entry === 'object' && String(entry.currency).toUpperCase() === 'CNY') {
        primary = entry
        break
      }
    }

    const now = new Date()
    return {
      phase: 'ok',
      isAvailable: parsed.is_available === true,
      currency: typeof primary.currency === 'string' ? primary.currency : '',
      total: finite(primary.total_balance),
      granted: finite(primary.granted_balance),
      toppedUp: finite(primary.topped_up_balance),
      fetchedAt: now.getTime(),
      updatedLabel: clockLabel(now),
      source: credential.source,
    }
  }

  /** 取一份快照：命中缓存直接返回，否则合并并发请求；force 绕过缓存（点击刷新）。 */
  async function snapshot(force) {
    if (force !== true && cache !== null && Date.now() - cache.at < CACHE_MS) return cache.value
    if (inflight !== null) return inflight
    inflight = (async () => {
      try {
        const credential = await readCredential()
        const value = credential.phase === 'ready' ? await fetchBalance(credential) : credential
        cache = { at: Date.now(), value }
        return value
      } finally {
        inflight = null
      }
    })()
    return inflight
  }

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: ROUTE,
    handler: async (req, res) => {
      if (req.method !== 'GET') {
        res.statusCode = 405
        res.setHeader('allow', 'GET')
        res.end()
        return
      }
      let value
      try {
        const force = new URL(String(req.url ?? ROUTE), 'http://localhost').searchParams.get('force') === '1'
        value = await snapshot(force)
      } catch (error) {
        value = failure(error?.message ?? error)
      }
      const body = Buffer.from(JSON.stringify(value), 'utf8')
      res.statusCode = 200
      res.setHeader('content-type', 'application/json; charset=utf-8')
      res.setHeader('cache-control', 'no-store')
      res.end(body)
    },
  }), `dsh-balance-effort: GET ${ROUTE}`)

  ctx.logger?.info?.(`dsh-balance-effort: serving ${ROUTE}`)
}

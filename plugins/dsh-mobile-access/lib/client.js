// dsh-mobile-access —— 浏览器半。
//
// 在左栏底部（Settings 旁边）挂一个「手机访问」按钮；点开一个浮动面板，
// 可以在界面上直接启停反向代理，并显示手机该打开的网址（可复制）。
//
// 这个文件是被 @deepseek-ai/dsh-client-modules 直接编进页面模块图的 bundle：
// 执行时只做一次 `window.__ModuleLoader__.load({ id, factory })` 注册，真正的模块体
// （含 CSS 注入）都在 factory 里，首次被 import 时才物化。id 必须等于包名。
//
// 无 JSX 转换，一律用 React.createElement。
window.__ModuleLoader__.load({
	id: 'dsh-mobile-access',
	factory: (require) => {
		var module = { exports: {} }
		var exports = module.exports
		const React = require('react')

		const BASE = '/dsh-mobile-access'

		const CSS = [
			'.dma-btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;height:32px;min-width:32px;padding:0 8px;border:none;border-radius:8px;background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:13px;line-height:1;cursor:pointer;white-space:nowrap;transition:background-color .15s ease,color .15s ease}',
			'.dma-btn:hover{background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary)}',
			'.dma-btn:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:1px}',
			'.dma-btn[data-on="1"]{color:var(--dsw-alias-state-success-primary)}',
			'.dma-dot{flex:none;width:6px;height:6px;border-radius:50%;background:var(--dsw-alias-label-secondary);opacity:.55}',
			'.dma-btn[data-on="1"] .dma-dot{background:var(--dsw-alias-state-success-primary);opacity:1;box-shadow:0 0 0 3px rgba(34,197,94,.18)}',
			'.dma-panel{position:fixed;z-index:90;left:12px;bottom:64px;width:312px;box-sizing:border-box;padding:14px 16px 15px;border:1px solid var(--dsw-alias-border-l1);border-radius:16px;background:var(--dsw-alias-bg-overlay);box-shadow:0 14px 36px rgba(0,0,0,.30);color:var(--dsw-alias-label-primary)}',
			'.dma-title{display:flex;align-items:center;gap:8px;font-size:14px;font-weight:600;line-height:20px}',
			'.dma-state{margin-left:auto;font-size:11px;font-weight:500;padding:1px 7px;border-radius:999px;border:1px solid var(--dsw-alias-border-l2);color:var(--dsw-alias-label-secondary)}',
			'.dma-state[data-on="1"]{border-color:transparent;background:rgba(34,197,94,.14);color:var(--dsw-alias-state-success-primary)}',
			'.dma-hint{margin-top:8px;font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary)}',
			'.dma-warn{margin-top:10px;padding:8px 10px;border-radius:10px;background:rgba(245,158,11,.10);border:1px solid rgba(245,158,11,.35);font-size:11px;line-height:16px;color:var(--dsw-alias-state-warn-label)}',
			'.dma-err{margin-top:10px;padding:8px 10px;border-radius:10px;background:rgba(239,68,68,.10);border:1px solid rgba(239,68,68,.35);font-size:11px;line-height:16px;color:var(--dsw-alias-state-error-primary);word-break:break-all}',
			'.dma-urls{margin-top:10px;display:flex;flex-direction:column;gap:6px}',
			'.dma-url{display:flex;align-items:center;gap:8px;padding:7px 9px;border:1px solid var(--dsw-alias-border-l1);border-radius:10px;background:var(--dsw-alias-bg-layer-2)}',
			'.dma-url code{flex:1;min-width:0;font-size:12px;line-height:16px;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;color:var(--dsw-alias-label-primary);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
			'.dma-if{flex:none;font-size:10px;line-height:14px;color:var(--dsw-alias-label-secondary);max-width:78px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
			'.dma-copy{flex:none;height:24px;padding:0 8px;border:none;border-radius:7px;background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:11px;cursor:pointer}',
			'.dma-copy:hover{background:var(--dsw-alias-bg-layer-3);color:var(--dsw-alias-label-primary)}',
			'.dma-actions{display:flex;gap:8px;margin-top:12px}',
			'.dma-go{flex:1;height:34px;border:none;border-radius:10px;font:inherit;font-size:13px;font-weight:500;cursor:pointer;background:var(--dsw-alias-button-primary-fill);color:var(--dsw-alias-label-primary-foreground)}',
			'.dma-go:disabled{opacity:.55;cursor:default}',
			'.dma-go[data-kind="stop"]{background:var(--dsw-alias-bg-layer-3);color:var(--dsw-alias-label-primary)}',
			'.dma-foot{margin-top:10px;font-size:11px;line-height:15px;color:var(--dsw-alias-label-secondary);text-align:center}',
		].join('')

		/** 读一次 Host 状态。 */
		async function readState() {
			const res = await fetch(BASE + '/state', { headers: { accept: 'application/json' }, cache: 'no-store' })
			if (!res.ok) throw new Error('HTTP ' + res.status)
			return res.json()
		}

		/** 启停代理。 */
		async function act(kind) {
			const res = await fetch(BASE + '/' + kind, { method: 'POST', headers: { accept: 'application/json' }, cache: 'no-store' })
			const value = await res.json().catch(() => null)
			if (!res.ok) throw new Error((value && value.error) || 'HTTP ' + res.status)
			return value
		}

		function PhoneIcon() {
			return React.createElement('svg', {
				width: 16, height: 16, viewBox: '0 0 24 24', fill: 'none',
				stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round',
			}, [
				React.createElement('rect', { key: 'r', x: 6, y: 2, width: 12, height: 20, rx: 2.5 }),
				React.createElement('line', { key: 'l', x1: 10.5, y1: 18.5, x2: 13.5, y2: 18.5 }),
			])
		}

		function MobileAccessPanel(props) {
			const [state, setState] = React.useState(null)
			const [busy, setBusy] = React.useState(false)
			const [error, setError] = React.useState(null)
			const [copied, setCopied] = React.useState(null)

			React.useEffect(() => {
				let alive = true
				const pull = () => {
					readState().then((value) => { if (alive) { setState(value); setError(null) } })
						.catch((err) => { if (alive) setError(String((err && err.message) || err)) })
				}
				pull()
				const timer = setInterval(pull, 3000)
				return () => { alive = false; clearInterval(timer) }
			}, [])

			const running = state !== null && state.running === true

			const flip = (kind) => {
				setBusy(true)
				act(kind)
					.then((value) => { setState(value); setError(null) })
					.catch((err) => setError(String((err && err.message) || err)))
					.finally(() => setBusy(false))
			}

			const copy = (url) => {
				const done = () => { setCopied(url); setTimeout(() => setCopied(null), 1200) }
				if (navigator.clipboard && navigator.clipboard.writeText) {
					navigator.clipboard.writeText(url).then(done).catch(() => {})
				}
			}

			const children = [
				React.createElement('div', { className: 'dma-title', key: 'title' }, [
					React.createElement('span', { key: 'i', style: { display: 'inline-flex', color: 'var(--dsw-alias-label-secondary)' } }, React.createElement(PhoneIcon, { key: 'p' })),
					React.createElement('span', { key: 't' }, '手机访问'),
					React.createElement('span', {
						key: 's', className: 'dma-state', 'data-on': running ? '1' : '0',
					}, running ? '已开启' : '已关闭'),
				]),
			]

			if (error !== null) {
				children.push(React.createElement('div', { className: 'dma-err', key: 'err' }, error))
			}

			if (running && state.urls && state.urls.length > 0) {
				children.push(React.createElement('div', { className: 'dma-urls', key: 'urls' },
					state.urls.map((entry) => React.createElement('div', { className: 'dma-url', key: entry.url }, [
						React.createElement('code', { key: 'c' }, entry.url),
						React.createElement('span', { className: 'dma-if', key: 'n', title: entry.ifName }, entry.ifName),
						React.createElement('button', {
							key: 'b', className: 'dma-copy', type: 'button',
							onClick: () => copy(entry.url),
						}, copied === entry.url ? '已复制' : '复制'),
					]))))
				children.push(React.createElement('div', { className: 'dma-hint', key: 'h' },
					'手机连上同一网络后，浏览器打开上面任意一条。不用输 token，打开直接进。'))
			} else if (running) {
				children.push(React.createElement('div', { className: 'dma-hint', key: 'h' }, '代理在运行，但未发现局域网地址。'))
			} else {
				children.push(React.createElement('div', { className: 'dma-hint', key: 'h' },
					'开启后，手机可在同一局域网内打开 DSH 界面。'))
			}

			children.push(React.createElement('div', { className: 'dma-warn', key: 'warn' },
				'⚠️ 开启期间，任何能访问该端口的设备都可完全控制本机（含执行命令），且无需登录。请在可信网络下使用，用完随手关闭。'))

			children.push(React.createElement('div', { className: 'dma-actions', key: 'act' },
				React.createElement('button', {
					className: 'dma-go', type: 'button', disabled: busy,
					'data-kind': running ? 'stop' : 'start',
					onClick: () => flip(running ? 'stop' : 'start'),
				}, busy ? '处理中…' : (running ? '关闭手机访问' : '开启手机访问'))))

			if (state !== null && typeof state.proxyPort === 'number') {
				children.push(React.createElement('div', { className: 'dma-foot', key: 'foot' },
					'代理端口 ' + state.proxyPort + ' → DSH ' + state.dshPort + ' · 关掉 DSH 或禁用本插件会自动停止'))
			}

			return React.createElement('div', { className: 'dma-panel', role: 'dialog', 'aria-label': '手机访问' }, children)
		}

		function MobileAccessButton() {
			const [open, setOpen] = React.useState(false)
			const [running, setRunning] = React.useState(false)

			React.useEffect(() => {
				let alive = true
				const pull = () => {
					readState().then((value) => { if (alive) setRunning(value.running === true) }).catch(() => {})
				}
				pull()
				const timer = setInterval(pull, 5000)
				return () => { alive = false; clearInterval(timer) }
			}, [])

			React.useEffect(() => {
				if (!open) return undefined
				const onKey = (event) => { if (event.key === 'Escape') setOpen(false) }
				const onClick = (event) => {
					if (event.target instanceof Element && event.target.closest('.dma-panel,.dma-btn') === null) setOpen(false)
				}
				document.addEventListener('keydown', onKey)
				document.addEventListener('mousedown', onClick)
				return () => {
					document.removeEventListener('keydown', onKey)
					document.removeEventListener('mousedown', onClick)
				}
			}, [open])

			return React.createElement('div', { style: { display: 'inline-flex' } }, [
				React.createElement('button', {
					key: 'b', className: 'dma-btn', type: 'button',
					'data-on': running ? '1' : '0',
					title: running ? '手机访问：已开启' : '手机访问：已关闭',
					'aria-label': '手机访问',
					'aria-expanded': open ? 'true' : 'false',
					onClick: () => setOpen((value) => !value),
				}, [
					React.createElement('span', { className: 'dma-dot', key: 'd' }),
					React.createElement(PhoneIcon, { key: 'i' }),
				]),
				open ? React.createElement(MobileAccessPanel, { key: 'p' }) : null,
			])
		}

		const inject = ['slots']

		function apply(ctx) {
			ctx.effect(() => {
				const tag = document.createElement('style')
				tag.dataset.dma = 'dsh-mobile-access'
				tag.textContent = CSS
				document.head.append(tag)
				return () => { tag.remove() }
			}, 'dsh-mobile-access: styles')

			ctx.slots.inject('sidebar.footer.action', () => ctx.slots.register({
				name: 'sidebar.footer.action',
				id: 'dsh-mobile-access',
				order: 20,
				label: '手机访问',
			}, MobileAccessButton))
		}

		exports.apply = apply
		exports.inject = inject
		return module.exports
	},
})

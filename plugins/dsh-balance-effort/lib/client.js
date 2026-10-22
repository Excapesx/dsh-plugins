// 浏览器半：两个常驻控件。
//
//   1. 账户余额徽标 —— 会话标题栏右侧 utilities 行（读 Host 的 /dsh-balance/balance）
//   2. 推理等级滑块 —— 输入框右侧，紫渐变胶囊轨道 + 可拖拽圆钮（写 modelDirectories）
//
// 这个文件是被 @deepseek-ai/dsh-client-modules 直接编进页面模块图的 bundle：
// 执行时只做一次 `window.__ModuleLoader__.load({ id, factory })` 注册，真正的模块体
// （含 CSS 注入）都在 factory 里，首次被 import 时才物化。id 必须等于包名。
window.__ModuleLoader__.load({
	id: 'dsh-balance-effort',
	factory: (require) => {
		var module = { exports: {} }
		var exports = module.exports
		const React = require('react')

		const CSS = [
			// ---- 余额徽标 ----
			'.dbe-bal{display:inline-flex;align-items:center;gap:5px;height:24px;max-width:100%;padding:0 7px;border:none;border-radius:6px;background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:12px;line-height:1;font-variant-numeric:tabular-nums;cursor:pointer;white-space:nowrap;overflow:hidden;transition:background-color .15s ease,color .15s ease}',
			'.dbe-bal:hover{background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary)}',
			'.dbe-bal:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:1px}',
			'.dbe-dot{flex:none;width:6px;height:6px;border-radius:50%;background:var(--dsw-alias-label-secondary);opacity:.55}',
			'.dbe-bal[data-state="ok"] .dbe-dot{background:var(--dsw-alias-state-success-primary);opacity:1}',
			'.dbe-bal[data-state="low"] .dbe-dot{background:var(--dsw-alias-state-warn-primary);opacity:1}',
			'.dbe-bal[data-state="error"] .dbe-dot{background:var(--dsw-alias-state-error-primary);opacity:1}',
			'.dbe-bal[data-state="loading"] .dbe-dot{animation:dbe-pulse 1.2s ease-in-out infinite}',
			'.dbe-amount{color:var(--dsw-alias-label-primary);font-weight:500}',
			'.dbe-muted{color:var(--dsw-alias-label-secondary)}',
			'@keyframes dbe-pulse{0%,100%{opacity:.25}50%{opacity:1}}',
			// ---- 推理等级滑块 ----
			'.dbe-eff{--dbe-v1:#6d5cf6;--dbe-v2:#8b5cf6;--dbe-v3:#c4b5fd;display:inline-flex}',
			'.dbe-chip{display:inline-flex;align-items:center;gap:5px;height:26px;padding:0 9px;border:1px solid var(--dsw-alias-border-l1);border-radius:8px;background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:12px;line-height:1;cursor:pointer;white-space:nowrap;transition:background-color .15s ease,color .15s ease,border-color .15s ease}',
			'.dbe-chip:hover,.dbe-chip[data-open="1"]{background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary)}',
			'.dbe-chip:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:1px}',
			'.dbe-bolt{display:inline-flex;flex:none;color:var(--dbe-v2)}',
			'.dbe-level{font-weight:500;color:var(--dsw-alias-label-primary);font-variant-numeric:tabular-nums}',
			'.dbe-caret{font-size:10px;line-height:1;opacity:.7}',
			'.dbe-panel{position:fixed;z-index:80;width:268px;box-sizing:border-box;padding:14px 16px 15px;border:1px solid var(--dsw-alias-border-l1);border-radius:16px;background:var(--dsw-alias-bg-overlay);box-shadow:0 14px 36px rgba(0,0,0,.30);color:var(--dsw-alias-label-primary)}',
			'.dbe-head{display:flex;align-items:center;gap:8px}',
			'.dbe-head .dbe-bolt{margin-right:auto}',
			'.dbe-name{color:var(--dbe-v3);font-size:15px;font-weight:600;line-height:20px;white-space:nowrap}',
			'.dbe-reset{margin-left:auto;display:inline-flex;align-items:center;justify-content:center;width:24px;height:24px;border:none;border-radius:7px;background:transparent;color:var(--dsw-alias-label-secondary);cursor:pointer}',
			'.dbe-reset:hover{background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary)}',
			'.dbe-model{margin-top:5px;text-align:center;font-size:12px;line-height:16px;color:var(--dsw-alias-label-secondary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
			'.dbe-track{position:relative;margin-top:15px;height:22px;border-radius:999px;background:var(--dsw-alias-bg-layer-2);cursor:pointer;touch-action:none}',
			'.dbe-track:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:2px}',
			'.dbe-fill{position:absolute;top:0;left:0;bottom:0;border-radius:999px;background:linear-gradient(90deg,var(--dbe-v1) 0%,var(--dbe-v2) 52%,var(--dbe-v3) 100%);transition:width .12s ease}',
			'.dbe-track[data-drag="1"] .dbe-fill{transition:none}',
			'.dbe-spark{position:absolute;border-radius:50%;background:rgba(255,255,255,.8);pointer-events:none}',
			'.dbe-knob{position:absolute;top:50%;width:32px;height:32px;margin-left:-16px;border-radius:50%;background:#fff;box-shadow:0 2px 6px rgba(0,0,0,.32);transform:translateY(-50%);pointer-events:none;transition:left .12s ease}',
			'.dbe-track[data-drag="1"] .dbe-knob{transition:none}',
			'.dbe-foot{margin-top:10px;min-height:15px;font-size:11px;line-height:15px;color:var(--dsw-alias-label-secondary);text-align:center}',
			'.dbe-foot[data-error="1"]{color:var(--dsw-alias-state-error-primary)}',
		].join('')

		const BALANCE_URL = '/dsh-balance/balance'
		const REFRESH_MS = 60000
		const RETRY_MS = 5000
		const LOW_BALANCE = 10
		const PANEL_W = 268
		const KNOB = 32

		function symbolFor(currency) {
			if (currency === 'USD') return '$'
			if (currency === 'CNY') return '¥'
			return ''
		}

		function amountText(value, currency) {
			if (typeof value !== 'number' || !Number.isFinite(value)) return '—'
			return symbolFor(currency) + value.toFixed(2)
		}

		function balanceTone(snapshot) {
			if (snapshot.phase === 'ok') {
				if (snapshot.isAvailable === false) return 'error'
				if (typeof snapshot.total === 'number' && snapshot.total < LOW_BALANCE) return 'low'
				return 'ok'
			}
			if (snapshot.phase === 'loading' || snapshot.phase === undefined) return 'loading'
			return 'error'
		}

		function balanceTitle(snapshot) {
			if (snapshot.phase === 'ok') {
				const lines = ['DeepSeek 账户余额']
				lines.push('总余额 ' + amountText(snapshot.total, snapshot.currency))
				lines.push('赠金 ' + amountText(snapshot.granted, snapshot.currency) + ' · 充值 ' + amountText(snapshot.toppedUp, snapshot.currency))
				if (snapshot.isAvailable === false) lines.push('余额不足，API 调用可能失败')
				if (snapshot.updatedLabel) lines.push('更新于 ' + snapshot.updatedLabel + '（每分钟自动刷新）')
				lines.push('点击立即刷新')
				return lines.join('\n')
			}
			if (snapshot.phase === 'no-key') {
				return 'DeepSeek 账户余额\n未找到 DEEPSEEK_API_KEY\n在「设置 → 模型」中填入 API Key 后即可显示余额\n点击重试'
			}
			if (snapshot.phase === 'loading') return 'DeepSeek 账户余额\n正在获取…'
			return 'DeepSeek 账户余额\n获取失败：' + (snapshot.message || '未知错误') + '\n点击重试'
		}

		function svgBolt(size) {
			return React.createElement('svg', { viewBox: '0 0 16 20', width: size, height: size * 1.1, 'aria-hidden': true },
				React.createElement('path', { d: 'M9.6 0.6 L1.4 11.4 H6.3 L5.4 19.4 L14.6 8.2 H9.1 Z', fill: 'currentColor' }))
		}

		function svgReset() {
			return React.createElement('svg', { viewBox: '0 0 16 16', width: 14, height: 14, 'aria-hidden': true },
				React.createElement('path', { d: 'M13.4 8a5.4 5.4 0 1 1-1.7-3.9', fill: 'none', stroke: 'currentColor', strokeWidth: 1.4, strokeLinecap: 'round' }),
				React.createElement('path', { d: 'M13.6 1.4v3.3h-3.3', fill: 'none', stroke: 'currentColor', strokeWidth: 1.4, strokeLinecap: 'round', strokeLinejoin: 'round' }))
		}

		// 任何一种"拿不出档位"的情形都渲染这颗 muted 胶囊并写明断点，而不是 return null：
		// 注册成功却完全看不见属于哑失败，排查成本最高。
		function blockedChip(reason, detail) {
			return React.createElement('div', { className: 'dbe-eff' },
				React.createElement('button', {
					type: 'button',
					className: 'dbe-chip',
					disabled: true,
					title: detail,
				}, [svgBolt(12), React.createElement('span', { key: 'l', className: 'dbe-level' }, reason)]))
		}

		function modelOf(state, selection) {
			if (state === null || state === undefined || selection === null || selection === undefined) return null
			const groups = Array.isArray(state.groups) ? state.groups : []
			for (const group of groups) {
				if (group === null || typeof group !== 'object' || group.id !== selection.provider) continue
				const models = Array.isArray(group.models) ? group.models : []
				for (const item of models) {
					if (item !== null && typeof item === 'object' && item.id === selection.model) return item
				}
			}
			return null
		}

		// 目录里的显示名才是各处界面都在用的名字；原始 id 只在该路由未被目录收录时兜底。
		function modelLabelOf(model, selection) {
			if (model !== null && typeof model.name === 'string' && model.name.length > 0) return model.name
			if (selection !== null && selection !== undefined && typeof selection.model === 'string') return selection.model
			return ''
		}

		function effortsOf(model) {
			if (model === null || typeof model !== 'object') return []
			const reasoning = model.reasoning
			if (reasoning === null || typeof reasoning !== 'object') return []
			const list = Array.isArray(reasoning.efforts) ? reasoning.efforts : []
			return list.filter((item) => item !== null && typeof item === 'object' && typeof item.id === 'string')
		}

		function defaultEffortOf(model) {
			if (model === null || typeof model !== 'object') return undefined
			const reasoning = model.reasoning
			if (reasoning === null || typeof reasoning !== 'object') return undefined
			return typeof reasoning.defaultEffort === 'string' ? reasoning.defaultEffort : undefined
		}

		// 注意：组件定义在 factory 作用域里，那里没有 ctx（只有 require / module / exports）。
		// 所以组件内部一律用浏览器计时器，effect 清理里自行清掉；需要 ctx 的能力必须由 apply 传进来。
		/** 会话标题栏右侧的余额徽标。 */
		function BalanceBadge() {
			const [snapshot, setSnapshot] = React.useState({ phase: 'loading' })
			const [nonce, setNonce] = React.useState(0)

			React.useEffect(() => {
				let alive = true
				const disposers = []
				const load = (force) => {
					const url = force === true ? `${BALANCE_URL}?force=1` : BALANCE_URL
					fetch(url, { headers: { accept: 'application/json' }, cache: 'no-store' })
						.then((response) => response.json())
						.then((result) => {
							if (!alive) return
							if (result !== null && typeof result === 'object') setSnapshot(result)
							else setSnapshot({ phase: 'error', message: '宿主未返回余额数据' })
						})
						.catch((error) => {
							if (!alive) return
							setSnapshot({ phase: 'error', message: String((error && error.message) || error) })
							const retry = window.setTimeout(() => { if (alive) load(true) }, RETRY_MS)
							disposers.push(() => window.clearTimeout(retry))
						})
				}
				load(nonce > 0)
				const tick = window.setInterval(() => load(true), REFRESH_MS)
				disposers.push(() => window.clearInterval(tick))
				return () => {
					alive = false
					for (const dispose of disposers) {
						try { dispose() } catch { /* 已释放 */ }
					}
				}
			}, [nonce])

			const state = balanceTone(snapshot)
			const face = snapshot.phase === 'ok'
				? amountText(snapshot.total, snapshot.currency)
				: snapshot.phase === 'no-key' ? '未配置' : snapshot.phase === 'error' ? '—' : '…'
			const label = balanceTitle(snapshot)

			return React.createElement('button', {
				type: 'button',
				className: 'dbe-bal',
				'data-state': state,
				title: label,
				'aria-label': label,
				onClick: () => setNonce((value) => value + 1),
			}, [
				React.createElement('span', { className: 'dbe-dot', key: 'dot' }),
				React.createElement('span', {
					className: snapshot.phase === 'ok' ? 'dbe-amount' : 'dbe-muted',
					key: 'face',
				}, face),
			])
		}

		/** 输入框右侧的推理等级滑块；scope 是注入了 modelDirectories 的 cordis 子上下文。 */
		function makeEffortControl(scope) {
			function directoryFor(sessionId) {
				const directories = scope.modelDirectories
				if (directories === undefined || sessionId === undefined || sessionId === null) return null
				try {
					return directories.directoryFor(sessionId)
				} catch {
					return null
				}
			}

			return function EffortSlider(props) {
				const sessionId = props === undefined || props === null ? undefined : props.sessionId
				const directories = scope.modelDirectories
				const directory = directoryFor(sessionId)
				const [state, setState] = React.useState(null)
				const [open, setOpen] = React.useState(false)
				const [anchor, setAnchor] = React.useState(null)
				const [dragIndex, setDragIndex] = React.useState(null)
				const [dragging, setDragging] = React.useState(false)
				const [busy, setBusy] = React.useState(false)
				const [error, setError] = React.useState(null)
				const rootRef = React.useRef(null)
				const chipRef = React.useRef(null)
				const trackRef = React.useRef(null)
				const draggingRef = React.useRef(false)

				React.useEffect(() => {
					if (directory === null) return undefined
					let alive = true
					const push = () => { if (alive) setState(directory.store.getSnapshot()) }
					push()
					const off = directory.store.subscribe(push)
					const loading = directory.load()
					if (loading !== undefined && loading !== null && typeof loading.catch === 'function') loading.catch(() => {})
					return () => {
						alive = false
						if (typeof off === 'function') off()
					}
				}, [directory])

				// 浮层用 fixed 定位锚在按钮上方；滚动或改窗口尺寸会让锚点失效，直接关掉。
				React.useEffect(() => {
					if (!open) return undefined
					const place = () => {
						const node = chipRef.current
						if (node === null || node === undefined) return
						const rect = node.getBoundingClientRect()
						const width = window.innerWidth
						const left = Math.max(8, Math.min(rect.right - PANEL_W, width - PANEL_W - 8))
						setAnchor({ left, top: rect.top - 10 })
					}
					place()
					const onDocDown = (event) => {
						const node = rootRef.current
						if (node !== null && node !== undefined && node.contains(event.target)) return
						setOpen(false)
					}
					const onKey = (event) => { if (event.key === 'Escape') setOpen(false) }
					const onScroll = () => setOpen(false)
					document.addEventListener('pointerdown', onDocDown, true)
					document.addEventListener('keydown', onKey, true)
					window.addEventListener('scroll', onScroll, true)
					window.addEventListener('resize', onScroll)
					return () => {
						document.removeEventListener('pointerdown', onDocDown, true)
						document.removeEventListener('keydown', onKey, true)
						window.removeEventListener('scroll', onScroll, true)
						window.removeEventListener('resize', onScroll)
					}
				}, [open])

				const selection = state === null || state === undefined ? null : state.current
				const model = modelOf(state, selection)
				const label = modelLabelOf(model, selection)
				const efforts = effortsOf(model)
				const fallbackEffort = defaultEffortOf(model)
				const activeEffort = selection !== null && typeof selection.reasoningEffort === 'string' ? selection.reasoningEffort : fallbackEffort
				let activeIndex = -1
				for (let index = 0; index < efforts.length; index++) {
					if (efforts[index].id === activeEffort) { activeIndex = index; break }
				}
				const shownIndex = dragIndex === null ? activeIndex : dragIndex
				const shown = shownIndex >= 0 && shownIndex < efforts.length ? efforts[shownIndex] : null
				const lastIndex = Math.max(0, efforts.length - 1)
				const ratio = lastIndex === 0 ? 1 : Math.max(0, shownIndex) / lastIndex
				// 圆钮圆心从 KNOB/2 走到 width-KNOB/2，纯百分比表达不了，填充共用同一表达式。
				const edge = `calc(${Math.round(ratio * 1000) / 1000} * (100% - ${KNOB}px) + ${KNOB / 2}px)`

				const select = (next) => {
					setBusy(true)
					setError(null)
					Promise.resolve(directory.select(next)).then(() => {
						setBusy(false)
					}, (failure) => {
						setBusy(false)
						setError(String((failure && failure.message) || failure))
					})
				}

				const commit = (targetIndex) => {
					if (directory === null || selection === null || selection === undefined) return
					if (targetIndex < 0 || targetIndex >= efforts.length) return
					const target = efforts[targetIndex]
					if (target.id === activeEffort) { setError(null); return }
					select({ provider: selection.provider, model: selection.model, reasoningEffort: target.id })
				}

				const resetEffort = () => {
					if (directory === null || selection === null || selection === undefined) return
					const next = { provider: selection.provider, model: selection.model }
					if (fallbackEffort !== undefined) next.reasoningEffort = fallbackEffort
					select(next)
				}

				const indexAt = (clientX) => {
					const node = trackRef.current
					if (node === null || node === undefined) return Math.max(0, activeIndex)
					const rect = node.getBoundingClientRect()
					const usable = Math.max(1, rect.width - KNOB)
					const raw = (clientX - rect.left - KNOB / 2) / usable
					const clamped = raw < 0 ? 0 : raw > 1 ? 1 : raw
					return Math.round(clamped * lastIndex)
				}

				const onDown = (event) => {
					if (efforts.length === 0) return
					event.preventDefault()
					draggingRef.current = true
					setDragging(true)
					setDragIndex(indexAt(event.clientX))
					try { event.currentTarget.setPointerCapture(event.pointerId) } catch { /* 捕获只是优化 */ }
				}
				const onMove = (event) => {
					if (!draggingRef.current) return
					setDragIndex(indexAt(event.clientX))
				}
				const onUp = (event) => {
					if (!draggingRef.current) return
					draggingRef.current = false
					setDragging(false)
					const target = indexAt(event.clientX)
					setDragIndex(null)
					try { event.currentTarget.releasePointerCapture(event.pointerId) } catch { /* 已释放 */ }
					commit(target)
				}
				const onTrackKey = (event) => {
					const step = event.key === 'ArrowRight' || event.key === 'ArrowUp' ? 1 : event.key === 'ArrowLeft' || event.key === 'ArrowDown' ? -1 : 0
					if (step === 0) return
					event.preventDefault()
					const from = activeIndex < 0 ? 0 : activeIndex
					commit(Math.max(0, Math.min(lastIndex, from + step)))
				}

				if (efforts.length === 0) {
					if (directories === undefined) {
						return blockedChip('无服务', '未取到客户端服务 modelDirectories')
					}
					if (directory === null) {
						return blockedChip('无目录', `sessionId=${String(sessionId)} 解析不出模型目录（sessions.scope/binding 为空）`)
					}
					if (state === null || state === undefined) {
						return blockedChip('加载中', '目录已解析，正在等待快照…')
					}
					if (selection === null) {
						return blockedChip('无选择', `目录已加载但 current 为空（status=${String(state.status)} groups=${state.groups.length}）`)
					}
					if (model === null) {
						return blockedChip('未收录', `当前路由 ${selection.provider}/${selection.model} 不在目录里（groups=${state.groups.length}）`)
					}
					return blockedChip('无档位', `模型 ${String(model.name)} 未声明 reasoning.efforts`)
				}

				const name = shown === null ? '默认' : shown.name
				const hint = busy ? '保存中…'
					: error !== null ? error
						: shown !== null && typeof shown.description === 'string' && shown.description.length > 0 ? shown.description
							: '拖动滑块调节推理等级'

				const sparkSpots = [[0.18, 0.34], [0.3, 0.66], [0.46, 0.4], [0.58, 0.68], [0.72, 0.3], [0.63, 0.22]]
				const sparks = sparkSpots.map((spot, index) => React.createElement('span', {
					key: `s${index}`,
					className: 'dbe-spark',
					style: {
						left: `${spot[0] * 100}%`,
						top: `${spot[1] * 100}%`,
						width: index % 2 === 0 ? 3 : 4,
						height: index % 2 === 0 ? 3 : 4,
						opacity: 0.35 + (index % 3) * 0.2,
					},
				}))

				const chip = React.createElement('button', {
					type: 'button',
					ref: chipRef,
					className: 'dbe-chip',
					'data-open': open ? '1' : '0',
					title: `推理等级：${name}`,
					'aria-label': `推理等级：${name}`,
					'aria-expanded': open ? 'true' : 'false',
					onClick: () => setOpen((value) => !value),
				}, [
					svgBolt(12),
					React.createElement('span', { key: 'l', className: 'dbe-level' }, name),
					React.createElement('span', { key: 'c', className: 'dbe-caret' }, '⌄'),
				])

				const panel = !open || anchor === null ? null : React.createElement('div', {
					className: 'dbe-panel',
					style: { left: `${anchor.left}px`, top: `${anchor.top}px`, transform: 'translateY(-100%)' },
				}, [
					React.createElement('div', { className: 'dbe-head', key: 'head' }, [
						React.createElement('span', { className: 'dbe-bolt', key: 'b' }, svgBolt(13)),
						React.createElement('span', { className: 'dbe-name', key: 'n' }, name),
						React.createElement('button', {
							type: 'button',
							key: 'r',
							className: 'dbe-reset',
							title: fallbackEffort === undefined ? '恢复为模型默认档位' : `恢复为 ${fallbackEffort}`,
							'aria-label': '重置推理等级',
							onClick: resetEffort,
						}, svgReset()),
					]),
					React.createElement('div', { className: 'dbe-model', key: 'model', title: label }, label),
					React.createElement('div', {
						key: 'track',
						ref: trackRef,
						className: 'dbe-track',
						'data-drag': dragging ? '1' : '0',
						role: 'slider',
						tabIndex: 0,
						'aria-valuemin': 0,
						'aria-valuemax': lastIndex,
						'aria-valuenow': Math.max(0, shownIndex),
						'aria-valuetext': name,
						onPointerDown: onDown,
						onPointerMove: onMove,
						onPointerUp: onUp,
						onPointerCancel: onUp,
						onKeyDown: onTrackKey,
					}, [
						React.createElement('div', { className: 'dbe-fill', key: 'f', style: { width: edge } }),
						sparks,
						React.createElement('div', { className: 'dbe-knob', key: 'k', style: { left: edge } }),
					]),
					React.createElement('div', { className: 'dbe-foot', key: 'foot', 'data-error': error === null ? '0' : '1' }, hint),
				])

				return React.createElement('div', { className: 'dbe-eff', ref: rootRef }, [chip, panel])
			}
		}

		const inject = ['slots', 'timer']

		function apply(ctx) {
			ctx.effect(() => {
				const tag = document.createElement('style')
				tag.dataset.dbe = 'dsh-balance-effort'
				tag.textContent = CSS
				document.head.append(tag)
				return () => { tag.remove() }
			}, 'dsh-balance-effort: styles')

			ctx.slots.inject('conversation.session.header.utilities', () => ctx.slots.register({
				name: 'conversation.session.header.utilities',
				id: 'deepseek-balance',
				order: 10,
				label: '账户余额',
			}, BalanceBadge))

			// modelDirectories 由 @deepseek-ai/dsh-client-ui-model-selection 注册。本插件在启动
			// 序列里可能比它更早 apply（动态版当初是启动完成后才跑，所以没暴露这个竞态），
			// 因此用 cordis 的 inject 等它就绪，而不是当场 ctx.get 一次就定死。
			ctx.inject(['modelDirectories'], (scope) => {
				const EffortSlider = makeEffortControl(scope)
				ctx.slots.inject('conversation.input.right', () => ctx.slots.register({
					name: 'conversation.input.right',
					id: 'reasoning-effort-slider',
					order: 0,
					label: '推理等级',
				}, EffortSlider))
			})
		}

		exports.apply = apply
		exports.inject = inject
		return module.exports
	},
})

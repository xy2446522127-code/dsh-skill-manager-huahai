window.__ModuleLoader__.load({
	id: "dsh-skill-manager-huahai",
	factory: (require) => {
		var module = { exports: {} };
		var exports = module.exports;
		Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
		let react = require("react");

		//#region styles
		const CSS = `
.smh-root{display:flex;flex-direction:column;gap:14px;padding:4px 0;}
.smh-card{border:1px solid var(--dsw-alias-border-l1,#333);border-radius:10px;background:var(--dsw-alias-bg-layer-1,#171717);padding:12px 14px;}
.smh-row{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;}
.smh-title{font-size:13px;font-weight:600;color:var(--dsw-alias-label-primary,#eee);}
.smh-sub{font-size:12px;color:var(--dsw-alias-label-secondary,#999);}
.smh-list{display:flex;flex-direction:column;gap:10px;}
.smh-skill{border:1px solid var(--dsw-alias-border-l1,#333);border-radius:10px;background:var(--dsw-alias-bg-layer-2,#1f1f1f);padding:10px 12px;}
.smh-skill-head{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;}
.smh-left{display:flex;align-items:center;gap:8px;flex-wrap:wrap;}
.smh-name{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:13px;font-weight:600;color:var(--dsw-alias-label-primary,#eee);}
.smh-branch{font-size:11px;color:var(--dsw-alias-label-secondary,#888);background:var(--dsw-alias-bg-layer-1,#111);padding:2px 7px;border-radius:6px;}
.smh-actions{display:flex;gap:6px;flex-wrap:wrap;align-items:center;}
.smh-desc{margin-top:6px;font-size:12px;color:var(--dsw-alias-label-secondary,#bbb);line-height:1.5;}
.smh-meta{margin-top:8px;display:flex;flex-direction:column;gap:4px;}
.smh-meta-row{display:flex;gap:14px;flex-wrap:wrap;font-size:11px;color:var(--dsw-alias-label-secondary,#888);}
.smh-meta-row code{background:var(--dsw-alias-bg-layer-1,#111);padding:1px 5px;border-radius:4px;}
.smh-url{color:#7a8bb0;font-size:11px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:100%;}
.smh-btn{padding:6px 12px;border-radius:8px;border:1px solid var(--dsw-alias-border-l1,#444);background:var(--dsw-alias-bg-layer-1,#111);color:var(--dsw-alias-label-primary,#eee);font-size:12px;cursor:pointer;font-family:inherit;}
.smh-btn:hover{border-color:var(--dsw-alias-brand-primary,#4c8dff);}
.smh-btn:disabled{opacity:.45;cursor:not-allowed;}
.smh-btn-primary{border-color:var(--dsw-alias-brand-primary,#4c8dff);color:var(--dsw-alias-brand-primary,#4c8dff);}
.smh-btn-danger{border-color:var(--dsw-alias-state-error-primary,#e5534b);color:var(--dsw-alias-state-error-primary,#e5534b);}
.smh-badge{font-size:11px;padding:2px 9px;border-radius:20px;font-weight:600;white-space:nowrap;}
.smh-b-ok{color:var(--dsw-alias-state-success-primary,#3fb950);background:rgba(63,185,80,.12);}
.smh-b-new{color:var(--dsw-alias-brand-primary,#4c8dff);background:rgba(76,141,255,.15);}
.smh-b-dirty{color:var(--dsw-alias-state-warn-primary,#d29922);background:rgba(210,153,34,.13);}
.smh-b-err{color:var(--dsw-alias-state-error-primary,#e5534b);background:rgba(229,83,75,.13);}
.smh-b-idle{color:var(--dsw-alias-label-secondary,#888);background:#2a2a2a;}
.smh-latest{font-size:11px;color:var(--dsw-alias-label-secondary,#888);}
.smh-toolbar{display:flex;gap:8px;align-items:center;flex-wrap:wrap;}
.smh-hint{padding:18px 10px;text-align:center;font-size:13px;color:var(--dsw-alias-label-secondary,#999);}
.smh-error{padding:12px;border-radius:8px;border:1px solid var(--dsw-alias-state-error-primary,#e5534b);color:var(--dsw-alias-state-error-primary,#e5534b);font-size:12px;white-space:pre-wrap;word-break:break-all;}
.smh-count{font-size:12px;color:var(--dsw-alias-label-secondary,#999);}
.smh-log{border-left:2px solid var(--dsw-alias-border-l1,#333);padding-left:12px;display:flex;flex-direction:column;gap:8px;}
.smh-log-item{position:relative;font-size:11px;color:var(--dsw-alias-label-secondary,#aaa);line-height:1.5;}
.smh-log-item:before{content:"";position:absolute;left:-17px;top:5px;width:7px;height:7px;border-radius:50%;background:#555;}
.smh-log-item.smh-ok:before{background:var(--dsw-alias-state-success-primary,#3fb950);}
.smh-log-item .smh-hl{color:var(--dsw-alias-state-success-primary,#3fb950);}
.smh-log-item .smh-hlw{color:var(--dsw-alias-state-warn-primary,#d29922);}
.smh-log-item .smh-hlb{color:var(--dsw-alias-brand-primary,#4c8dff);}
.smh-log-item.smh-warn{color:#d8ccb2;}
.smh-form{display:flex;flex-direction:column;gap:10px;}
.smh-field{display:flex;flex-direction:column;gap:4px;}
.smh-field label{font-size:12px;color:var(--dsw-alias-label-secondary,#999);}
.smh-field input{background:var(--dsw-alias-bg-layer-2,#101010);border:1px solid var(--dsw-alias-border-l1,#444);border-radius:8px;padding:8px 10px;color:var(--dsw-alias-label-primary,#eee);font-size:13px;font-family:inherit;outline:none;}
.smh-field input:focus{border-color:var(--dsw-alias-brand-primary,#4c8dff);}
.smh-field .smh-hint{font-size:11px;color:var(--dsw-alias-label-secondary,#888);text-align:left;padding:0;}
.smh-form-actions{display:flex;gap:8px;justify-content:flex-end;}
.smh-form-err{color:var(--dsw-alias-state-error-primary,#e5534b);font-size:12px;white-space:pre-wrap;}
.smh-form-ok{color:var(--dsw-alias-state-success-primary,#3fb950);font-size:12px;}
.smh-switch{position:relative;width:38px;height:20px;display:inline-block;flex:none;}
.smh-switch input{opacity:0;width:0;height:0;}
.smh-slider{position:absolute;inset:0;background:#3a3a3a;border-radius:20px;transition:.2s;cursor:pointer;}
.smh-slider:before{content:"";position:absolute;width:14px;height:14px;left:3px;top:3px;background:#bbb;border-radius:50%;transition:.2s;}
.smh-switch input:checked + .smh-slider{background:var(--dsw-alias-brand-primary,#4c8dff);}
.smh-switch input:checked + .smh-slider:before{transform:translateX(18px);background:#fff;}
.smh-veil{position:fixed;inset:0;z-index:99;background:rgba(0,0,0,.5);display:flex;align-items:center;justify-content:center;}
.smh-dialog{background:var(--dsw-alias-bg-layer-1,#171717);border:1px solid var(--dsw-alias-border-l1,#3a414d);border-radius:12px;padding:16px;width:420px;max-width:92vw;}
.smh-dialog h3{margin:0 0 12px;font-size:14px;color:var(--dsw-alias-label-primary,#eee);}
.smh-dialog-note{font-size:12px;color:var(--dsw-alias-label-secondary,#aaa);line-height:1.6;margin-bottom:12px;}
`;
		const CSS_ID = "dsh-skill-manager-huahai";
		if (typeof document !== "undefined" && document.querySelector(`style[data-plugin-css="${CSS_ID}"]`) === null) {
			const tag = document.createElement("style");
			tag.dataset.plugin = "dsh-skill-manager-huahai";
			tag.dataset.pluginCss = CSS_ID;
			tag.textContent = CSS;
			document.head.appendChild(tag);
		}
		//#endregion

		//#region view
		const h = react.createElement;
		const STATUS = {
			ok: { label: "✓ 最新", cls: "smh-b-ok" },
			new: { label: "⬤ 有新版", cls: "smh-b-new" },
			dirty: { label: "⚠ 本地有改动", cls: "smh-b-dirty" },
			err: { label: "✖ 拉取失败", cls: "smh-b-err" },
			idle: { label: "⌛ 未同步", cls: "smh-b-idle" },
		};

		function SkillManager(props) {
			const current = props.useSessions((s) => s.current);
			const [tick, setTick] = react.useState(0);
			const [items, setItems] = react.useState([]);
			const [autoStartup, setAutoStartup] = react.useState(true);
			const [loading, setLoading] = react.useState(true);
			const [error, setError] = react.useState(null);
			const [working, setWorking] = react.useState({});
			const [log, setLog] = react.useState([]);
			const [adding, setAdding] = react.useState(false);
			const [confirmReset, setConfirmReset] = react.useState(null);
			const [confirmUninstall, setConfirmUninstall] = react.useState(null);
			const [plugins, setPlugins] = react.useState({ profile: "", live: [], declared: [], userBundles: [], systemCount: 0 });
			const [pluginsLoading, setPluginsLoading] = react.useState(true);
			const [addingPlugin, setAddingPlugin] = react.useState(false);
			const [confirmPluginRemove, setConfirmPluginRemove] = react.useState(null);
			const [toast, setToast] = react.useState(null);

			const api = (path, params) => {
				const url = new URL(path, window.location.origin);
				const init = {};
				if (params && params.body) {
					init.method = "POST";
					init.headers = { "content-type": "application/json" };
					init.body = JSON.stringify(params.body);
				} else {
					for (const [key, value] of Object.entries(params || {})) {
						if (value !== undefined && value !== null && value !== "") url.searchParams.set(key, String(value));
					}
				}
				return fetch(url.toString(), init).then((res) => {
					return res.json().then((body) => {
						if (!res.ok) throw new Error((body && body.error) || `HTTP ${res.status}`);
						return body;
					});
				});
			};

			const reload = () => setTick((t) => t + 1);
			const showToast = (msg) => { setToast(msg); setTimeout(() => setToast(null), 2600); };

			react.useEffect(() => {
				let alive = true;
				setLoading(true);
				api("/api/skill-manager-huahai/list", { sessionId: current }).then((res) => {
					if (!alive) return;
					setItems(Array.isArray(res && res.items) ? res.items : []);
					setAutoStartup(res.autoStartup !== false);
					setLoading(false);
				}).catch((e) => {
					if (!alive) return;
					setError(e && e.message ? e.message : String(e));
					setItems([]);
					setLoading(false);
				});
				api("/api/skill-manager-huahai/log", {}).then((res) => {
					if (!alive) return;
					setLog(Array.isArray(res && res.log) ? res.log : []);
				}).catch(() => {});
				setPluginsLoading(true);
				api("/api/skill-manager-huahai/plugins/list", {}).then((res) => {
					if (!alive) return;
					setPlugins({
						profile: res.profile || "",
						profileDir: res.profileDir || "",
						live: Array.isArray(res.live) ? res.live : [],
						declared: Array.isArray(res.declared) ? res.declared : [],
						userBundles: Array.isArray(res.userBundles) ? res.userBundles : [],
						systemCount: typeof res.systemCount === "number" ? res.systemCount : 0,
					});
					setPluginsLoading(false);
				}).catch((e) => {
					if (!alive) return;
					setPluginsLoading(false);
				});
				return () => { alive = false; };
			}, [current, tick]);

			const withWork = (name, fn) => {
				setWorking((w) => ({ ...w, [name]: true }));
				return fn().catch((e) => showToast(e && e.message ? e.message : String(e))).finally(() => {
					setWorking((w) => ({ ...w, [name]: false }));
					reload();
				});
			};

			const doUpdate = (item) => withWork("u:" + item.name, () => api("/api/skill-manager-huahai/update", { body: { name: item.name } }).then(() => showToast("✓ " + item.name + " 已更新")));
			const doUpdateAll = () => withWork("all", () => api("/api/skill-manager-huahai/update-all", { body: {} }).then((r) => showToast(`✓ 全部更新完成：更新 ${r.updated} 个`)));
			const toggleAuto = (v) => { setAutoStartup(v); api("/api/skill-manager-huahai/auto", { body: { autoStartup: v } }).then(() => showToast(v ? "已开启启动自动更新" : "已关闭启动自动更新")).catch(() => reload()); };

			const doPluginRemove = (pkg) => withWork("pr:" + pkg, () => api("/api/skill-manager-huahai/plugins/remove", { body: { name: pkg } }).then(() => { setConfirmPluginRemove(null); showToast("已移除插件 " + pkg + "（重启后生效）"); }));

			const pluginPhaseBadge = (phase) => {
				if (!phase) return h("span", { className: "smh-badge smh-b-idle" }, "未装载");
				const map = { active: ["smh-b-ok", "active"], failed: ["smh-b-err", "failed"], loading: ["smh-b-new", "loading"], pending: ["smh-b-idle", "pending"], unloading: ["smh-b-new", "unloading"] };
				const [cls, label] = map[phase] || ["smh-b-idle", phase];
				return h("span", { className: "smh-badge " + cls }, label);
			};

			let pluginNode;
			if (pluginsLoading) {
				pluginNode = h("div", { className: "smh-hint" }, "加载中…");
			} else {
				pluginNode = h("div", { className: "smh-list" },
					h("div", { className: "smh-skill" },
						h("div", { className: "smh-skill-head" },
							h("div", { className: "smh-left" }, h("span", { className: "smh-title" }, "已安装插件（仅你安装的；profile: " + (plugins.profile || "-") + "）")),
						),
						h("div", { className: "smh-desc" },
							plugins.live.length === 0 && plugins.declared.length === 0
								? h("span", null, "（没有你自己安装的插件）")
								: plugins.live.map((p, i) => h("div", { key: p.id, style: { display: "flex", alignItems: "center", gap: 8, padding: "4px 0", borderBottom: i < plugins.live.length - 1 ? "1px solid var(--dsw-alias-border-l1,#333)" : "none" } },
									h("span", { className: "smh-name" }, p.id),
									h("span", { className: "smh-branch" }, p.moduleName || ""),
									pluginPhaseBadge(p.fiberPhase),
									h("span", { className: "smh-actions", style: { marginLeft: "auto" } },
										p.moduleName && p.id !== "skill-manager-huahai"
											? h("button", { className: "smh-btn", style: { borderColor: "transparent", color: "#888" }, title: "移除该插件（pnpm remove）", onClick: () => setConfirmPluginRemove(p.moduleName) }, "移除")
											: null,
									),
								)),
						),
					),
					h("div", { className: "smh-skills-meta", style: { fontSize: 11, color: "var(--dsw-alias-label-secondary,#888)", marginTop: 8 } },
						"你安装的插件 ", h("code", null, plugins.declared.length), " 个 · bundle 层 ", h("code", null, plugins.userBundles.length), " 个 · DSH 系统自带 ", h("code", null, plugins.systemCount), " 个（不管理）",
					),
					h("div", { className: "smh-actions", style: { marginTop: 10 } },
						h("button", { className: "smh-btn", onClick: reload }, "刷新"),
						h("button", { className: "smh-btn smh-btn-primary", onClick: () => setAddingPlugin(true) }, "＋ 添加插件"),
					),
				);
			}

			const reloadedTime = (iso) => {
				if (!iso) return "";
				const d = new Date(iso);
				return d.toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit" });
			};

			const header = h("div", { className: "smh-card smh-row" },
				h("div", null,
					h("div", { className: "smh-title" }, "自动更新"),
					h("div", { className: "smh-sub" }, "启动 DSH 时自动检查新版并更新受管 skill（git 源，仅快进）"),
				),
				h("label", { className: "smh-switch" },
					h("input", { type: "checkbox", checked: autoStartup, onChange: (e) => toggleAuto(e.target.checked) }),
					h("span", { className: "smh-slider" }),
				),
			);

			let listNode;
			if (loading) {
				listNode = h("div", { className: "smh-hint" }, "加载中…");
			} else if (error) {
				listNode = h("div", { className: "smh-error" }, String(error));
			} else {
				listNode = h("div", { className: "smh-list" },
					items.map((s) => {
						const st = STATUS[s.status] || STATUS.idle;
						const busy = working["u:" + s.name];
						let actionBtn;
						if (s.status === "new") actionBtn = h("button", { className: "smh-btn smh-btn-primary", onClick: () => doUpdate(s), disabled: busy }, busy ? "更新中…" : "更新");
						else if (s.status === "ok") actionBtn = h("span", { className: "smh-latest" }, "已是最新");
						else if (s.status === "dirty") actionBtn = h("button", { className: "smh-btn", disabled: true }, "更新");
						else actionBtn = h("button", { className: "smh-btn", disabled: true }, "更新");
						const resetBtn = s.status === "dirty" ? h("button", { className: "smh-btn smh-btn-danger", onClick: () => setConfirmReset(s) }, "强制重置") : null;
						const uninstallBtn = h("button", { className: "smh-btn", style: { borderColor: "transparent", color: "#888" }, title: "卸载该技能源", onClick: (e) => { e.stopPropagation(); setConfirmUninstall(s); } }, "卸载");
						return h("div", { key: s.name, className: "smh-skill" },
							h("div", { className: "smh-skill-head" },
								h("div", { className: "smh-left" },
									h("span", { className: "smh-name" }, s.name),
									h("span", { className: "smh-branch" }, s.ref || "main"),
									h("span", { className: "smh-badge " + st.cls }, st.label),
									s.auto ? h("span", { style: { fontSize: 10, color: "#7a8bb0" } }, "auto") : null,
								),
								h("div", { className: "smh-actions" }, actionBtn, resetBtn, uninstallBtn),
							),
							h("div", { className: "smh-desc" }, s.desc || "（无描述）"),
							h("div", { className: "smh-meta" },
								h("div", { className: "smh-meta-row" },
									h("span", null, "本地 ", h("code", null, s.local ? s.local.slice(0, 7) : "—")),
									h("span", null, "远端 ", h("code", null, s.remote ? s.remote.slice(0, 7) : "—")),
									s.ahead > 0 ? h("span", { style: { color: "#4c8dff" } }, "+" + s.ahead + " commit") : null,
								),
								h("div", { className: "smh-url", title: s.url }, s.url),
							),
						);
					}),
				);
			}

			const toolbar = h("div", { className: "smh-toolbar" },
				h("button", { className: "smh-btn", onClick: reload }, "刷新"),
				h("button", { className: "smh-btn", onClick: doUpdateAll, disabled: working.all }, working.all ? "更新中…" : "全部更新"),
				h("button", { className: "smh-btn smh-btn-primary", onClick: () => setAdding(true) }, "＋ 添加 git 源技能"),
			);

			const logNode = h("div", { className: "smh-log" },
				log.length === 0
					? h("div", { className: "smh-sub" }, "暂无更新记录")
					: log.map((l, i) => h("div", { key: i, className: "smh-log-item " + (l.cls || "") },
						h("b", null, reloadedTime(l.t) || l.t), " · ", l.text || "",
					)),
			);

			let overlay = null;
			if (adding) { overlay = h(AddForm, { api, onDone: () => { setAdding(false); reload(); }, onCancel: () => setAdding(false), showToast }); }
			else if (addingPlugin) { overlay = h(AddPluginForm, { api, onDone: () => { setAddingPlugin(false); reload(); }, onCancel: () => setAddingPlugin(false), showToast }); }
			else if (confirmReset) { overlay = h(ConfirmDialog, { title: "强制重置到远端？", body: h("div", { className: "smh-dialog-note" }, "丢弃 ", h("b", null, confirmReset.name), " 的本地改动并强制重置到远端 ", h("code", null, confirmReset.remote ? confirmReset.remote.slice(0, 7) : ""), " ？此操作不可恢复。"), danger: true, confirmText: "丢弃本地改动并重置", working: working["r:" + confirmReset.name], onConfirm: () => withWork("r:" + confirmReset.name, () => api("/api/skill-manager-huahai/reset", { body: { name: confirmReset.name } }).then(() => { setConfirmReset(null); showToast("已强制重置 " + confirmReset.name); })), onCancel: () => setConfirmReset(null) }); }
			else if (confirmUninstall) { overlay = h(ConfirmDialog, { title: "卸载技能？", body: h("div", { className: "smh-dialog-note" }, "删除 ", h("b", null, confirmUninstall.name), " 的本地目录与本条目，不可撤销。"), danger: true, confirmText: "卸载", working: working["d:" + confirmUninstall.name], onConfirm: () => withWork("d:" + confirmUninstall.name, () => api("/api/skill-manager-huahai/uninstall", { body: { name: confirmUninstall.name } }).then(() => { setConfirmUninstall(null); showToast("已卸载 " + confirmUninstall.name); })), onCancel: () => setConfirmUninstall(null) }); }
			else if (confirmPluginRemove) { overlay = h(ConfirmDialog, { title: "移除插件？", body: h("div", { className: "smh-dialog-note" }, "从 profile 移除插件 ", h("b", null, confirmPluginRemove), "（pnpm remove）。需重启 DSH 后生效。"), danger: true, confirmText: "移除插件", working: working["pr:" + confirmPluginRemove], onConfirm: () => doPluginRemove(confirmPluginRemove), onCancel: () => setConfirmPluginRemove(null) }); }

			return h("div", { className: "smh-root" },
				header,
				h("div", { className: "smh-card" },
					h("div", { className: "smh-row", style: { marginBottom: 8 } },
						h("div", { className: "smh-title" }, "技能管理（仅你安装的 git 源）", h("span", { className: "smh-count" }, "共 " + items.length + " 项")),
						toolbar,
					),
					listNode,
				),
				h("div", { className: "smh-card" },
					h("div", { className: "smh-row", style: { marginBottom: 8 } },
						h("div", { className: "smh-title" }, "插件管理（仅你安装的）"),
						h("div", { className: "smh-toolbar" },
							plugins.userBundles.map((b, i) => h("span", { key: i, className: "smh-branch" }, b)),
						),
					),
					pluginNode,
				),
				h("div", { className: "smh-card" },
					h("div", { className: "smh-title", style: { marginBottom: 10 } }, "更新记录"),
					logNode,
				),
				overlay,
				toast && h("div", { style: { position: "fixed", right: 20, bottom: 20, background: "#1f2a44", border: "1px solid var(--dsw-alias-brand-primary,#4c8dff)", color: "#dfe8ff", padding: "11px 16px", borderRadius: 10, fontSize: 12, boxShadow: "0 8px 24px rgba(0,0,0,.4)", maxWidth: 340, zIndex: 9999 } }, toast),
			);
		}

		function Field(props) {
			return h("div", { className: "smh-field" },
				h("label", null, props.label),
				h("input", { value: props.value, onChange: props.onChange, placeholder: props.placeholder || "" }),
				props.hint ? h("div", { className: "smh-hint" }, props.hint) : null,
			);
		}

		function AddForm(props) {
			const [url, setUrl] = react.useState("");
			const [ref, setRef] = react.useState("main");
			const [name, setName] = react.useState("my-skill");
			const [auto, setAuto] = react.useState(true);
			const [busy, setBusy] = react.useState(false);
			const [err, setErr] = react.useState(null);
			const install = () => {
				setBusy(true); setErr(null);
				props.api("/api/skill-manager-huahai/install", { body: { name, url, ref, auto } }).then((res) => {
					setBusy(false);
					props.showToast("✓ 已安装 " + res.name);
					props.onDone();
				}).catch((e) => { setBusy(false); setErr(e && e.message ? e.message : String(e)); });
			};
			return h("div", { className: "smh-veil" },
				h("div", { className: "smh-dialog" },
					h("h3", null, "添加 git 源技能"),
					h("div", { className: "smh-form" },
						Field({ label: "仓库 URL", value: url, onChange: (e) => setUrl(e.target.value), placeholder: "https://github.com/owner/repo.git" }),
						Field({ label: "分支 / 标签", value: ref, onChange: (e) => setRef(e.target.value) }),
						Field({ label: "目标名称（装到 ~/.dsh/skills/<name>）", value: name, onChange: (e) => setName(e.target.value), hint: "小写 kebab-case，如 my-skill" }),
						h("div", { className: "smh-field" },
							h("label", null, "启动自动更新"),
							h("div", null,
								h("input", { type: "checkbox", checked: auto, onChange: (e) => setAuto(e.target.checked), style: { width: "auto" } }),
								h("span", { className: "smh-sub", style: { marginLeft: 6 } }, " 启用"),
							),
						),
						err && h("div", { className: "smh-form-err" }, String(err)),
						h("div", { className: "smh-form-actions" },
							h("button", { className: "smh-btn", onClick: props.onCancel, disabled: busy }, "取消"),
							h("button", { className: "smh-btn smh-btn-primary", onClick: install, disabled: busy }, busy ? "校验并安装…" : "校验并安装"),
						),
					),
				),
			);
		}

		function ConfirmDialog(props) {
			return h("div", { className: "smh-veil" },
				h("div", { className: "smh-dialog" },
					h("h3", null, props.title),
					props.body,
					h("div", { className: "smh-form-actions" },
						h("button", { className: "smh-btn", onClick: props.onCancel, disabled: props.working }, "取消"),
						h("button", { className: "smh-btn smh-btn-danger", onClick: props.onConfirm, disabled: props.working }, props.working ? "处理中…" : props.confirmText),
					),
				),
			);
		}

		function AddPluginForm(props) {
			const [spec, setSpec] = react.useState("");
			const [busy, setBusy] = react.useState(false);
			const [err, setErr] = react.useState(null);
			const install = () => {
				const s = spec.trim();
				if (!s) { setErr("请输入要安装的插件包名或 git/https 地址"); return; }
				setBusy(true); setErr(null);
				props.api("/api/skill-manager-huahai/plugins/install", { body: { spec: s } }).then((res) => {
					setBusy(false);
					props.showToast("✓ 已安装插件 " + s + "（重启 DSH 后生效）");
					props.onDone();
				}).catch((e) => { setBusy(false); setErr(e && e.message ? e.message : String(e)); });
			};
			return h("div", { className: "smh-veil" },
				h("div", { className: "smh-dialog" },
					h("h3", null, "添加插件到 profile"),
					h("div", { className: "smh-form" },
						Field({ label: "包名 / git 地址", value: spec, onChange: (e) => setSpec(e.target.value), placeholder: "dsh-skills-manage 或 https://github.com/owner/repo.git" }),
						h("div", { className: "smh-dialog-note" }, "通过 pnpm add 安装到 profile，并自动接入 bundle 层。安装/移除需重启 DSH 后生效。"),
						err && h("div", { className: "smh-form-err" }, String(err)),
						h("div", { className: "smh-form-actions" },
							h("button", { className: "smh-btn", onClick: props.onCancel, disabled: busy }, "取消"),
							h("button", { className: "smh-btn smh-btn-primary", onClick: install, disabled: busy }, busy ? "安装中…" : "安装插件"),
						),
					),
				),
			);
		}

		//#endregion

		/**
		 * Browser plugin body: register the settings section.
		 */
		function apply(ctx) {
			ctx.slots.inject("settings.section", () => ctx.slots.register({
				name: "settings.section",
				id: "skill-manager-huahai",
				order: 30,
				label: () => "技能管理（Git 源）"
			}, (props) => react.createElement(SkillManager, { useSessions: props.useSessions })));
		}

		const inject = ["slots"];
		exports.apply = apply;
		exports.inject = inject;
		return module.exports;
	}
});

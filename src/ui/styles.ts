export const CSS = /* css */ `
:host { all: initial; }
.panel {
  --bg: #ffffff; --fg: #1f2328; --muted: #656d76; --line: #d0d7de; --soft: #f6f8fa;
  --accent: #1f6feb; --accent-fg: #ffffff; --danger: #cf222e;
  --ok: #1a7f37; --warn: #9a6700; --err: #cf222e;
  width: 360px; max-height: 85vh; display: flex; flex-direction: column;
  background: var(--bg); color: var(--fg); border: 1px solid var(--line); border-radius: 10px;
  box-shadow: 0 8px 28px rgba(0,0,0,.18);
  font: 13px/1.4 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  overflow: hidden;
}
@media (prefers-color-scheme: dark) {
  .panel { --bg: #161b22; --fg: #e6edf3; --muted: #8d96a0; --line: #30363d; --soft: #0d1117;
           --accent: #2f81f7; --danger: #f85149; --ok: #3fb950; --warn: #d29922; --err: #f85149; }
}
.panel.min { width: 200px; }
* { box-sizing: border-box; font: inherit; color: inherit; }
.head { display: flex; align-items: center; gap: 4px; padding: 8px 10px; background: var(--soft);
        border-bottom: 1px solid var(--line); cursor: move; user-select: none; }
.panel.min .head { border-bottom: 0; }
.title { font-weight: 600; flex: 1; }
.keep { cursor: pointer; user-select: none; }
.shift-line { padding: 5px 8px; border-radius: 6px; background: var(--soft); border: 1px solid var(--line); }
.edit-label { flex: none; width: 74px; }
.last-used { color: var(--muted); }
.last-used.soon { color: var(--warn); }
.overwrite-warn { margin-top: -4px; padding: 6px 8px; border-radius: 6px; font-size: 12px; line-height: 1.35;
                  background: #fff8c5; color: #4d2d00; border: 1px solid #d4a72c; }
@media (prefers-color-scheme: dark) {
  .overwrite-warn { background: #3b2e0a; color: #f2cc60; border-color: #9e6a03; }
}
.version { font-size: 11px; margin-left: 4px; }
.keep input { margin: 0; }
.head svg { flex: none; margin-right: 2px; }
.body { padding: 10px; display: flex; flex-direction: column; gap: 8px; overflow: auto; min-height: 0; }
.foot { padding: 8px 10px; border-top: 1px solid var(--line); display: flex; flex-direction: column; gap: 6px; }
.row { display: flex; gap: 6px; align-items: center; }
.grow { flex: 1; min-width: 0; }
.small { font-size: 12px; }
.muted { color: var(--muted); }
.hint { margin: 0; color: var(--muted); }
code { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 11px; background: var(--soft);
       padding: 1px 4px; border-radius: 4px; word-break: break-all; }
button { cursor: pointer; padding: 5px 10px; border: 1px solid var(--line); border-radius: 6px; background: var(--soft); }
button:hover { border-color: var(--muted); }
button:disabled { opacity: .5; cursor: default; }
button.primary { background: var(--accent); border-color: var(--accent); color: var(--accent-fg); font-weight: 600; }
button.danger { color: var(--danger); }
button.wide { width: 100%; }
button.icon { padding: 0 7px; line-height: 20px; background: transparent; border-color: transparent; font-size: 15px; }
button.link { background: none; border: 0; padding: 0; color: var(--accent); }
button.link:hover { text-decoration: underline; }
input[type=text], select, textarea { padding: 4px 6px; border: 1px solid var(--line); border-radius: 6px;
       background: var(--bg); min-width: 0; }
textarea { resize: vertical; width: 100%; }
.list { display: flex; flex-direction: column; border: 1px solid var(--line); border-radius: 6px; overflow: auto;
        max-height: 50vh; }
.field { display: grid; grid-template-columns: auto 1fr; gap: 4px 8px; align-items: center; padding: 6px 8px;
         border-bottom: 1px solid var(--line); }
.field:last-child { border-bottom: 0; }
.field > :nth-child(3) { grid-column: 2; width: 100%; }
.field-name { text-align: left; color: var(--fg); font-weight: 500; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.status { padding: 6px 8px; border-radius: 6px; background: var(--soft); border-left: 3px solid var(--ok); }
.status.warn { border-left-color: var(--warn); }
.status.err { border-left-color: var(--err); }
`;

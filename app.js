"use strict";
const KEY = "cm_data";
const DEFAULT_COLS = ["Name", "Phone", "Notes"];
const TITLES = new Set(["dr","doctor","mr","mrs","ms","miss","prof","professor","eng","engineer","sir","mme",
  "دكتور","دكتوره","دكتورة","د","مهندس","مهندسه","مهندسة","استاذ","استاذه","استاذة","بروفيسور","حاج","الحاج"]);
const FONTS = ["system-ui","Segoe UI","Arial","Tahoma","Verdana","Georgia","Times New Roman","Courier New"];

const DEFAULT_TYPES = ["Email", "SMS", "Social Media", "Calls"];
const defaults = () => ({
  auth: null,
  settings: { theme: "light", accent: "#2563eb", font: "system-ui", size: 16 },
  types: {}
});
function migrate(d) {
  if (!d.migrated_v2) {
    DEFAULT_TYPES.forEach(n => {
      const t = d.types && d.types[n];
      if (t && !t.name && !Object.keys(t.lists || {}).length && !(t.noteItems || []).length && !(t.notes || "").trim()) delete d.types[n];
    });
    d.migrated_v2 = true;
  }
  return d;
}
function load() {
  try {
    const d = JSON.parse(localStorage.getItem(KEY));
    if (d) { const b = defaults(); return migrate({ ...b, ...d, settings: { ...b.settings, ...d.settings } }); }
  } catch {}
  return defaults();
}
let D = load(), curType = null, curList = null, query = "";
const save = () => localStorage.setItem(KEY, JSON.stringify(D));
const root = document.getElementById("root");

function el(tag, attrs = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
    else if (k === "class") e.className = v;
    else if (k === "value") e.value = v;
    else e.setAttribute(k, v);
  }
  for (const k of kids.flat()) if (k != null) e.append(k);
  return e;
}

/* ---------- password ---------- */
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join("");
async function hashPw(pw, saltHex) {
  const salt = Uint8Array.from(saltHex.match(/../g).map(h => parseInt(h, 16)));
  const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(pw), "PBKDF2", false, ["deriveBits"]);
  return hex(await crypto.subtle.deriveBits({ name: "PBKDF2", salt, iterations: 200000, hash: "SHA-256" }, k, 256));
}
const newSalt = () => hex(crypto.getRandomValues(new Uint8Array(16)));

/* ---------- search ---------- */
function normalize(t) {
  t = String(t).toLowerCase().normalize("NFKD")
    .replace(/[\u0300-\u036f\u064b-\u065f\u0670\u0640]/g, "")
    .replace(/[أإآ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه");
  const tokens = t.match(/[\p{L}\p{N}]+/gu) || [];
  const kept = tokens.filter(x => !TITLES.has(x));
  return (kept.length ? kept : tokens).join(" ");
}
function sim(a, b) {
  const m = a.length, n = b.length; if (!m || !n) return 0;
  let prev = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++)
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return 1 - prev[n] / Math.max(m, n);
}
function matches(q, row) {
  const qs = normalize(q).split(" ").filter(Boolean);
  if (!qs.length) return true;
  const text = normalize(row.join(" ")), words = text.split(" ");
  return qs.every(t => text.includes(t) || (t.length > 3 && words.some(w => sim(t, w) >= 0.8)));
}

/* ---------- dialogs ---------- */
function makeGrip(d, close) {
  const g = el("div", { class: "dgrip", title: "Drag to move" }, el("span", {}, "⠿ move"),
    el("button", { class: "mini", type: "button", title: "Close", onclick: () => close(null) }, "✕"));
  g.addEventListener("pointerdown", e => {
    if (e.target.closest("button")) return;
    const r = d.getBoundingClientRect(), sx = e.clientX, sy = e.clientY;
    d.style.position = "fixed"; d.style.inset = "auto"; d.style.margin = "0";
    d.style.left = r.left + "px"; d.style.top = r.top + "px";
    g.setPointerCapture(e.pointerId);
    const move = ev => {
      d.style.left = Math.max(-r.width + 80, Math.min(innerWidth - 80, r.left + ev.clientX - sx)) + "px";
      d.style.top = Math.max(0, Math.min(innerHeight - 40, r.top + ev.clientY - sy)) + "px";
    };
    const up = () => { g.removeEventListener("pointermove", move); g.removeEventListener("pointerup", up); };
    g.addEventListener("pointermove", move); g.addEventListener("pointerup", up);
  });
  return g;
}
function modal(build) {
  return new Promise(res => {
    const d = el("dialog", { class: "free" });
    const close = v => { d.close(); d.remove(); res(v); };
    build(d, close);
    d.prepend(makeGrip(d, close));
    d.addEventListener("cancel", () => close(null));
    document.body.append(d);
    if (d.dataset.modeless) {
      d.show();
      const r = d.getBoundingClientRect();
      d.style.position = "fixed"; d.style.inset = "auto"; d.style.margin = "0";
      d.style.left = Math.max(8, (innerWidth - r.width) / 2 + Math.random() * 30) + "px";
      d.style.top = Math.max(8, (innerHeight - r.height) / 2 - 20 + Math.random() * 30) + "px";
    } else d.showModal();
  });
}
function form(title, fields, okText = "Save", extra = null) {
  return modal((d, close) => {
    const ctrls = fields.map(fieldControl);
    const inputs = ctrls.map(c => c.input);
    const collect = () => { const v = inputs.map(i => i.value.trim()); v.metas = ctrls.map(c => c.getMeta ? c.getMeta() : null); return v; };
    d.append(el("form", { onsubmit: e => { e.preventDefault(); close(collect()); } },
      el("h3", {}, title),
      fields.map((f, i) => el("div", { class: "field" }, el("span", { class: "lbl" }, f.label), ctrls[i].node)),
      el("div", { class: "btns" },
        extra ? el("button", { type: "button", onclick: () => { const v = collect(); v.extra = true; close(v); } }, extra) : null,
        el("button", { type: "button", onclick: () => close(null) }, "Cancel"),
        el("button", { class: "primary" }, okText))));
    setTimeout(() => inputs[0] && inputs[0].focus(), 0);
  });
}
const confirmBox = msg => modal((d, close) => d.append(el("p", {}, msg),
  el("div", { class: "btns" },
    el("button", { onclick: () => close(false) }, "Cancel"),
    el("button", { class: "primary", onclick: () => close(true) }, "OK"))));
function toast(msg) {
  const t = el("div", { class: "toast" }, msg);
  document.body.append(t); setTimeout(() => t.remove(), 2500);
}
function manage(title, entries) {
  return modal((d, close) => {
    const items = entries.map(e => ({ o: e[0], n: e[1] }));
    let sel = -1;
    const list = el("ul", { class: "mlist" });
    const draw = () => list.replaceChildren(...items.map((it, i) =>
      el("li", { class: i === sel ? "sel" : "", onclick: () => { sel = i; draw(); } }, it.n)));
    const taken = skip => items.filter((_, i) => i !== skip).map(x => x.n);
    const add = async () => {
      const r = await form("Add", [{ label: "Name" }]);
      if (r && r[0] && !taken(-1).includes(r[0])) { items.push({ o: null, n: r[0] }); sel = items.length - 1; draw(); }
    };
    const rename = async () => {
      if (sel < 0) return;
      const r = await form("Rename", [{ label: "New name", value: items[sel].n }]);
      if (r && r[0] && !taken(sel).includes(r[0])) { items[sel].n = r[0]; draw(); }
    };
    const del = async () => {
      if (sel >= 0 && await confirmBox(`Delete "${items[sel].n}"?`)) { items.splice(sel, 1); sel = -1; draw(); }
    };
    const move = k => {
      if (sel < 0 || sel + k < 0 || sel + k >= items.length) return;
      [items[sel], items[sel + k]] = [items[sel + k], items[sel]]; sel += k; draw();
    };
    d.append(el("h3", {}, title), list,
      el("div", { class: "btns", style: "justify-content:flex-start" },
        el("button", { onclick: add }, "Add"), el("button", { onclick: rename }, "Rename"),
        el("button", { onclick: del }, "Delete"), el("button", { onclick: () => move(-1) }, "↑"),
        el("button", { onclick: () => move(1) }, "↓")),
      el("div", { class: "btns" },
        el("button", { onclick: () => close(null) }, "Cancel"),
        el("button", { class: "primary", onclick: () => close(items.map(x => [x.o, x.n])) }, "Save")));
    draw();
  });
}

/* ---------- settings apply ---------- */
function applySettings() {
  const s = D.settings, r = document.documentElement;
  r.dataset.theme = s.theme;
  r.style.setProperty("--accent", s.accent);
  r.style.setProperty("--font", `"${s.font}", system-ui, sans-serif`);
  r.style.setProperty("--fs", s.size + "px");
  r.style.setProperty("--btn", (s.btnScale || 100) / 100);
  r.style.setProperty("--lst", (s.lstScale || 100) / 100);
}

/* ---------- login ---------- */
function renderLogin() {
  closeFloat();
  root.replaceChildren();
  const create = !D.auth;
  const p1 = el("input", { type: "password", placeholder: create ? "New password" : "Password" });
  const p2 = create ? el("input", { type: "password", placeholder: "Confirm password" }) : null;
  const err = el("div", { class: "err" });
  const go = async e => {
    e.preventDefault();
    const pw = p1.value;
    if (create) {
      if (pw.length < 4) return err.textContent = "Use at least 4 characters";
      if (pw !== p2.value) return err.textContent = "Passwords do not match";
      const salt = newSalt();
      D.auth = { salt, hash: await hashPw(pw, salt) }; save();
    } else if (await hashPw(pw, D.auth.salt) !== D.auth.hash) {
      p1.value = ""; return err.textContent = "Wrong password";
    }
    renderMain();
  };
  root.append(el("form", { class: "login", onsubmit: go },
    el("div", { class: "name" }, "Campaign Manager"),
    (D.settings.userName || "").trim() ? el("div", { class: "count" }, "Welcome, " + D.settings.userName.trim()) : null,
    el("div", {}, create ? "Create a password" : "Enter password"), p1, p2, err,
    el("button", { class: "primary" }, create ? "Create" : "Log in")));
  p1.focus();
}

/* ---------- main ---------- */
let work, listBox, nameInput, notesBtnEl = null;
const curL = () => curType && curList && D.types[curType].lists[curList];

function renderMain() {
  applySettings();
  if (!D.types[curType]) { curType = Object.keys(D.types)[0] || null; curList = null; }
  const zoom = k => { D.settings.size = Math.max(10, Math.min(32, D.settings.size + k)); save(); applySettings(); };
  const typeList = el("ul", {}, Object.keys(D.types).length
    ? Object.keys(D.types).map(n =>
      el("li", { class: n === curType ? "sel" : "", onclick: () => { curType = n; curList = null; query = ""; renderMain(); } }, n))
    : [el("li", { style: "opacity:.6;cursor:default" }, "No campaign types yet")]);
  const uname = (D.settings.userName || "").trim();
  const ord = D.settings.order || {};
  const side4 = el("div", { class: "tools big reorder" }, sortKeys([
    mk("settings", el("button", { title: "Settings", onclick: () => openSettings() }, "⚙")),
    mk("notes", (notesBtnEl = el("button", { class: "notesbtn", title: "Notes", onclick: () => openNotes(true) }, "📝"))),
    mk("zin", el("button", { title: "Zoom in", onclick: () => zoom(1) }, "+")),
    mk("zout", el("button", { title: "Zoom out", onclick: () => zoom(-1) }, "−"))], ord.side4));
  const side2 = el("div", { class: "tools wide reorder" }, sortKeys([
    mk("share", el("button", { title: "Save a backup and share it", onclick: shareBackup }, "💾 Save / Share")),
    mk("open", el("button", { title: "Open a backup and merge it", onclick: openBackup }, "📂 Open")),
    ...(D.settings.extractOn === false ? [] : [mk("extract", el("button", { title: "Extract text (Ctrl+Shift+X)", onclick: () => startExtractor() }, "🔍 Extract text"))])], ord.side2));
  const sideEdit = reorderToggle([{ node: side4, onSave: k => saveOrder("side4", k) }, { node: side2, onSave: k => saveOrder("side2", k) }],
    "Change the order of these icons");
  const aside = el("aside", {},
    el("div", { class: "toprow" }, uname ? el("div", { class: "hello", title: "User name" }, "👤 " + uname) : el("span"), sideEdit),
    side4, side2,
    el("h3", {}, "Campaign type"), typeList,
    el("div", { class: "tools" },
      el("button", { title: "Add a campaign type", onclick: quickAddType }, "＋"),
      el("button", { title: "Delete this campaign type", onclick: quickDelType }, "−")));
  const nameVal = curType ? (D.types[curType].name || curType) : "";
  const fit = n => `width:${Math.max(14, n + 2)}ch`;
  nameInput = el("input", {
    class: "name", placeholder: "Campaign name", value: nameVal, style: fit(nameVal.length),
    oninput: e => {
      if (curType) { D.types[curType].name = e.target.value; save(); }
      e.target.style.width = fit(e.target.value.length).slice(6);
    }
  });
  noteBadge(notesBtnEl);
  const lists = curType ? Object.keys(D.types[curType].lists) : [];
  const lc = el("div", { class: "lc reorder" }, lists.map(n => {
    const c = D.types[curType].lists[n].color, sel = n === curList;
    const st = c ? (sel ? `background:${c};border-color:${c};color:${contrast(c)}` : `border:2px solid ${c}`) : "";
    return mk(n, el("button", { class: "chip" + (sel ? " sel" : ""), style: st, onclick: () => { curList = n; query = ""; renderMain(); } }, n));
  }));
  listBox = el("div", { class: "chips" }, lc,
    el("button", { class: "chip", title: "Add list", onclick: quickAddList }, "＋"),
    el("button", { class: "chip", title: "List options: colors, date and dropdown fields", onclick: openListOptions }, "🎨"),
    reorderToggle([{ node: lc, onSave: keys => {
      const old = D.types[curType].lists, neu = {};
      keys.forEach(k => { if (old[k]) neu[k] = old[k]; });
      Object.keys(old).forEach(k => { if (!neu[k]) neu[k] = old[k]; });
      D.types[curType].lists = neu; save();
    } }], "Change the order of the lists", "chip"));
  work = el("div");
  root.replaceChildren(el("div", { class: "app" },
    el("main", {}, ...(curType
      ? [el("div", { class: "namebar" }, nameInput), el("h3", {}, "Lists"), listBox, work]
      : [el("div", { class: "count", style: "margin:3rem auto;text-align:center" }, "No campaign types yet. Press ＋ under Campaign type on the side to add one.")])), aside));
  renderWork();
  refreshFloat();
  if (pendingMsg) { toast(pendingMsg); pendingMsg = ""; }
}

function iconBtn(icon, text, title, fn, cls = "") {
  return el("button", { class: cls, title, onclick: fn }, icon, el("span", { class: "txt" }, " " + text));
}
let tableWrap, countEl;
function renderWork() {
  work.replaceChildren();
  unlocked = new Set();
  const l = curL(); if (!l) return;
  const inp = el("input", { type: "search", placeholder: "Search...", value: query, style: searchStyle(l),
    oninput: e => { query = e.target.value; renderRows(); } });
  tableWrap = el("div", { class: "scroll" });
  tableWrap.addEventListener("contextmenu", tableMenu);
  countEl = el("div", { class: "count" });
  const barOrd = (D.settings.order || {}).bar;
  const btnrow = el("div", { class: "btnrow reorder" }, sortKeys([
    mk("add", iconBtn("＋", "Add", "Add record", addRow, "primary")),
    mk("import", iconBtn("📥", "Import", "Import from Excel or Word", importFile)),
    mk("export", iconBtn("💾", "Export", "Export as Excel or Word", exportFile)),
    mk("summary", iconBtn("📊", "Summary", "Totals per day, week, month or year", openSummary)),
    mk("tonote", iconBtn("📤", "To note", "Send the selected cells to a note (select by dragging)", () => sendToNote(), "keep"))], barOrd));
  const barEdit = reorderToggle([{ node: btnrow, onSave: k => saveOrder("bar", k) }], "Change the order of these buttons");
  work.append(el("div", { class: "bar" }, inp, btnrow, barEdit), tableWrap, countEl);
  renderRows();
}
function editable(node, commit) {
  node.setAttribute("contenteditable", "true");
  node.spellcheck = false;
  node.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); node.blur(); } });
  node.addEventListener("blur", () => commit(node.textContent.trim(), node));
  return node;
}
let unlocked = new Set();
let cellSel = null, dragging = false, baseCount = "";
const normRect = s => ({ r1: Math.min(s.r1, s.r2), r2: Math.max(s.r1, s.r2), c1: Math.min(s.c1, s.c2), c2: Math.max(s.c1, s.c2) });
function paintSel() {
  if (!tableWrap || !countEl) return;
  const rc = cellSel && normRect(cellSel);
  let n = 0, sum = 0, nums = 0;
  tableWrap.querySelectorAll("td[data-vr]").forEach(td => {
    const r = +td.dataset.vr, c = +td.dataset.c;
    const on = !!rc && r >= rc.r1 && r <= rc.r2 && c >= rc.c1 && c <= rc.c2;
    td.classList.toggle("csel", on);
    if (on) { n++; const v = parseNum(td.textContent); if (v !== null) { sum += v; nums++; } }
  });
  countEl.textContent = baseCount + (n > 1 ? ` · ${n} cells selected` + (nums ? ` · sum ${fmtNum(sum)}` : "") : "");
}
function clearSel() { if (cellSel) { cellSel = null; paintSel(); } }
function selectedText() {
  if (!cellSel) return "";
  const rc = normRect(cellSel), lines = [];
  for (let r = rc.r1; r <= rc.r2; r++) {
    const cells = [];
    for (let c = rc.c1; c <= rc.c2; c++) {
      const td = tableWrap.querySelector(`td[data-vr="${r}"][data-c="${c}"]`);
      cells.push(td ? td.textContent : "");
    }
    lines.push(cells.join("\t"));
  }
  return lines.join("\n");
}
document.addEventListener("mouseup", () => { dragging = false; });
document.addEventListener("mousedown", e => {
  if (!e.target.closest || !e.target.closest("td[data-vr], .ctx, .keep, dialog, .floatnotes")) clearSel();
});
document.addEventListener("keydown", e => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "a" && cellSel) {
    const a = document.activeElement;
    if (a && (a.tagName === "INPUT" || a.tagName === "TEXTAREA" || a.isContentEditable)) return;
    e.preventDefault(); selectAll();
  }
  if (e.key === "Escape") closeMenu();
});
document.addEventListener("keydown", e => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "c" && cellSel) {
    const a = document.activeElement;
    if (a && (a.tagName === "INPUT" || a.tagName === "TEXTAREA" || a.isContentEditable)) return;
    navigator.clipboard.writeText(selectedText()).then(() => toast("Copied")).catch(() => {});
  }
});
const cellEl = (l, i, c, vi) => {
  const td = el("td", {}, l.rows[i][c] || "");
  if (!unlocked.has(l.rows[i])) {
    td.dataset.vr = vi; td.dataset.c = c;
    td.addEventListener("mousedown", e => {
      if (e.button !== 0) return;
      e.preventDefault(); getSelection().removeAllRanges();
      dragging = true; cellSel = { r1: vi, c1: c, r2: vi, c2: c }; paintSel();
    });
    td.addEventListener("mouseenter", () => {
      if (dragging && cellSel && (cellSel.r2 !== vi || cellSel.c2 !== c)) { cellSel.r2 = vi; cellSel.c2 = c; paintSel(); }
    });
    return td;
  }
  return editable(td, v => { if ((l.rows[i][c] || "") !== v) { l.rows[i][c] = v; save(); } });
};
const headEl = (l, k, name) => el("th", { style: l.color ? `background:${l.color};color:${contrast(l.color)}` : "" }, name);
async function copyRow(row) {
  const txt = row.map(v => v || "").join("\t");
  try { await navigator.clipboard.writeText(txt); }
  catch { const ta = el("textarea"); ta.value = txt; document.body.append(ta); ta.select(); document.execCommand("copy"); ta.remove(); }
  toast("Row copied");
}
async function quickAddList() {
  if (!curType) return;
  const r = await form("Add list", [{ label: "Name" }]);
  if (r && r[0] && !D.types[curType].lists[r[0]]) {
    D.types[curType].lists[r[0]] = { columns: [...DEFAULT_COLS], rows: [] };
    curList = r[0]; query = ""; save(); renderMain();
  }
}
function renderRows() {
  const l = curL(); if (!l) return;
  cellSel = null;
  const body = el("tbody");
  let shown = 0;
  l.rows.forEach((row, i) => {
    if (!matches(query, row)) return;
    shown++;
    const open = unlocked.has(row);
    body.append(el("tr", {}, el("td", { class: "seq" }, String(i + 1)), l.columns.map((_, c) => cellEl(l, i, c, shown - 1)),
      el("td", { class: "act" },
        el("button", { title: "Copy row", onclick: () => copyRow(row) }, "📋"), " ",
        el("button", { title: open ? "Lock row" : "Unlock to edit", class: open ? "primary" : "",
          onclick: () => { if (open) unlocked.delete(row); else unlocked.add(row); renderRows(); } }, open ? "🔓" : "🔒"), " ",
        el("button", { title: "Delete", onclick: () => delRow(i) }, "✕"))));
  });
  tableWrap.replaceChildren(el("table", {},
    el("thead", {}, el("tr", {}, el("th", { class: "seq", style: l.color ? `background:${l.color};color:${contrast(l.color)}` : "" }, "#"), l.columns.map((c, k) => headEl(l, k, c)), el("th"))), body));
  baseCount = `${shown} of ${l.rows.length} records · tap 🔒 on a row to edit it`;
  countEl.textContent = baseCount;
}
async function addRow() {
  let vals = curL().columns.map((_, i) => i === 0 ? query.trim() : "");
  for (;;) {
    const l = curL();
    const r = await form("Add record", l.columns.map((c, i) => fieldSpec(l, i, c, vals[i] || "")), "Save", "Edit fields");
    if (!r) return;
    applyMetas(l, r);
    if (r.extra) { vals = await editColumns([...r]); continue; }
    if (r.some(Boolean)) { l.rows.push([...r]); save(); renderRows(); }
    return;
  }
}
async function editRow(i) {
  const l = curL();
  const r = await form("Edit record", l.columns.map((c, k) => ({ label: c, value: l.rows[i][k] || "" })));
  if (r) { l.rows[i] = r; save(); renderRows(); }
}
async function delRow(i) {
  const row = curL().rows[i];
  const label = row.filter(Boolean).slice(0, 2).join(" - ") || "this record";
  if (await confirmBox(`Delete "${label}"? This cannot be undone.`)) {
    unlocked.delete(row); curL().rows.splice(i, 1); save(); renderRows();
  }
}

/* ---------- zip / office files ---------- */
async function unzip(buf) {
  const dv = new DataView(buf), u8 = new Uint8Array(buf);
  let e = u8.length - 22;
  while (e >= 0 && dv.getUint32(e, true) !== 0x06054b50) e--;
  if (e < 0) throw new Error("This is not a valid xlsx or docx file");
  const n = dv.getUint16(e + 10, true); let p = dv.getUint32(e + 16, true); const out = {};
  for (let i = 0; i < n; i++) {
    const method = dv.getUint16(p + 10, true), cs = dv.getUint32(p + 20, true),
      nl = dv.getUint16(p + 28, true), xl = dv.getUint16(p + 30, true),
      cl = dv.getUint16(p + 32, true), off = dv.getUint32(p + 42, true);
    const name = new TextDecoder().decode(u8.subarray(p + 46, p + 46 + nl));
    const start = off + 30 + dv.getUint16(off + 26, true) + dv.getUint16(off + 28, true);
    out[name] = { method, raw: u8.subarray(start, start + cs) };
    p += 46 + nl + xl + cl;
  }
  return out;
}
async function entryText(ent) {
  if (!ent) return null;
  let data = ent.raw;
  if (ent.method === 8) {
    const s = new Blob([data]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
    data = new Uint8Array(await new Response(s).arrayBuffer());
  }
  return new TextDecoder().decode(data);
}
const crcT = (() => { const t = []; for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc32 = b => { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = crcT[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
function makeZip(files, mime) {
  const enc = new TextEncoder(), parts = [], cd = []; let off = 0, n = 0;
  for (const [name, txt] of Object.entries(files)) {
    const nb = enc.encode(name), data = enc.encode(txt), crc = crc32(data);
    const lh = new DataView(new ArrayBuffer(30));
    lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(6, 0x0800, true);
    lh.setUint32(14, crc, true); lh.setUint32(18, data.length, true); lh.setUint32(22, data.length, true);
    lh.setUint16(26, nb.length, true);
    parts.push(new Uint8Array(lh.buffer), nb, data);
    const ch = new DataView(new ArrayBuffer(46));
    ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true); ch.setUint16(8, 0x0800, true);
    ch.setUint32(16, crc, true); ch.setUint32(20, data.length, true); ch.setUint32(24, data.length, true);
    ch.setUint16(28, nb.length, true); ch.setUint32(42, off, true);
    cd.push(new Uint8Array(ch.buffer), nb);
    off += 30 + nb.length + data.length; n++;
  }
  const size = cd.reduce((s, x) => s + x.length, 0), eo = new DataView(new ArrayBuffer(22));
  eo.setUint32(0, 0x06054b50, true); eo.setUint16(8, n, true); eo.setUint16(10, n, true);
  eo.setUint32(12, size, true); eo.setUint32(16, off, true);
  return new Blob([...parts, ...cd, eo.buffer], { type: mime });
}
const esc = s => String(s).replace(/[<>&"']/g, c => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;", "'": "&apos;" }[c]));
const colName = i => { let s = ""; for (i++; i > 0; i = Math.floor((i - 1) / 26)) s = String.fromCharCode(65 + (i - 1) % 26) + s; return s; };
const REL = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
const PKG = "http://schemas.openxmlformats.org/package/2006/relationships";
const CT = "http://schemas.openxmlformats.org/package/2006/content-types";
const XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';

function buildXlsx(cols, rows) {
  const all = [cols, ...rows];
  const sheet = all.map((r, i) => `<row r="${i + 1}">` + r.map((v, c) =>
    typeof v === "number" ? `<c r="${colName(c)}${i + 1}"><v>${v}</v></c>`
      : `<c r="${colName(c)}${i + 1}" t="inlineStr"><is><t xml:space="preserve">${esc(v)}</t></is></c>`).join("") + "</row>").join("");
  return makeZip({
    "[Content_Types].xml": `${XML}<Types xmlns="${CT}"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>`,
    "_rels/.rels": `${XML}<Relationships xmlns="${PKG}"><Relationship Id="rId1" Type="${REL}/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    "xl/workbook.xml": `${XML}<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="${REL}"><sheets><sheet name="Sheet1" sheetId="1" r:id="rId1"/></sheets></workbook>`,
    "xl/_rels/workbook.xml.rels": `${XML}<Relationships xmlns="${PKG}"><Relationship Id="rId1" Type="${REL}/worksheet" Target="worksheets/sheet1.xml"/></Relationships>`,
    "xl/worksheets/sheet1.xml": `${XML}<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>${sheet}</sheetData></worksheet>`
  }, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
}
function buildDocx(title, cols, rows) {
  const cell = (v, b) => `<w:tc><w:p><w:r>${b ? "<w:rPr><w:b/></w:rPr>" : ""}<w:t xml:space="preserve">${esc(v)}</w:t></w:r></w:p></w:tc>`;
  const line = (r, b) => `<w:tr>${r.map(v => cell(v, b)).join("")}</w:tr>`;
  const bd = ["top", "left", "bottom", "right", "insideH", "insideV"].map(s => `<w:${s} w:val="single" w:sz="4" w:color="808080"/>`).join("");
  const body = `<w:p><w:r><w:rPr><w:b/><w:sz w:val="32"/></w:rPr><w:t xml:space="preserve">${esc(title)}</w:t></w:r></w:p>` +
    `<w:tbl><w:tblPr><w:tblW w:w="5000" w:type="pct"/><w:tblBorders>${bd}</w:tblBorders></w:tblPr><w:tblGrid>${cols.map(() => '<w:gridCol w:w="2000"/>').join("")}</w:tblGrid>` +
    line(cols, true) + rows.map(r => line(cols.map((_, i) => r[i] || ""), false)).join("") + "</w:tbl><w:p/>";
  return makeZip({
    "[Content_Types].xml": `${XML}<Types xmlns="${CT}"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>`,
    "_rels/.rels": `${XML}<Relationships xmlns="${PKG}"><Relationship Id="rId1" Type="${REL}/officeDocument" Target="word/document.xml"/></Relationships>`,
    "word/document.xml": `${XML}<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${body}</w:body></w:document>`
  }, "application/vnd.openxmlformats-officedocument.wordprocessingml.document");
}
function download(blob, name) {
  const a = el("a", { href: URL.createObjectURL(blob), download: name });
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
const parseXml = s => new DOMParser().parseFromString(s, "application/xml");

async function readXlsx(files) {
  const ss = await entryText(files["xl/sharedStrings.xml"]);
  const shared = ss ? [...parseXml(ss).getElementsByTagName("si")].map(si =>
    [...si.getElementsByTagName("t")].map(t => t.textContent).join("")) : [];
  const key = Object.keys(files).filter(k => /^xl\/worksheets\/sheet\d+\.xml$/.test(k)).sort()[0];
  if (!key) throw new Error("No sheet found");
  const doc = parseXml(await entryText(files[key]));
  return [...doc.getElementsByTagName("row")].map(r => {
    const row = [];
    for (const c of r.getElementsByTagName("c")) {
      const ref = (c.getAttribute("r") || "").replace(/\d+/g, "");
      let idx = 0; for (const ch of ref) idx = idx * 26 + ch.charCodeAt(0) - 64;
      idx = idx ? idx - 1 : row.length;
      const t = c.getAttribute("t"), v = c.getElementsByTagName("v")[0];
      let val = "";
      if (t === "s" && v) val = shared[+v.textContent] || "";
      else if (t === "inlineStr") val = [...c.getElementsByTagName("t")].map(x => x.textContent).join("");
      else if (v) val = v.textContent;
      row[idx] = val.trim();
    }
    return Array.from(row, x => x || "");
  });
}
async function readDocx(files) {
  const doc = parseXml(await entryText(files["word/document.xml"]));
  const text = n => [...n.getElementsByTagName("w:t")].map(t => t.textContent).join("").trim();
  const tbl = doc.getElementsByTagName("w:tbl")[0];
  if (tbl) return { rows: [...tbl.getElementsByTagName("w:tr")].map(tr => [...tr.getElementsByTagName("w:tc")].map(text)), header: true };
  return { rows: [...doc.getElementsByTagName("w:p")].map(p => [text(p)]).filter(r => r[0]), header: false };
}

async function importFile() {
  const inp = el("input", { type: "file", accept: ".xlsx,.docx" });
  inp.onchange = async () => {
    const f = inp.files[0]; if (!f) return;
    try {
      const files = await unzip(await f.arrayBuffer());
      let rows, header = true;
      if (files["word/document.xml"]) ({ rows, header } = await readDocx(files));
      else rows = await readXlsx(files);
      rows = rows.filter(r => r.some(Boolean));
      if (!rows.length) return toast("No data found in the file");
      const l = curL();
      let head = null, body = rows;
      if (header) { head = rows[0].map((h, i) => h || `Column ${i + 1}`); body = rows.slice(1); }
      if (!l.rows.length && head) { l.columns = head; l.meta = []; }
      const n = l.columns.length;
      let map;
      if (head) {
        const low = l.columns.map(c => c.toLowerCase());
        map = head.map(h => { const i = low.indexOf(h.toLowerCase()); return i < 0 ? null : i; });
        if (map.every(m => m === null)) map = head.map((_, i) => i);
      } else map = body[0].map((_, i) => i);
      const seen = new Set(l.rows.map(r => JSON.stringify(r)));
      let added = 0;
      for (const r of body) {
        const row = Array(n).fill("");
        map.forEach((dst, src) => { if (dst !== null && dst < n && r[src] != null) row[dst] = r[src]; });
        const k = JSON.stringify(row);
        if (!seen.has(k)) { seen.add(k); l.rows.push(row); added++; }
      }
      save(); renderWork(); toast(`Added ${added} record(s)`);
    } catch (e) { toast("Import failed: " + e.message); }
  };
  inp.click();
}
async function exportFile() {
  const l = curL();
  const rows = l.rows.filter(r => matches(query, r));
  const fmt = await modal((d, close) => d.append(el("h3", {}, "Export as"),
    el("div", { class: "btns" },
      el("button", { onclick: () => close(null) }, "Cancel"),
      el("button", { onclick: () => close("docx") }, "Word (.docx)"),
      el("button", { class: "primary", onclick: () => close("xlsx") }, "Excel (.xlsx)"))));
  if (!fmt) return;
  const title = `${D.types[curType].name || curType} - ${curList}`;
  download(fmt === "xlsx" ? buildXlsx(l.columns, rows) : buildDocx(title, l.columns, rows), `${curList}.${fmt}`);
  toast(`Exported ${rows.length} record(s)`);
}

/* ---------- colors, field types, dropdown lists ---------- */
function contrast(hex) {
  const h = (hex || "#000000").replace("#", "");
  const [r, g, b] = [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16) || 0);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.62 ? "#111111" : "#ffffff";
}
const searchStyle = l => l.searchColor ? `background:${l.searchColor};color:${contrast(l.searchColor)};border-color:${l.searchColor}` : "";
function today() {
  const d = new Date(), p = n => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
function metaOf(l, i) {
  const m = (l.meta || [])[i];
  if (m) return m;
  return { type: /date|تاريخ/i.test(l.columns[i]) ? "date" : "text", options: [] };
}
function ensureMeta(l, i) {
  l.meta = l.meta || [];
  while (l.meta.length <= i) l.meta.push(null);
  if (!l.meta[i]) l.meta[i] = { type: metaOf(l, i).type, options: [] };
  return l.meta[i];
}
const parseOpts = t => [...new Set(t.split("\n").map(s => s.trim()).filter(Boolean))];
function fieldSpec(l, i, label, value) {
  const m = metaOf(l, i);
  return { label, value, kind: m.type, options: m.options || [], dd: m.type !== "date" };
}
function applyMetas(l, r) {
  (r.metas || []).forEach((m, i) => {
    if (!m) return;
    const cur = metaOf(l, i);
    if (m.type !== cur.type || JSON.stringify(m.options) !== JSON.stringify(cur.options || [])) {
      ensureMeta(l, i);
      l.meta[i] = { type: m.type, options: m.options };
    }
  });
  save();
}
function fieldControl(f) {
  const input = el("input", { value: f.value || "", type: f.type || "text" });
  if (f.kind === "date") {
    const b = el("button", { type: "button", class: "mini", onclick: () => { input.value = today(); } }, "📅 Today");
    return { input, node: el("div", { class: "row" }, input, b) };
  }
  if (!f.dd) return { input, node: input };
  const ta = el("textarea", { rows: 4, placeholder: "Type the names for this dropdown, one per line" });
  ta.value = (f.options || []).join("\n");
  const chk = el("input", { type: "checkbox" });
  chk.checked = f.kind === "list";
  const alwaysShow = D.settings.ddShowEditor === true;
  const edBtn = el("button", { type: "button", class: "mini", onclick: () => {
    ta.style.display = ta.style.display === "none" ? "block" : "none";
    if (ta.style.display === "block") ta.focus();
  } }, "✎ Edit names");
  const sync = () => {
    edBtn.style.display = chk.checked ? "" : "none";
    ta.style.display = chk.checked && (alwaysShow || !parseOpts(ta.value).length) ? "block" : "none";
  };
  chk.addEventListener("change", () => { sync(); if (ta.style.display === "block") ta.focus(); });
  sync();
  const sg = suggest(input, {
    enabled: () => chk.checked,
    getOptions: () => parseOpts(ta.value),
    onAdd: t => { ta.value = (ta.value.trim() ? ta.value.trim() + "\n" : "") + t; }
  });
  const toggle = el("label", { class: "chk" }, chk, " Dropdown list for this field");
  return { input, node: el("div", {}, sg, el("div", { class: "row", style: "justify-content:space-between" }, toggle, edBtn), ta),
    getMeta: () => ({ type: chk.checked ? "list" : "text", options: parseOpts(ta.value) }) };
}
function rankOptions(all, q) {
  const qs = normalize(q).split(" ").filter(Boolean);
  if (!qs.length) return [...all];
  return all.map(o => {
    const words = normalize(o).split(" ");
    const pre = qs.every(t => words.some(w => w.startsWith(t)));
    const s = pre ? (words[0].startsWith(qs[0]) ? 0 : 0.5) : (matches(q, [o]) ? 1 : 2);
    return { o, s };
  }).filter(x => x.s < 2).sort((a, b) => a.s - b.s).map(x => x.o);
}
function suggest(input, f) {
  const box = el("ul", { class: "suggest" });
  box.hidden = true;
  let items = [], hi = -1;
  const mark = () => [...box.children].forEach((li, i) => li.classList.toggle("hi", i === hi));
  const pick = it => { input.value = it.t; if (it.add) f.onAdd(it.t); box.hidden = true; };
  const show = fromClick => {
    if (!f.enabled()) { box.hidden = true; return; }
    const all = f.getOptions(), q = input.value.trim();
    if (fromClick === true && !q && D.settings.ddOpenOnClick !== true) { box.hidden = true; return; }
    const opts = rankOptions(all, q).slice(0, 12);
    items = opts.map(t => ({ t }));
    if (q && !all.some(o => nk(o) === nk(q))) items.push({ t: q, add: true });
    hi = -1;
    box.replaceChildren(...items.map(it => el("li", { onmousedown: e => { e.preventDefault(); pick(it); } },
      it.add ? `＋ Add "${it.t}" to this list` : it.t)));
    box.hidden = !items.length;
  };
  input.addEventListener("input", () => show());
  input.addEventListener("focus", () => show(true));
  input.addEventListener("click", () => show(true));
  input.addEventListener("blur", () => setTimeout(() => { box.hidden = true; }, 120));
  input.addEventListener("keydown", e => {
    if (box.hidden || !items.length) return;
    if (e.key === "ArrowDown") { e.preventDefault(); hi = (hi + 1) % items.length; mark(); }
    else if (e.key === "ArrowUp") { e.preventDefault(); hi = (hi - 1 + items.length) % items.length; mark(); }
    else if (e.key === "Enter" && hi >= 0) { e.preventDefault(); pick(items[hi]); }
    else if (e.key === "Escape") { e.preventDefault(); box.hidden = true; }
  });
  input.setAttribute("autocomplete", "off");
  return el("div", { class: "sugwrap" }, input, box);
}
function colorField(label, val) {
  const st = { v: val || "" };
  const inp = el("input", { type: "color", value: st.v || "#2563eb" });
  const note = el("span", { class: "hint" }, st.v ? "" : "default");
  inp.addEventListener("input", () => { st.v = inp.value; note.textContent = ""; });
  const reset = el("button", { type: "button", class: "mini", onclick: () => { st.v = ""; note.textContent = "default"; } }, "Reset");
  return { st, node: el("label", {}, label, el("div", { class: "row" }, inp, reset, note)) };
}
function openListOptions() {
  const l = curL();
  if (!l) return toast("Select a list first");
  modal((d, close) => {
    const lc = colorField("List color", l.color), sc = colorField("Search bar color", l.searchColor);
    const rows = l.columns.map((c, i) => {
      const m = metaOf(l, i);
      const sel = el("select", {}, [["text", "Text"], ["date", "Date (with Today button)"], ["list", "Dropdown list"]]
        .map(([v, t]) => el("option", { value: v, ...(v === m.type ? { selected: "" } : {}) }, t)));
      const ta = el("textarea", { rows: 4, placeholder: "One option per line" });
      ta.value = (m.options || []).join("\n");
      const sync = () => { ta.style.display = sel.value === "list" ? "block" : "none"; };
      sel.addEventListener("change", sync); sync();
      return { sel, ta, node: el("div", { class: "fld" }, el("b", {}, c), sel, ta) };
    });
    d.append(el("h3", {}, `Options - ${curList}`), lc.node, sc.node,
      el("h3", {}, "Fields in the Add form"),
      el("div", { class: "fields" }, rows.map(r => r.node)),
      el("div", { class: "btns" },
        el("button", { onclick: () => close(null) }, "Cancel"),
        el("button", { class: "primary", onclick: () => {
          l.color = lc.st.v; l.searchColor = sc.st.v;
          l.meta = rows.map(r => {
            const type = r.sel.value;
            const options = type === "list" ? [...new Set(r.ta.value.split("\n").map(s => s.trim()).filter(Boolean))] : [];
            return { type, options };
          });
          save(); close(null); renderMain();
        } }, "Apply")));
  });
}

/* ---------- summary by week / month ---------- */
const latin = s => String(s == null ? "" : s).replace(/[٠-٩]/g, d => "٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace("٫", ".");
const isoDate = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
function parseDate(v) {
  const s = latin(v).trim();
  if (!s) return null;
  let m, y, mo, d;
  if ((m = s.match(/^(\d{4})[-\/.](\d{1,2})[-\/.](\d{1,2})/))) { y = +m[1]; mo = +m[2]; d = +m[3]; }
  else if ((m = s.match(/^(\d{1,2})[-\/.](\d{1,2})[-\/.](\d{4})/))) { d = +m[1]; mo = +m[2]; y = +m[3]; }
  else if (/^\d{5}(\.\d+)?$/.test(s) && +s > 20000 && +s < 80000) {
    const t = new Date(Date.UTC(1899, 11, 30) + Math.floor(+s) * 864e5);
    y = t.getUTCFullYear(); mo = t.getUTCMonth() + 1; d = t.getUTCDate();
  } else return null;
  const dt = new Date(y, mo - 1, d);
  return dt.getMonth() === mo - 1 ? dt : null;
}
function parseNum(v) {
  let s = latin(v).trim().replace(/^[^\d\-.]+|[^\d]+$/g, "").replace(/[,٬\s]/g, "");
  return /^-?\d+(\.\d+)?$/.test(s) ? parseFloat(s) : null;
}
const fmtNum = n => (Math.round(n * 100) / 100).toLocaleString("en-US", { maximumFractionDigits: 2 });
function levelDefs(ws) {
  const rawStart = d => new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() - ws + 7) % 7));
  const weekStart = d => {
    const st = rawStart(d), first = new Date(d.getFullYear(), d.getMonth(), 1);
    return st < first ? first : st;
  };
  const weekEnd = d => {
    const r = rawStart(d), en = new Date(r.getFullYear(), r.getMonth(), r.getDate() + 6);
    const last = new Date(d.getFullYear(), d.getMonth() + 1, 0);
    return en > last ? last : en;
  };
  const mname = d => d.toLocaleString("en", { month: "long" });
  return {
    day: { id: isoDate, label: d => `${isoDate(d)} ${d.toLocaleString("en", { weekday: "short" })}`, short: isoDate, title: "Day" },
    week: { id: d => isoDate(weekStart(d)),
      label: d => `${isoDate(weekStart(d))} → ${isoDate(weekEnd(d))}`,
      short: d => `${isoDate(weekStart(d)).slice(5)}→${isoDate(weekEnd(d)).slice(5)}`, title: "Week total" },
    month: { id: d => isoDate(d).slice(0, 7), label: d => `${isoDate(d).slice(0, 7)} (${mname(d)})`, short: d => isoDate(d).slice(0, 7), title: "Month total" },
    year: { id: d => String(d.getFullYear()), label: d => String(d.getFullYear()), short: d => String(d.getFullYear()), title: "Year total" }
  };
}
function buildSummary(rows, di, cols, mode, ws) {
  const L = levelDefs(ws);
  const levels = { day: [L.day, L.week, L.month], week: [L.week, L.month], month: [L.month], year: [L.year] }[mode];
  const days = new Map(); let skipped = 0;
  for (const r of rows) {
    const dt = parseDate(r[di]);
    if (!dt) { skipped++; continue; }
    const k = isoDate(dt), g = days.get(k) || { dt, count: 0, sums: cols.map(() => 0) };
    g.count++;
    cols.forEach((c, j) => { const n = parseNum(r[c]); if (n !== null) g.sums[j] += n; });
    days.set(k, g);
  }
  const out = [], cur = levels.map(() => null);
  const flush = k => {
    const c = cur[k]; if (!c) return;
    out.push({ type: k === 0 ? "item" : "sub", label: k === 0 ? c.label : `${levels[k].title}  ${c.label}`,
      short: c.short, count: c.count, sums: c.sums, sub: k !== 0 });
    cur[k] = null;
  };
  const total = { type: "total", label: "Grand total", count: 0, sums: cols.map(() => 0) };
  [...days.entries()].sort((a, b) => a[0] < b[0] ? -1 : 1).forEach(([, day]) => {
    const ids = levels.map(Lv => Lv.id(day.dt));
    let hi = -1;
    levels.forEach((_, k) => { if (cur[k] && cur[k].id !== ids[k]) hi = k; });
    for (let j = 0; j <= hi; j++) flush(j);
    levels.forEach((Lv, k) => {
      if (!cur[k]) cur[k] = { id: ids[k], label: Lv.label(day.dt), short: Lv.short(day.dt), count: 0, sums: cols.map(() => 0) };
      cur[k].count += day.count; day.sums.forEach((v, j) => { cur[k].sums[j] += v; });
    });
    total.count += day.count; day.sums.forEach((v, j) => { total.sums[j] += v; });
  });
  levels.forEach((_, k) => flush(k));
  if (out.length) out.push(total);
  return { out, skipped };
}
const PALETTE = ["#2563eb", "#16a34a", "#f59e0b", "#dc2626", "#8b5cf6", "#0891b2", "#db2777", "#65a30d"];
function drawChart(cv, labels, series, type) {
  const dpr = window.devicePixelRatio || 1, W = Math.max(320, cv.parentElement.clientWidth || 700), H = 320;
  cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + "px"; cv.style.height = H + "px";
  const g = cv.getContext("2d"); g.setTransform(dpr, 0, 0, dpr, 0, 0);
  const root = getComputedStyle(document.documentElement), fg = getComputedStyle(document.body).color;
  g.fillStyle = root.getPropertyValue("--panel").trim() || "#fff"; g.fillRect(0, 0, W, H);
  g.font = `12px ${getComputedStyle(document.body).fontFamily}`; g.textBaseline = "middle";
  const all = series.flatMap(s => s.vals);
  if (!labels.length || !all.length) { g.fillStyle = fg; g.fillText("No data to chart", 12, 20); return; }
  const pad = { l: 64, r: 14, t: 36, b: 64 }, gridC = root.getPropertyValue("--head").trim() || "#ddd";
  let max = Math.max(0, ...all), min = Math.min(0, ...all);
  if (max === min) max = min + 1;
  const iw = W - pad.l - pad.r, ih = H - pad.t - pad.b, n = labels.length, band = iw / n;
  const y = v => pad.t + ih * (1 - (v - min) / (max - min));
  g.lineWidth = 1; g.strokeStyle = gridC; g.fillStyle = fg; g.textAlign = "right";
  for (let k = 0; k <= 4; k++) {
    const v = min + (max - min) * k / 4, yy = y(v);
    g.beginPath(); g.moveTo(pad.l, yy); g.lineTo(W - pad.r, yy); g.stroke(); g.fillText(fmtNum(v), pad.l - 6, yy);
  }
  const step = Math.max(1, Math.ceil(n / 24));
  labels.forEach((t, i) => {
    if (i % step) return;
    g.save(); g.translate(pad.l + band * (i + 0.5), H - pad.b + 12); g.rotate(-Math.PI / 4);
    g.textAlign = "right"; g.fillStyle = fg; g.fillText(t.length > 14 ? t.slice(0, 13) + "…" : t, 0, 0); g.restore();
  });
  g.strokeStyle = fg; g.beginPath(); g.moveTo(pad.l, y(0)); g.lineTo(W - pad.r, y(0)); g.stroke();
  series.forEach((s, si) => {
    const col = PALETTE[si % PALETTE.length]; g.fillStyle = col; g.strokeStyle = col;
    if (type === "line") {
      g.lineWidth = 2; g.beginPath();
      s.vals.forEach((v, i) => { const x = pad.l + band * (i + 0.5); if (i) g.lineTo(x, y(v)); else g.moveTo(x, y(v)); });
      g.stroke();
      s.vals.forEach((v, i) => { g.beginPath(); g.arc(pad.l + band * (i + 0.5), y(v), 3, 0, 7); g.fill(); });
    } else {
      const bw = band * 0.8 / series.length;
      s.vals.forEach((v, i) => {
        const x = pad.l + band * i + band * 0.1 + bw * si, y0 = y(0), y1 = y(v);
        g.fillRect(x, Math.min(y0, y1), Math.max(1, bw - 1), Math.abs(y0 - y1));
      });
    }
  });
  g.textAlign = "left"; let lx = pad.l;
  series.forEach((s, si) => {
    g.fillStyle = PALETTE[si % PALETTE.length]; g.fillRect(lx, 10, 12, 12);
    g.fillStyle = fg; g.fillText(s.name, lx + 17, 16); lx += 17 + g.measureText(s.name).width + 18;
  });
}
function openSummary() {
  const l = curL(); if (!l) return;
  const rows = l.rows.filter(r => matches(query, r));
  const stats = l.columns.map((_, c) => {
    const vals = rows.map(r => r[c]).filter(v => String(v || "").trim()), n = vals.length || 1;
    return { d: vals.filter(v => parseDate(v)).length / n, n: vals.filter(v => parseNum(v) !== null).length / n };
  });
  let dc = l.columns.findIndex((_, i) => metaOf(l, i).type === "date");
  if (dc < 0) { const best = stats.reduce((b, s, i) => s.d > stats[b].d ? i : b, 0); dc = stats[best].d >= 0.6 ? best : 0; }
  const phoneLike = /phone|mobile|tel|id|رقم|موبايل|تليفون|هاتف/i;
  const pre = new Set(l.columns.map((_, i) => i).filter(i => i !== dc && stats[i].n >= 0.6 && !phoneLike.test(l.columns[i])));
  modal((d, close) => {
    d.style.width = "min(96vw, 60rem)"; d.dataset.modeless = "1"; d.classList.add("resizable");
    const opt = (v, t, s) => el("option", { value: v, ...(s ? { selected: "" } : {}) }, t);
    const dateSel = el("select", {}, l.columns.map((c, i) => opt(i, c, i === dc)));
    const modeSel = el("select", {}, [["day", "Day (+ week and month totals)"], ["week", "Week (+ month totals)"], ["month", "Month"], ["year", "Year"]].map(([v, t]) => opt(v, t)));
    const showSel = el("select", {}, [["each", "Each column separately"], ["all", "All columns combined"], ["both", "Both"]].map(([v, t]) => opt(v, t)));
    const wsSel = el("select", {}, [["1", "Monday"], ["6", "Saturday"], ["0", "Sunday"]].map(([v, t]) => opt(v, t)));
    const typeSel = el("select", {}, [["bar", "Bars"], ["line", "Lines"]].map(([v, t]) => opt(v, t)));
    const boxes = l.columns.map((c, i) => {
      const cb = el("input", { type: "checkbox" }); cb.checked = pre.has(i);
      cb.addEventListener("change", refresh);
      return { i, cb, node: el("label", { class: "chip pick" }, cb, " " + c) };
    });
    const setAll = v => { boxes.forEach(b => { b.cb.checked = v; }); refresh(); };
    const out = el("div", { class: "scroll sum" }), cv = el("canvas"), chartBox = el("div", { class: "chartbox" }, cv), note = el("div", { class: "count" });
    const tabT = el("button", { class: "primary", onclick: () => setView("table") }, "Table");
    const tabC = el("button", { onclick: () => setView("chart") }, "Chart");
    let view = "table", data = [];
    const setView = v => { view = v; tabT.className = v === "table" ? "primary" : ""; tabC.className = v === "chart" ? "primary" : ""; refresh(); };
    function refresh() {
      const di = +dateSel.value;
      boxes.forEach(b => { b.node.style.display = b.i === di ? "none" : ""; });
      const cols = boxes.filter(b => b.i !== di && b.cb.checked).map(b => b.i);
      const res = buildSummary(rows, di, cols, modeSel.value, +wsSel.value), show = showSel.value, ms = [];
      if (cols.length) {
        if (show !== "all") cols.forEach((c, j) => ms.push({ name: l.columns[c], f: r => r.sums[j] }));
        if (show !== "each" && !(show === "both" && cols.length === 1)) ms.push({ name: cols.length > 1 ? "Combined" : "Total", f: r => r.sums.reduce((a, b) => a + b, 0) });
      }
      const head = ["Period", "Records", ...ms.map(m => m.name)];
      data = [head, ...res.out.map(r => [r.label, r.count, ...ms.map(m => Math.round(m.f(r) * 100) / 100)])];
      out.replaceChildren(el("table", {},
        el("thead", {}, el("tr", {}, head.map(h => el("th", {}, h)))),
        el("tbody", {}, res.out.map(r => el("tr", { class: "r-" + (r.type === "sub" ? "sub " + (r.label.startsWith("Week") ? "wk" : "mo") : r.type) },
          el("td", {}, r.label), el("td", {}, String(r.count)), ms.map(m => el("td", {}, fmtNum(m.f(r)))))))));
      note.textContent = `${rows.length} record(s) from the current search` + (res.skipped ? ` · ${res.skipped} skipped (no valid date)` : "") +
        (modeSel.value === "month" || modeSel.value === "year" ? "" : " · weeks restart on the 1st of each month");
      wsSel.parentElement.style.display = modeSel.value === "month" || modeSel.value === "year" ? "none" : "";
      out.style.display = view === "table" ? "" : "none";
      chartBox.style.display = view === "chart" ? "block" : "none";
      typeSel.style.display = view === "chart" ? "" : "none";
      imgBtn.style.display = view === "chart" ? "" : "none";
      if (view === "chart") {
        const items = res.out.filter(r => r.type === "item");
        const series = ms.length ? ms.map(m => ({ name: m.name, vals: items.map(r => m.f(r)) })) : [{ name: "Records", vals: items.map(r => r.count) }];
        drawChart(cv, items.map(r => r.short), series, typeSel.value);
      }
    }
    const imgBtn = el("button", { onclick: () => cv.toBlob(b => download(b, `chart-${curList}.png`)) }, "🖼 Save image");
    [dateSel, modeSel, showSel, wsSel, typeSel].forEach(s => s.addEventListener("change", refresh));
    const fld = (t, n) => el("div", { class: "field" }, el("span", { class: "lbl" }, t), n);
    d.append(el("h3", {}, `Summary - ${curList}`),
      el("div", { class: "grid2" }, fld("Date column", dateSel), fld("Group by", modeSel), fld("Show", showSel), fld("Week starts on", wsSel)),
      el("div", { class: "lbl" }, "Columns to add up  ",
        el("button", { class: "mini", onclick: () => setAll(true) }, "All"), " ", el("button", { class: "mini", onclick: () => setAll(false) }, "None")),
      el("div", { class: "chips" }, boxes.map(b => b.node)),
      el("div", { class: "btns", style: "justify-content:flex-start" }, tabT, tabC, typeSel, imgBtn),
      out, chartBox, note,
      el("div", { class: "btns" },
        el("button", { onclick: async () => { await navigator.clipboard.writeText(data.map(r => r.join("\t")).join("\n")).catch(() => {}); toast("Summary copied"); } }, "📋 Copy"),
        el("button", { onclick: () => download(buildXlsx(data[0], data.slice(1)), `summary-${curList}.xlsx`) }, "💾 Excel"),
        el("button", { class: "primary", onclick: () => close(null) }, "Close")));
    refresh();
    setTimeout(refresh, 60);
  });
}

/* ---------- table selection tools ---------- */
let ctxEl = null;
function closeMenu() { if (ctxEl) { ctxEl.remove(); ctxEl = null; } }
function showMenu(x, y, entries) {
  closeMenu();
  const m = el("ul", { class: "ctx" }, entries.map(([t, fn]) => el("li", { onclick: () => { closeMenu(); fn(); } }, t)));
  m.style.left = Math.max(4, Math.min(x, innerWidth - 200)) + "px";
  m.style.top = Math.max(4, Math.min(y, innerHeight - 140)) + "px";
  document.body.append(m); ctxEl = m;
}
function copySel() {
  navigator.clipboard.writeText(selectedText()).then(() => toast("Copied")).catch(() => {});
}
function selectAll() {
  const tds = [...tableWrap.querySelectorAll("td[data-vr]")];
  if (!tds.length) return;
  cellSel = { r1: 0, c1: 0, r2: tds.reduce((m, t) => Math.max(m, +t.dataset.vr), 0), c2: tds.reduce((m, t) => Math.max(m, +t.dataset.c), 0) };
  paintSel();
}
function tableMenu(e) {
  const td = e.target.closest("td[data-vr]");
  if (!td) return;
  e.preventDefault();
  const vr = +td.dataset.vr, c = +td.dataset.c, rc = cellSel && normRect(cellSel);
  if (!(rc && vr >= rc.r1 && vr <= rc.r2 && c >= rc.c1 && c <= rc.c2)) { cellSel = { r1: vr, c1: c, r2: vr, c2: c }; paintSel(); }
  showMenu(e.clientX, e.clientY, [["📋 Copy", copySel], ["📝 Send to note…", () => sendToNote()], ["▦ Select all", selectAll]]);
}
async function sendToNote() {
  if (!cellSel) return toast("Select cells first: click and drag over them");
  const t = D.types[curType], items = notesOf(t), l = curL(), rc = normRect(cellSel), body = selectedText();
  const pick = await modal((d, close) => {
    const chk = el("input", { type: "checkbox" });
    const out = v => close({ v, head: chk.checked });
    d.append(el("h3", {}, "Send to note"),
      el("ul", { class: "mlist" }, items.length
        ? items.map((n, i) => el("li", { onclick: () => out(i) }, n.title))
        : [el("li", { style: "opacity:.6;cursor:default" }, "No notes yet")]),
      el("label", { class: "chk" }, chk, " Include column titles"),
      el("div", { class: "btns" },
        el("button", { onclick: () => close(null) }, "Cancel"),
        el("button", { class: "primary", onclick: () => out("new") }, "＋ New note")));
  });
  if (!pick) return;
  let idx = pick.v;
  if (idx === "new") {
    const r = await form("New note", [{ label: "Title", value: `Note ${items.length + 1}` }]);
    if (!r || !r[0]) return;
    items.push({ title: r[0], text: "", at: Date.now() }); idx = items.length - 1;
  }
  const text = (pick.head ? l.columns.slice(rc.c1, rc.c2 + 1).join("\t") + "\n" : "") + body;
  const n = items[idx];
  n.text = (n.text.trim() ? n.text.replace(/\s+$/, "") + "\n" : "") + text;
  save(); noteBadge(notesBtnEl);
  if (notesApi) notesApi.select(idx);
  toast(`Sent to "${n.title}"`);
}

/* ---------- notes ---------- */
let floatEl = null, notesApi = null;
function notesOf(t) {
  if (!Array.isArray(t.noteItems)) {
    t.noteItems = (t.notes || "").trim() ? [{ text: t.notes, at: Date.now() }] : [];
    delete t.notes;
  }
  t.noteItems.forEach((n, i) => { if (!n.title) n.title = `Note ${i + 1}`; });
  return t.noteItems;
}
function noteBadge(btn) {
  if (!btn) return;
  const n = curType ? notesOf(D.types[curType]).length : 0;
  btn.dataset.n = n ? String(n) : "";
  btn.classList.toggle("has", n > 0);
}
function notesPanel() {
  const t = D.types[curType], items = notesOf(t);
  let cur = items.length ? 0 : -1;
  const ul = el("ul", { class: "nlist" });
  const ta = el("textarea", { rows: 14 });
  ta.addEventListener("input", () => { if (cur >= 0) { items[cur].text = ta.value; save(); } });
  const sync = () => {
    ul.replaceChildren(...(items.length
      ? items.map((n, i) => el("li", { class: i === cur ? "sel" : "", onclick: () => { cur = i; sync(); } }, n.title))
      : [el("li", { style: "opacity:.6;cursor:default" }, "No notes yet")]));
    ta.disabled = cur < 0;
    ta.value = cur >= 0 ? items[cur].text : "";
    ta.placeholder = cur >= 0 ? "Write here. It saves automatically." : "Press ＋ New to create a note";
    noteBadge(notesBtnEl);
  };
  const add = async () => {
    const r = await form("New note", [{ label: "Title", value: `Note ${items.length + 1}` }]);
    if (r && r[0]) { items.push({ title: r[0], text: "", at: Date.now() }); cur = items.length - 1; save(); sync(); ta.focus(); }
  };
  const rename = async () => {
    if (cur < 0) return;
    const r = await form("Rename note", [{ label: "Title", value: items[cur].title }]);
    if (r && r[0]) { items[cur].title = r[0]; save(); sync(); }
  };
  const del = async () => {
    if (cur < 0) return;
    if (await confirmBox(`Delete note "${items[cur].title}"?`)) {
      items.splice(cur, 1); cur = Math.min(cur, items.length - 1); save(); sync();
    }
  };
  const node = el("div", { class: "npanel" }, el("div", { class: "ngrid" },
    el("div", {}, ul,
      el("div", { class: "btns", style: "justify-content:flex-start;margin-top:.4rem" },
        el("button", { onclick: add }, "＋ New"), el("button", { onclick: rename }, "✎ Rename"), el("button", { onclick: del }, "− Delete"))),
    ta));
  notesApi = { select: i => { cur = i; sync(); } };
  sync();
  return node;
}
function closeFloat() { if (floatEl) { floatEl.remove(); floatEl = null; notesApi = null; } }
function fillFloat() {
  const t = D.types[curType];
  const head = el("div", { class: "fhead" }, el("span", {}, `📝 Notes - ${t.name || curType}`),
    el("button", { class: "mini", title: "Close", onclick: closeFloat }, "✕"));
  floatEl.replaceChildren(head, notesPanel());
  head.addEventListener("pointerdown", e => {
    if (e.target.closest("button")) return;
    const sx = e.clientX, sy = e.clientY, r = floatEl.getBoundingClientRect();
    head.setPointerCapture(e.pointerId);
    const move = ev => {
      floatEl.style.left = Math.max(-r.width + 90, Math.min(innerWidth - 90, r.left + ev.clientX - sx)) + "px";
      floatEl.style.top = Math.max(0, Math.min(innerHeight - 40, r.top + ev.clientY - sy)) + "px";
    };
    const up = () => { head.removeEventListener("pointermove", move); head.removeEventListener("pointerup", up); savePos(); };
    head.addEventListener("pointermove", move); head.addEventListener("pointerup", up);
  });
}
function savePos() {
  if (!floatEl) return;
  const r = floatEl.getBoundingClientRect();
  D.settings.notesPos = { x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) };
  save();
}
function refreshFloat() {
  if (!floatEl) return;
  if (!curType || D.settings.floatNotes === false) closeFloat(); else fillFloat();
}
function openNotes(toggle) {
  if (!curType) return;
  if (D.settings.floatNotes !== false) {
    if (floatEl) { if (toggle) closeFloat(); return; }
    const p = D.settings.notesPos || { x: Math.max(20, innerWidth - 520), y: 90, w: 480, h: 420 };
    floatEl = el("div", { class: "floatnotes" });
    floatEl.style.cssText = `left:${p.x}px;top:${p.y}px;width:${p.w}px;height:${p.h}px`;
    fillFloat();
    document.body.append(floatEl);
    let tm; new ResizeObserver(() => { clearTimeout(tm); tm = setTimeout(savePos, 400); }).observe(floatEl);
    return;
  }
  modal((d, close) => {
    d.style.width = "min(96vw, 46rem)"; d.dataset.modeless = "1";
    d.addEventListener("close", () => { notesApi = null; });
    d.append(el("h3", {}, `Notes - ${D.types[curType].name || curType}`), notesPanel(),
      el("div", { class: "btns" }, el("button", { class: "primary", onclick: () => close(null) }, "Close")));
  });
}

/* ---------- cloud: OneDrive and email ---------- */
const MS_AUTH = "https://login.microsoftonline.com/common/oauth2/v2.0/authorize";
const MS_TOKEN = "https://login.microsoftonline.com/common/oauth2/v2.0/token";
const GRAPH = "https://graph.microsoft.com/v1.0";
const TKEY = "cm_ms_token";
let pendingMsg = "";
const msCfg = () => (D.settings.ms = D.settings.ms || {});
const redirectUri = () => location.origin + location.pathname.replace(/index\.html$/, "");
const msTokenInfo = () => { try { return JSON.parse(localStorage.getItem(TKEY)); } catch { return null; } };
const b64url = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
function msScopes() {
  const c = msCfg();
  return ["User.Read", c.account === "work" ? "Files.ReadWrite" : "Files.ReadWrite.AppFolder", "offline_access", ...(c.useMail ? ["Mail.Send"] : [])].join(" ");
}
function exportSettings() {
  const clean = v => {
    if (Array.isArray(v)) return v.map(clean);
    if (v && typeof v === "object") { const o = {}; for (const [k, x] of Object.entries(v)) if (!/token|secret|password/i.test(k)) o[k] = clean(x); return o; }
    return v;
  };
  const s = clean(JSON.parse(JSON.stringify(D.settings)));
  if (s.auto) { delete s.auto.hash; delete s.auto.last; delete s.auto.status; delete s.auto.folderName; }
  return s;
}
function backupPayload(scope = "data") {
  const o = { app: "campaign-manager", version: 1, scope, date: new Date().toISOString(), types: D.types };
  if (scope === "all") o.settings = exportSettings();
  return { data: JSON.stringify(o), name: `campaign-backup-${new Date().toISOString().slice(0, 10)}${scope === "all" ? "-full" : ""}.json` };
}
function askBackupScope() {
  return modal((d, close) => d.append(el("h3", {}, "What should the backup include?"),
    el("button", { class: "bigopt", onclick: () => close("data") }, el("b", {}, "Data only"),
      el("small", {}, "Campaign types, lists, records and notes.")),
    el("button", { class: "bigopt", onclick: () => close("all") }, el("b", {}, "Data and everything else"),
      el("small", {}, "Also your settings: theme, icon order, user name, Cloud and email setup (Client IDs and email address) and auto backup options. Not your password and not your sign-in.")),
    el("div", { class: "btns" }, el("button", { onclick: () => close(null) }, "Cancel"))));
}
async function offerSettings(j) {
  if (!j || !j.settings || typeof j.settings !== "object") return;
  const yes = await modal((d, close) => d.append(el("h3", {}, "Settings found in this backup"),
    el("p", {}, "This backup also has settings: theme, icon order, user name, Cloud and email setup and auto backup options. Apply them on this device?"),
    el("div", { class: "btns" },
      el("button", { onclick: () => close(false) }, "Data only"),
      el("button", { class: "primary", onclick: () => close(true) }, "Apply settings"))));
  if (!yes) return;
  const inc = JSON.parse(JSON.stringify(j.settings));
  if (!inc.userName) delete inc.userName;
  if (inc.auto) {
    inc.auto = { ...inc.auto, last: 0, hash: "", folderName: "" };
    if (inc.auto.where === "folder") { inc.auto.where = "download"; inc.auto.on = false; }
  }
  Object.assign(D.settings, inc);
  save(); applySettings(); renderMain();
  toast("Settings applied. Connect your account again if you use Cloud and email.");
}
async function msConnect() {
  const c = msCfg();
  if (!c.clientId) return toast("Paste your Application (client) ID first");
  const verifier = b64url(crypto.getRandomValues(new Uint8Array(32)));
  const challenge = b64url(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier)));
  const state = b64url(crypto.getRandomValues(new Uint8Array(12)));
  sessionStorage.setItem("cm_pkce", JSON.stringify({ verifier, state }));
  const q = new URLSearchParams({
    client_id: c.clientId, response_type: "code", redirect_uri: redirectUri(), response_mode: "query",
    scope: msScopes(), state, code_challenge: challenge, code_challenge_method: "S256", prompt: "select_account"
  });
  location.href = `${MS_AUTH}?${q}`;
}
function storeToken(j, extra = {}) {
  const old = msTokenInfo() || {};
  localStorage.setItem(TKEY, JSON.stringify({
    ...old, ...extra, access: j.access_token, refresh: j.refresh_token || old.refresh,
    exp: Date.now() + (j.expires_in - 60) * 1000
  }));
}
async function msHandleRedirect() {
  const p = new URLSearchParams(location.search);
  if (!p.has("code") && !p.has("error")) return;
  const saved = JSON.parse(sessionStorage.getItem("cm_pkce") || "null");
  history.replaceState(null, "", redirectUri());
  sessionStorage.removeItem("cm_pkce");
  if (p.has("error")) { pendingMsg = "Microsoft sign-in failed: " + (p.get("error_description") || p.get("error")); return; }
  if (!saved || saved.state !== p.get("state")) { pendingMsg = "Microsoft sign-in check failed. Try again."; return; }
  const r = await fetch(MS_TOKEN, {
    method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ client_id: msCfg().clientId, grant_type: "authorization_code", code: p.get("code"),
      redirect_uri: redirectUri(), code_verifier: saved.verifier, scope: msScopes() })
  });
  const j = await r.json();
  if (!r.ok) { pendingMsg = "Microsoft sign-in failed: " + (j.error_description || j.error); return; }
  storeToken(j);
  try {
    const me = await (await fetch(`${GRAPH}/me?$select=displayName,mail,userPrincipalName`, { headers: { Authorization: "Bearer " + j.access_token } })).json();
    storeToken(j, { name: me.displayName || me.mail || me.userPrincipalName });
  } catch {}
  pendingMsg = "Connected to your Microsoft account";
}
async function msToken() {
  const t = msTokenInfo();
  if (!t) throw new Error("Not connected. Open Cloud and email settings and press Connect.");
  if (Date.now() < t.exp) return t.access;
  if (!t.refresh) throw new Error("Session expired. Press Connect again.");
  const r = await fetch(MS_TOKEN, {
    method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ client_id: msCfg().clientId, grant_type: "refresh_token", refresh_token: t.refresh, scope: msScopes() })
  });
  const j = await r.json();
  if (!r.ok) throw new Error("Your Microsoft session expired. Open Cloud and email settings and press Connect again.");
  storeToken(j);
  return j.access_token;
}
async function msFetch(path, opts = {}) {
  const token = await msToken();
  const r = await fetch(path.startsWith("http") ? path : GRAPH + path,
    { ...opts, headers: { Authorization: "Bearer " + token, ...(opts.headers || {}) } });
  if (!r.ok) {
    let m = r.statusText || String(r.status);
    try { const j = await r.json(); m = (j.error && (j.error.message || j.error.code)) || m; } catch {}
    const e = new Error(m); e.status = r.status; throw e;
  }
  return r;
}
const oneDrivePath = name => msCfg().account === "work"
  ? `/me/drive/root:/CampaignManager/${encodeURIComponent(name)}`
  : `/me/drive/special/approot:/${encodeURIComponent(name)}`;
async function oneDrivePut(name, data) {
  const base = oneDrivePath(name), blob = new Blob([data]);
  if (blob.size < 3.5e6) {
    await msFetch(base + ":/content", { method: "PUT", headers: { "Content-Type": "application/json" }, body: data });
    return;
  }
  const s = await (await msFetch(base + ":/createUploadSession", { method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ item: { "@microsoft.graph.conflictBehavior": "replace" } }) })).json();
  const r = await fetch(s.uploadUrl, { method: "PUT", headers: { "Content-Range": `bytes 0-${blob.size - 1}/${blob.size}` }, body: blob });
  if (!r.ok) throw new Error("Upload failed (" + r.status + ")");
}
async function uploadOneDrive() {
  if (!msTokenInfo()) { toast("Connect your Microsoft account first"); return openCloudSettings(); }
  const scope = await askBackupScope(); if (!scope) return;
  const { data, name } = backupPayload(scope);
  if (!navigator.onLine) { download(new Blob([data], { type: "application/json" }), name); return toast("No internet. The backup was saved as a file instead."); }
  try {
    toast("Uploading to OneDrive...");
    await oneDrivePut(name, data);
    await oneDrivePut("campaign-latest.json", data);
    toast(msCfg().account === "work" ? "Uploaded to OneDrive > CampaignManager" : "Uploaded to OneDrive > Apps");
  } catch (e) { toast("Upload failed: " + e.message); }
}
async function mergeFromOneDrive() {
  if (!msTokenInfo()) { toast("Connect your Microsoft account first"); return openCloudSettings(); }
  if (!navigator.onLine) return toast("No internet connection");
  try {
    const meta = await (await msFetch(oneDrivePath("campaign-latest.json"))).json();
    const url = meta["@microsoft.graph.downloadUrl"];
    if (!url) throw new Error("File not found");
    const j = await (await fetch(url)).json();
    if (!j || typeof j.types !== "object") throw new Error("This is not a backup file");
    const st = mergeTypes(j.types);
    save(); renderMain();
    toast(`Added ${st.rows} record(s), filled ${st.filled} blank field(s), ${st.lists} new list(s)`);
    await offerSettings(j);
  } catch (e) { toast(e.status === 404 ? "No backup on OneDrive yet. Upload one first." : "Merge failed: " + e.message); }
}
async function graphSendMail(to, name, data) {
  const bytes = new TextEncoder().encode(data);
  if (bytes.length > 2.5e6) throw new Error("The backup is over 2.5 MB. Use OneDrive instead.");
  let bin = ""; bytes.forEach(b => { bin += String.fromCharCode(b); });
  await msFetch("/me/sendMail", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message: {
      subject: "Campaign Manager backup",
      body: { contentType: "Text", content: `The backup file ${name} is attached.` },
      toRecipients: [{ emailAddress: { address: to } }],
      attachments: [{ "@odata.type": "#microsoft.graph.fileAttachment", name, contentType: "application/json", contentBytes: btoa(bin) }]
    }, saveToSentItems: true })
  });
}
/* ---------- Gmail (Google Identity Services) ---------- */
const G_SCOPE = "https://www.googleapis.com/auth/gmail.send https://www.googleapis.com/auth/userinfo.email";
let gTok = null;
function bytesToB64(bytes) {
  let s = "";
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(s);
}
const toB64Url = bytes => bytesToB64(bytes).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
function mimeMessage(to, subject, text, name, bytes) {
  const b = "cm" + Math.random().toString(36).slice(2) + Date.now().toString(36);
  const subj = `=?UTF-8?B?${bytesToB64(new TextEncoder().encode(subject))}?=`;
  const att = bytesToB64(bytes).replace(/(.{76})/g, "$1\r\n");
  return [
    `To: ${to}`, `Subject: ${subj}`, "MIME-Version: 1.0",
    `Content-Type: multipart/mixed; boundary="${b}"`, "",
    `--${b}`, 'Content-Type: text/plain; charset="UTF-8"', "Content-Transfer-Encoding: 7bit", "", text, "",
    `--${b}`, `Content-Type: application/json; name="${name}"`, "Content-Transfer-Encoding: base64",
    `Content-Disposition: attachment; filename="${name}"`, "", att, `--${b}--`, ""
  ].join("\r\n");
}
function loadGsi() {
  return new Promise((res, rej) => {
    if (window.google && google.accounts && google.accounts.oauth2) return res();
    const s = document.createElement("script");
    s.src = "https://accounts.google.com/gsi/client";
    s.onload = () => res();
    s.onerror = () => rej(new Error("Could not load Google sign-in. Check your internet connection."));
    document.head.append(s);
  });
}
async function gToken() {
  const g = D.settings.g || {};
  if (!g.clientId) throw new Error("Add your Google Client ID in Cloud and email settings first");
  if (gTok && Date.now() < gTok.exp) return gTok.access;
  await loadGsi();
  return new Promise((res, rej) => {
    const client = google.accounts.oauth2.initTokenClient({
      client_id: g.clientId, scope: G_SCOPE,
      callback: r => {
        if (r.error) return rej(new Error(r.error_description || r.error));
        gTok = { access: r.access_token, exp: Date.now() + (r.expires_in - 60) * 1000 };
        res(r.access_token);
      },
      error_callback: e => rej(new Error(e.type === "popup_closed" ? "The Google sign-in window was closed" : (e.message || e.type || "Google sign-in failed")))
    });
    client.requestAccessToken({ prompt: g.connected ? "" : "consent" });
  });
}
async function gmailSend(to, name, data) {
  const bytes = new TextEncoder().encode(data);
  if (bytes.length > 2.5e6) throw new Error("The backup is over 2.5 MB. Save it as a file or use OneDrive instead.");
  const token = await gToken();
  const msg = mimeMessage(to, "Campaign Manager backup", `The backup file ${name} is attached.`, name, bytes);
  const r = await fetch("https://gmail.googleapis.com/gmail/v1/users/me/messages/send", {
    method: "POST", headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
    body: JSON.stringify({ raw: toB64Url(new TextEncoder().encode(msg)) })
  });
  if (!r.ok) {
    let m = r.statusText || String(r.status);
    try { const j = await r.json(); m = (j.error && j.error.message) || m; } catch {}
    if (r.status === 401) gTok = null;
    throw new Error(m);
  }
}
function openGmailSettings() {
  const g = D.settings.g = D.settings.g || {};
  modal((d, close) => {
    d.style.width = "min(96vw, 42rem)"; d.dataset.modeless = "1"; d.classList.add("resizable");
    const cid = el("input", { value: g.clientId || "", placeholder: "xxxxxxxx.apps.googleusercontent.com" });
    const org = el("input", { value: location.origin, readonly: "" });
    const persist = () => { g.clientId = cid.value.trim(); save(); };
    const field = (t, n) => el("div", { class: "field" }, el("span", { class: "lbl" }, t), n);
    d.append(el("h3", {}, "Gmail setup"),
      el("a", { href: "guide.html#gmail", target: "_blank" }, "📖 Open the full step-by-step guide"),
      el("ol", { class: "steps" },
        el("li", {}, "Open console.cloud.google.com and create a project."),
        el("li", {}, "APIs and Services, then Library: enable Gmail API."),
        el("li", {}, "OAuth consent screen (Google Auth Platform): choose External, fill the app name and your email."),
        el("li", {}, "Audience: add your Gmail address under Test users."),
        el("li", {}, "Data access: add the scopes gmail.send and userinfo.email."),
        el("li", {}, "Credentials: Create credentials, OAuth client ID, Web application. Under Authorized JavaScript origins paste the address below. No redirect URI is needed."),
        el("li", {}, "Copy the Client ID into the box below and press Connect Gmail.")),
      field("Authorized JavaScript origin", el("div", { class: "row" }, org,
        el("button", { class: "mini", onclick: () => navigator.clipboard.writeText(org.value).then(() => toast("Copied")) }, "Copy"))),
      field("Google Client ID", cid),
      el("div", { class: "count" }, g.connected ? `Connected${g.email ? " as " + g.email : ""}.` : "Not connected"),
      el("div", { class: "btns" },
        g.connected ? el("button", { onclick: () => { g.connected = false; g.email = ""; gTok = null; save(); close(null); toast("Disconnected"); } }, "Disconnect") : null,
        el("button", { class: "primary", onclick: async () => {
          persist();
          try {
            const tk = await gToken();
            g.connected = true;
            try { g.email = (await (await fetch("https://www.googleapis.com/oauth2/v3/userinfo", { headers: { Authorization: "Bearer " + tk } })).json()).email || ""; } catch {}
            save(); close(null); toast("Gmail connected" + (g.email ? ": " + g.email : ""));
          } catch (e) { toast(e.message); }
        } }, g.connected ? "Reconnect" : "Connect Gmail"),
        el("button", { onclick: () => { persist(); close(null); } }, "Save"),
        el("button", { onclick: () => close(null) }, "Close")));
  });
}

async function emailBackup() {
  const c = msCfg();
  const scope = await askBackupScope(); if (!scope) return;
  const r = await form("Send backup by email", [{ label: "To (email address)", value: c.email || "", type: "email" }], "Send");
  if (!r || !r[0]) return;
  if (!/^[^\s<>@,;]+@[^\s<>@,;]+$/.test(r[0])) return toast("That email address does not look right");
  c.email = r[0]; save();
  if ((c.mailProvider || "microsoft") === "google") loadGsi().catch(() => {});
  const { data, name } = backupPayload(scope);
  const file = new File([data], name, { type: "application/json" });
  if (!navigator.onLine) { download(file, name); return toast("No internet. The backup was saved as a file instead."); }
  const g = D.settings.g || {};
  if ((c.mailProvider || "microsoft") === "google" && g.clientId) {
    try { await gmailSend(r[0], name, data); return toast(`Email sent${g.email ? " from " + g.email : ""} to ${r[0]}`); }
    catch (e) { toast("Direct send failed: " + e.message); }
  } else if ((c.mailProvider || "microsoft") === "microsoft" && c.useMail && msTokenInfo()) {
    try { await graphSendMail(r[0], name, data); return toast("Email sent to " + r[0]); }
    catch (e) { toast("Direct send failed: " + e.message); }
  }
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], title: "Campaign Manager backup", text: "Backup for " + r[0] }); return; }
    catch (e) { if (e.name === "AbortError") return; }
  }
  download(file, name);
  location.href = `mailto:${encodeURIComponent(r[0])}?subject=${encodeURIComponent("Campaign Manager backup")}&body=${encodeURIComponent(`The backup file ${name} was saved in your Downloads folder. Attach it to this email.`)}`;
  toast("File saved. Attach it to the email that just opened.");
}
function shareBackup() {
  const info = msTokenInfo(), c = msCfg();
  modal((d, close) => {
    const opt = (title, sub, fn) => el("button", { class: "bigopt", onclick: () => { close(null); fn(); } }, el("b", {}, title), el("small", {}, sub));
    d.append(el("h3", {}, "Save / Share backup"),
      opt("📤 Share or save as a file", "Phone: opens the share sheet. Computer: downloads the file.", shareFile),
      opt("✉ Send by email",
        (c.mailProvider === "google" && (D.settings.g || {}).clientId) ? "Sends straight from your Gmail"
          : (c.mailProvider !== "google" && c.useMail && info) ? "Sends straight from your Microsoft account"
          : "Opens your email app with the file ready to attach", emailBackup),
      opt("☁ Upload to OneDrive", info ? `Signed in as ${info.name || "your account"}` : "Connect your account first", uploadOneDrive),
      opt("⬇ Merge the latest backup from OneDrive", "Adds missing data only. Nothing is deleted.", mergeFromOneDrive),
      el("div", { class: "btns" },
        el("button", { onclick: () => { close(null); openCloudSettings(); } }, "⚙ Cloud and email settings"),
        el("button", { onclick: () => close(null) }, "Cancel")));
  });
}
function openCloudSettings() {
  const c = msCfg();
  modal((d, close) => {
    d.style.width = "min(96vw, 40rem)"; d.dataset.modeless = "1"; d.classList.add("resizable");
    const cid = el("input", { value: c.clientId || "", placeholder: "Application (client) ID" });
    const acc = el("select", {}, [["personal", "Personal account (outlook.com, hotmail.com, live.com)"], ["work", "Work or school account"]]
      .map(([v, t]) => el("option", { value: v, ...((c.account || "personal") === v ? { selected: "" } : {}) }, t)));
    const mail = el("input", { type: "checkbox" }); mail.checked = c.useMail === true;
    const to = el("input", { type: "email", value: c.email || "", placeholder: "Default email address" });
    const prov = el("select", {}, [["microsoft", "Microsoft (Outlook, Hotmail, Microsoft 365)"], ["google", "Google (Gmail)"]]
      .map(([v, t]) => el("option", { value: v, ...((c.mailProvider || "microsoft") === v ? { selected: "" } : {}) }, t)));
    const red = el("input", { value: redirectUri(), readonly: "" });
    const info = msTokenInfo();
    const field = (t, n) => el("div", { class: "field" }, el("span", { class: "lbl" }, t), n);
    const persist = () => { c.clientId = cid.value.trim(); c.account = acc.value; c.useMail = mail.checked; c.email = to.value.trim(); c.mailProvider = prov.value; save(); };
    d.append(el("h3", {}, "Cloud and email"),
      el("a", { href: "guide.html#onedrive", target: "_blank" }, "📖 Open the full step-by-step guide"),
      el("ol", { class: "steps" },
        el("li", {}, "Open entra.microsoft.com, then App registrations, then New registration."),
        el("li", {}, "Pick the account type that matches yours (personal accounts are included in the multi-tenant option)."),
        el("li", {}, "Redirect URI: choose Single-page application (SPA) and paste the address below."),
        el("li", {}, "After Register, copy Application (client) ID from the Overview page into the box below.")),
      field("Redirect address (paste into Azure)", el("div", { class: "row" }, red,
        el("button", { class: "mini", onclick: () => navigator.clipboard.writeText(red.value).then(() => toast("Copied")) }, "Copy"))),
      field("Application (client) ID", cid), field("Account type", acc),
      el("label", { class: "chk" }, mail, " Also let the app send email from my Microsoft account (asks for the Mail.Send permission)"),
      field("Send email directly with", prov),
      field("Default email address for backups", to),
      el("div", { class: "count" }, info ? `Connected as ${info.name || "your Microsoft account"}. Sign-in lasts about 24 hours.` : "Not connected"),
      el("div", { class: "btns" },
        info ? el("button", { onclick: () => { localStorage.removeItem(TKEY); close(null); toast("Disconnected"); } }, "Disconnect") : null,
        el("button", { onclick: () => { persist(); close(null); openGmailSettings(); } }, "Gmail setup"),
        el("button", { onclick: () => { persist(); close(null); } }, "Save"),
        el("button", { class: "primary", onclick: () => { persist(); msConnect(); } }, info ? "Reconnect" : "Connect"),
        el("button", { onclick: () => close(null) }, "Close")));
  });
}

/* ---------- backup / share / merge ---------- */
async function shareFile() {
  const scope = await askBackupScope(); if (!scope) return;
  const { data, name } = backupPayload(scope);
  const file = new File([data], name, { type: "application/json" });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], title: "Campaign backup" }); return; }
    catch (e) { if (e.name === "AbortError") return; }
  }
  download(file, name);
  toast("Backup file saved. Send it to your other device.");
}
const nk = v => String(v == null ? "" : v).trim().toLowerCase();
function mergeTypes(src) {
  const st = { types: 0, lists: 0, rows: 0, filled: 0 };
  for (const [tn, t] of Object.entries(src)) {
    if (!t || typeof t !== "object") continue;
    if (!D.types[tn] && DEFAULT_TYPES.includes(tn) && !t.name && !Object.keys(t.lists || {}).length && !(t.noteItems || []).length && !(t.notes || "").trim()) continue;
    if (!D.types[tn]) { D.types[tn] = { name: t.name || "", lists: {} }; st.types++; }
    const lt = D.types[tn];
    if (!lt.name && t.name) lt.name = t.name;
    const incoming = Array.isArray(t.noteItems) ? t.noteItems : ((t.notes || "").trim() ? [{ text: t.notes, at: Date.now() }] : []);
    if (incoming.length) {
      const mine = notesOf(lt);
      incoming.forEach((n, i) => {
        const tx = (n.text || "").trim(), ti = n.title || `Note ${i + 1}`;
        if (mine.some(m => m.title === ti && m.text.trim() === tx)) return;
        if (!tx && !n.title) return;
        mine.push({ title: mine.some(m => m.title === ti) ? ti + " (backup)" : ti, text: tx, at: n.at || Date.now() });
      });
    }
    for (const [ln, sl] of Object.entries(t.lists || {})) {
      if (!sl || !Array.isArray(sl.columns) || !Array.isArray(sl.rows)) continue;
      if (!lt.lists[ln]) { lt.lists[ln] = { columns: [], rows: [] }; st.lists++; }
      const L = lt.lists[ln];
      sl.columns.forEach(c => { if (!L.columns.some(x => nk(x) === nk(c))) L.columns.push(String(c)); });
      L.rows = L.rows.map(r => L.columns.map((_, i) => r[i] || ""));
      const idx = sl.columns.map(c => L.columns.findIndex(x => nk(x) === nk(c)));
      if (!L.color && sl.color) L.color = sl.color;
      if (!L.searchColor && sl.searchColor) L.searchColor = sl.searchColor;
      idx.forEach((d, s) => {
        const sm = (sl.meta || [])[s];
        if (d < 0 || !sm) return;
        L.meta = L.meta || [];
        while (L.meta.length <= d) L.meta.push(null);
        if (!L.meta[d]) L.meta[d] = { type: sm.type, options: [...(sm.options || [])] };
        else if (L.meta[d].type === "list") (sm.options || []).forEach(o => {
          if (!L.meta[d].options.some(x => nk(x) === nk(o))) L.meta[d].options.push(o);
        });
      });
      const byFirst = new Map();
      const index = r => { const k = nk(r[0]); if (!byFirst.has(k)) byFirst.set(k, []); byFirst.get(k).push(r); };
      L.rows.forEach(index);
      for (const srow of sl.rows) {
        const nr = Array(L.columns.length).fill("");
        idx.forEach((d, s) => { if (d >= 0) nr[d] = String(srow[s] == null ? "" : srow[s]).trim(); });
        if (!nr.some(Boolean)) continue;
        const k = nk(nr[0]), cands = byFirst.get(k) || [];
        if (cands.some(r => r.every((v, i) => nk(v) === nk(nr[i])))) continue;
        const compat = k ? cands.find(r => r.every((v, i) => !nk(v) || !nk(nr[i]) || nk(v) === nk(nr[i]))) : null;
        if (compat) {
          let f = false;
          compat.forEach((v, i) => { if (!nk(v) && nk(nr[i])) { compat[i] = nr[i]; f = true; } });
          if (f) st.filled++;
          continue;
        }
        L.rows.push(nr); index(nr); st.rows++;
      }
    }
  }
  return st;
}
function openBackup() {
  const inp = el("input", { type: "file", accept: ".json,application/json" });
  inp.onchange = async () => {
    const f = inp.files[0]; if (!f) return;
    try {
      const j = JSON.parse(await f.text());
      if (!j || typeof j.types !== "object") throw new Error("This is not a backup file");
      const st = mergeTypes(j.types);
      save(); renderMain();
      toast(`Added ${st.rows} record(s), filled ${st.filled} blank field(s), ${st.lists} new list(s)`);
      await offerSettings(j);
    } catch (e) { toast("Open failed: " + e.message); }
  };
  inp.click();
}

/* ---------- settings ---------- */
function openSettings(start) {
  const s = D.settings;
  modal((d, close) => {
    d.dataset.modeless = "1"; d.classList.add("resizable");
    d.style.width = "min(96vw, 46rem)"; d.style.height = "min(78vh, 32rem)";
    const upd = patch => { Object.assign(s, patch); save(); applySettings(); };
    const row = (label, node) => el("div", { class: "field" }, el("span", { class: "lbl" }, label), node);
    const btn = (t, fn) => el("button", { class: "bigopt", onclick: fn }, t);
    const pick = (opts, val, fn) => {
      const sel = el("select", {}, opts.map(([v, t]) => el("option", { value: v, ...(v === val ? { selected: "" } : {}) }, t)));
      sel.addEventListener("change", () => fn(sel.value)); return sel;
    };
    const chk = (on, text, fn) => {
      const c = el("input", { type: "checkbox" }); c.checked = on;
      c.addEventListener("change", () => fn(c.checked)); return el("label", { class: "chk" }, c, " " + text);
    };
    const slider = (val, fn) => {
      const out = el("span", { class: "hint" }, val + "%");
      const r = el("input", { type: "range", min: 60, max: 200, step: 5, value: val });
      r.addEventListener("input", () => { out.textContent = r.value + "%"; fn(+r.value); });
      return el("div", { class: "row" }, r, out);
    };
    const panes = {
      theme: () => {
        const c = el("input", { type: "color", value: s.accent });
        c.addEventListener("input", () => upd({ accent: c.value }));
        return [el("h3", {}, "Theme"),
          row("Theme", pick([["light", "Light"], ["dark", "Dark"], ["blue", "Blue"]], s.theme, v => upd({ theme: v }))),
          row("Accent color", c)];
      },
      font: () => {
        const n = el("input", { type: "number", min: 10, max: 32, value: s.size });
        n.addEventListener("change", () => upd({ size: Math.max(10, Math.min(32, +n.value || 16)) }));
        return [el("h3", {}, "Font and zoom"), row("Font", pick(FONTS.map(f => [f, f]), s.font, v => upd({ font: v }))),
          row("Font size", n), el("div", { class: "count" }, "You can also use + and − on the side bar.")];
      },
      size: () => [el("h3", {}, "Button and list size"),
        row("Buttons", slider(s.btnScale || 100, v => upd({ btnScale: v }))),
        row("Lists (campaign types, lists, dropdown names)", slider(s.lstScale || 100, v => upd({ lstScale: v }))),
        el("button", { onclick: () => { upd({ btnScale: 100, lstScale: 100 }); show("size"); } }, "Reset to 100%"),
        el("button", { onclick: () => { delete s.order; save(); renderMain(); toast("Icon order reset"); } }, "Reset icon order")],
      user: () => {
        const inp = el("input", { value: s.userName || "", placeholder: "Your name (optional)" });
        return [el("h3", {}, "User name"), row("Name", inp),
          el("div", { class: "count" }, s.userName ? `Saved name: ${s.userName}. It stays until you remove it.` : "No name saved"),
          el("div", { class: "btns", style: "justify-content:flex-start" },
            el("button", { class: "primary", onclick: () => {
              const v = inp.value.trim();
              if (!v) return toast("Type a name first, or use Remove name");
              upd({ userName: v }); renderMain(); show("user"); toast("Name saved");
            } }, "Save"),
            el("button", { onclick: async () => {
              if (!s.userName) return;
              if (await confirmBox(`Remove the saved name "${s.userName}"?`)) { upd({ userName: "" }); renderMain(); show("user"); }
            } }, "Remove name"))];
      },
      types: () => [el("h3", {}, "Types, lists and columns"),
        el("div", { class: "count" }, "Rename, reorder, add or delete."),
        btn("Edit campaign types", () => editTypes()),
        btn("Edit lists (of the selected campaign type)", () => editLists()),
        btn("Edit columns (of the selected list)", () => editColumns())],
      dropdown: () => [el("h3", {}, "Dropdown lists"),
        chk(s.ddOpenOnClick === true, "Show all names when I click the field (off = closed until I type)", v => upd({ ddOpenOnClick: v })),
        chk(s.ddShowEditor === true, "Always show the names box inside Add", v => upd({ ddShowEditor: v }))],
      notes: () => [el("h3", {}, "Notes"),
        chk(s.floatNotes !== false, "Floating notes window (movable)", v => { upd({ floatNotes: v }); refreshFloat(); }),
        btn("Open notes", () => openNotes(false))],
      extract: () => [el("h3", {}, "Extract text"),
        chk(s.extractOn !== false, "Show the Extract text button on the main screen (and the Ctrl+Shift+X shortcut)", v => { upd({ extractOn: v }); renderMain(); }),
        el("div", { class: "count" }, "Turn it off to hide the button. Turn it on to show it again.")],
      keys: () => [el("h3", {}, "Keyboard shortcuts"),
        chk(s.shortcutsOn !== false, "Single-key shortcuts (A, I, E and the others)", v => upd({ shortcutsOn: v })),
        el("div", { class: "count" }, "They work only when you are not typing. The letters follow the key position, so they also work on an Arabic keyboard. The Ctrl shortcuts are always on."),
        el("div", { class: "scroll", style: "max-height:42vh;margin-top:.5rem" }, shortcutsTable())],
      storage: () => {
        const info = el("div", { class: "count" }, "Checking...");
        const fill = async () => {
          if (!navigator.storage || !navigator.storage.persisted) { info.textContent = "This browser does not support permanent storage."; return; }
          const p = await navigator.storage.persisted();
          let use = "";
          try { const e = await navigator.storage.estimate(); use = ` Used ${(e.usage / 1048576).toFixed(1)} MB of ${(e.quota / 1048576).toFixed(0)} MB.`; } catch {}
          info.textContent = (p ? "Permanent storage is ON. The browser will not delete your data when the device runs low on space."
            : "Permanent storage is OFF. The browser may delete your data when the device runs low on space.") + use;
        };
        fill();
        return [el("h3", {}, "Permanent storage"), info,
          btn("Request permanent storage", async () => {
            if (!navigator.storage || !navigator.storage.persist) return toast("Not supported in this browser");
            const ok = await navigator.storage.persist();
            toast(ok ? "Permanent storage is on" : "The browser did not allow it. Install the app and use it a few times, then try again.");
            fill();
          }),
          el("div", { class: "count" }, "This asks the browser to keep your data. It does not replace backups.")];
      },
      auto: () => {
        const a = (s.auto = s.auto || { on: false, where: "download", every: 60, keep: 10, last: 0, hash: "" });
        const folderOk = !!window.showDirectoryPicker;
        if (!folderOk && a.where === "folder") a.where = "download";
        const sel = (opts, val, fn) => {
          const x = el("select", {}, opts.map(([v, t]) => el("option", { value: v, ...(String(val) === String(v) ? { selected: "" } : {}) }, t)));
          x.addEventListener("change", () => fn(x.value)); return x;
        };
        const status = el("div", { class: "count" }, autoStatusText());
        const folderLine = el("div", { class: "count" }, a.folderName ? "Folder: " + a.folderName : "No folder chosen");
        const keepIn = el("input", { type: "number", min: 1, max: 100, value: a.keep || 10 });
        keepIn.addEventListener("change", () => { a.keep = Math.max(1, Math.min(100, +keepIn.value || 10)); save(); });
        const folderBox = el("div", {}, folderLine,
          btn("📁 Choose folder", async () => {
            try {
              const dir = await window.showDirectoryPicker({ mode: "readwrite" });
              await idb("readwrite", st => st.put(dir, "dir"));
              a.folderName = dir.name; save(); folderLine.textContent = "Folder: " + dir.name;
            } catch (e) { if (e.name !== "AbortError") toast("Could not use that folder: " + e.message); }
          }),
          row("Keep the last (files)", keepIn),
          el("div", { class: "count" }, "Pick a new empty folder. Do not pick Downloads or Desktop."));
        const sync = () => { folderBox.style.display = a.where === "folder" ? "" : "none"; };
        sync();
        const whereOpts = [...(folderOk ? [["folder", "Folder on this computer"]] : []), ["onedrive", "OneDrive"], ["download", "Downloads folder"]];
        return [el("h3", {}, "Auto backup"),
          chk(a.on === true, "Turn on automatic backup", v => { a.on = v; save(); }),
          row("Every", sel([[15, "15 minutes"], [60, "1 hour"], [360, "6 hours"], [1440, "1 day"], [10080, "1 week"]], a.every, v => { a.every = +v; save(); })),
          row("Include", sel([["data", "Data only"], ["all", "Data and everything else"]], a.scope || "data", v => { a.scope = v; a.hash = ""; save(); })),
          row("Save to", sel(whereOpts, a.where, v => { a.where = v; save(); sync(); })),
          folderBox,
          el("div", { class: "btns", style: "justify-content:flex-start" },
            el("button", { class: "primary", onclick: async () => {
              if (a.where === "folder") {
                try {
                  const dir = await idb("readonly", st => st.get("dir"));
                  if (dir && await dir.queryPermission({ mode: "readwrite" }) !== "granted") await dir.requestPermission({ mode: "readwrite" });
                } catch {}
              }
              await autoBackupRun(true); status.textContent = autoStatusText();
            } }, "Back up now")),
          status,
          el("div", { class: "count" }, "It runs only while the app is open and unlocked, and only when something changed. The Downloads option saves a new file each time. " + (folderOk ? "" : "Folder saving needs Chrome or Edge on a computer."))];
      },
      erase: () => [el("h3", {}, "Erase all data"),
        el("div", { class: "count" }, "Deletes all campaign types, lists, records and notes on this device. Your settings, password and name stay."),
        btn("🗑 Erase all data...", () => eraseAllData(close))],
      security: () => [el("h3", {}, "Password and lock"),
        btn("Change password", () => changePw()),
        btn("Lock now", () => { close(null); renderLogin(); })]
    };
    const nav = [["theme", "🎨 Theme"], ["font", "🔤 Font and zoom"], ["size", "↔ Button and list size"], ["user", "👤 User name"],
      ["types", "🗂 Types, lists and columns"], ["dropdown", "▾ Dropdown lists"], ["notes", "📝 Notes"], ["extract", "🔍 Extract text"], ["keys", "⌨ Keyboard shortcuts"],
      ["storage", "🛡 Permanent storage"], ["auto", "💾 Auto backup"], ["erase", "🗑 Erase all data"], ["security", "🔒 Password and lock"]];
    const pane = el("div", { class: "spane" });
    const navEl = el("div", { class: "snav" }, nav.map(([k, t]) => el("button", { "data-k": k, onclick: () => show(k) }, t)),
      el("button", { onclick: () => window.open("guide.html", "_blank") }, "📖 Help and guides"),
      el("button", { onclick: () => openCloudSettings() }, "☁ Cloud and email"));
    const show = k => {
      pane.replaceChildren(...panes[k]());
      navEl.querySelectorAll("button[data-k]").forEach(b => b.classList.toggle("on", b.dataset.k === k));
    };
    d.append(el("h3", {}, "Settings"), el("div", { class: "sgrid" }, navEl, pane));
    show(start && panes[start] ? start : "theme");
  });
}

/* ---------- campaign types: quick add / delete ---------- */
async function quickAddType() {
  const r = await form("New campaign type", [{ label: "Name" }], "Create");
  if (!r || !r[0]) return;
  if (D.types[r[0]]) return toast("That name already exists");
  D.types[r[0]] = { name: "", lists: {} };
  curType = r[0]; curList = null; query = ""; save(); renderMain();
}
async function quickDelType() {
  if (!curType) return toast("Nothing to delete");
  const n = Object.keys(D.types[curType].lists).length;
  if (await confirmBox(`Delete the campaign type "${curType}" with its ${n} list(s), records and notes? This cannot be undone.`)) {
    delete D.types[curType]; curType = null; curList = null; save(); renderMain();
  }
}

/* ---------- text extractor ---------- */
function extractIn(r) {
  const items = [];
  const inside = b => { const cx = b.left + b.width / 2, cy = b.top + b.height / 2; return cx >= r.x1 && cx <= r.x2 && cy >= r.y1 && cy <= r.y2; };
  const shown = (p, b) => {
    const cs = getComputedStyle(p);
    if (cs.visibility === "hidden" || cs.display === "none") return false;
    const st = document.elementsFromPoint(b.left + b.width / 2, b.top + b.height / 2).filter(e => !e.closest(".extov"));
    const top = st[0];
    return !!top && (top === p || p.contains(top) || top.contains(p));
  };
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
    acceptNode: n => {
      const p = n.parentElement;
      if (!p || !n.nodeValue.trim() || /^(SCRIPT|STYLE|NOSCRIPT|TEXTAREA|OPTION|OPTGROUP)$/.test(p.tagName) || p.closest(".extov, .toast")) return NodeFilter.FILTER_REJECT;
      return NodeFilter.FILTER_ACCEPT;
    }
  });
  const range = document.createRange();
  for (let n; (n = walker.nextNode());) {
    const p = n.parentElement;
    range.selectNodeContents(n);
    const bb = range.getBoundingClientRect();
    if (!bb.width || bb.right < r.x1 || bb.left > r.x2 || bb.bottom < r.y1 || bb.top > r.y2) continue;
    const rects = [...range.getClientRects()].filter(b => b.width);
    const full = bb.left >= r.x1 && bb.right <= r.x2 && bb.top >= r.y1 && bb.bottom <= r.y2;
    if (rects.length === 1 && full) {
      if (shown(p, bb)) items.push({ x: bb.left, y: bb.top, w: bb.width, h: bb.height, t: n.nodeValue.replace(/\s+/g, " ").trim() });
      continue;
    }
    const re = /\S+/g, txt = n.nodeValue; let m;
    while ((m = re.exec(txt))) {
      range.setStart(n, m.index); range.setEnd(n, m.index + m[0].length);
      const b = range.getBoundingClientRect();
      if (b.width && inside(b) && shown(p, b)) items.push({ x: b.left, y: b.top, w: b.width, h: b.height, t: m[0] });
    }
  }
  document.querySelectorAll("input, textarea, select").forEach(e => {
    if (e.closest(".extov") || /^(checkbox|radio|color|file|button|submit|hidden|password|range)$/.test(e.type)) return;
    const b = e.getBoundingClientRect();
    if (!b.width || !inside(b) || !shown(e, b)) return;
    const v = e.tagName === "SELECT" ? (e.selectedOptions[0] ? e.selectedOptions[0].textContent : "") : e.value;
    if (v && v.trim()) items.push({ x: b.left, y: b.top, w: b.width, h: b.height, t: v.trim() });
  });
  items.sort((a, b) => a.y - b.y || a.x - b.x);
  const lines = [];
  for (const it of items) {
    const cy = it.y + it.h / 2, line = lines.find(l => Math.abs(l.cy - cy) < Math.max(l.h, it.h) * 0.6);
    if (line) { line.items.push(it); line.h = Math.max(line.h, it.h); } else lines.push({ cy, h: it.h, items: [it] });
  }
  lines.sort((a, b) => a.cy - b.cy);
  return lines.map(l => {
    l.items.sort((a, b) => a.x - b.x);
    return l.items.map((it, i) => (i ? (it.x - (l.items[i - 1].x + l.items[i - 1].w) > 20 ? "\t" : " ") : "") + it.t).join("");
  }).join("\n");
}
function startInAppExtractor() {
  closeMenu();
  const d = el("div", { class: "extov" });
  const box = el("div", { class: "extbox" });
  d.append(el("div", { class: "exthint" }, "Drag a box over any text. Esc to cancel."), box);
  let sx = 0, sy = 0, drag = false;
  const rectOf = e => ({ x1: Math.min(sx, e.clientX), y1: Math.min(sy, e.clientY), x2: Math.max(sx, e.clientX), y2: Math.max(sy, e.clientY) });
  const paint = r => Object.assign(box.style, { display: "block", left: r.x1 + "px", top: r.y1 + "px", width: r.x2 - r.x1 + "px", height: r.y2 - r.y1 + "px" });
  const onKey = e => { if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); finish(null); } };
  const finish = r => {
    document.removeEventListener("keydown", onKey, true);
    d.remove();
    if (r) showExtracted(extractIn(r));
  };
  d.addEventListener("pointerdown", e => { drag = true; sx = e.clientX; sy = e.clientY; d.setPointerCapture(e.pointerId); paint(rectOf(e)); });
  d.addEventListener("pointermove", e => { if (drag) paint(rectOf(e)); });
  d.addEventListener("pointerup", e => {
    if (!drag) return;
    drag = false;
    const r = rectOf(e);
    finish(r.x2 - r.x1 > 4 && r.y2 - r.y1 > 4 ? r : null);
  });
  document.addEventListener("keydown", onKey, true);
  overlayHost().append(d);
}
function overlayHost() {
  try { return [...document.querySelectorAll("dialog[open]")].filter(x => x.matches(":modal")).pop() || document.body; } catch { return document.body; }
}
const scriptP = {};
function loadScript(src) {
  if (scriptP[src]) return scriptP[src];
  return (scriptP[src] = new Promise((res, rej) => {
    const s = document.createElement("script");
    s.src = src; s.onload = () => res();
    s.onerror = () => { delete scriptP[src]; rej(new Error("Could not load the OCR library. Check your internet connection.")); };
    document.head.append(s);
  }));
}
function startExtractor() {
  modal((d, close) => {
    const sel = el("select", {}, [["eng+ara", "English + Arabic"], ["eng", "English"], ["ara", "Arabic"]]
      .map(([v, t]) => el("option", { value: v, ...((D.settings.ocrLang || "eng+ara") === v ? { selected: "" } : {}) }, t)));
    d.append(el("h3", {}, "Extract text"),
      el("button", { class: "bigopt", onclick: () => { close(null); startInAppExtractor(); } },
        el("b", {}, "📋 This app"), el("small", {}, "Exact text from the screens of this app. Works offline.")),
      el("button", { class: "bigopt", onclick: () => { D.settings.ocrLang = sel.value; save(); close(null); screenExtractor(sel.value); } },
        el("b", {}, "🖥 Any window or screen"),
        el("small", {}, "Takes a picture of another program and reads it with OCR. Needs internet and Chrome or Edge on a computer.")),
      el("div", { class: "field" }, el("span", { class: "lbl" }, "Language for the window or screen mode"), sel),
      el("div", { class: "btns" }, el("button", { onclick: () => close(null) }, "Cancel")));
  });
}
async function screenExtractor(lang) {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getDisplayMedia) return toast("This browser cannot capture the screen. Use Chrome or Edge on a computer.");
  if (!navigator.onLine) return toast("This mode needs an internet connection");
  let stream;
  try { stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false }); }
  catch { return toast("Screen sharing was cancelled"); }
  try {
    const video = document.createElement("video");
    video.srcObject = stream; video.muted = true;
    await video.play();
    await new Promise(r => setTimeout(r, 500));
    const cv = document.createElement("canvas");
    cv.width = video.videoWidth; cv.height = video.videoHeight;
    cv.getContext("2d").drawImage(video, 0, 0);
    pickRegion(cv, r => ocrRegion(cv, r, lang));
  } catch (e) { toast("Could not capture the screen: " + e.message); }
  finally { stream.getTracks().forEach(t => t.stop()); }
}
function pickRegion(cv, cb) {
  const d = el("div", { class: "extov shot" }), box = el("div", { class: "extbox" });
  cv.className = "shotimg";
  d.append(cv, el("div", { class: "exthint" }, "Drag a box over the text you want. Esc to cancel."), box);
  const geo = () => { const s = Math.min(innerWidth / cv.width, innerHeight / cv.height); return { s, ox: (innerWidth - cv.width * s) / 2, oy: (innerHeight - cv.height * s) / 2 }; };
  let sx = 0, sy = 0, drag = false;
  const rectOf = e => ({ x1: Math.min(sx, e.clientX), y1: Math.min(sy, e.clientY), x2: Math.max(sx, e.clientX), y2: Math.max(sy, e.clientY) });
  const paint = r => Object.assign(box.style, { display: "block", left: r.x1 + "px", top: r.y1 + "px", width: r.x2 - r.x1 + "px", height: r.y2 - r.y1 + "px" });
  const onKey = e => { if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); finish(null); } };
  const finish = r => {
    document.removeEventListener("keydown", onKey, true); d.remove();
    if (!r) return;
    const g = geo(), cl = (v, m) => Math.max(0, Math.min(m, v));
    const x1 = cl((r.x1 - g.ox) / g.s, cv.width), x2 = cl((r.x2 - g.ox) / g.s, cv.width);
    const y1 = cl((r.y1 - g.oy) / g.s, cv.height), y2 = cl((r.y2 - g.oy) / g.s, cv.height);
    if (x2 - x1 > 4 && y2 - y1 > 4) cb({ x: x1, y: y1, w: x2 - x1, h: y2 - y1 });
  };
  d.addEventListener("pointerdown", e => { drag = true; sx = e.clientX; sy = e.clientY; d.setPointerCapture(e.pointerId); paint(rectOf(e)); });
  d.addEventListener("pointermove", e => { if (drag) paint(rectOf(e)); });
  d.addEventListener("pointerup", e => { if (!drag) return; drag = false; finish(rectOf(e)); });
  document.addEventListener("keydown", onKey, true);
  overlayHost().append(d);
}
async function ocrRegion(cv, r, lang) {
  const k = r.w < 600 ? 3 : r.w < 1200 ? 2 : 1;
  const c = document.createElement("canvas");
  c.width = Math.round(r.w * k); c.height = Math.round(r.h * k);
  const g = c.getContext("2d"); g.imageSmoothingQuality = "high";
  g.drawImage(cv, r.x, r.y, r.w, r.h, 0, 0, c.width, c.height);
  const wait = el("div", { class: "toast" }, "Reading the text... the first time it downloads the language data");
  document.body.append(wait);
  try {
    await loadScript("https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js");
    const worker = await Tesseract.createWorker(lang);
    const res = await worker.recognize(c);
    await worker.terminate();
    wait.remove();
    showExtracted((res.data.text || "").trim());
  } catch (e) { wait.remove(); toast("Could not read the text: " + (e.message || e)); }
}

/* ---------- keyboard shortcuts ---------- */
const stepType = k => {
  const ks = Object.keys(D.types); if (!ks.length) return;
  const i = Math.max(0, ks.indexOf(curType));
  curType = ks[(i + k + ks.length) % ks.length]; curList = null; query = ""; renderMain();
};
const SC = [
  { code: ["Slash"], shift: false, show: "/", text: "Go to the search box", run: () => { const i = document.querySelector(".bar input[type=search]"); if (i) i.focus(); } },
  { code: ["KeyA"], shift: false, show: "A", text: "Add a record", run: () => curL() && addRow() },
  { code: ["KeyI"], shift: false, show: "I", text: "Import from Excel or Word", run: () => curL() && importFile() },
  { code: ["KeyE"], shift: false, show: "E", text: "Export to Excel or Word", run: () => curL() && exportFile() },
  { code: ["KeyS"], shift: false, show: "S", text: "Summary report", run: () => curL() && openSummary() },
  { code: ["KeyT"], shift: false, show: "T", text: "Send the selected cells to a note", run: () => curL() && sendToNote() },
  { code: ["KeyN"], shift: false, show: "N", text: "Show or hide the notes window", run: () => openNotes(true) },
  { code: ["KeyB"], shift: false, show: "B", text: "Save / Share backup", run: () => shareBackup() },
  { code: ["KeyO"], shift: false, show: "O", text: "Open a backup", run: () => openBackup() },
  { code: ["KeyX"], shift: false, show: "X", text: "Extract text", run: () => D.settings.extractOn !== false && startExtractor() },
  { code: ["Comma"], shift: false, show: ",", text: "Settings", run: () => openSettings() },
  { code: ["KeyH"], shift: false, show: "H", text: "Help and guides", run: () => window.open("guide.html", "_blank") },
  { code: ["Equal", "NumpadAdd"], shift: null, show: "+", text: "Zoom in", run: () => { D.settings.size = Math.min(32, D.settings.size + 1); save(); applySettings(); } },
  { code: ["Minus", "NumpadSubtract"], shift: null, show: "−", text: "Zoom out", run: () => { D.settings.size = Math.max(10, D.settings.size - 1); save(); applySettings(); } },
  { code: ["KeyL"], shift: false, show: "L", text: "New list", run: () => quickAddList() },
  { code: ["KeyC"], shift: false, show: "C", text: "New campaign type", run: () => quickAddType() },
  { code: ["BracketLeft"], shift: false, show: "[", text: "Previous campaign type", run: () => stepType(-1) },
  { code: ["BracketRight"], shift: false, show: "]", text: "Next campaign type", run: () => stepType(1) },
  { code: [], shift: false, show: "1 to 9", text: "Open list number 1 to 9", run: () => {} },
  { code: ["KeyD"], shift: false, show: "D", text: "Change the theme (light, dark, blue)", run: () => {
    const th = ["light", "dark", "blue"]; D.settings.theme = th[(th.indexOf(D.settings.theme) + 1) % th.length];
    save(); applySettings(); toast("Theme: " + D.settings.theme);
  } },
  { code: ["Slash"], shift: true, show: "?", text: "Show the keyboard shortcuts", run: () => showShortcuts() }
];
const SC_EXTRA = [
  ["Ctrl+Shift+X", "Extract text from any place"], ["Ctrl+Shift+L", "Lock the app"],
  ["Ctrl+A", "Select all the table cells"], ["Ctrl+C", "Copy the selected cells"],
  ["Esc", "Close the top window, or clear the cell selection"], ["Enter", "Save in a form"],
  ["↑ ↓ then Enter", "Pick a name from a dropdown list"]
];
function shortcutsTable() {
  const rows = [...SC.map(s => [s.show, s.text]), ...SC_EXTRA];
  return el("table", { class: "keys" }, el("tbody", {}, rows.map(([k, t]) => el("tr", {}, el("td", {}, el("kbd", {}, k)), el("td", {}, t)))));
}
function showShortcuts() {
  modal((d, close) => {
    d.dataset.modeless = "1"; d.style.width = "min(94vw, 34rem)";
    d.append(el("h3", {}, "Keyboard shortcuts"), el("div", { class: "scroll", style: "max-height:60vh" }, shortcutsTable()),
      el("div", { class: "btns" }, el("button", { class: "primary", onclick: () => close(null) }, "Close")));
  });
}
const isModalOpen = () => { try { return !!document.querySelector("dialog:modal"); } catch { return false; } };
const typingIn = t => t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.isContentEditable);
document.addEventListener("keydown", e => {
  if (e.defaultPrevented || e.repeat) return;
  if (document.querySelector(".extov") || !root.querySelector(".app")) return;
  if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.code === "KeyL") { e.preventDefault(); renderLogin(); return; }
  if (e.code === "Escape") {
    if (isModalOpen()) return;
    const free = [...document.querySelectorAll("dialog.free[open]")].pop();
    if (free) { const b = free.querySelector(".dgrip button"); if (b) b.click(); } else if (cellSel) clearSel();
    return;
  }
  if (e.ctrlKey || e.metaKey || e.altKey || typingIn(e.target) || D.settings.shortcutsOn === false || isModalOpen()) return;
  const dg = /^(?:Digit|Numpad)([1-9])$/.exec(e.code);
  if (dg && curType) {
    const name = Object.keys(D.types[curType].lists)[+dg[1] - 1];
    if (name) { e.preventDefault(); curList = name; query = ""; renderMain(); }
    return;
  }
  const s = SC.find(x => x.code.includes(e.code) && (x.shift === null || x.shift === e.shiftKey));
  if (s) { e.preventDefault(); s.run(); }
});

/* ---------- reorder icons ---------- */
function mk(key, node) { node.dataset.key = key; return node; }
function sortKeys(arr, saved) {
  if (!saved) return arr;
  const i = n => { const x = saved.indexOf(n.dataset.key); return x < 0 ? 999 : x; };
  return [...arr].sort((a, b) => i(a) - i(b));
}
function saveOrder(group, keys) {
  D.settings.order = D.settings.order || {};
  D.settings.order[group] = keys; save();
}
function enableReorder(c, onSave) {
  c.addEventListener("click", e => { if (c.classList.contains("editing")) { e.stopPropagation(); e.preventDefault(); } }, true);
  c.addEventListener("pointerdown", e => {
    if (!c.classList.contains("editing") || e.button > 0) return;
    const item = e.target.closest("[data-key]");
    if (!item || item.parentElement !== c) return;
    e.preventDefault();
    item.classList.add("dragging");
    let over = null, after = false;
    const clear = () => c.querySelectorAll(".drop-before,.drop-after").forEach(x => x.classList.remove("drop-before", "drop-after"));
    const move = ev => {
      const t = document.elementFromPoint(ev.clientX, ev.clientY), o = t && t.closest("[data-key]");
      clear(); over = null;
      if (!o || o === item || o.parentElement !== c) return;
      const a = item.getBoundingClientRect(), b = o.getBoundingClientRect();
      const sameRow = Math.abs(a.top + a.height / 2 - (b.top + b.height / 2)) < Math.min(a.height, b.height) / 2;
      after = sameRow ? ev.clientX > b.left + b.width / 2 : ev.clientY > b.top + b.height / 2;
      over = o; o.classList.add(after ? "drop-after" : "drop-before");
    };
    const up = () => {
      document.removeEventListener("pointermove", move); document.removeEventListener("pointerup", up); document.removeEventListener("pointercancel", up);
      item.classList.remove("dragging"); clear();
      if (over) {
        c.insertBefore(item, after ? over.nextSibling : over);
        onSave([...c.children].filter(x => x.dataset.key).map(x => x.dataset.key));
      }
    };
    document.addEventListener("pointermove", move); document.addEventListener("pointerup", up); document.addEventListener("pointercancel", up);
  });
}
function reorderToggle(groups, title, cls = "") {
  let on = false;
  const b = el("button", { class: ("mini edit " + cls).trim(), title, type: "button" }, "✎");
  b.addEventListener("click", () => {
    on = !on; b.textContent = on ? "✓" : "✎"; b.classList.toggle("primary", on);
    groups.forEach(g => g.node.classList.toggle("editing", on));
  });
  groups.forEach(g => enableReorder(g.node, g.onSave));
  return b;
}

document.addEventListener("keydown", e => {
  if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === "x" && D.settings.extractOn !== false) { e.preventDefault(); if (!document.querySelector(".extov") && root.children.length && !document.querySelector(".login")) startExtractor(); }
});
function showExtracted(text) {
  if (!text.trim()) return toast("No text found in that area");
  navigator.clipboard.writeText(text).catch(() => {});
  modal((d, close) => {
    d.dataset.modeless = "1"; d.style.width = "min(94vw, 32rem)";
    const ta = el("textarea", { rows: 10 }); ta.value = text;
    d.append(el("h3", {}, "Extracted text"), el("div", { class: "count" }, "Copied to the clipboard"), ta,
      el("div", { class: "btns" },
        el("button", { onclick: () => navigator.clipboard.writeText(ta.value).then(() => toast("Copied")) }, "📋 Copy"),
        el("button", { onclick: () => appendToNote(ta.value) }, "📝 Send to note"),
        el("button", { class: "primary", onclick: () => close(null) }, "Close")));
  });
}
async function appendToNote(text) {
  if (!curType) return toast("Add a campaign type first");
  const items = notesOf(D.types[curType]);
  const idx = await modal((d, close) => d.append(el("h3", {}, "Send to note"),
    el("ul", { class: "mlist" }, items.length
      ? items.map((n, i) => el("li", { onclick: () => close(i) }, n.title))
      : [el("li", { style: "opacity:.6;cursor:default" }, "No notes yet")]),
    el("div", { class: "btns" },
      el("button", { onclick: () => close(null) }, "Cancel"),
      el("button", { class: "primary", onclick: () => close("new") }, "＋ New note"))));
  if (idx === null || idx === undefined) return;
  let i = idx;
  if (i === "new") {
    const r = await form("New note", [{ label: "Title", value: `Note ${items.length + 1}` }]);
    if (!r || !r[0]) return;
    items.push({ title: r[0], text: "", at: Date.now() }); i = items.length - 1;
  }
  const n = items[i];
  n.text = (n.text.trim() ? n.text.replace(/\s+$/, "") + "\n" : "") + text;
  save(); noteBadge(notesBtnEl);
  if (notesApi) notesApi.select(i);
  toast(`Sent to "${n.title}"`);
}

async function editTypes() {
  const r = await manage("Campaign types", Object.keys(D.types).map(n => [n, n]));
  if (r && r.length) {
    const old = D.types; D.types = {};
    r.forEach(([o, n]) => D.types[n] = (o !== null && old[o]) || { name: "", lists: {} });
    save(); renderMain();
  }
}
async function editLists() {
  if (!curType) return;
  const old = D.types[curType].lists;
  const r = await manage(`Lists - ${curType}`, Object.keys(old).map(n => [n, n]));
  if (r) {
    const lists = {};
    r.forEach(([o, n]) => lists[n] = (o !== null && old[o]) || { columns: [...DEFAULT_COLS], rows: [] });
    D.types[curType].lists = lists;
    if (!lists[curList]) curList = null;
    save(); renderMain();
  }
}
async function editColumns(vals) {
  const l = curL();
  if (!l) { toast("Select a list first"); return vals; }
  const r = await manage(`Fields - ${curList}`, l.columns.map((c, i) => [i, c]));
  if (r && r.length) {
    l.rows = l.rows.map(row => r.map(([o]) => (o !== null && row[o]) || ""));
    l.meta = r.map(([o]) => (o !== null && (l.meta || [])[o]) || null);
    l.columns = r.map(x => x[1]);
    if (vals) vals = r.map(([o]) => (o !== null && vals[o]) || "");
    save(); renderMain();
  }
  return vals;
}
async function changePw() {
  const r = await form("Change password", [{ label: "Current password", type: "password" }, { label: "New password", type: "password" }]);
  if (!r) return;
  if (await hashPw(r[0], D.auth.salt) !== D.auth.hash) return toast("Wrong password");
  if (r[1].length < 4) return toast("Use at least 4 characters");
  const salt = newSalt();
  D.auth = { salt, hash: await hashPw(r[1], salt) }; save(); toast("Password changed");
}

/* ---------- permanent storage, auto backup, erase ---------- */
const idb = (mode, fn) => new Promise((res, rej) => {
  const o = indexedDB.open("cm_handles", 1);
  o.onupgradeneeded = () => o.result.createObjectStore("h");
  o.onerror = () => rej(o.error);
  o.onsuccess = () => {
    const tx = o.result.transaction("h", mode), r = fn(tx.objectStore("h"));
    tx.oncomplete = () => res(r && r.result); tx.onerror = () => rej(tx.error);
  };
});
const hashStr = s => { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return h + ":" + s.length; };
const pad2 = n => String(n).padStart(2, "0");
function autoStatusText() {
  const a = D.settings.auto;
  if (!a || !a.status) return "No automatic backup yet";
  return a.status + (a.last ? " (" + new Date(a.last).toLocaleString() + ")" : "");
}
async function writeToFolder(name, data, keep) {
  const dir = await idb("readonly", s => s.get("dir"));
  if (!dir) throw new Error("Choose a folder first");
  if (await dir.queryPermission({ mode: "readwrite" }) !== "granted") { const e = new Error("Permission needed"); e.needPerm = true; throw e; }
  const fh = await dir.getFileHandle(name, { create: true });
  const w = await fh.createWritable(); await w.write(data); await w.close();
  const names = [];
  for await (const [n] of dir.entries()) if (/^campaign-auto-.*\.json$/.test(n)) names.push(n);
  names.sort();
  while (names.length > Math.max(1, keep || 10)) await dir.removeEntry(names.shift());
}
let autoBusy = false, permArmed = false;
async function autoBackupRun(force) {
  const a = D.settings.auto;
  if (!a || autoBusy || (!a.on && !force)) return;
  if (!force && !Object.keys(D.types).length) return;
  autoBusy = true;
  try {
    const { data } = backupPayload(a.scope === "all" ? "all" : "data"), h = hashStr(JSON.stringify(D.types) + (a.scope === "all" ? JSON.stringify(exportSettings()) : "")), t = new Date();
    if (!force && h === a.hash) { a.last = Date.now(); save(); return; }
    const day = `campaign-auto-${t.getFullYear()}-${pad2(t.getMonth() + 1)}-${pad2(t.getDate())}`;
    const name = `${day}_${pad2(t.getHours())}-${pad2(t.getMinutes())}.json`;
    if (a.where === "folder") await writeToFolder(name, data, a.keep);
    else if (a.where === "onedrive") {
      if (!msTokenInfo()) throw new Error("Microsoft account is not connected");
      if (!navigator.onLine) throw new Error("No internet connection");
      await oneDrivePut(day + ".json", data); await oneDrivePut("campaign-latest.json", data);
    } else download(new Blob([data], { type: "application/json" }), name);
    a.last = Date.now(); a.hash = h; a.status = "Backup saved"; save();
    toast("Automatic backup saved");
  } catch (e) {
    if (e.needPerm) { a.status = "Waiting for permission. Click anywhere in the app."; save(); armPermClick(); }
    else { a.status = "Failed: " + e.message; save(); toast("Automatic backup failed: " + e.message); }
  } finally { autoBusy = false; }
}
function armPermClick() {
  if (permArmed) return;
  permArmed = true;
  toast("Automatic backup needs your permission. Click anywhere to allow it.");
  document.addEventListener("click", async () => {
    permArmed = false;
    try {
      const dir = await idb("readonly", s => s.get("dir"));
      if (dir && await dir.requestPermission({ mode: "readwrite" }) === "granted") autoBackupRun(true);
    } catch {}
  }, { once: true, capture: true });
}
setInterval(() => {
  const a = D.settings.auto;
  if (!a || !a.on || !root.querySelector(".app")) return;
  if (Date.now() - (a.last || 0) >= (a.every || 60) * 60000) autoBackupRun(false);
}, 30000);
async function eraseAllData(closeSettings) {
  const choice = await modal((d, close) => d.append(el("h3", {}, "Erase all data"),
    el("p", {}, "Do you want to save a backup before erasing?"),
    el("div", { class: "btns" },
      el("button", { onclick: () => close(null) }, "Cancel"),
      el("button", { onclick: () => close("no") }, "Erase without backup"),
      el("button", { class: "primary", onclick: () => close("yes") }, "Back up first"))));
  if (!choice) return;
  if (choice === "yes") {
    const scope = await askBackupScope(); if (!scope) return;
    const { data, name } = backupPayload(scope);
    download(new Blob([data], { type: "application/json" }), name);
    toast("Backup file saved to your downloads");
    await new Promise(r => setTimeout(r, 1200));
  }
  const r = await form("Confirm erase", [{ label: "Type the word ERASE" }], "Erase everything");
  if (!r || r[0].trim().toUpperCase() !== "ERASE") return toast("Nothing was erased");
  D.types = {}; curType = null; curList = null; query = "";
  if (D.settings.auto) D.settings.auto.hash = "";
  save(); closeFloat();
  if (closeSettings) closeSettings(null);
  renderMain(); toast("All data erased");
}
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});

applySettings();
msHandleRedirect().catch(e => { pendingMsg = "Microsoft sign-in failed: " + e.message; }).then(renderLogin);
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});

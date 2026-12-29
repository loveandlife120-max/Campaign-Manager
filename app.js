"use strict";
const KEY = "cm_data";
const DEFAULT_COLS = ["Name", "Phone", "Notes"];
const TITLES = new Set(["dr","doctor","mr","mrs","ms","miss","prof","professor","eng","engineer","sir","mme",
  "دكتور","دكتوره","دكتورة","د","مهندس","مهندسه","مهندسة","استاذ","استاذه","استاذة","بروفيسور","حاج","الحاج"]);
const FONTS = ["system-ui","Segoe UI","Arial","Tahoma","Verdana","Georgia","Times New Roman","Courier New"];

const defaults = () => ({
  auth: null,
  settings: { theme: "light", accent: "#2563eb", font: "system-ui", size: 16 },
  types: Object.fromEntries(["Email", "SMS", "Social Media", "Calls"].map(n => [n, { name: "", lists: {} }]))
});
function load() {
  try {
    const d = JSON.parse(localStorage.getItem(KEY));
    if (d) { const b = defaults(); return { ...b, ...d, settings: { ...b.settings, ...d.settings } }; }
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
function modal(build) {
  return new Promise(res => {
    const d = el("dialog");
    const close = v => { d.close(); d.remove(); res(v); };
    build(d, close);
    d.addEventListener("cancel", () => close(null));
    document.body.append(d);
    d.showModal();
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
}

/* ---------- login ---------- */
function renderLogin() {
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
    el("div", {}, create ? "Create a password" : "Enter password"), p1, p2, err,
    el("button", { class: "primary" }, create ? "Create" : "Log in")));
  p1.focus();
}

/* ---------- main ---------- */
let work, listBox, nameInput;
const curL = () => curType && curList && D.types[curType].lists[curList];

function renderMain() {
  applySettings();
  if (!D.types[curType]) { curType = Object.keys(D.types)[0] || null; curList = null; }
  const zoom = k => { D.settings.size = Math.max(10, Math.min(32, D.settings.size + k)); save(); applySettings(); };
  const typeList = el("ul", {}, Object.keys(D.types).map(n =>
    el("li", { class: n === curType ? "sel" : "", onclick: () => { curType = n; curList = null; query = ""; renderMain(); } }, n)));
  const aside = el("aside", {},
    el("div", { class: "tools" },
      el("button", { title: "Settings", onclick: openSettings }, "⚙"),
      el("button", { title: "Zoom in", onclick: () => zoom(1) }, "+"),
      el("button", { title: "Zoom out", onclick: () => zoom(-1) }, "−")),
    el("div", { class: "tools wide" },
      el("button", { title: "Save a backup and share it", onclick: shareBackup }, "💾 Save / Share"),
      el("button", { title: "Open a backup and merge it", onclick: openBackup }, "📂 Open")),
    el("h3", {}, "Campaign type"), typeList);
  nameInput = el("input", {
    class: "name", placeholder: "Campaign name", value: curType ? (D.types[curType].name || curType) : "",
    oninput: e => { if (curType) { D.types[curType].name = e.target.value; save(); } }
  });
  const lists = curType ? Object.keys(D.types[curType].lists) : [];
  listBox = el("div", { class: "chips" }, lists.map(n => {
    const c = D.types[curType].lists[n].color, sel = n === curList;
    const st = c ? (sel ? `background:${c};border-color:${c};color:${contrast(c)}` : `border:2px solid ${c}`) : "";
    return el("button", { class: "chip" + (sel ? " sel" : ""), style: st, onclick: () => { curList = n; query = ""; renderMain(); } }, n);
  }),
    el("button", { class: "chip", title: "Add list", onclick: quickAddList }, "＋"),
    el("button", { class: "chip", title: "List options: colors, date and dropdown fields", onclick: openListOptions }, "🎨"));
  work = el("div");
  root.replaceChildren(el("div", { class: "app" },
    el("main", {}, nameInput, el("h3", {}, "Lists"), listBox, work), aside));
  renderWork();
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
  countEl = el("div", { class: "count" });
  work.append(el("div", { class: "bar" }, inp,
    iconBtn("＋", "Add", "Add record", addRow, "primary"),
    iconBtn("📥", "Import", "Import from Excel or Word", importFile),
    iconBtn("💾", "Export", "Export as Excel or Word", exportFile),
    iconBtn("📊", "Summary", "Totals per day, week, month or year", openSummary)), tableWrap, countEl);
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
const cellEl = (l, i, c) => {
  const td = el("td", {}, l.rows[i][c] || "");
  if (!unlocked.has(l.rows[i])) {
    td.addEventListener("click", () => {
      const s = getSelection();
      if (!s.isCollapsed) return;
      const r = document.createRange(); r.selectNodeContents(td); s.removeAllRanges(); s.addRange(r);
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
  const body = el("tbody");
  let shown = 0;
  l.rows.forEach((row, i) => {
    if (!matches(query, row)) return;
    shown++;
    const open = unlocked.has(row);
    body.append(el("tr", {}, l.columns.map((_, c) => cellEl(l, i, c)),
      el("td", { class: "act" },
        el("button", { title: "Copy row", onclick: () => copyRow(row) }, "📋"), " ",
        el("button", { title: open ? "Lock row" : "Unlock to edit", class: open ? "primary" : "",
          onclick: () => { if (open) unlocked.delete(row); else unlocked.add(row); renderRows(); } }, open ? "🔓" : "🔒"), " ",
        el("button", { title: "Delete", onclick: () => delRow(i) }, "✕"))));
  });
  tableWrap.replaceChildren(el("table", {},
    el("thead", {}, el("tr", {}, l.columns.map((c, k) => headEl(l, k, c)), el("th"))), body));
  countEl.textContent = `${shown} of ${l.rows.length} records · tap 🔒 on a row to edit it`;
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
    `<c r="${colName(c)}${i + 1}" t="inlineStr"><is><t xml:space="preserve">${esc(v)}</t></is></c>`).join("") + "</row>").join("");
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
  const sync = () => { ta.style.display = chk.checked ? "block" : "none"; };
  chk.addEventListener("change", () => { sync(); if (chk.checked) ta.focus(); });
  sync();
  const sg = suggest(input, {
    enabled: () => chk.checked,
    getOptions: () => parseOpts(ta.value),
    onAdd: t => { ta.value = (ta.value.trim() ? ta.value.trim() + "\n" : "") + t; }
  });
  const toggle = el("label", { class: "chk" }, chk, " Dropdown list for this field");
  return { input, node: el("div", {}, sg, toggle, ta),
    getMeta: () => ({ type: chk.checked ? "list" : "text", options: parseOpts(ta.value) }) };
}
function suggest(input, f) {
  const box = el("ul", { class: "suggest" });
  box.hidden = true;
  let items = [], hi = -1;
  const mark = () => [...box.children].forEach((li, i) => li.classList.toggle("hi", i === hi));
  const pick = it => { input.value = it.t; if (it.add) f.onAdd(it.t); box.hidden = true; };
  const show = () => {
    if (!f.enabled()) { box.hidden = true; return; }
    const all = f.getOptions(), q = input.value.trim(), nq = normalize(q);
    const opts = all.filter(o => !q || matches(q, [o]))
      .sort((a, b) => (normalize(b).startsWith(nq) ? 1 : 0) - (normalize(a).startsWith(nq) ? 1 : 0)).slice(0, 8);
    items = opts.map(t => ({ t }));
    if (q && !all.some(o => nk(o) === nk(q))) items.push({ t: q, add: true });
    hi = -1;
    box.replaceChildren(...items.map(it => el("li", { onmousedown: e => { e.preventDefault(); pick(it); } },
      it.add ? `＋ Add "${it.t}" to this list` : it.t)));
    box.hidden = !items.length;
  };
  input.addEventListener("input", show);
  input.addEventListener("focus", show);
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
function periodOf(dt, mode, ws) {
  if (mode === "day") return { k: isoDate(dt), label: isoDate(dt) };
  if (mode === "year") return { k: String(dt.getFullYear()), label: String(dt.getFullYear()) };
  if (mode === "month") {
    const k = isoDate(dt).slice(0, 7);
    return { k, label: `${k} (${dt.toLocaleString("en", { month: "long" })})` };
  }
  const diff = (dt.getDay() - ws + 7) % 7;
  const st = new Date(dt.getFullYear(), dt.getMonth(), dt.getDate() - diff);
  const en = new Date(st.getFullYear(), st.getMonth(), st.getDate() + 6);
  return { k: isoDate(st), label: `${isoDate(st)} → ${isoDate(en)}` };
}
const fmtNum = n => (Math.round(n * 100) / 100).toLocaleString("en-US", { maximumFractionDigits: 2 });
function openSummary() {
  const l = curL(); if (!l) return;
  const rows = l.rows.filter(r => matches(query, r));
  const stats = l.columns.map((_, c) => {
    const vals = rows.map(r => r[c]).filter(v => String(v || "").trim()), n = vals.length || 1;
    return { d: vals.filter(v => parseDate(v)).length / n, n: vals.filter(v => parseNum(v) !== null).length / n };
  });
  let dc = l.columns.findIndex((_, i) => metaOf(l, i).type === "date");
  if (dc < 0) { const best = stats.reduce((b, s, i) => s.d > stats[b].d ? i : b, 0); dc = stats[best].d >= 0.6 ? best : 0; }
  const phoneLike = /phone|mobile|tel|id|رقم|موبايل|تليفون|هاتف/i, hint = /amount|price|total|qty|quantity|sum|cost|paid|value|مبلغ|سعر|كمية|اجمالي|إجمالي/i;
  const cands = l.columns.map((c, i) => i).filter(i => i !== dc && stats[i].n >= 0.6 && !phoneLike.test(l.columns[i]));
  const nc = cands.find(i => hint.test(l.columns[i])) ?? cands[0] ?? -1;
  modal((d, close) => {
    const colSel = (val, withNone) => el("select", {},
      withNone ? el("option", { value: "" }, "— none (count only) —") : null,
      l.columns.map((c, i) => el("option", { value: i, ...(i === val ? { selected: "" } : {}) }, c)));
    const dateSel = colSel(dc, false), numSel = colSel(nc, true);
    const modeSel = el("select", {}, [["week", "Week"], ["month", "Month"], ["day", "Day"], ["year", "Year"]]
      .map(([v, t]) => el("option", { value: v }, t)));
    const wsSel = el("select", {}, [["6", "Saturday"], ["0", "Sunday"], ["1", "Monday"]]
      .map(([v, t]) => el("option", { value: v }, t)));
    const out = el("div", { class: "scroll sum" }), note = el("div", { class: "count" });
    let data = [];
    const refresh = () => {
      const di = +dateSel.value, ni = numSel.value === "" ? -1 : +numSel.value;
      const groups = new Map(); let skipped = 0;
      for (const r of rows) {
        const dt = parseDate(r[di]), n = ni >= 0 ? parseNum(r[ni]) : 0;
        if (!dt || n === null) { skipped++; continue; }
        const p = periodOf(dt, modeSel.value, +wsSel.value);
        const g = groups.get(p.k) || { label: p.label, count: 0, sum: 0 };
        g.count++; g.sum += n; groups.set(p.k, g);
      }
      const list = [...groups.entries()].sort((a, b) => a[0] < b[0] ? -1 : 1).map(x => x[1]);
      const head = ni >= 0 ? ["Period", "Records", `Total (${l.columns[ni]})`, "Average"] : ["Period", "Records"];
      const line = g => ni >= 0 ? [g.label, String(g.count), fmtNum(g.sum), fmtNum(g.sum / g.count)] : [g.label, String(g.count)];
      const all = list.reduce((t, g) => ({ label: "Total", count: t.count + g.count, sum: t.sum + g.sum }), { label: "Total", count: 0, sum: 0 });
      data = [head, ...list.map(line), ...(list.length ? [line(all)] : [])];
      out.replaceChildren(el("table", {},
        el("thead", {}, el("tr", {}, head.map(h => el("th", {}, h)))),
        el("tbody", {}, data.slice(1).map((r, i) => el("tr", { style: i === data.length - 2 ? "font-weight:700" : "" }, r.map(c => el("td", {}, c)))))));
      note.textContent = `${rows.length} record(s) from the current search` + (skipped ? ` · ${skipped} skipped (no valid date or number)` : "");
      wsSel.parentElement.style.display = modeSel.value === "week" ? "block" : "none";
    };
    [dateSel, numSel, modeSel, wsSel].forEach(s => s.addEventListener("change", refresh));
    d.append(el("h3", {}, `Summary - ${curList}`),
      el("div", { class: "field" }, el("span", { class: "lbl" }, "Date column"), dateSel),
      el("div", { class: "field" }, el("span", { class: "lbl" }, "Number column"), numSel),
      el("div", { class: "field" }, el("span", { class: "lbl" }, "Group by"), modeSel),
      el("div", { class: "field" }, el("span", { class: "lbl" }, "Week starts on"), wsSel),
      out, note,
      el("div", { class: "btns" },
        el("button", { onclick: async () => { await navigator.clipboard.writeText(data.map(r => r.join("\t")).join("\n")).catch(() => {}); toast("Summary copied"); } }, "📋 Copy"),
        el("button", { onclick: () => download(buildXlsx(data[0], data.slice(1)), `summary-${curList}.xlsx`) }, "💾 Excel"),
        el("button", { class: "primary", onclick: () => close(null) }, "Close")));
    refresh();
  });
}

/* ---------- backup / share / merge ---------- */
async function shareBackup() {
  const data = JSON.stringify({ app: "campaign-manager", version: 1, date: new Date().toISOString(), types: D.types });
  const name = `campaign-backup-${new Date().toISOString().slice(0, 10)}.json`;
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
    if (!D.types[tn]) { D.types[tn] = { name: t.name || "", lists: {} }; st.types++; }
    const lt = D.types[tn];
    if (!lt.name && t.name) lt.name = t.name;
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
    } catch (e) { toast("Open failed: " + e.message); }
  };
  inp.click();
}

/* ---------- settings ---------- */
function openSettings() {
  const s = D.settings;
  modal((d, close) => {
    const theme = el("select", {}, ["light", "dark", "blue"].map(t => el("option", { value: t, ...(t === s.theme ? { selected: "" } : {}) }, t[0].toUpperCase() + t.slice(1))));
    const accent = el("input", { type: "color", value: s.accent });
    const font = el("select", {}, FONTS.map(f => el("option", { value: f, ...(f === s.font ? { selected: "" } : {}) }, f)));
    const size = el("input", { type: "number", min: 10, max: 32, value: s.size });
    const go = fn => () => { close(null); fn(); };
    d.append(el("h3", {}, "Settings"),
      el("label", {}, "Theme", theme), el("label", {}, "Accent color", accent),
      el("label", {}, "Font", font), el("label", {}, "Font size", size),
      el("div", { class: "btns", style: "justify-content:flex-start" },
        el("button", { onclick: go(editTypes) }, "Edit campaign types"),
        el("button", { onclick: go(editLists) }, "Edit lists"),
        el("button", { onclick: go(editColumns) }, "Edit columns"),
        el("button", { onclick: go(changePw) }, "Change password"),
        el("button", { onclick: go(renderLogin) }, "Lock")),
      el("div", { class: "btns" },
        el("button", { onclick: () => close(null) }, "Cancel"),
        el("button", { class: "primary", onclick: () => {
          Object.assign(s, { theme: theme.value, accent: accent.value, font: font.value,
            size: Math.max(10, Math.min(32, +size.value || 16)) });
          save(); close(null); renderMain();
        } }, "Apply")));
  });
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

applySettings();
renderLogin();
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});

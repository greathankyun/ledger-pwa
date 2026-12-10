/* 帳不漏 – personal expense tracker PWA. All data stays on this device (localStorage). */
'use strict';
const APP_NAME = '帳不漏';
const KEY = 'zbl:v1';
const $ = (s, el = document) => el.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const pad = n => String(n).padStart(2, '0');
const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const hm = d => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
const today = () => ymd(new Date());
const parseD = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (s, n) => { const d = parseD(s); d.setDate(d.getDate() + n); return ymd(d); };
const dayDiff = (a, b) => Math.round((parseD(a) - parseD(b)) / 864e5);
const money = n => (n < 0 ? '-' : '') + '$' + Math.abs(Math.round(n)).toLocaleString('en-US');
const WEEK = ['日', '一', '二', '三', '四', '五', '六'];

/* ---------------- default data ---------------- */
const DEFAULT_CATS = {
  expense: [
    ['food', '餐飲', '🍜', '麥當勞,肯德基,摩斯,漢堡王,餐,食,飯,麵,便當,鍋,壽司,拉麵,Uber Eats,UberEats,foodpanda,熊貓,早餐,午餐,晚餐,小吃'],
    ['drink', '飲料', '🧋', '星巴克,Starbucks,咖啡,cama,路易莎,50嵐,清心,可不可,茶,飲,迷客夏,CoCo,麻古,珍煮丹'],
    ['traffic', '交通', '🚇', '捷運,台鐵,高鐵,Uber,計程,台灣大車隊,加油,中油,台塑石油,停車,悠遊卡,一卡通,YouBike,ETC,遠通,iRent,GoShare,WeMo'],
    ['daily', '日用品', '🧴', '全聯,家樂福,7-ELEVEN,7-11,統一超商,全家,FamilyMart,萊爾富,OK超商,屈臣氏,康是美,寶雅,大潤發,好市多,Costco,美廉社,超市'],
    ['shop', '購物', '🛍️', 'momo,蝦皮,Shopee,PChome,Amazon,酷澎,Coupang,UNIQLO,GU,誠品,ZARA,NET,百貨,新光三越,SOGO,遠百,淘寶'],
    ['home', '居家', '🏠', 'IKEA,特力屋,水費,自來水,電費,台電,瓦斯,房租,管理費,寢具'],
    ['fun', '娛樂', '🎮', '威秀,秀泰,國賓,Steam,PlayStation,Nintendo,KTV,錢櫃,好樂迪,電影,門票,KKTIX,拓元'],
    ['sub', '訂閱', '📺', 'Netflix,Spotify,Apple.com,iCloud,YouTube,Google,Disney,ChatGPT,OpenAI,Anthropic,Claude,KKBOX,Adobe,Microsoft'],
    ['phone', '通訊', '📱', '中華電信,台灣大哥大,遠傳,台灣之星,亞太電信,電信'],
    ['med', '醫療', '💊', '診所,醫院,藥局,藥房,牙醫,掛號'],
    ['edu', '學習', '📚', '書店,博客來,Hahow,課程,補習,Udemy,學費'],
    ['ins', '保險', '🛡️', '保險,人壽,產險,保費'],
    ['gift', '人情', '🎁', '紅包,禮金,禮物'],
    ['other', '其他', '📦', ''],
  ],
  income: [
    ['salary', '薪水', '💰', '薪資,薪水'],
    ['bonus', '獎金', '🎉', '獎金,年終'],
    ['invest', '投資', '📈', '股利,利息,配息'],
    ['refund', '退款', '↩️', '退款,退貨,回饋,現金回饋'],
    ['oincome', '其他收入', '💵', ''],
  ],
};
const DEFAULT_ACCOUNTS = [
  ['cash', '現金', '💵', 'cash', ''],
  ['card', '信用卡', '💳', 'card', '信用卡,刷卡,VISA,Master,JCB,Apple Pay,Google Pay,Samsung Pay,卡號'],
  ['bank', '銀行帳戶', '🏦', 'bank', '轉帳,扣款,ATM,金融卡,台灣Pay'],
  ['linepay', 'LINE Pay', '🟢', 'epay', 'LINE Pay,LINEPAY,LINE Pay Money,一卡通MONEY'],
  ['jko', '街口支付', '🔴', 'epay', '街口,JKOPAY,JKO'],
  ['easy', '悠遊付', '🔵', 'epay', '悠遊付,Easy Wallet'],
  ['pxpay', '全支付', '🟠', 'epay', '全支付,PX Pay,PXPay'],
];
function freshState() {
  return {
    v: 1,
    txns: [],
    cats: Object.fromEntries(Object.entries(DEFAULT_CATS).map(([k, arr]) => [k, arr.map(([id, name, icon, kw]) => ({ id, name, icon, kw }))])),
    accounts: DEFAULT_ACCOUNTS.map(([id, name, icon, type, kw]) => ({ id, name, icon, type, kw, initial: 0 })),
    rules: [], // {kw, cat, account}
    recurring: [], // {id,name,type,amount,cat,account,freq,next}
    budgets: { total: 0, cats: {} },
    noSpend: [], // dates marked "no spending"
    checks: [], // balance reconciliations {date, account, actual}
    settings: { remindHour: 21, autoConfirm: false, startDate: today() },
  };
}
let S = load() || freshState();
function load() { try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.v) return Object.assign(freshState(), s); } catch (e) {} return null; }
function save() { localStorage.setItem(KEY, JSON.stringify(S)); updateBadge(); }
if (navigator.storage?.persist) navigator.storage.persist().catch(() => {});

const catList = type => S.cats[type === 'income' ? 'income' : 'expense'];
const catOf = t => (S.cats.expense.concat(S.cats.income)).find(c => c.id === t.cat) || { name: t.type === 'transfer' ? '轉帳' : '未分類', icon: t.type === 'transfer' ? '🔁' : '❔' };
const accOf = id => S.accounts.find(a => a.id === id) || { name: '—', icon: '' };
const confirmed = () => S.txns.filter(t => t.status !== 'pending');
const pending = () => S.txns.filter(t => t.status === 'pending');

/* ---------------- classification & learning ---------------- */
const norm = s => String(s || '').toLowerCase().replace(/\s+/g, '');
function classify(text, type = 'expense') {
  const n = norm(text);
  if (!n) return { cat: type === 'income' ? 'oincome' : 'other' };
  for (const r of S.rules) if (r.kw && n.includes(norm(r.kw))) return { cat: r.cat, account: r.account, byRule: true };
  for (const c of catList(type)) for (const k of (c.kw || '').split(',')) if (k && n.includes(norm(k))) return { cat: c.id };
  return { cat: type === 'income' ? 'oincome' : 'other' };
}
function detectAccount(text) {
  const n = norm(text);
  // specific accounts (with tail digits etc.) first: longer keyword lists win by order of e-pay > card > bank
  const order = [...S.accounts].sort((a, b) => ({ epay: 0, card: 1, bank: 2, cash: 3 }[a.type] ?? 4) - ({ epay: 0, card: 1, bank: 2, cash: 3 }[b.type] ?? 4));
  const tail = (text.match(/(?:末四碼|末4碼|尾碼|後四碼|卡號[^\d]{0,6}\d{0,4}[-*xX\s]*)(\d{4})/) || [])[1];
  if (tail) { const a = S.accounts.find(a => (a.kw || '').includes(tail)); if (a) return a.id; }
  for (const a of order) for (const k of (a.kw || '').split(',')) if (k && n.includes(norm(k))) return a.id;
  return null;
}
function learn(t) {
  if (!t.merchant || t.type === 'transfer') return;
  const kw = t.merchant.trim().slice(0, 30);
  const ex = S.rules.find(r => norm(r.kw) === norm(kw));
  if (ex) { ex.cat = t.cat; } else S.rules.unshift({ kw, cat: t.cat });
  if (S.rules.length > 500) S.rules.length = 500;
}

/* ---------------- ingest pipeline (auto-detected entries) ---------------- */
function findDup(t) {
  return S.txns.find(o => o.id !== t.id && o.type === t.type && Math.abs(o.amount - t.amount) < 0.5 && Math.abs(dayDiff(o.date, t.date)) <= 1 &&
    !(o.invoiceNo && t.invoiceNo && o.invoiceNo !== t.invoiceNo));
}
/** Ingest a detected transaction. Returns 'added' | 'merged' | 'skip' */
function ingest(d) {
  if (!(d.amount > 0)) return 'skip';
  const type = d.type || 'expense';
  if (d.invoiceNo && S.txns.some(o => o.invoiceNo === d.invoiceNo)) return 'skip';
  const ctx = [d.merchant, d.raw, d.card].filter(Boolean).join(' ');
  const cl = classify(d.merchant || d.raw || '', type);
  const t = {
    id: uid(), type, amount: Math.round(d.amount * 100) / 100, cat: d.cat || cl.cat,
    account: d.account || cl.account || detectAccount(ctx) || (d.source === 'einvoice' || d.source === 'qr' ? 'cash' : 'card'),
    date: d.date || today(), time: d.time || hm(new Date()), merchant: (d.merchant || '').trim(), note: d.note || '',
    source: d.source || 'text', invoiceNo: d.invoiceNo || '', items: d.items || '', status: 'pending', created: Date.now(),
  };
  const dup = findDup(t);
  if (dup) {
    // e-invoice arriving after a card/e-pay swipe: merge instead of double counting
    if ((t.source === 'einvoice' || t.source === 'qr') && !dup.invoiceNo) {
      dup.invoiceNo = t.invoiceNo; if (!dup.merchant) dup.merchant = t.merchant; if (t.items) dup.items = t.items; return 'merged';
    }
    if (dup.invoiceNo && (d.source === 'shortcut' || d.source === 'text' || d.source === 'url')) { if (!dup.merchant) dup.merchant = t.merchant; return 'merged'; }
    t.dupOf = dup.id;
  }
  if (S.settings.autoConfirm && !t.dupOf) t.status = 'ok';
  S.txns.push(t);
  return 'added';
}
function ingestMany(list, label) {
  let a = 0, m = 0, s = 0;
  for (const d of list) { const r = ingest(d); r === 'added' ? a++ : r === 'merged' ? m++ : s++; }
  save();
  toast(`${label}：新增 ${a} 筆${m ? `，合併 ${m} 筆（與既有消費相同）` : ''}${s ? `，略過 ${s} 筆` : ''}`);
  if (a && !S.settings.autoConfirm) location.hash = '#inbox'; else render();
}

/* ---------------- parsers ---------------- */
const num = s => parseFloat(String(s).replace(/[,，\s]/g, ''));
function parseAmount(s) {
  const pats = [
    /(?:NT\$|NTD|TWD|新臺幣|新台幣|台幣|NT)\s*\$?\s*([\d,]+(?:\.\d{1,2})?)/i,
    /(?:金額|消費|刷卡|付款|支付|扣款|交易)[^\d\n]{0,8}?\$?\s*([\d,]+(?:\.\d{1,2})?)\s*元?/,
    /\$\s*([\d,]+(?:\.\d{1,2})?)/,
    /([\d,]+(?:\.\d{1,2})?)\s*元/,
  ];
  for (const p of pats) { const m = s.match(p); if (m) { const v = num(m[1]); if (v > 0 && v < 1e8) return v; } }
  const m = s.match(/^\s*([\d,]+(?:\.\d+)?)\s*$/); return m ? num(m[1]) : 0;
}
function parseMerchant(s) {
  const pats = [
    /(?:於|在)\s*([^\s，,。]{2,30}?)\s*(?:消費|刷卡|付款|支付|交易)/,
    /(?:商店|特店|商家|店家|Merchant|收款方|付款給|支付給|付給)\s*[:：]?\s*([^\n，,。]{2,30})/i,
    /向\s*([^\s，,。]{2,30})\s*(?:付款|支付)/,
  ];
  for (const p of pats) { const m = s.match(p); if (m) return m[1].replace(/[\s|]+$/, '').trim(); }
  return '';
}
function parseDateTime(s) {
  const now = new Date(); let date = '', time = '';
  let m = s.match(/(20\d{2})[\/\-.年](\d{1,2})[\/\-.月](\d{1,2})/) || null;
  if (m) date = `${m[1]}-${pad(m[2])}-${pad(m[3])}`;
  else if ((m = s.match(/\b(1\d{2})[\/\-.](\d{1,2})[\/\-.](\d{1,2})\b/))) date = `${+m[1] + 1911}-${pad(m[2])}-${pad(m[3])}`; // 民國
  else if ((m = s.match(/(?:^|[^\d])(\d{1,2})[\/月](\d{1,2})日?(?:[^\d]|$)/))) {
    let y = now.getFullYear(); const mo = +m[1], d = +m[2];
    if (mo >= 1 && mo <= 12 && d >= 1 && d <= 31) { if (mo > now.getMonth() + 1 + 0) y -= (mo - (now.getMonth() + 1) > 6 ? 1 : 0); date = `${y}-${pad(mo)}-${pad(d)}`; }
  }
  if ((m = s.match(/(\d{1,2}):(\d{2})/))) time = `${pad(m[1])}:${m[2]}`;
  return { date, time };
}
/** Parse free text (bank SMS, push notification, email, Shortcut payload). May return multiple. */
function parseText(text, source = 'text') {
  text = String(text || '').trim();
  if (!text) return [];
  // structured payload from iOS Shortcut: ZBL|amount|merchant|card[|date]
  const lines = text.split(/\r?\n/).filter(l => l.trim());
  if (lines.every(l => l.startsWith('ZBL|'))) {
    return lines.map(l => { const [, a, mch, card, dt] = l.split('|'); const p = parseDateTime(dt || ''); return { amount: parseAmount(a) || num(a), merchant: mch, card, raw: card, date: p.date, time: p.time, source: 'shortcut' }; });
  }
  // multi-line statement: several lines each with a date and an amount
  const dated = lines.filter(l => parseDateTime(l).date && parseAmount(l));
  if (dated.length >= 2) return dated.map(l => one(l));
  return [one(text)];
  function one(t) {
    const p = parseDateTime(t);
    const income = /(入帳|收款|退款|退貨|轉入|薪資|回饋)/.test(t) && !/(消費|刷卡|付款)/.test(t);
    let merchant = parseMerchant(t);
    if (!merchant && lines.length > 1 && source !== 'text') merchant = lines[0].slice(0, 30);
    return { amount: parseAmount(t), merchant, raw: t, date: p.date, time: p.time, source, type: income ? 'income' : 'expense', note: '' };
  }
}
/** 財政部電子發票整合服務平台「載具消費明細」CSV (M|... / D|... lines). */
function parseEinvoiceCSV(text) {
  const out = {}; const order = [];
  for (const raw of text.split(/\r?\n/)) {
    const f = raw.split('|').map(x => x.replace(/^"|"$/g, '').trim());
    if (f[0] === 'M') {
      const iInv = f.findIndex(x => /^[A-Z]{2}-?\d{8}$/.test(x));
      const iDate = f.findIndex(x => /^\d{8}$/.test(x));
      if (iInv < 0) continue;
      const inv = f[iInv].replace('-', '');
      const amt = num(f.slice(iInv + 1).find(x => /^-?[\d,.]+$/.test(x)) || 0);
      const d = iDate >= 0 ? f[iDate] : '';
      const status = f.slice(iInv + 2).join(' ');
      if (/作廢|折讓/.test(status)) continue;
      out[inv] = { invoiceNo: inv, amount: amt, merchant: f[iInv - 1] || '', date: d ? `${d.slice(0, 4)}-${d.slice(4, 6)}-${d.slice(6, 8)}` : '', source: 'einvoice', items: [] };
      order.push(inv);
    } else if (f[0] === 'D') {
      const inv = (f.find(x => /^[A-Z]{2}-?\d{8}$/.test(x)) || '').replace('-', '');
      if (out[inv]) out[inv].items.push(f[f.length - 1] || f[3] || '');
    }
  }
  return order.map(k => { const o = out[k]; o.items = o.items.filter(Boolean).join('、').slice(0, 200); o.raw = o.merchant + ' ' + o.items; o.time = '12:00'; return o; });
}
function splitCSV(line) {
  const out = []; let cur = '', q = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (q) { if (c === '"' && line[i + 1] === '"') { cur += '"'; i++; } else if (c === '"') q = false; else cur += c; }
    else if (c === '"') q = true; else if (c === ',' || c === '\t') { out.push(cur.trim()); cur = ''; } else cur += c;
  }
  out.push(cur.trim()); return out;
}
/** Generic bank / credit-card statement CSV. Detects date / amount / description columns by header names. */
function parseStatementCSV(text) {
  const rows = text.split(/\r?\n/).filter(l => l.trim()).map(splitCSV);
  const hi = rows.findIndex(r => r.some(c => /日期|消費日|交易日|入帳日|Date/i.test(c)) && r.some(c => /金額|支出|Amount|消費/i.test(c)));
  if (hi < 0) return [];
  const H = rows[hi];
  const col = re => H.findIndex(c => re.test(c));
  const cDate = col(/消費日|交易日|日期|Date/i);
  const cOut = col(/支出|提出|消費金額|新臺幣金額|台幣金額|交易金額|金額|Amount/i);
  const cIn = col(/存入|收入/);
  const cDesc = col(/摘要|說明|商店|特店|消費明細|交易說明|備註|內容|Description|Merchant/i);
  const res = [];
  for (const r of rows.slice(hi + 1)) {
    const p = parseDateTime(r[cDate] || '');
    if (!p.date) continue;
    const out = num(r[cOut] || 0), inc = cIn >= 0 ? num(r[cIn] || 0) : 0;
    const desc = cDesc >= 0 ? r[cDesc] : r.filter((_, i) => i !== cDate && i !== cOut).join(' ');
    if (out > 0 && cIn !== cOut) res.push({ amount: out, merchant: desc, raw: desc, date: p.date, time: p.time, source: 'csv' });
    else if (out < 0) res.push({ amount: -out, merchant: desc, raw: desc, date: p.date, source: 'csv', type: 'income' });
    else if (inc > 0) res.push({ amount: inc, merchant: desc, raw: desc, date: p.date, source: 'csv', type: 'income' });
  }
  return res;
}
/** Taiwan e-invoice left QR code */
function parseInvoiceQR(s) {
  if (!/^[A-Z]{2}\d{8}\d{7}/.test(s) || s.length < 77) return null;
  const inv = s.slice(0, 10), roc = s.slice(10, 17), total = parseInt(s.slice(29, 37), 16), seller = s.slice(45, 53);
  const date = `${+roc.slice(0, 3) + 1911}-${roc.slice(3, 5)}-${roc.slice(5, 7)}`;
  const parts = s.slice(77).split(':'); const items = [];
  for (let i = 5; i + 2 < parts.length; i += 3) if (parts[i]) items.push(parts[i]);
  const known = S.rules.find(r => r.seller === seller);
  return { invoiceNo: inv, amount: total, date, merchant: known ? known.kw : `統編 ${seller}`, seller, items: items.join('、'), raw: items.join(' '), source: 'qr', time: hm(new Date()) };
}
async function readFileText(file) {
  const buf = await file.arrayBuffer();
  let t = new TextDecoder('utf-8').decode(buf);
  if (t.includes('�')) { try { t = new TextDecoder('big5').decode(buf); } catch (e) {} }
  return t.replace(/^﻿/, '');
}

/* ---------------- recurring & reminders ---------------- */
function nextDate(d, freq) {
  const x = parseD(d);
  if (freq === 'weekly') x.setDate(x.getDate() + 7);
  else if (freq === 'yearly') x.setFullYear(x.getFullYear() + 1);
  else { const day = x.getDate(); x.setDate(1); x.setMonth(x.getMonth() + 1); x.setDate(Math.min(day, new Date(x.getFullYear(), x.getMonth() + 1, 0).getDate())); }
  return ymd(x);
}
function runRecurring() {
  let n = 0; const t0 = today();
  for (const r of S.recurring) {
    let guard = 0;
    while (r.next && r.next <= t0 && guard++ < 60) {
      S.txns.push({ id: uid(), type: r.type || 'expense', amount: r.amount, cat: r.cat, account: r.account, date: r.next, time: '09:00', merchant: r.name, note: '週期自動記帳', source: 'recurring', status: 'ok', created: Date.now() });
      r.next = nextDate(r.next, r.freq); n++;
    }
  }
  if (n) { save(); setTimeout(() => toast(`已自動記入 ${n} 筆週期帳單`), 600); }
}
function missingDays(span = 14) {
  const has = new Set(S.txns.map(t => t.date)); const ns = new Set(S.noSpend); const res = [];
  const start = S.settings.startDate || today();
  for (let i = 1; i <= span; i++) { const d = addDays(today(), -i); if (d < start) break; if (!has.has(d) && !ns.has(d)) res.push(d); }
  return res;
}
function icsReminder() {
  const h = pad(S.settings.remindHour ?? 21);
  const d = today().replace(/-/g, '');
  const url = location.href.split('#')[0].split('?')[0];
  const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//ZBL//TW', 'BEGIN:VEVENT', `UID:zbl-daily-${d}@zbl`, `DTSTAMP:${d}T000000Z`, `DTSTART;TZID=Asia/Taipei:${d}T${h}0000`, 'DURATION:PT5M', 'RRULE:FREQ=DAILY',
    `SUMMARY:📒 ${APP_NAME}：今天的帳記了嗎？`, `DESCRIPTION:花 30 秒確認收件匣、補記現金消費。${url}`, `URL:${url}`, 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:記帳提醒', 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  download('帳不漏-每日記帳提醒.ics', ics, 'text/calendar');
}

/* ---------------- stats ---------------- */
function monthTx(ym, type = 'expense') { return confirmed().filter(t => t.date.startsWith(ym) && t.type === type); }
const sum = a => a.reduce((s, t) => s + t.amount, 0);
function accountBalance(id) {
  const a = S.accounts.find(x => x.id === id); let b = +(a?.initial || 0);
  for (const t of confirmed()) {
    if (t.type === 'expense' && t.account === id) b -= t.amount;
    if (t.type === 'income' && t.account === id) b += t.amount;
    if (t.type === 'transfer') { if (t.account === id) b -= t.amount; if (t.toAccount === id) b += t.amount; }
  }
  return b;
}

/* ---------------- UI helpers ---------------- */
let toastTimer;
function toast(msg) { const el = $('#toast'); el.textContent = msg; el.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => el.hidden = true, 3200); }
function download(name, content, type) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([content], { type })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); }
function openSheet(html) { const s = $('#sheet'); s.innerHTML = `<div class="panel" role="dialog">${html}</div>`; s.hidden = false; }
function closeSheet() { stopScan(); $('#sheet').hidden = true; $('#sheet').innerHTML = ''; }
function updateBadge() { const n = pending().length; const b = $('#inboxBadge'); if (b) { b.hidden = !n; b.textContent = n; } }
function txRow(t, opts = {}) {
  const c = catOf(t), a = accOf(t.account);
  const sign = t.type === 'income' ? '+' : t.type === 'transfer' ? '' : '-';
  const src = { shortcut: '自動', url: '自動', einvoice: '發票', qr: '發票', csv: '匯入', text: '解析', recurring: '週期' }[t.source];
  return `<div class="tx" data-act="edit" data-id="${t.id}">
    <div class="ico">${c.icon}</div>
    <div class="mid"><div class="t1">${esc(t.merchant || c.name)}${src ? `<span class="tag">${src}</span>` : ''}${t.invoiceNo ? '<span class="tag">🧾</span>' : ''}${t.dupOf ? '<span class="tag w">可能重複</span>' : ''}</div>
    <div class="t2">${esc(c.name)} · ${a.icon} ${esc(a.name)}${t.type === 'transfer' ? ' → ' + esc(accOf(t.toAccount).name) : ''}${opts.showDate ? ' · ' + t.date.slice(5) : ''} ${t.time || ''}${t.note ? ' · ' + esc(t.note) : ''}${t.items ? ' · ' + esc(t.items) : ''}</div></div>
    <div class="amt ${t.type === 'income' ? 'inc' : t.type === 'expense' ? 'exp' : ''}">${sign}${money(t.amount)}</div>
    ${opts.inbox ? `<div class="row" style="gap:6px"><button class="btn sm pri" data-act="ok" data-id="${t.id}">✓</button><button class="btn sm danger" data-act="del" data-id="${t.id}">✕</button></div>` : ''}
  </div>`;
}
function groupByDay(list) {
  const g = {}; for (const t of list) (g[t.date] ||= []).push(t);
  return Object.keys(g).sort().reverse().map(d => {
    const items = g[d].sort((a, b) => (b.time || '').localeCompare(a.time || ''));
    const e = sum(items.filter(t => t.type === 'expense'));
    return `<div class="dayhead"><span>${d.slice(5).replace('-', '/')}（${WEEK[parseD(d).getDay()]}）</span><span class="num">${e ? '支出 ' + money(e) : ''}</span></div>${items.map(t => txRow(t)).join('')}`;
  }).join('');
}

/* ---------------- views ---------------- */
let listMonth = today().slice(0, 7), reportMonth = today().slice(0, 7), listQuery = '', calMonth = today().slice(0, 7);
const shiftMonth = (ym, n) => { const [y, m] = ym.split('-').map(Number); const d = new Date(y, m - 1 + n, 1); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`; };

const views = {
  home() {
    const ym = today().slice(0, 7);
    const spent = sum(monthTx(ym)), income = sum(monthTx(ym, 'income'));
    const tSpent = sum(confirmed().filter(t => t.date === today() && t.type === 'expense'));
    const miss = missingDays(); const pend = pending();
    const B = S.budgets.total;
    const dim = new Date(+ym.slice(0, 4), +ym.slice(5), 0).getDate(), dd = new Date().getDate();
    const hour = new Date().getHours(); const noToday = !S.txns.some(t => t.date === today()) && !S.noSpend.includes(today());
    const upcoming = S.recurring.filter(r => r.next && dayDiff(r.next, today()) <= 7).sort((a, b) => a.next.localeCompare(b.next));
    const recent = confirmed().sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time)).slice(0, 6);
    return `<h1>${greeting()}</h1>
    ${pend.length ? `<div class="banner info"><span>📥 有 <b>${pend.length}</b> 筆自動偵測的消費等你確認</span><a class="btn sm pri" href="#inbox">去確認</a></div>` : ''}
    ${miss.length ? `<div class="banner warn"><span>⚠️ 最近 ${miss.length} 天沒有任何紀錄：${miss.slice(0, 4).map(d => d.slice(5).replace('-', '/')).join('、')}${miss.length > 4 ? '…' : ''}</span><button class="btn sm" data-act="missfix">逐日補記</button></div>` : ''}
    ${noToday && hour >= (S.settings.remindHour ?? 21) ? `<div class="banner warn"><span>🌙 今天還沒記帳喔</span><span class="row"><button class="btn sm pri" data-act="add">記一筆</button><button class="btn sm" data-act="nospend" data-d="${today()}">今天沒花錢</button></span></div>` : ''}
    <div class="grid c3">
      <div class="card"><div class="muted small">本月支出</div><div class="big exp">${money(spent)}</div>
        ${B ? `<div class="bar ${spent > B ? 'over' : ''}" style="margin-top:8px"><i style="width:${Math.min(100, spent / B * 100)}%"></i></div><div class="tiny muted" style="margin-top:4px">預算 ${money(B)} · 剩 ${money(B - spent)} · 每日可花 ${money(Math.max(0, (B - spent) / (dim - dd + 1)))}</div>` : `<div class="tiny muted"><a href="#budget">設定每月預算 →</a></div>`}
      </div>
      <div class="card"><div class="muted small">本月收入</div><div class="big inc">${money(income)}</div><div class="tiny muted">結餘 ${money(income - spent)}</div></div>
      <div class="card"><div class="muted small">今日支出</div><div class="big">${money(tSpent)}</div><div class="tiny muted">日均 ${money(spent / dd)}</div></div>
    </div>
    <div class="grid c2">
      <div class="card"><div class="row between"><h2>記帳日曆</h2><span class="row"><button class="btn sm ghost" data-act="cal" data-n="-1">‹</button><span class="small">${calMonth.replace('-', '/')}</span><button class="btn sm ghost" data-act="cal" data-n="1">›</button></span></div>${calendar(calMonth)}
        <div class="tiny muted" style="margin-top:8px">🟩 有記帳　🟧 漏記（點一下補記）　點日期可查看當天</div></div>
      <div class="card"><div class="row between"><h2>最近紀錄</h2><a class="small" href="#list">全部 →</a></div>${recent.length ? recent.map(t => txRow(t, { showDate: true })).join('') : `<div class="empty">還沒有紀錄。<br>按「＋」記第一筆，或到 <a href="#auto">自動記帳設定</a> 讓刷卡自動進來。</div>`}
        ${upcoming.length ? `<h2 style="margin-top:14px">即將扣款</h2>${upcoming.map(r => `<div class="row between small" style="padding:4px 0"><span>${esc(r.name)}</span><span class="muted">${r.next.slice(5).replace('-', '/')} · ${money(r.amount)}</span></div>`).join('')}` : ''}
      </div>
    </div>`;
  },
  list() {
    const q = norm(listQuery);
    let list = confirmed().filter(t => t.date.startsWith(listMonth));
    if (q) list = confirmed().filter(t => norm([t.merchant, t.note, t.items, catOf(t).name, accOf(t.account).name, t.amount].join(' ')).includes(q));
    const e = sum(list.filter(t => t.type === 'expense')), i = sum(list.filter(t => t.type === 'income'));
    return `<div class="row between wrap"><h1>明細</h1>
      <div class="row">${q ? '' : `<button class="btn sm" data-act="lm" data-n="-1">‹</button><b>${listMonth.replace('-', '/')}</b><button class="btn sm" data-act="lm" data-n="1">›</button>`}</div></div>
      <input class="i" id="q" placeholder="🔍 搜尋商家、備註、品項、金額…" value="${esc(listQuery)}" style="margin-bottom:12px">
      <div class="card"><div class="row between small"><span>支出 <b class="exp num">${money(e)}</b></span><span>收入 <b class="inc num">${money(i)}</b></span><span>${list.length} 筆</span></div></div>
      <div class="card">${list.length ? groupByDay(list) : '<div class="empty">這段期間沒有紀錄</div>'}</div>`;
  },
  inbox() {
    const p = pending().sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time));
    return `<h1>收件匣</h1>
    <p class="muted small">自動偵測、匯入、解析進來的消費會先放在這裡，確認後才計入帳本（避免重複或誤判）。分類會自動學習你的修改。</p>
    <div class="card"><h2>快速匯入</h2><div class="chips">
      <button class="chip" data-act="paste">📋 貼上通知 / 簡訊</button>
      <button class="chip" data-act="scan">📷 掃發票 QR</button>
      <button class="chip" data-act="importEinv">🧾 匯入載具發票</button>
      <button class="chip" data-act="importCSV">🏦 匯入銀行/信用卡對帳單</button>
    </div></div>
    <div class="card"><div class="row between"><h2>待確認（${p.length}）</h2>${p.length ? `<span class="row"><button class="btn sm pri" data-act="okall">全部確認</button></span>` : ''}</div>
      ${p.length ? p.map(t => txRow(t, { inbox: true, showDate: true })).join('') : '<div class="empty">🎉 全部處理完了</div>'}</div>`;
  },
  report() {
    const ym = reportMonth; const ex = monthTx(ym), inc = monthTx(ym, 'income');
    const prev = sum(monthTx(shiftMonth(ym, -1)));
    const total = sum(ex);
    const byCat = {}; for (const t of ex) byCat[t.cat] = (byCat[t.cat] || 0) + t.amount;
    const cats = Object.entries(byCat).sort((a, b) => b[1] - a[1]);
    const byM = {}; for (const t of ex) if (t.merchant) byM[t.merchant] = (byM[t.merchant] || 0) + t.amount;
    const tops = Object.entries(byM).sort((a, b) => b[1] - a[1]).slice(0, 8);
    const byAcc = {}; for (const t of ex) byAcc[t.account] = (byAcc[t.account] || 0) + t.amount;
    const diff = total - prev;
    return `<div class="row between wrap"><h1>報表</h1><div class="row"><button class="btn sm" data-act="rm" data-n="-1">‹</button><b>${ym.replace('-', '/')}</b><button class="btn sm" data-act="rm" data-n="1">›</button></div></div>
    <div class="grid c3">
      <div class="card"><div class="muted small">支出</div><div class="big exp">${money(total)}</div><div class="tiny muted">${prev ? `比上月 ${diff >= 0 ? '多' : '少'} ${money(Math.abs(diff))}（${Math.round(Math.abs(diff) / prev * 100)}%）` : '—'}</div></div>
      <div class="card"><div class="muted small">收入</div><div class="big inc">${money(sum(inc))}</div></div>
      <div class="card"><div class="muted small">儲蓄率</div><div class="big">${sum(inc) ? Math.round((sum(inc) - total) / sum(inc) * 100) + '%' : '—'}</div></div>
    </div>
    <div class="card"><h2>每日支出</h2>${dailyBars(ym, ex)}</div>
    <div class="grid c2">
      <div class="card"><h2>分類佔比</h2>${cats.length ? `<div class="row wrap" style="align-items:flex-start;gap:18px">${donut(cats, total)}<div class="legend" style="flex:1;min-width:160px">${cats.map(([c, v], i) => { const k = catOf({ cat: c }); const b = S.budgets.cats[c]; return `<div class="li"><i class="sw" style="background:${PAL[i % PAL.length]}"></i>${k.icon} ${esc(k.name)}<span class="v">${money(v)} <span class="muted">${Math.round(v / total * 100)}%</span>${b ? ` <span class="${v > b ? 'exp' : 'muted'} tiny">/${money(b)}</span>` : ''}</span></div>`; }).join('')}</div></div>` : '<div class="empty">沒有支出</div>'}</div>
      <div class="card"><h2>花最多的商家</h2>${tops.length ? `<table class="t">${tops.map(([m, v]) => `<tr><td>${esc(m)}</td><td class="r num">${money(v)}</td></tr>`).join('')}</table>` : '<div class="empty">—</div>'}
        <h2 style="margin-top:16px">支付方式</h2><table class="t">${Object.entries(byAcc).sort((a, b) => b[1] - a[1]).map(([a, v]) => `<tr><td>${accOf(a).icon} ${esc(accOf(a).name)}</td><td class="r num">${money(v)}</td></tr>`).join('') || '<tr><td class="muted">—</td></tr>'}</table></div>
    </div>`;
  },
  more() {
    const item = (href, ic, t, sub) => `<a href="${href}"><span class="ic">${ic}</span><span><div>${t}</div><div class="sub">${sub}</div></span></a>`;
    return `<h1>更多</h1>
    <div class="card list-menu">
      ${item('#auto', '⚡', '自動記帳設定', 'Apple Pay 刷卡自動記、通知/簡訊解析、分享到 App')}
      ${item('#recurring', '🔁', '週期帳單 / 訂閱', '房租、電信、Netflix 自動入帳，不再漏記')}
      ${item('#accounts', '💳', '帳戶與對帳', '現金、信用卡、電子支付餘額，一鍵對帳找漏記')}
      ${item('#budget', '🎯', '預算', '每月總預算與分類預算')}
      ${item('#cats', '🏷️', '分類與自動分類規則', '關鍵字自動分類、學習紀錄')}
      ${item('#data', '💾', '備份、匯入與匯出', 'JSON 備份、CSV 匯出、清除資料')}
      ${item('#settings', '🔔', '提醒設定', '每日提醒時間、加入行事曆提醒')}
      ${item('#about', 'ℹ️', '關於與安裝', '安裝到手機主畫面、隱私說明')}
    </div>`;
  },
  auto() {
    const base = location.href.split('#')[0].split('?')[0];
    const tpl = `${base}?a=add&amount=[金額]&merchant=[商家]&card=[卡片或通行證]`;
    return `<a href="#more" class="small">‹ 更多</a><h1>⚡ 自動記帳設定</h1>
    <div class="banner info"><span>網頁 App（PWA）因瀏覽器安全限制，<b>無法直接讀取手機通知或簡訊</b>。以下方法可在 PWA 階段做到「刷完就進帳」，之後上架版會再加入 Android 通知自動讀取。</span></div>
    <div class="card"><h2>🍎 方法一：iPhone Apple Pay 刷卡自動記帳（推薦）</h2>
      <p class="small muted">iOS 17 以上的「捷徑」App 有「交易」自動化：每次用 Apple Pay / 錢包卡片付款就會觸發，並提供金額、商家、卡片名稱。</p>
      <ol class="steps small">
        <li>打開「捷徑」App → 下方「自動化」→ 右上「＋」→ 選「<b>交易</b>」。</li>
        <li>選擇要偵測的卡片（可全選），類別全勾，選「<b>立即執行</b>」→ 下一步 →「新增空白自動化」。</li>
        <li>加入動作「<b>文字</b>」，內容輸入：<code>ZBL|</code>＋變數「金額」＋<code>|</code>＋變數「商家」＋<code>|</code>＋變數「卡片或通行證」。</li>
        <li>加入動作「<b>拷貝到剪貼板</b>」。（可再加「顯示通知」：已記錄消費）</li>
        <li>打開帳不漏 → 收件匣 → 按「📋 貼上通知 / 簡訊」，就會帶入（可一次貼多筆）。</li>
      </ol>
      <details class="small"><summary><b>進階：直接開網址自動新增（用 Safari 開啟本 App 時適用）</b></summary>
        <p>把第 3、4 步改成「<b>打開 URL</b>」，網址填：</p><pre class="code">${esc(tpl)}</pre>
        <p class="muted">中括號處換成捷徑的變數。注意：iPhone 上「加入主畫面」的 App 與 Safari 的資料是分開的，若你主要用主畫面 App，請用剪貼板方式；若主要用 Safari 開本站，用此方式可完全免操作。Android 與電腦已安裝的 PWA 可直接用此網址。</p>
        <button class="btn sm" data-act="copy" data-text="${esc(tpl)}">複製網址範本</button></details>
    </div>
    <div class="card"><h2>🤖 方法二：Android 分享 / 自動化</h2>
      <ol class="steps small">
        <li>用 Chrome 開本站 → 選單「安裝應用程式」。安裝後帳不漏會出現在系統「分享」選單。</li>
        <li>收到銀行刷卡簡訊、LINE Pay / 街口推播或 email 時，長按文字 →「分享」→ 帳不漏，自動解析金額、商家、支付方式。</li>
        <li>想全自動：可用 MacroDroid / Tasker 偵測通知，觸發「開啟網址」：<code>${esc(base)}?a=add&amp;text=[通知內容]</code></li>
      </ol></div>
    <div class="card"><h2>🧾 方法三：電子發票（載具）自動對帳</h2>
      <p class="small">手機條碼載具、信用卡載具、LINE Pay / 街口等支付載具的消費都會進到財政部平台。到 <a href="https://www.einvoice.nat.gov.tw/" target="_blank" rel="noopener">電子發票整合服務平台</a> → 登入 → 載具消費明細 → 匯出 CSV，再回到收件匣按「🧾 匯入載具發票」。</p>
      <p class="small muted">系統會自動比對：同金額、同日期的刷卡紀錄會「合併」成一筆並附上品項，不會重複計算；沒對到的就是你漏記的消費。實體紙本發票可用「📷 掃發票 QR」。</p></div>
    <div class="card"><h2>🏦 方法四：信用卡 / 銀行對帳單</h2>
      <p class="small">網銀通常可下載 CSV / Excel（另存 CSV）。匯入後同樣自動去重，帳單上有、帳本沒有的會進收件匣等你確認。支援 UTF-8 與 Big5 編碼。</p></div>
    <div class="card"><h2>🧪 試試解析</h2><textarea class="i" id="tryText" placeholder="貼上一則刷卡簡訊或付款通知，例如：&#10;【國泰世華】您的信用卡末四碼1234於12/09 12:30在全家便利商店消費NT$85"></textarea>
      <div class="row" style="margin-top:8px"><button class="btn pri" data-act="tryparse">解析並加入收件匣</button></div></div>`;
  },
  recurring() {
    return `<a href="#more" class="small">‹ 更多</a><h1>🔁 週期帳單 / 訂閱</h1>
    <p class="muted small">到期日當天自動記入帳本，首頁也會提前 7 天提示即將扣款。</p>
    <div class="card">${S.recurring.length ? S.recurring.map(r => `<div class="tx" data-act="editRec" data-id="${r.id}"><div class="ico">${catOf(r).icon}</div><div class="mid"><div class="t1">${esc(r.name)}</div><div class="t2">${{ monthly: '每月', weekly: '每週', yearly: '每年' }[r.freq]} · 下次 ${r.next} · ${esc(accOf(r.account).name)}</div></div><div class="amt">${money(r.amount)}</div></div>`).join('') : '<div class="empty">尚未設定</div>'}
    <button class="btn pri" data-act="editRec" style="margin-top:10px">＋ 新增週期帳單</button></div>
    <div class="card"><h2>常見訂閱一鍵加入</h2><div class="chips">${[['Netflix', 390], ['Spotify', 149], ['YouTube Premium', 199], ['iCloud+', 90], ['Disney+', 270], ['ChatGPT Plus', 650], ['電信月租', 599], ['房租', 15000]].map(([n, a]) => `<button class="chip" data-act="quickRec" data-n="${n}" data-a="${a}">${n}</button>`).join('')}</div></div>`;
  },
  accounts() {
    return `<a href="#more" class="small">‹ 更多</a><h1>💳 帳戶與對帳</h1>
    <p class="muted small">定期輸入帳戶的「實際餘額」，App 會算出與帳本的差額。差額 ≠ 0 代表有漏記或記錯，可一鍵補一筆差額。關鍵字用來自動判斷支付方式（例如在信用卡加上卡片末四碼）。</p>
    <div class="card">${S.accounts.map(a => { const b = accountBalance(a.id); return `<div class="tx" data-act="editAcc" data-id="${a.id}"><div class="ico">${a.icon}</div><div class="mid"><div class="t1">${esc(a.name)}</div><div class="t2">${esc(a.kw || '無關鍵字')}</div></div><div class="amt num">${money(b)}</div><button class="btn sm" data-act="reconcile" data-id="${a.id}">對帳</button></div>`; }).join('')}
    <button class="btn pri" data-act="editAcc" style="margin-top:10px">＋ 新增帳戶（例：國泰 CUBE 卡）</button></div>`;
  },
  budget() {
    return `<a href="#more" class="small">‹ 更多</a><h1>🎯 預算</h1>
    <div class="card"><label class="f"><span>每月總預算（0 = 不設定）</span><input class="i" type="number" inputmode="numeric" id="bTotal" value="${S.budgets.total || ''}"></label>
    <h2>分類預算</h2>${S.cats.expense.map(c => `<label class="row between" style="margin-bottom:6px"><span>${c.icon} ${esc(c.name)}</span><input class="i" style="max-width:140px" type="number" inputmode="numeric" data-bcat="${c.id}" value="${S.budgets.cats[c.id] || ''}"></label>`).join('')}
    <button class="btn pri" data-act="saveBudget">儲存</button></div>`;
  },
  cats() {
    const sec = type => `<div class="card"><h2>${type === 'income' ? '收入' : '支出'}分類</h2>${catList(type).map(c => `<div class="row" style="margin-bottom:6px"><input class="i" style="width:56px;text-align:center" data-cicon="${c.id}" value="${esc(c.icon)}"><input class="i" style="width:110px" data-cname="${c.id}" value="${esc(c.name)}"><input class="i" data-ckw="${c.id}" value="${esc(c.kw)}" placeholder="關鍵字，以逗號分隔"></div>`).join('')}
      <button class="btn sm" data-act="addCat" data-type="${type}">＋ 新增分類</button></div>`;
    return `<a href="#more" class="small">‹ 更多</a><h1>🏷️ 分類與規則</h1>${sec('expense')}${sec('income')}
    <div class="card"><h2>已學習的商家規則（${S.rules.length}）</h2><p class="muted small">你確認或修改分類時會自動學習，下次同商家直接套用。</p>
    ${S.rules.slice(0, 100).map((r, i) => `<div class="row between small" style="padding:4px 0;border-bottom:1px solid var(--line)"><span>${esc(r.kw)} → ${catOf(r).icon} ${esc(catOf(r).name)}</span><button class="btn sm ghost" data-act="delRule" data-i="${i}">刪除</button></div>`).join('') || '<div class="muted small">尚無</div>'}</div>
    <button class="btn pri" data-act="saveCats">儲存分類</button>`;
  },
  data() {
    return `<a href="#more" class="small">‹ 更多</a><h1>💾 備份與資料</h1>
    <div class="banner info"><span>🔒 所有資料只存在這台裝置的瀏覽器裡，不會上傳任何伺服器。請定期備份，換手機時用「還原」。</span></div>
    <div class="card"><div class="chips">
      <button class="chip" data-act="backup">⬇️ 下載完整備份（JSON）</button>
      <button class="chip" data-act="restore">⬆️ 從備份還原</button>
      <button class="chip" data-act="exportCSV">📄 匯出 CSV（Excel 可開）</button>
      <button class="chip" data-act="demo">🧪 載入示範資料</button>
    </div></div>
    <div class="card"><h2>危險區</h2><button class="btn danger" data-act="reset">清除所有資料</button></div>`;
  },
  settings() {
    return `<a href="#more" class="small">‹ 更多</a><h1>🔔 提醒設定</h1>
    <div class="card"><label class="f"><span>每日提醒時間（首頁會在此時間後提醒當天未記帳）</span><select class="i" id="rh">${Array.from({ length: 24 }, (_, h) => `<option value="${h}" ${h == S.settings.remindHour ? 'selected' : ''}>${pad(h)}:00</option>`).join('')}</select></label>
    <label class="row small" style="margin-bottom:12px"><input type="checkbox" id="ac" ${S.settings.autoConfirm ? 'checked' : ''}> 自動偵測的消費直接入帳（不經收件匣；可能重複的仍會留在收件匣）</label>
    <button class="btn pri" data-act="saveSettings">儲存</button></div>
    <div class="card"><h2>📅 每日推播提醒</h2><p class="small muted">PWA 在 iPhone 無法自行排程通知，最可靠的做法是加入手機行事曆的每日提醒（iPhone、Android、Google 日曆都支援）。點下方按鈕下載後開啟即可加入。</p>
    <button class="btn" data-act="ics">加入每日記帳提醒到行事曆</button>
    <p class="small muted" style="margin-top:10px">iPhone 也可用「捷徑」→ 自動化 →「特定時間」→ 動作「打開 URL」本站網址，每天自動彈出 App。</p></div>`;
  },
  about() {
    return `<a href="#more" class="small">‹ 更多</a><h1>ℹ️ 關於 ${APP_NAME}</h1>
    <div class="card small"><h2>安裝到主畫面</h2>
      <p><b>iPhone</b>：用 Safari 開啟 → 分享按鈕 →「加入主畫面」。<br><b>Android</b>：Chrome 選單 →「安裝應用程式」。<br><b>電腦</b>：Chrome / Edge 網址列右側的安裝圖示。</p>
      <p>安裝後可離線使用：只要在<b>手機行動網路</b>（4G/5G）或家裡網路下開過一次，之後在醫院、公司等會封鎖網站的 Wi-Fi 下也能照常開啟與記帳（資料本來就只存在手機裡）。</p></div>
    <div class="card small"><h2>防漏記機制一覽</h2><ul>
      <li>Apple Pay 交易自動化、通知/簡訊/Email 解析、Android 分享</li>
      <li>電子發票載具 CSV 匯入、紙本發票 QR 掃描，並自動與刷卡紀錄去重合併</li>
      <li>銀行 / 信用卡對帳單匯入，自動找出沒記到的消費</li>
      <li>收件匣確認機制與「可能重複」標示</li>
      <li>漏記日曆：沒記帳的日子會標橘色，可標記「今天沒花錢」</li>
      <li>每日提醒（行事曆）、帳戶餘額對帳找差額、週期帳單自動入帳</li>
      <li>常用消費一鍵記、分類自動學習</li>
    </ul></div>
    <div class="card small muted">版本 1.0.1 · 資料只存在你的裝置 · QR 解碼使用 jsQR（Apache-2.0）</div>`;
  },
};
function greeting() { const h = new Date().getHours(); return (h < 5 ? '夜深了' : h < 11 ? '早安' : h < 14 ? '午安' : h < 18 ? '下午好' : '晚安') + ' 👋'; }
function calendar(ym) {
  const [y, m] = ym.split('-').map(Number); const first = new Date(y, m - 1, 1).getDay(); const dim = new Date(y, m, 0).getDate();
  const byDay = {}; for (const t of confirmed()) if (t.date.startsWith(ym) && t.type === 'expense') byDay[t.date] = (byDay[t.date] || 0) + t.amount;
  const has = new Set(S.txns.map(t => t.date)), ns = new Set(S.noSpend), miss = new Set(missingDays(60)), t0 = today();
  let h = WEEK.map(w => `<div class="h">${w}</div>`).join('') + '<div></div>'.repeat(first);
  for (let d = 1; d <= dim; d++) {
    const ds = `${ym}-${pad(d)}`; const cls = ds > t0 ? 'fut' : ns.has(ds) ? 'nospend' : has.has(ds) ? 'has' : miss.has(ds) ? 'miss' : '';
    h += `<div class="d ${cls} ${ds === t0 ? 'today' : ''}" data-act="day" data-d="${ds}">${d}<small>${byDay[ds] ? Math.round(byDay[ds]).toLocaleString() : ns.has(ds) ? '0' : ''}</small></div>`;
  }
  return `<div class="cal">${h}</div>`;
}
const PAL = ['#0f9d76', '#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6', '#14b8a6', '#ec4899', '#84cc16', '#64748b', '#f97316'];
function donut(cats, total) {
  const R = 60, r = 38, C = 2 * Math.PI; let a0 = -Math.PI / 2; let paths = '';
  cats.forEach(([, v], i) => {
    const a1 = a0 + v / total * C; const large = a1 - a0 > Math.PI ? 1 : 0;
    const p = (rad, ang) => `${70 + rad * Math.cos(ang)} ${70 + rad * Math.sin(ang)}`;
    if (cats.length === 1) paths += `<circle cx="70" cy="70" r="${(R + r) / 2}" fill="none" stroke="${PAL[0]}" stroke-width="${R - r}"/>`;
    else paths += `<path d="M${p(R, a0)} A${R} ${R} 0 ${large} 1 ${p(R, a1)} L${p(r, a1)} A${r} ${r} 0 ${large} 0 ${p(r, a0)}Z" fill="${PAL[i % PAL.length]}" stroke="var(--card)" stroke-width="2"/>`;
    a0 = a1;
  });
  return `<svg width="140" height="140" viewBox="0 0 140 140" role="img" aria-label="分類佔比">${paths}<text x="70" y="74" text-anchor="middle" style="font-size:13px;font-weight:700;fill:var(--text)">${money(total)}</text></svg>`;
}
function dailyBars(ym, ex) {
  const [y, m] = ym.split('-').map(Number); const dim = new Date(y, m, 0).getDate();
  const v = Array(dim).fill(0); for (const t of ex) v[+t.date.slice(8) - 1] += t.amount;
  const max = Math.max(...v, 1), W = 600, H = 140, bw = W / dim;
  const avg = sum(ex) / dim;
  let bars = v.map((x, i) => `<rect x="${i * bw + 1}" y="${H - 18 - (x / max) * (H - 30)}" width="${bw - 2}" height="${(x / max) * (H - 30)}" rx="2" fill="var(--pri)"><title>${m}/${i + 1} ${money(x)}</title></rect>${(i + 1) % 5 === 0 || i === 0 ? `<text x="${i * bw + bw / 2}" y="${H - 4}" text-anchor="middle">${i + 1}</text>` : ''}`).join('');
  const ay = H - 18 - (avg / max) * (H - 30);
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="每日支出">${bars}<line x1="0" x2="${W}" y1="${ay}" y2="${ay}" stroke="var(--muted)" stroke-dasharray="4 4" stroke-width="1"/><text x="${W - 4}" y="${ay - 4}" text-anchor="end">日均 ${money(avg)}</text></svg>`;
}

/* ---------------- add / edit sheet ---------------- */
let draft = null;
function frequent() {
  const m = {};
  for (const t of confirmed().slice(-300)) if (t.merchant && t.type === 'expense') { const k = t.merchant + '|' + t.cat + '|' + t.account; (m[k] ||= { n: 0, t }).n++; m[k].t = t; }
  return Object.values(m).sort((a, b) => b.n - a.n).slice(0, 8).map(x => x.t);
}
function openAdd(pre = {}) {
  const now = new Date();
  draft = Object.assign({ type: 'expense', amount: '', cat: 'food', account: 'cash', toAccount: 'bank', date: today(), time: hm(now), merchant: '', note: '' }, pre);
  renderAdd();
}
function renderAdd() {
  const d = draft; const isEdit = !!d.id; const fq = isEdit ? [] : frequent();
  openSheet(`<div class="top"><h2>${isEdit ? (d.status === 'pending' ? '確認消費' : '編輯') : '記一筆'}</h2><button class="x" data-act="close">✕</button></div>
  <div class="seg">${[['expense', '支出'], ['income', '收入'], ['transfer', '轉帳']].map(([k, n]) => `<button class="${d.type === k ? 'on' : ''}" data-act="dtype" data-v="${k}">${n}</button>`).join('')}</div>
  ${fq.length ? `<div class="chips" style="margin-bottom:10px;flex-wrap:nowrap;overflow-x:auto;padding-bottom:4px">${fq.map((t, i) => `<button class="chip" data-act="fq" data-i="${i}">${catOf(t).icon} ${esc(t.merchant)} ${money(t.amount)}</button>`).join('')}</div>` : ''}
  <input class="amountbox ${d.type === 'income' ? 'inc' : d.type === 'expense' ? 'exp' : ''}" id="amt" inputmode="decimal" placeholder="0" value="${esc(d.amount)}" autocomplete="off" aria-label="金額（可輸入算式如 120+35）">
  ${d.type !== 'transfer' ? `<div class="catgrid">${catList(d.type).map(c => `<button class="${d.cat === c.id ? 'on' : ''}" data-act="dcat" data-v="${c.id}"><span>${c.icon}</span>${esc(c.name)}</button>`).join('')}</div>` : ''}
  <div class="grid c2" style="gap:0 12px">
    <label class="f"><span>${d.type === 'transfer' ? '從' : d.type === 'income' ? '存入' : '支付方式'}</span><select class="i" id="acc">${S.accounts.map(a => `<option value="${a.id}" ${a.id === d.account ? 'selected' : ''}>${a.icon} ${esc(a.name)}</option>`).join('')}</select></label>
    ${d.type === 'transfer' ? `<label class="f"><span>到</span><select class="i" id="toacc">${S.accounts.map(a => `<option value="${a.id}" ${a.id === d.toAccount ? 'selected' : ''}>${a.icon} ${esc(a.name)}</option>`).join('')}</select></label>` : `<label class="f"><span>商家 / 項目</span><input class="i" id="mch" value="${esc(d.merchant)}" placeholder="例：全家、午餐" list="mlist"></label>`}
    <label class="f"><span>日期</span><input class="i" type="date" id="dt" value="${d.date}"></label>
    <label class="f"><span>時間</span><input class="i" type="time" id="tm" value="${d.time || ''}"></label>
  </div>
  <label class="f"><span>備註</span><input class="i" id="nt" value="${esc(d.note)}" placeholder="選填"></label>
  ${d.items ? `<div class="small muted" style="margin-bottom:10px">🧾 ${esc(d.invoiceNo)}：${esc(d.items)}</div>` : ''}
  ${d.dupOf ? `<div class="banner warn small"><span>這筆可能與 ${esc(S.txns.find(t => t.id === d.dupOf)?.merchant || '')} ${money(d.amount)} 重複</span></div>` : ''}
  <datalist id="mlist">${[...new Set(S.txns.map(t => t.merchant).filter(Boolean))].slice(-200).map(m => `<option value="${esc(m)}">`).join('')}</datalist>
  <div class="row" style="justify-content:flex-end">
    ${isEdit ? `<button class="btn danger" data-act="delDraft" style="margin-right:auto">刪除</button>` : `<button class="btn" data-act="saveDraft" data-again="1">存並再記</button>`}
    <button class="btn pri" data-act="saveDraft">${d.status === 'pending' ? '確認入帳' : '儲存'}</button>
  </div>`);
  const a = $('#amt'); if (!isEdit && matchMedia('(pointer:fine)').matches) a.focus();
  $('#mch')?.addEventListener('change', e => {
    const c = classify(e.target.value, draft.type); if (c.cat === 'other' || c.cat === 'oincome') return;
    draft.cat = c.cat; document.querySelectorAll('[data-act="dcat"]').forEach(b => b.classList.toggle('on', b.dataset.v === c.cat));
    if (c.account && $('#acc')) $('#acc').value = c.account;
  });
}
function syncDraft() {
  if (!draft || !$('#amt')) return;
  draft.amount = $('#amt').value; draft.account = $('#acc').value; draft.date = $('#dt').value; draft.time = $('#tm').value; draft.note = $('#nt').value;
  if ($('#toacc')) draft.toAccount = $('#toacc').value; if ($('#mch')) draft.merchant = $('#mch').value;
}
function calc(expr) {
  const s = String(expr).replace(/[,，\s]/g, '').replace(/×/g, '*').replace(/÷/g, '/');
  if (!/^[\d.+\-*/()]+$/.test(s)) return NaN;
  // tiny safe evaluator (shunting-yard)
  const out = [], op = [], prec = { '+': 1, '-': 1, '*': 2, '/': 2 }; const toks = s.match(/\d+\.?\d*|\.\d+|[+\-*/()]/g) || [];
  const apply = () => { const o = op.pop(), b = out.pop(), a = out.pop(); out.push(o === '+' ? a + b : o === '-' ? a - b : o === '*' ? a * b : a / b); };
  for (const t of toks) {
    if (/\d|\./.test(t[0])) out.push(parseFloat(t));
    else if (t === '(') op.push(t); else if (t === ')') { while (op.length && op.at(-1) !== '(') apply(); op.pop(); }
    else { while (op.length && op.at(-1) !== '(' && prec[op.at(-1)] >= prec[t]) apply(); op.push(t); }
  }
  while (op.length) apply();
  return out.length === 1 ? out[0] : NaN;
}
function saveDraft(again) {
  syncDraft(); const d = draft; const amt = calc(d.amount);
  if (!(amt > 0)) { toast('請輸入金額'); $('#amt').focus(); return; }
  if (d.type === 'transfer' && d.account === d.toAccount) { toast('轉出與轉入帳戶相同'); return; }
  const t = Object.assign({}, d, { amount: Math.round(amt * 100) / 100, status: 'ok' });
  if (t.type === 'transfer') { delete t.cat; t.merchant = ''; }
  delete t.dupOf;
  if (t.id) { const i = S.txns.findIndex(x => x.id === t.id); S.txns[i] = t; } else { t.id = uid(); t.created = Date.now(); t.source = t.source || 'manual'; S.txns.push(t); }
  learn(t); save();
  toast(`已記錄 ${money(t.amount)}`);
  if (again) { openAdd({ type: t.type, account: t.account, date: t.date }); render(); } else { closeSheet(); render(); }
}

/* ---------------- other sheets ---------------- */
function pasteSheet(prefill = '') {
  openSheet(`<div class="top"><h2>📋 貼上通知 / 簡訊</h2><button class="x" data-act="close">✕</button></div>
  <p class="small muted">支援銀行刷卡簡訊、LINE Pay / 街口 / 悠遊付 / 全支付推播、Email、iPhone 捷徑（ZBL|…）格式，可一次貼多筆。</p>
  <textarea class="i" id="pasteText" placeholder="貼上內容…">${esc(prefill)}</textarea>
  <div class="row" style="margin-top:10px;justify-content:flex-end"><button class="btn" data-act="clip">從剪貼簿讀取</button><button class="btn pri" data-act="doPaste">解析</button></div>`);
}
let scanStream = null, scanRAF = 0;
function stopScan() { cancelAnimationFrame(scanRAF); scanStream?.getTracks().forEach(t => t.stop()); scanStream = null; }
async function scanSheet() {
  openSheet(`<div class="top"><h2>📷 掃描電子發票</h2><button class="x" data-act="close">✕</button></div>
  <p class="small muted">對準發票<b>左邊</b>的 QR Code。已掃過的發票不會重複。</p><video id="qrv" playsinline muted></video>
  <div class="row" style="margin-top:10px;justify-content:space-between"><span class="small" id="qrMsg">啟動相機中…</span><button class="btn sm" data-act="qrImg">從照片辨識</button></div>`);
  try {
    scanStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
    const v = $('#qrv'); v.srcObject = scanStream; await v.play();
    const cv = document.createElement('canvas'); const ctx = cv.getContext('2d', { willReadFrequently: true });
    let found = 0;
    const tick = () => {
      if (!scanStream) return;
      if (v.videoWidth) {
        cv.width = v.videoWidth; cv.height = v.videoHeight; ctx.drawImage(v, 0, 0);
        const code = window.jsQR?.(ctx.getImageData(0, 0, cv.width, cv.height).data, cv.width, cv.height, { inversionAttempts: 'dontInvert' });
        if (code?.data) {
          const inv = parseInvoiceQR(code.data);
          if (inv) { const r = ingest(inv); save(); found++; navigator.vibrate?.(60); $('#qrMsg').textContent = r === 'skip' ? `${inv.invoiceNo} 已存在` : `✅ ${inv.invoiceNo} ${money(inv.amount)}（${r === 'merged' ? '已合併到既有消費' : '已加入收件匣'}）可繼續掃下一張`; }
        }
      }
      scanRAF = requestAnimationFrame(() => setTimeout(tick, 250));
    };
    tick();
  } catch (e) { $('#qrMsg').textContent = '無法使用相機，請改用「從照片辨識」。'; }
}
async function qrFromImage(file) {
  const img = await createImageBitmap(file); const cv = document.createElement('canvas'); const sc = Math.min(1, 1600 / Math.max(img.width, img.height));
  cv.width = img.width * sc; cv.height = img.height * sc; const ctx = cv.getContext('2d'); ctx.drawImage(img, 0, 0, cv.width, cv.height);
  const code = window.jsQR?.(ctx.getImageData(0, 0, cv.width, cv.height).data, cv.width, cv.height);
  const inv = code && parseInvoiceQR(code.data);
  if (!inv) return toast('找不到發票左側 QR Code，請拍清楚一點');
  closeSheet(); ingestMany([inv], '發票');
}
function recSheet(r) {
  r = r || { id: '', name: '', type: 'expense', amount: '', cat: 'sub', account: 'card', freq: 'monthly', next: today() };
  openSheet(`<div class="top"><h2>週期帳單</h2><button class="x" data-act="close">✕</button></div>
  <label class="f"><span>名稱</span><input class="i" id="rn" value="${esc(r.name)}" placeholder="例：Netflix、房租"></label>
  <div class="grid c2" style="gap:0 12px">
  <label class="f"><span>金額</span><input class="i" id="ra" type="number" inputmode="decimal" value="${r.amount}"></label>
  <label class="f"><span>頻率</span><select class="i" id="rf">${[['monthly', '每月'], ['weekly', '每週'], ['yearly', '每年']].map(([k, n]) => `<option value="${k}" ${r.freq === k ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
  <label class="f"><span>類型</span><select class="i" id="rt"><option value="expense">支出</option><option value="income" ${r.type === 'income' ? 'selected' : ''}>收入（如薪水）</option></select></label>
  <label class="f"><span>分類</span><select class="i" id="rc">${S.cats.expense.concat(S.cats.income).map(c => `<option value="${c.id}" ${r.cat === c.id ? 'selected' : ''}>${c.icon} ${esc(c.name)}</option>`).join('')}</select></label>
  <label class="f"><span>帳戶</span><select class="i" id="rac">${S.accounts.map(a => `<option value="${a.id}" ${r.account === a.id ? 'selected' : ''}>${a.icon} ${esc(a.name)}</option>`).join('')}</select></label>
  <label class="f"><span>下次扣款日</span><input class="i" type="date" id="rd" value="${r.next}"></label></div>
  <div class="row" style="justify-content:flex-end">${r.id ? `<button class="btn danger" data-act="delRec" data-id="${r.id}" style="margin-right:auto">刪除</button>` : ''}<button class="btn pri" data-act="saveRec" data-id="${r.id}">儲存</button></div>`);
}
function accSheet(a) {
  a = a || { id: '', name: '', icon: '💳', type: 'card', kw: '', initial: 0 };
  openSheet(`<div class="top"><h2>帳戶</h2><button class="x" data-act="close">✕</button></div>
  <div class="row"><label class="f" style="width:70px"><span>圖示</span><input class="i" id="ai" value="${esc(a.icon)}" style="text-align:center"></label><label class="f" style="flex:1"><span>名稱</span><input class="i" id="an" value="${esc(a.name)}"></label></div>
  <label class="f"><span>類型</span><select class="i" id="at">${[['cash', '現金'], ['card', '信用卡'], ['bank', '銀行'], ['epay', '電子支付']].map(([k, n]) => `<option value="${k}" ${a.type === k ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
  <label class="f"><span>偵測關鍵字（逗號分隔，可填卡片末四碼、卡名、Apple 錢包中的卡片名稱）</span><input class="i" id="ak" value="${esc(a.kw)}" placeholder="例：CUBE,1234"></label>
  <label class="f"><span>期初餘額（信用卡可填 0）</span><input class="i" id="ain" type="number" value="${a.initial || 0}"></label>
  <div class="row" style="justify-content:flex-end">${a.id && !['cash'].includes(a.id) ? `<button class="btn danger" data-act="delAcc" data-id="${a.id}" style="margin-right:auto">刪除</button>` : ''}<button class="btn pri" data-act="saveAcc" data-id="${a.id}">儲存</button></div>`);
}
function reconcileSheet(id) {
  const a = accOf(id); const b = accountBalance(id);
  openSheet(`<div class="top"><h2>對帳：${a.icon} ${esc(a.name)}</h2><button class="x" data-act="close">✕</button></div>
  <p class="small">帳本餘額：<b class="num">${money(b)}</b></p>
  <label class="f"><span>實際餘額（看錢包 / App / 網銀）</span><input class="i" id="real" type="number" inputmode="decimal"></label>
  <p class="small muted">差額會補一筆「對帳調整」，你也可以先到明細找出漏記的那筆。</p>
  <div class="row" style="justify-content:flex-end"><button class="btn pri" data-act="doReconcile" data-id="${id}">計算差額</button></div>`);
}
function daySheet(d) {
  const list = S.txns.filter(t => t.date === d);
  openSheet(`<div class="top"><h2>${d.replace(/-/g, '/')}（${WEEK[parseD(d).getDay()]}）</h2><button class="x" data-act="close">✕</button></div>
  ${list.length ? list.map(t => txRow(t)).join('') : '<div class="empty">這天沒有紀錄</div>'}
  <div class="row" style="justify-content:flex-end;margin-top:10px">${!list.length ? `<button class="btn" data-act="nospend" data-d="${d}">${S.noSpend.includes(d) ? '取消「沒花錢」' : '這天沒花錢'}</button>` : ''}<button class="btn pri" data-act="addOn" data-d="${d}">補記這天</button></div>`);
}

/* ---------------- events ---------------- */
let fileMode = '';
function pickFile(mode, accept) { fileMode = mode; const f = $('#filePick'); f.accept = accept; f.value = ''; f.click(); }
$('#filePick').addEventListener('change', async e => {
  const file = e.target.files[0]; if (!file) return;
  try {
    if (fileMode === 'qrimg') return qrFromImage(file);
    const text = await readFileText(file);
    if (fileMode === 'einv') { const l = parseEinvoiceCSV(text); if (!l.length) return toast('看不出是載具發票 CSV，可改用「對帳單」匯入'); ingestMany(l, '發票匯入'); }
    else if (fileMode === 'csv') { let l = parseStatementCSV(text); if (!l.length) l = parseEinvoiceCSV(text); if (!l.length) l = parseText(text, 'csv').filter(x => x.amount); if (!l.length) return toast('找不到可辨識的交易，請確認有「日期」與「金額」欄位'); ingestMany(l, '對帳單匯入'); }
    else if (fileMode === 'restore') {
      const s = JSON.parse(text); if (!s.v || !Array.isArray(s.txns)) throw 0;
      if (!confirm(`還原備份將取代目前資料（備份內有 ${s.txns.length} 筆），確定？`)) return;
      S = Object.assign(freshState(), s); save(); toast('還原完成'); render();
    }
  } catch (err) { console.error(err); toast('檔案讀取失敗'); }
});
document.addEventListener('input', e => {
  if (e.target.id === 'q') { listQuery = e.target.value; const pos = e.target.selectionStart; render(); const q = $('#q'); q.focus(); q.setSelectionRange(pos, pos); }
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && !$('#sheet').hidden) closeSheet();
  if (e.key === 'Enter' && e.target.id === 'amt') saveDraft();
  if (e.key === 'n' && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) && $('#sheet').hidden && !e.metaKey && !e.ctrlKey) { e.preventDefault(); openAdd(); }
});
$('#sheet').addEventListener('click', e => { if (e.target.id === 'sheet') closeSheet(); });
document.addEventListener('click', async e => {
  const el = e.target.closest('[data-act]'); if (!el) return;
  const act = el.dataset.act, id = el.dataset.id;
  const H = {
    add: () => openAdd(), close: closeSheet,
    edit: () => { if (e.target.closest('button')) return; const t = S.txns.find(x => x.id === id); if (t) { draft = { ...t }; renderAdd(); } },
    ok: () => { const t = S.txns.find(x => x.id === id); t.status = 'ok'; delete t.dupOf; learn(t); save(); render(); },
    del: () => { S.txns = S.txns.filter(x => x.id !== id); save(); render(); toast('已刪除'); },
    okall: () => { pending().filter(t => !t.dupOf).forEach(t => { t.status = 'ok'; learn(t); }); save(); render(); toast(pending().length ? `已確認，剩 ${pending().length} 筆可能重複的請逐筆確認` : '全部已入帳'); },
    dtype: () => { syncDraft(); draft.type = el.dataset.v; draft.cat = catList(draft.type)[0].id; renderAdd(); },
    dcat: () => { syncDraft(); draft.cat = el.dataset.v; renderAdd(); },
    fq: () => { const t = frequent()[+el.dataset.i]; syncDraft(); Object.assign(draft, { merchant: t.merchant, cat: t.cat, account: t.account, amount: String(t.amount) }); renderAdd(); },
    saveDraft: () => saveDraft(!!el.dataset.again),
    delDraft: () => { if (!confirm('刪除這筆？')) return; S.txns = S.txns.filter(x => x.id !== draft.id); save(); closeSheet(); render(); },
    lm: () => { listMonth = shiftMonth(listMonth, +el.dataset.n); render(); },
    rm: () => { reportMonth = shiftMonth(reportMonth, +el.dataset.n); render(); },
    cal: () => { calMonth = shiftMonth(calMonth, +el.dataset.n); render(); },
    day: () => { if (!el.classList.contains('fut')) daySheet(el.dataset.d); },
    addOn: () => openAdd({ date: el.dataset.d, time: '12:00' }),
    nospend: () => { const d = el.dataset.d; S.noSpend = S.noSpend.includes(d) ? S.noSpend.filter(x => x !== d) : [...S.noSpend, d]; save(); closeSheet(); render(); },
    missfix: () => { const m = missingDays(); if (m.length) daySheet(m[0]); },
    paste: () => pasteSheet(),
    clip: async () => { try { $('#pasteText').value = await navigator.clipboard.readText(); } catch { toast('無法讀取剪貼簿，請長按輸入框手動貼上'); } },
    doPaste: () => { const l = parseText($('#pasteText').value).filter(x => x.amount); if (!l.length) return toast('找不到金額，請確認內容'); closeSheet(); ingestMany(l, '解析'); },
    tryparse: () => { const l = parseText($('#tryText').value).filter(x => x.amount); if (!l.length) return toast('找不到金額'); ingestMany(l, '解析'); },
    scan: scanSheet, qrImg: () => { stopScan(); pickFile('qrimg', 'image/*'); },
    importEinv: () => pickFile('einv', '.csv,.txt,text/csv,text/plain'),
    importCSV: () => pickFile('csv', '.csv,.txt,text/csv,text/plain'),
    copy: async () => { try { await navigator.clipboard.writeText(el.dataset.text); toast('已複製'); } catch { toast('複製失敗'); } },
    editRec: () => recSheet(S.recurring.find(r => r.id === id)),
    quickRec: () => recSheet({ id: '', name: el.dataset.n, type: 'expense', amount: +el.dataset.a, cat: el.dataset.n === '房租' ? 'home' : el.dataset.n === '電信月租' ? 'phone' : 'sub', account: el.dataset.n === '房租' ? 'bank' : 'card', freq: 'monthly', next: today() }),
    saveRec: () => {
      const r = { id: id || uid(), name: $('#rn').value.trim(), amount: +$('#ra').value, freq: $('#rf').value, type: $('#rt').value, cat: $('#rc').value, account: $('#rac').value, next: $('#rd').value };
      if (!r.name || !(r.amount > 0) || !r.next) return toast('請填名稱、金額與日期');
      const i = S.recurring.findIndex(x => x.id === r.id); i >= 0 ? S.recurring[i] = r : S.recurring.push(r);
      runRecurring(); save(); closeSheet(); render();
    },
    delRec: () => { S.recurring = S.recurring.filter(r => r.id !== id); save(); closeSheet(); render(); },
    editAcc: () => { if (e.target.closest('[data-act="reconcile"]')) return; accSheet(S.accounts.find(a => a.id === id)); },
    saveAcc: () => {
      const a = { id: id || uid(), name: $('#an').value.trim(), icon: $('#ai').value.trim() || '💳', type: $('#at').value, kw: $('#ak').value.trim(), initial: +$('#ain').value || 0 };
      if (!a.name) return toast('請輸入名稱');
      const i = S.accounts.findIndex(x => x.id === a.id); i >= 0 ? S.accounts[i] = a : S.accounts.push(a); save(); closeSheet(); render();
    },
    delAcc: () => { if (S.txns.some(t => t.account === id || t.toAccount === id)) return toast('此帳戶已有紀錄，無法刪除'); S.accounts = S.accounts.filter(a => a.id !== id); save(); closeSheet(); render(); },
    reconcile: () => reconcileSheet(id),
    doReconcile: () => {
      const real = parseFloat($('#real').value); if (isNaN(real)) return toast('請輸入實際餘額');
      const diff = real - accountBalance(id); S.checks.push({ date: today(), account: id, actual: real });
      if (Math.abs(diff) < 1) { save(); closeSheet(); return toast('✅ 完全吻合，沒有漏記！'); }
      if (confirm(`帳本與實際差 ${money(diff)}。\n${diff < 0 ? '可能有漏記的支出' : '可能有漏記的收入'}。\n要直接補一筆「對帳調整」嗎？（取消可先自行查找）`)) {
        S.txns.push({ id: uid(), type: diff < 0 ? 'expense' : 'income', amount: Math.abs(Math.round(diff * 100) / 100), cat: diff < 0 ? 'other' : 'oincome', account: id, date: today(), time: hm(new Date()), merchant: '對帳調整', note: '餘額差額', source: 'manual', status: 'ok', created: Date.now() });
      }
      save(); closeSheet(); render();
    },
    saveBudget: () => { S.budgets.total = +$('#bTotal').value || 0; document.querySelectorAll('[data-bcat]').forEach(i => { const v = +i.value; if (v > 0) S.budgets.cats[i.dataset.bcat] = v; else delete S.budgets.cats[i.dataset.bcat]; }); save(); toast('預算已儲存'); },
    addCat: () => { const name = prompt('分類名稱'); if (!name) return; const t = el.dataset.type; S.cats[t].splice(S.cats[t].length - 1, 0, { id: uid(), name, icon: '🏷️', kw: '' }); save(); render(); },
    saveCats: () => { for (const c of S.cats.expense.concat(S.cats.income)) { c.icon = $(`[data-cicon="${c.id}"]`).value; c.name = $(`[data-cname="${c.id}"]`).value; c.kw = $(`[data-ckw="${c.id}"]`).value; } save(); toast('已儲存'); },
    delRule: () => { S.rules.splice(+el.dataset.i, 1); save(); render(); },
    backup: () => download(`帳不漏備份-${today()}.json`, JSON.stringify(S), 'application/json'),
    restore: () => pickFile('restore', '.json,application/json'),
    exportCSV: () => {
      const rows = [['日期', '時間', '類型', '金額', '分類', '帳戶', '轉入帳戶', '商家', '備註', '發票號碼', '品項', '來源']];
      for (const t of confirmed().sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))) rows.push([t.date, t.time, { expense: '支出', income: '收入', transfer: '轉帳' }[t.type], t.amount, catOf(t).name, accOf(t.account).name, t.toAccount ? accOf(t.toAccount).name : '', t.merchant, t.note, t.invoiceNo, t.items, t.source]);
      download(`帳不漏-${today()}.csv`, '﻿' + rows.map(r => r.map(x => `"${String(x ?? '').replace(/"/g, '""')}"`).join(',')).join('\r\n'), 'text/csv');
    },
    demo: () => { if (S.txns.length && !confirm('會加入約 40 筆示範資料，確定？')) return; loadDemo(); save(); toast('已載入示範資料'); location.hash = '#home'; render(); },
    reset: () => { if (!confirm('確定清除所有資料？此動作無法復原（建議先備份）')) return; S = freshState(); save(); render(); toast('已清除'); },
    saveSettings: () => { S.settings.remindHour = +$('#rh').value; S.settings.autoConfirm = $('#ac').checked; save(); toast('已儲存'); },
    ics: icsReminder,
  };
  if (H[act]) { e.preventDefault(); await H[act](); }
});
function loadDemo() {
  const sample = [['全家便利商店', 65, 'daily', 'linepay'], ['星巴克', 155, 'drink', 'card'], ['台北捷運', 30, 'traffic', 'easy'], ['麥當勞', 189, 'food', 'jko'], ['全聯福利中心', 642, 'daily', 'pxpay'], ['Uber', 245, 'traffic', 'card'], ['蝦皮購物', 899, 'shop', 'card'], ['午餐便當', 110, 'food', 'cash'], ['50嵐', 60, 'drink', 'cash'], ['威秀影城', 330, 'fun', 'card']];
  for (let i = 0; i < 26; i++) {
    const d = addDays(today(), -i); if (i % 6 === 4) continue;
    for (let k = 0; k < 1 + (i % 3); k++) { const [m, a, c, acc] = sample[(i * 3 + k) % sample.length]; S.txns.push({ id: uid(), type: 'expense', amount: a, cat: c, account: acc, date: d, time: `${pad(9 + k * 4)}:${pad((i * 7) % 60)}`, merchant: m, note: '', source: 'manual', status: 'ok', created: Date.now() }); }
  }
  S.txns.push({ id: uid(), type: 'income', amount: 52000, cat: 'salary', account: 'bank', date: today().slice(0, 8) + '05', time: '09:00', merchant: '公司薪資', note: '', source: 'manual', status: 'ok', created: Date.now() });
  ingest({ amount: 85, merchant: '全家便利商店', card: 'Apple Pay 信用卡', source: 'shortcut' });
  ingest(parseText('【國泰世華】您的信用卡末四碼1234於' + today().slice(5).replace('-', '/') + ' 12:30在路易莎咖啡消費NT$120', 'text')[0]);
  S.recurring.push({ id: uid(), name: 'Netflix', type: 'expense', amount: 390, cat: 'sub', account: 'card', freq: 'monthly', next: addDays(today(), 3) });
  S.budgets.total = S.budgets.total || 20000;
  S.settings.startDate = addDays(today(), -25);
}

/* ---------------- incoming data: URL params & Web Share Target ---------------- */
function handleIncoming() {
  const p = new URLSearchParams(location.search); if (![...p.keys()].length) return;
  const a = p.get('a'); let handled = false;
  if (a === 'add' || p.has('amount') || p.has('text') || p.has('share')) {
    const text = [p.get('title'), p.get('text'), p.get('url')].filter(Boolean).join('\n');
    let items = [];
    if (p.get('amount')) items = [{ amount: parseAmount(p.get('amount')) || num(p.get('amount')), merchant: p.get('merchant') || '', card: p.get('card') || '', raw: [p.get('merchant'), p.get('card')].join(' '), source: p.get('src') === 'applepay' ? 'shortcut' : 'url', date: p.get('date') || '', note: p.get('note') || '' }];
    else if (text) items = parseText(text, p.has('share') ? 'text' : 'url');
    items = items.filter(x => x.amount > 0);
    history.replaceState(null, '', location.pathname + (location.hash || '#home'));
    if (items.length) { setTimeout(() => ingestMany(items, '自動記帳'), 50); handled = true; }
    else if (text) { setTimeout(() => pasteSheet(text), 50); handled = true; }
  }
  if (a === 'quick') { history.replaceState(null, '', location.pathname + '#home'); setTimeout(() => openAdd(), 50); handled = true; }
  if (a === 'inbox') { history.replaceState(null, '', location.pathname + '#inbox'); handled = true; }
  return handled;
}

/* ---------------- router ---------------- */
function render() {
  const r = (location.hash.slice(1) || 'home').split('?')[0];
  const v = views[r] || views.home;
  $('#view').innerHTML = v();
  const top = { auto: 'more', recurring: 'more', accounts: 'more', budget: 'more', cats: 'more', data: 'more', settings: 'more', about: 'more' }[r] || r;
  document.querySelectorAll('#nav a').forEach(a => a.classList.toggle('on', a.dataset.route === top));
  updateBadge();
}
let lastRoute = '';
window.addEventListener('hashchange', () => { const r = location.hash; render(); if (r !== lastRoute) { window.scrollTo(0, 0); lastRoute = r; } });
document.addEventListener('visibilitychange', () => { if (!document.hidden) { runRecurring(); render(); } });

handleIncoming();
runRecurring();
render();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
// expose parsers for testing
window.ZBL = { parseText, parseEinvoiceCSV, parseStatementCSV, parseInvoiceQR, calc, classify };

#!/usr/bin/env node
/**
 * 内容质量修复：数据清洗 + 差异化文案生成（配合 tools/copy_engine.cjs）
 *
 * 1) 清掉规格里的脏数据：抓取截断（"000mAh"）、键值错位（Ports=容量）、伪品牌（"Two"/"iPhone"/"Real"）
 * 2) 清掉 "Feature 1/2/3" 占位键
 * 3) 从商品名重新解析可核实参数（mAh / W / IP / 蓝牙版本 / 尺寸）
 * 4) 用类型感知的文案引擎重写 pros / cons / verdict
 *
 * 用法：node tools/clean_content.cjs [--dry]
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const FILE = path.join(ROOT, 'content/products.json');
const CATS = require(path.join(ROOT, 'content/categories.json'));
const products = require(FILE);
const { buildCopy, distinct } = require(path.join(__dirname, 'copy_engine.cjs'));
const { CONTEXT, FALLBACK } = require(path.join(__dirname, 'copy_context.cjs'));
const DRY = process.argv.includes('--dry');

const catName = (id) => (CATS.find((c) => c.id === id) || {}).name || id;

/* ---------------- 1. 可信品牌白名单 ---------------- */
const BRANDS = [
  'QCY', 'SoundPEATS', 'Baseus', 'Anker', 'INIU', 'UGREEN', 'AUKEY', 'Haylou', 'Edifier',
  'Amazfit', 'Garmin', 'Sony', 'JBL', 'Apple', 'Samsung', 'Xiaomi', 'Redmi', 'realme',
  'Philips', 'Google', 'Fitbit', 'Logitech', 'Razer', 'HyperX', 'Redragon', 'Keychron',
  'Royal Kludge', 'RK', 'Ajazz', 'Adesso', 'Koolertron', 'TECURS', 'ATK', 'Kisnt',
  'Govee', 'TP-Link', 'Tapo', 'Kasa', 'Nilight', '70mai', 'eufy', 'Tronsmart', 'EarFun',
  'Tribit', 'OontZ', 'SanDisk', 'Crucial', 'Belkin', 'Spigen', 'OtterBox', 'ESR', 'TORRAS',
  'Sharge', 'ROMOSS', 'SUPFINE', 'uCOLOR', 'Ailun', "NEW'C", 'SYNCWIRE', 'AINOPE', 'Deosk',
  'ASPERX', 'AsperX', 'SUPERONE', 'myCharge', 'Ferrofluid', 'XLEADER', 'Victrola', 'QFX',
  'Thermalright', 'KDD', 'MAONO', 'V-one', 'LOFTILLA', 'HidrateSpark', 'MongDa', 'PATPET',
  'Jiusion', 'Elitech', 'KODAK', 'DJI', 'Xmenha', 'ciciglow', 'WHOOP', 'CMF', 'Amazon Basics'
];
const BRAND_LOOKUP = new Map(BRANDS.map((b) => [b.toLowerCase(), b]));

function realBrand(name, fallback) {
  /* 只认标题首词。全文扫描会把 "for Apple"/"for iPhone" 认成品牌，
     实测就把一件第三方 MagSafe 充电器错认成 Apple。 */
  const first = String(name || '').trim().split(/\s+/)[0].replace(/[^\w'&-]/g, '');
  const direct = BRAND_LOOKUP.get(first.toLowerCase());
  if (direct) return direct;
  /* 其次：沿用已抓取到的品牌，但必须在白名单内 */
  return BRAND_LOOKUP.get(String(fallback || '').trim().toLowerCase()) || '';
}

/* ---------------- 2. 规格清洗 ---------------- */
const MAX_VALUE_LEN = 42;
const TRUNCATED = /^0\d/;
const TITLE_FRAGMENT = /(power bank|portable charger|charging station|smart watch|fitness tracker|mechanical|keyboard|earbuds|headphones|gamepad|cooling fan|car organizer|laser tape|muscle stimulator|night light|projection)/i;
const MISMATCH = [
  [/^Ports$/i, /mah|charger|portable|foldable/i],
  [/^Range$/i, /^\d+\s*(m|ft|ft\.)$/i],
  [/^Power$/i, /^(?!\d)[^0-9]*(?:light|pad|desk)/i],
  [/^Screen$/i, /wearable|fitness|no app|tracking/i],
  [/^Brand$/i, /^(two|iphone|real|horizontal|small|wired|motorized|tire|built-in|core|posture|ems|pedometer|moissanite|ferrofluid|amazon|handheld|elitech|t95|supfine|victrola)$/i],
  [/^Color$/i, /^rgb$/i]
];

function cleanSpecs(raw) {
  const out = {};
  const dropped = [];
  for (const [k, v0] of Object.entries(raw || {})) {
    const v = String(v0 == null ? '' : v0).trim();
    let bad = '';
    if (/^Feature\s*\d*$/i.test(k)) bad = 'placeholder';
    else if (!v) bad = 'empty';
    else if (TRUNCATED.test(v)) bad = 'truncated';
    else if (v.length > MAX_VALUE_LEN) bad = 'too-long';
    else if (TITLE_FRAGMENT.test(v)) bad = 'title-fragment';
    else if (MISMATCH.some(([k2, v2]) => k2.test(k) && v2.test(v))) bad = 'mismatch';
    if (bad) { dropped.push([k, v, bad]); continue; }
    out[k] = v;
  }
  return { specs: out, dropped };
}

/* ---------------- 3. 从商品名解析可核实参数 ---------------- */
/* 每类只解析对本品类有意义的键，避免把表壳 50mm 当成功放单元 */
const PARSE_RULES = {
  'tws-earbuds': [
    ['Bluetooth', /Bluetooth\s?(\d(?:\.\d)?)/i],
    ['Play time', /(\d{1,3})\s?(?:H\b|hrs?|hours)/i],
    ['Water resistance', /(IP[X]?\d{1,2})/i],
    ['Driver', /(\d{1,2})\s?mm/i]
  ],
  'speakers': [
    ['Power', /(\d{2,3})\s?W\b/i],
    ['Water resistance', /(IP[X]?\d{1,2})/i],
    ['Bluetooth', /Bluetooth\s?(\d(?:\.\d)?)/i]
  ],
  'smart-watches': [
    ['Screen', /(\d{1,2}\.\d{1,2})\s?(?:inch|in\b|”|")/i],
    ['Water resistance', /(IP[X]?\d{1,2})/i]
  ],
  'power-banks': [
    ['Capacity', /(\d{4,5})\s?mAh/i],
    ['Power', /(\d{2,3})\s?W\b/i]
  ],
  'chargers': [
    ['Power', /(\d{2,3})\s?W\b/i],
    ['Ports', /(\d)[- ]?port/i]
  ],
  'keyboards': [
    ['Layout', /(\d{2})%/],
    ['Bluetooth', /Bluetooth\s?(\d(?:\.\d)?)/i]
  ],
  'wearables': [['Water resistance', /(IP[X]?\d{1,2})/i]],
  'gadgets': [
    ['Resolution', /\b(4K|1080P|2K)\b/i],
    ['Screen', /(\d{1,2}\.\d{1,2})\s?(?:inch|”|")/i]
  ],
  'car-accessories': [['Resolution', /\b(4K|2K|1080P)\b/i]],
  'smart-home': [['Power', /(\d{2,3})\s?W\b/i]],
  'gaming': [['Layout', /(\d{2})\s?[- ]?key/i]],
  'phone-cases': []
};

function parseFromName(name, category) {
  const rules = PARSE_RULES[category] || [];
  const out = {};
  for (const [key, re] of rules) {
    const m = String(name || '').match(re);
    if (!m) continue;
    let v = m[1];
    if (key === 'Capacity') v = v + 'mAh';
    else if (key === 'Power') v = v + 'W';
    else if (key === 'Screen') v = v + '"';
    else if (key === 'Play time') v = v + 'h';
    else if (key === 'Driver') v = v + 'mm';
    else if (key === 'Layout') v = v + '%';
    else if (key === 'Water resistance') v = v.toUpperCase();
    else if (key === 'Resolution') v = v.toUpperCase();
    out[key] = v;
  }
  return out;
}

/* ---------------- 4. 版面补足：用「品类常识句」填充 ---------------- */
/* 真实特征不足时，从品类常识句库按序轮取，相邻商品拿到的句子不同，
   同类商品因此不会共用同一套文案。 */
function fill(list, pool, need, seed) {
  const items = list.slice();
  if (!pool || !pool.length) return items;
  for (let k = 0; items.length < need && k < pool.length; k++) {
    const s = pool[(seed + k) % pool.length];
    if (s && !items.includes(s)) items.push(s);
  }
  return items;
}
function contextFor(cat, kind) {
  return CONTEXT[cat + ':' + kind] || CONTEXT[cat] || { pros: FALLBACK.pros, cons: FALLBACK.cons };
}

/* ---------------- 4b. 末轮去重：出现 ≥4 次的句子挂商品冒号前缀 ---------------- */
/* 品类里不可避免有些普适判断（"防尘防水未标注"）。同一句出现 4 次以上时，
   用「商品名: 原句」的形式把它落回具体商品，既通顺又保证全站唯一。 */
const KEEP_CAPS = /^(USB|ANC|ENC|RGB|GPS|NFC|AMOLED|LCD|LED|IPX?\d|Hi-Res|PBT|GaN|PD|QC|4K|1080P|2K|MagSafe|Wi-?Fi|TWS|EQ|MIL|Bluetooth)/i;
const lowerFirst = (s) => (KEEP_CAPS.test(String(s).split(/\s+/)[0]) ? s : s.charAt(0).toLowerCase() + s.slice(1));

function anchorRepeats(key) {
  const freq = new Map();
  for (const p of products) for (const s of p[key]) freq.set(s, (freq.get(s) || 0) + 1);
  for (const p of products) {
    const D = distinct(p, (p.specs || {}).Brand || '');
    p[key] = p[key].map((s) => (freq.get(s) >= 4 && !s.startsWith(D) ? `${D}: ${lowerFirst(s)}` : s));
  }
}

/* ---------------- 5. 执行 ---------------- */
const ctxSeed = {};
const report = { specDropped: 0, specAdded: 0, brandFixed: [], brandCleared: [], kinds: {} };

for (const p of products) {
  /* 抓取来的标题常以「…」结尾或留下悬空的 with/and，直接展示很掉档 */
  p.name = String(p.name || '').replace(/[…]+/g, '').replace(/\s+(with|and|for|the|in|or|of|to)$/i, '').replace(/\s{2,}/g, ' ').trim();

  const { specs: cleaned, dropped } = cleanSpecs(p.specs);
  report.specDropped += dropped.length;

  const brand = realBrand(p.name, p.specs && p.specs.Brand);
  if ((p.specs || {}).Brand && p.specs.Brand !== brand) {
    if (brand) report.brandFixed.push([p.id, p.specs.Brand, brand]);
    else report.brandCleared.push([p.id, p.specs.Brand]);
  }

  const parsed = parseFromName(p.name, p.category);
  for (const [k, v] of Object.entries(parsed)) {
    if (!cleaned[k]) { cleaned[k] = v; report.specAdded++; }
  }
  if (brand) cleaned.Brand = brand;
  else delete cleaned.Brand;

  const ordered = {};
  if (cleaned.Brand) ordered.Brand = cleaned.Brand;
  ordered.Type = cleaned.Type || catName(p.category);
  for (const [k, v] of Object.entries(cleaned)) {
    if (k !== 'Brand' && k !== 'Type') ordered[k] = v;
  }
  p.specs = ordered;

  const copy = buildCopy(p);
  const D = distinct(p, brand);
  report.kinds[p.category + ':' + copy.kind] = (report.kinds[p.category + ':' + copy.kind] || 0) + 1;

  const ctx = contextFor(p.category, copy.kind);
  ctxSeed[p.category] = (ctxSeed[p.category] || 0) + 1;
  const seed = ctxSeed[p.category];
  p.pros = fill(copy.pros, ctx.pros, 3, seed).map((s) => s.replace(/\{D\}/g, D));
  p.cons = fill(copy.cons, ctx.cons, 2, seed).map((s) => s.replace(/\{D\}/g, D));
  p.verdict = copy.verdict;
  p.kind = copy.kind;

  if (!p.tagline) p.tagline = `${D} — one of our ${catName(p.category).toLowerCase()} picks.`;
}

/* ---------------- 6. 自检 ---------------- */
anchorRepeats('pros');
anchorRepeats('cons');

function dup(key) {
  const m = new Map();
  for (const p of products) {
    const L = Array.isArray(p[key]) ? p[key] : [p[key]];
    for (const s of L) if (s) m.set(s, (m.get(s) || 0) + 1);
  }
  return [...m.entries()].filter(([, n]) => n > 1).sort((a, b) => b[1] - a[1]);
}
const proCount = products.map((p) => p.pros.length);
const conCount = products.map((p) => p.cons.length);

console.log('=== 数据清洗 ===');
console.log('丢弃脏规格:', report.specDropped, '｜ 从标题补回:', report.specAdded);
console.log('品牌纠正:', report.brandFixed.length, '｜ 伪品牌清除:', report.brandCleared.length);
console.log('  纠正:', report.brandFixed.slice(0, 6).map((x) => `${x[1]}→${x[2]}`).join(', '));
console.log('  清除:', report.brandCleared.map((x) => x[1]).join(', ') || '无');
console.log('\n=== 类型分布 ===');
Object.entries(report.kinds).sort().forEach(([k, n]) => console.log(' ', k, n));
console.log('\n=== 文案唯一性 ===');
console.log('pros 最少条数:', Math.min(...proCount), '｜ cons 最少条数:', Math.min(...conCount));
console.log('pros 重复:', dup('pros').length, '｜ cons 重复:', dup('cons').length, '｜ verdict 重复:', dup('verdict').length, '｜ tagline 重复:', dup('tagline').length);
if (dup('pros').length) console.log('  例:', JSON.stringify(dup('pros').slice(0, 3)));
if (dup('cons').length) console.log('  例:', JSON.stringify(dup('cons').slice(0, 3)));

if (!DRY) {
  fs.writeFileSync(FILE, JSON.stringify(products, null, 1) + '\n', 'utf8');
  console.log('\n已写入 content/products.json');
} else {
  [0, 12, 30, 45, 70, 95, 110].forEach((i) => {
    const x = products[i];
    console.log(`\n【${x.id}｜${x.kind}】${x.name}`);
    console.log('  specs:', JSON.stringify(x.specs));
    x.pros.forEach((s) => console.log('  + ' + s));
    x.cons.forEach((s) => console.log('  - ' + s));
    console.log('  = ' + x.verdict);
  });
  console.log('\n[dry] 未写入');
}

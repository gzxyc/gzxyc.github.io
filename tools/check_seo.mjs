/* ==========================================================================
   tools/check_seo.mjs — 全站 SEO 体检
   检查项：
     1. 每页唯一 title（长度合理）、唯一 description
     2. canonical 存在且自指
     3. JSON-LD 全部可解析、@type 齐全
     4. 每页恰好一个 h1
     5. 所有站内 href/src 都能落到真实文件（无死链）
     6. 图片必须有 alt
     7. 不得残留 ?p= / ?g= 之类的查询参数内链
     8. sitemap 与页面集合一致
   用法：node tools/check_seo.mjs
   ========================================================================== */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const SITE = JSON.parse(fs.readFileSync('content/site.json', 'utf8'));
const BASE = SITE.url.replace(/\/+$/, '');
const ORIGIN = 'https://example.test';

function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name === 'node_modules' || e.name === '.git' || e.name === '.tmpimg' || e.name === '.workbuddy') continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out);
    else if (e.name === 'index.html' || e.name === '404.html') out.push(p);
  }
  return out;
}

const files = walk(ROOT);
const pages = files.map((f) => {
  const rel = '/' + path.relative(ROOT, f).split(path.sep).join('/');
  return {
    file: f,
    rel,
    url: rel.endsWith('/index.html') ? rel.slice(0, -'index.html'.length) : rel
  };
});

const errors = [];
const warn = [];
const titles = new Map();
const descs = new Map();

const decode = (s) =>
  String(s).replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"').replace(/&#39;/g, "'");

function attr(html, re) {
  const m = html.match(re);
  return m ? decode(m[1]) : null;
}

for (const p of pages) {
  const html = fs.readFileSync(p.file, 'utf8');
  const name = p.rel;

  /* --- title --- */
  const noindex = /<meta name="robots" content="[^"]*noindex/.test(html);

  const title = attr(html, /<title>([\s\S]*?)<\/title>/);
  if (!title) errors.push(`${name}: 缺少 title`);
  else {
    if (title.length > 75) warn.push(`${name}: title 偏长 ${title.length} 字 — ${title}`);
    if (title.length < 15) warn.push(`${name}: title 偏短 — ${title}`);
    if (titles.has(title)) errors.push(`${name}: title 与 ${titles.get(title)} 重复 — ${title}`);
    else titles.set(title, name);
  }

  /* --- description --- */
  const desc = attr(html, /<meta name="description" content="([^"]*)"/);
  if (!desc) {
    if (!name.includes('404')) errors.push(`${name}: 缺少 meta description`);
  } else {
    if (desc.length < 50) warn.push(`${name}: description 偏短 ${desc.length} 字`);
    if (desc.length > 175) warn.push(`${name}: description 偏长 ${desc.length} 字`);
    if (descs.has(desc) && !name.includes('404')) {
      warn.push(`${name}: description 与 ${descs.get(desc)} 重复`);
    } else descs.set(desc, name);
  }

  /* --- canonical --- */
  const canon = attr(html, /<link rel="canonical" href="([^"]*)"/);
  if (noindex) {
    // noindex 页面（404、站内搜索）不要求 canonical
  } else if (!canon) errors.push(`${name}: 缺少 canonical`);
  else if (canon !== BASE + p.url) {
    errors.push(`${name}: canonical 不自指\n    期望 ${BASE + p.url}\n    实际 ${canon}`);
  }

  /* --- JSON-LD --- */
  const lds = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
  if (!lds.length && !noindex) errors.push(`${name}: 没有 JSON-LD`);
  for (const m of lds) {
    try {
      const obj = JSON.parse(m[1].replace(/\\u003c/g, '<'));
      if (!obj['@context'] || !obj['@type']) errors.push(`${name}: JSON-LD 缺 @context/@type`);
    } catch (e) {
      errors.push(`${name}: JSON-LD 解析失败 — ${e.message}`);
    }
  }

  /* --- h1 --- */
  const h1s = [...html.matchAll(/<h1[\s>][\s\S]*?<\/h1>/g)];
  if (h1s.length !== 1 && !noindex) errors.push(`${name}: h1 数量为 ${h1s.length}（应为 1）`);

  /* --- 图片 alt --- */
  for (const m of html.matchAll(/<img\b[^>]*>/g)) {
    if (!/\balt="[^"]+"/.test(m[0])) errors.push(`${name}: 有 <img> 缺 alt — ${m[0].slice(0, 90)}`);
  }

  /* --- 站内链接可解析 --- */
  const refs = [
    ...html.matchAll(/(?:href|src)="([^"]+)"/g)
  ].map((m) => decode(m[1]));

  for (const raw of refs) {
    if (/^(https?:|mailto:|data:|#|javascript:)/i.test(raw)) continue;
    if (/\?/.test(raw)) {
      errors.push(`${name}: 残留查询参数内链 — ${raw}`);
      continue;
    }
    const abs = new URL(raw, ORIGIN + p.url).pathname;
    const target = abs.endsWith('/') ? abs + 'index.html' : abs;
    const fp = path.join(ROOT, decodeURIComponent(target));
    const ok = fs.existsSync(fp) && fs.statSync(fp).isFile();
    if (!ok) {
      // 目录形式 /category/ → category/index.html 已覆盖；再兜一层
      const alt = path.join(ROOT, decodeURIComponent(abs), 'index.html');
      if (!fs.existsSync(alt)) errors.push(`${name}: 死链 — ${raw}`);
    }
  }
}

/* --- sitemap 与页面集合一致 --- */
const sm = fs.readFileSync('sitemap.xml', 'utf8');
const locs = [...sm.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
const pageUrls = new Set(pages.filter((p) => {
  if (p.rel.includes('404')) return false;
  const h = fs.readFileSync(p.file, 'utf8');
  return !/<meta name="robots" content="[^"]*noindex/.test(h);
}).map((p) => BASE + p.url));
for (const loc of locs) if (!pageUrls.has(loc)) errors.push(`sitemap 含不存在的 URL — ${loc}`);
for (const u of pageUrls) if (!locs.includes(u)) errors.push(`sitemap 缺少 URL — ${u}`);
if (sm.includes('/search/')) errors.push('sitemap 不应包含 /search/');
if (fs.existsSync('search/index.html')) {
  const s = fs.readFileSync('search/index.html', 'utf8');
  if (!/noindex/.test(s)) errors.push('search 页缺少 noindex');
}

/* --- robots --- */
const rb = fs.readFileSync('robots.txt', 'utf8');
if (!rb.includes('Sitemap: ' + BASE + '/sitemap.xml')) errors.push('robots.txt 的 Sitemap 地址不对');
if (!fs.existsSync('.nojekyll')) errors.push('缺少 .nojekyll');

/* --- 报告 --- */
console.log(`扫描页面 ${pages.length} 个（sitemap ${locs.length} 条 URL）`);
console.log(`标题唯一数 ${titles.size} / 描述唯一数 ${descs.size}`);
if (warn.length) {
  console.log(`\n⚠️  提示 ${warn.length} 条：`);
  warn.slice(0, 15).forEach((w) => console.log('   ' + w));
  if (warn.length > 15) console.log(`   ...另有 ${warn.length - 15} 条`);
}
if (errors.length) {
  console.log(`\n❌ 错误 ${errors.length} 条：`);
  errors.slice(0, 25).forEach((e) => console.log('   ' + e));
  if (errors.length > 25) console.log(`   ...另有 ${errors.length - 25} 条`);
  process.exit(1);
}
console.log('\n✅ SEO 体检全部通过');

/* ==========================================================================
   tools/prerender.mjs — 构建期静态预渲染 + SEO 注入
   --------------------------------------------------------------------------
   为什么需要它：站点原本是 <div id="app"></div> + JS 渲染，正文要执行脚本才出现。
   谷歌虽然能渲染 JS，但抓取预算、首屏内容、以及一堆 ?p= 查询参数 URL 都拖累收录。
   这个脚本在构建时用 jsdom 跑一遍 app.js，把每个 URL 都固化成完整 HTML，
   再逐页注入 title / description / canonical / OG / JSON-LD。

   产物（全部相对于仓库根目录）：
     index.html                    首页
     category/index.html           全部商品
     category/{id}/index.html      12 个分类页
     guides/index.html             指南列表
     guides/{id}/index.html        8 篇指南
     p/{id}/index.html             120 个商品页
     about/index.html              关于页
     search/index.html             站内搜索（不预渲染，noindex）
     404.html
     sitemap.xml / robots.txt

   用法：node tools/prerender.mjs
   ========================================================================== */
import fs from 'node:fs';
import path from 'node:path';
import { JSDOM } from 'jsdom';

const ROOTDIR = process.cwd();
const read = (rel) => JSON.parse(fs.readFileSync(path.join(ROOTDIR, rel), 'utf8'));

const site = read('content/site.json');
const categories = read('content/categories.json');
const products = read('content/products.json');
const guides = read('content/guides.json');
const pagesData = read('content/pages.json');
const newsData = read('content/news.json');

const BASE = String(site.url || '').replace(/\/+$/, '');
if (!BASE) throw new Error('content/site.json 缺少 url 字段（canonical / sitemap 需要绝对地址）');

const APP_SRC = fs.readFileSync(path.join(ROOTDIR, 'assets/js/app.js'), 'utf8').replace(/\r\n/g, '\n');
const catName = (id) => (categories.find((c) => c.id === id) || {}).name || id;
const catOf = (id) => categories.find((c) => c.id === id) || null;

/* ---------------- 文本工具 ---------------- */
const esc = (s) =>
  String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const clamp = (s, n) => {
  let t = String(s == null ? '' : s).replace(/\s+/g, ' ').trim();
  if (t.length <= n) return t;
  const cut = t.slice(0, n);
  const i = cut.lastIndexOf(' ');
  t = i > n * 0.55 ? cut.slice(0, i) : cut;
  return t.replace(/[,;:.&/\-–—]+$/, '').trim();
};

/* 补齐句末标点，避免拼接出无标点的长串 */
const ensureStop = (t) => {
  const v = String(t == null ? '' : t).trim();
  if (!v) return '';
  return /[.!?]$/.test(v) ? v : v + '.';
};
/* 整句拼接：只保留完整放进上限内的句子，绝不从词中截断 */
const sentenceClamp = (parts, max) => {
  let out = '';
  for (const part of parts) {
    const add = (out ? ' ' : '') + part;
    if ((out + add).length > max) break;
    out += add;
  }
  if (!out) {
    const first = String(parts[0] || '');
    const cut = first.slice(0, max);
    const i = cut.lastIndexOf(' ');
    out = (i > 20 ? cut.slice(0, i) : cut).replace(/[,;:&/\-–—]+$/, '') + '…';
  }
  return out.trim();
};
/* 标题里去掉 ® ™ 和多余修饰，保留型号主体 */
const displayName = (name) =>
  String(name || '').replace(/[®™©]/g, '').replace(/\s+/g, ' ').trim();

const jsonLd = (obj) =>
  '<script type="application/ld+json">' +
  JSON.stringify(obj).replace(/</g, '\\u003c') +
  '</script>';

/* 已知品牌词表：命中才写 Product.brand，避免把品类描述词当成品牌 */
const BRANDS = ['QCY', 'SoundPEATS', 'Baseus', 'Anker', 'INIU', 'Ugreen', 'AUKEY', 'Haylou',
  'Amazfit', 'Garmin', 'Sony', 'JBL', 'Apple', 'Samsung', 'Xiaomi', 'Redmi', 'Realme',
  'Philips', 'Google', 'Logitech', 'Razer', 'Keychron', 'Royal', 'Govee', '70mai', 'eufy',
  'TP-Link', 'Kasa', 'Edifier', 'Tronsmart', 'EarFun', 'Tribit', 'OontZ', 'SanDisk',
  'Crucial', 'Belkin', 'Spigen', 'OtterBox', 'ESR', 'TORRAS', 'Sharge', 'ROMOSS'];
function brandOf(name) {
  const first = String(name || '').trim().split(/\s+/)[0].replace(/[^\w-]/g, '');
  if (!first) return '';
  const hit = BRANDS.find((b) => b.toLowerCase() === first.toLowerCase());
  if (hit) return hit;
  return /^[A-Z0-9]{2,}$/.test(first) ? first : '';
}

/* ---------------- 页面定义 ---------------- */
const pages = [];

/* 首页 */
const newestDate = products.map((p) => p.updated || '').sort().pop() || '';
pages.push({
  out: 'index.html', root: '', page: 'home', nav: 'home',
  url: BASE + '/',
  title: 'Huaqiangbei Electronics — Curated Shenzhen Tech',
  desc: 'Hand-picked Shenzhen tech sold on Amazon: TWS earbuds, smartwatches, 20000mAh power banks, GaN chargers and more. Honest specs, no hype — check live prices on Amazon.',
  ogType: 'website',
  ld: (u) => [
    {
      '@context': 'https://schema.org', '@type': 'Organization', '@id': BASE + '/#org',
      name: site.name, alternateName: site.nameZh, url: BASE + '/',
      logo: { '@type': 'ImageObject', url: BASE + '/assets/images/favicon.svg' },
      description: site.description, email: site.email
    },
    {
      '@context': 'https://schema.org', '@type': 'WebSite', '@id': BASE + '/#website',
      url: BASE + '/', name: site.name, inLanguage: 'en', publisher: { '@id': BASE + '/#org' },
      potentialAction: {
        '@type': 'SearchAction',
        target: { '@type': 'EntryPoint', urlTemplate: BASE + '/search/?q={search_term_string}' },
        'query-input': 'required name=search_term_string'
      }
    },
    {
      '@context': 'https://schema.org', '@type': 'ItemList', name: 'Product categories',
      numberOfItems: categories.length,
      itemListElement: categories.map((c, i) => ({
        '@type': 'ListItem', position: i + 1, name: c.name, url: BASE + '/category/' + c.id + '/'
      }))
    }
  ],
  lastmod: newestDate
});

/* 全部商品 */
pages.push({
  out: 'category/index.html', root: '../', page: 'category', nav: 'products', cat: 'all',
  url: BASE + '/category/',
  title: 'All Products — 120 Curated Gadgets from Shenzhen',
  desc: 'Browse all 120 hand-picked products across 12 categories: earbuds, smartwatches, power banks, chargers, keyboards, speakers, smart home, car gear, gaming and more.',
  ogType: 'website',
  ld: (u) => breadcrumb(u, [{ label: 'Home', url: BASE + '/' }, { label: 'All Products' }])
    .concat([itemList(u, products, 'All products', '120 curated Shenzhen gadgets')]),
  lastmod: newestDate
});

/* 12 个分类页 */
for (const c of categories) {
  const list = products.filter((p) => p.category === c.id);
  const lm = list.map((p) => p.updated || '').sort().pop() || newestDate;
  pages.push({
    out: `category/${c.id}/index.html`, root: '../../', page: 'category', nav: 'products', cat: c.id,
    url: BASE + '/category/' + c.id + '/',
    title: c.seoTitle || c.name,
    desc: c.description || `${list.length} hand-picked ${c.name.toLowerCase()} from Shenzhen, with the specs that matter and honest notes.`,
    ogType: 'website', ogImage: list[0] && list[0].image,
    ld: (u) => breadcrumb(u, [
      { label: 'Home', url: BASE + '/' },
      { label: 'All Products', url: BASE + '/category/' },
      { label: c.name }
    ]).concat([
      {
        '@context': 'https://schema.org', '@type': 'CollectionPage', '@id': u + '#page',
        url: u, name: c.seoTitle || c.name, description: c.description,
        isPartOf: { '@id': BASE + '/#website' },
        mainEntity: {
          '@type': 'ItemList', name: c.name, numberOfItems: list.length,
          itemListElement: list.map((p, i) => ({
            '@type': 'ListItem', position: i + 1, name: p.name, url: BASE + '/p/' + p.id + '/'
          }))
        }
      }
    ]),
    lastmod: lm
  });
}

/* 120 个商品页 */
for (const p of products) {
  const specs = p.specs || {};
  const specPairs = Object.keys(specs).slice(0, 3).map((k) => `${k} ${specs[k]}`).join(', ');
  /* 按整句拼接，句子放不下就整句丢弃 —— 旧版 clamp 会把描述切成 "...and a" 这种残句 */
  const descParts = [
    ensureStop(p.tagline || ''),
    specPairs ? `Key specs: ${specPairs}.` : '',
    `Honest notes on ${(catOf(p.category) || {}).name || 'this category'}, plus a direct link to check the live price and reviews on Amazon.`
  ].filter(Boolean);
  const desc = sentenceClamp(descParts, 156);
  const brand = brandOf(p.name);
  const cat = catOf(p.category);
  pages.push({
    out: `p/${p.id}/index.html`, root: '../../', page: 'product', nav: 'products', pid: p.id,
    url: BASE + '/p/' + p.id + '/',
    title: `${clamp(displayName(p.name), 38)} — Review & Specs`,
    desc,
    ogType: 'product', ogImage: p.image,
    ld: (u) => breadcrumb(u, [
      { label: 'Home', url: BASE + '/' },
      { label: 'All Products', url: BASE + '/category/' },
      { label: cat ? cat.name : p.category, url: BASE + '/category/' + p.category + '/' },
      { label: p.name }
    ]).concat([
      Object.assign(
        {
          '@context': 'https://schema.org', '@type': 'Product', '@id': u + '#product',
          name: p.name, url: u, description: desc,
          image: [p.image].filter(Boolean),
          category: cat ? cat.name : p.category
        },
        p.asin ? { sku: p.asin, mpn: p.asin } : {},
        brand ? { brand: { '@type': 'Brand', name: brand } } : {},
        Object.keys(specs).length
          ? {
              additionalProperty: Object.keys(specs).map((k) => ({
                '@type': 'PropertyValue', name: k, value: String(specs[k])
              }))
            }
          : {}
      )
    ]),
    lastmod: p.updated || ''
  });
}

/* 指南列表 */
const guideLatest = guides.map((g) => g.date || '').sort().pop() || '';
pages.push({
  out: 'guides/index.html', root: '../', page: 'guides', nav: 'guides',
  url: BASE + '/guides/',
  title: 'Buying Guides — Shenzhen Tech, Explained',
  desc: 'Practical buying guides for earbuds, power banks, chargers, keyboards and more: what the specs actually mean and what is not worth paying for.',
  ogType: 'website',
  ld: (u) => breadcrumb(u, [{ label: 'Home', url: BASE + '/' }, { label: 'Buying guides' }])
    .concat([
      {
        '@context': 'https://schema.org', '@type': 'CollectionPage', '@id': u + '#page',
        url: u, name: 'Buying guides', isPartOf: { '@id': BASE + '/#website' },
        mainEntity: {
          '@type': 'ItemList', numberOfItems: guides.length,
          itemListElement: guides.map((g, i) => ({
            '@type': 'ListItem', position: i + 1, name: g.title, url: BASE + '/guides/' + g.id + '/'
          }))
        }
      }
    ]),
  lastmod: guideLatest
});

/* 8 篇指南 */
for (const g of guides) {
  const cat = catOf(g.category);
  pages.push({
    out: `guides/${g.id}/index.html`, root: '../../', page: 'guide', nav: 'guides', gid: g.id,
    url: BASE + '/guides/' + g.id + '/',
    title: clamp(g.title, 60),
    desc: clamp(g.excerpt, 158),
    ogType: 'article', ogImage: g.image ? BASE + '/' + g.image.replace(/^\//, '') : '',
    ld: (u) => breadcrumb(u, [
      { label: 'Home', url: BASE + '/' },
      { label: 'Buying guides', url: BASE + '/guides/' },
      { label: g.title }
    ]).concat([
      {
        '@context': 'https://schema.org', '@type': 'Article', '@id': u + '#article',
        headline: g.title, description: g.excerpt, url: u,
        image: g.image ? [BASE + '/' + g.image.replace(/^\//, '')] : [],
        datePublished: g.date, dateModified: g.modified || g.date,
        articleSection: cat ? cat.name : '',
        wordCount: (g.body || []).reduce((n, b) => n + String(b.text || '').split(/\s+/).length, 0),
        inLanguage: 'en',
        author: { '@id': BASE + '/#org' }, publisher: { '@id': BASE + '/#org' },
        isPartOf: { '@id': BASE + '/#website' }, mainEntityOfPage: { '@id': u }
      }
    ]).concat(Array.isArray(g.faq) && g.faq.length ? [{
      '@context': 'https://schema.org', '@type': 'FAQPage', '@id': u + '#faq',
      mainEntity: g.faq.map((q) => ({
        '@type': 'Question', name: q.q,
        acceptedAnswer: { '@type': 'Answer', text: q.a }
      }))
    }] : []),
    lastmod: g.modified || g.date || ''
  });
}

/* 关于页 */
pages.push({
  out: 'about/index.html', root: '../', page: 'about', nav: 'about',
  url: BASE + '/about/',
  title: 'About Us — Huaqiangbei Electronics',
  desc: 'Who we are, how we pick products and how we make money. An independent site inspired by the Huaqiangbei electronics market in Shenzhen, China.',
  ogType: 'website',
  ld: (u) => breadcrumb(u, [{ label: 'Home', url: BASE + '/' }, { label: 'About' }])
    .concat([{ '@context': 'https://schema.org', '@type': 'AboutPage', '@id': u + '#page', url: u, name: 'About', isPartOf: { '@id': BASE + '/#website' } }]),
  lastmod: newestDate
});

/* 合规与信任页（Amazon 联盟审核 + Google E-E-A-T 都要求） */
const DOC_PRIORITY = { privacy: 0.3, terms: 0.3, disclosure: 0.4, editorial: 0.5, contact: 0.5, faq: 0.6 };
for (const [id, d] of Object.entries(pagesData)) {
  const isFaq = Array.isArray(d.faq) && d.faq.length;
  const ld = (u) => breadcrumb(u, [{ label: 'Home', url: BASE + '/' }, { label: d.title }])
    .concat([{
      '@context': 'https://schema.org',
      '@type': isFaq ? 'FAQPage' : 'WebPage',
      '@id': u + '#page', url: u, name: d.seoTitle || d.title,
      description: d.description, inLanguage: 'en',
      isPartOf: { '@id': BASE + '/#website' },
      publisher: { '@id': BASE + '/#org' },
      dateModified: newestDate,
      ...(isFaq ? {
        mainEntity: d.faq.map((q) => ({
          '@type': 'Question', name: q.q,
          acceptedAnswer: { '@type': 'Answer', text: q.a }
        }))
      } : {})
    }]);
  pages.push({
    out: `${id}/index.html`, root: '../', page: 'doc', nav: '', doc: id,
    url: BASE + '/' + id + '/',
    title: d.seoTitle || `${d.title} — Huaqiangbei Electronics`,
    desc: d.description || d.title,
    ogType: 'website',
    ld, lastmod: newestDate
  });
}

/* 华强北新闻页：聚合标题 + 原创背景句，原文链接指向媒体，不复制正文 */
const newsStamp = String(newsData.fetchedAt || '').slice(0, 10) || newestDate;
pages.push({
  out: 'news/index.html', root: '../', page: 'news', nav: 'news',
  url: BASE + '/news/',
  title: 'Huaqiangbei News — Shenzhen Electronics Market Updates',
  desc: 'English headlines from Shenzhen’s Huaqiangbei electronics market: AI hardware, drones, chips and global buyers. Sourced, linked and updated regularly.',
  ogType: 'website',
  ld: (u) => breadcrumb(u, [
    { label: 'Home', url: BASE + '/' },
    { label: 'Huaqiangbei News' }
  ]).concat([{
    '@context': 'https://schema.org', '@type': 'CollectionPage', '@id': u + '#page',
    url: u, name: 'Huaqiangbei News', inLanguage: 'en',
    description: 'Headlines about Shenzhen’s Huaqiangbei electronics district, linked to the original publishers.',
    dateModified: newsStamp,
    isPartOf: { '@id': BASE + '/#website' }, publisher: { '@id': BASE + '/#org' },
    mainEntity: {
      '@type': 'ItemList', name: 'Latest Huaqiangbei headlines',
      numberOfItems: newsData.items.length,
      itemListElement: newsData.items.map((n, i) => ({
        '@type': 'ListItem', position: i + 1, name: n.title, url: n.url,
        datePublished: n.date, publisher: { '@type': 'Organization', name: n.source }
      }))
    }
  }]),
  lastmod: newsStamp
});

/* ---------------- JSON-LD 片段 ---------------- */
function breadcrumb(u, items) {
  return [{
    '@context': 'https://schema.org', '@type': 'BreadcrumbList', '@id': u + '#breadcrumb',
    itemListElement: items.map((it, i) => Object.assign(
      { '@type': 'ListItem', position: i + 1, name: it.label },
      it.url ? { item: it.url } : {}
    ))
  }];
}
function itemList(u, list, name, desc) {
  return {
    '@context': 'https://schema.org', '@type': 'CollectionPage', '@id': u + '#page',
    url: u, name, description: desc, isPartOf: { '@id': BASE + '/#website' },
    mainEntity: {
      '@type': 'ItemList', name, numberOfItems: list.length,
      itemListElement: list.map((p, i) => ({
        '@type': 'ListItem', position: i + 1, name: p.name, url: BASE + '/p/' + p.id + '/'
      }))
    }
  };
}

/* ---------------- 渲染单个页面 ---------------- */
function shell(cfg) {
  const dataAttrs = [
    `data-page="${cfg.page}"`,
    `data-nav="${cfg.nav}"`,
    `data-root="${cfg.root}"`,
    cfg.cat ? `data-cat="${cfg.cat}"` : '',
    cfg.pid ? `data-pid="${cfg.pid}"` : '',
    cfg.gid ? `data-gid="${cfg.gid}"` : '',
    cfg.doc ? `data-doc="${cfg.doc}"` : '',
    'data-prerendered="0"'
  ].filter(Boolean).join(' ');
  return `<!DOCTYPE html>
<html lang="en" data-theme="light">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title></title>
<meta name="theme-color" content="#fbf8f6">
<meta name="referrer" content="strict-origin-when-cross-origin">
<link rel="icon" href="${cfg.root}assets/images/favicon.svg" type="image/svg+xml">
<link rel="icon" type="image/png" sizes="32x32" href="${cfg.root}assets/images/favicon-32.png">
<link rel="apple-touch-icon" sizes="180x180" href="${cfg.root}assets/images/apple-touch-icon.png">
<link rel="preconnect" href="https://m.media-amazon.com" crossorigin>
<script>(function(){try{var t=localStorage.getItem('hqb-electronics-theme');if(t==='dark'){document.documentElement.setAttribute('data-theme','dark');var m=document.querySelector('meta[name="theme-color"]');if(m)m.setAttribute('content','#16110f');}}catch(e){}})();</script>
<link rel="stylesheet" href="${cfg.root}assets/css/style.css">
</head>
<body ${dataAttrs}>
<div id="app"></div>
<script>${APP_SRC}</script>
</body>
</html>`;
}

const CONTENT_MAP = {
  'content/site.json': site,
  'content/categories.json': categories,
  'content/products.json': products,
  'content/guides.json': guides,
  'content/pages.json': pagesData,
  'content/news.json': newsData
};

async function render(cfg) {
  const dom = new JSDOM(shell(cfg), {
    url: cfg.url,
    runScripts: 'dangerously',
    pretendToBeVisual: true,
    beforeParse(window) {
      window.fetch = (u) => {
        const key = String(u).replace(/^(\.\.\/)+/, '').replace(/^\.\//, '');
        const data = CONTENT_MAP[key];
        if (!data) return Promise.reject(new Error('prerender: unknown fetch ' + u));
        return Promise.resolve({ ok: true, json: () => Promise.resolve(JSON.parse(JSON.stringify(data))) });
      };
    }
  });
  const w = dom.window;
  await new Promise((resolve, reject) => {
    const t0 = Date.now();
    const tick = () => {
      const app = w.document.getElementById('app');
      if (app && app.innerHTML.trim().length > 200) return resolve();
      if (Date.now() - t0 > 20000) return reject(new Error('prerender timeout: ' + cfg.url));
      setTimeout(tick, 15);
    };
    tick();
  });

  let html = dom.serialize();
  dom.window.close();

  /* 1) 标题 */
  html = html.replace(/<title>[^<]*<\/title>/, `<title>${esc(cfg.title)}</title>`);

  /* 2) 头部 SEO 标签 */
  const ogImg = cfg.ogImage
    ? (String(cfg.ogImage).startsWith('http') ? cfg.ogImage
        : BASE + '/' + String(cfg.ogImage).replace(/^\//, ''))
    : BASE + '/assets/images/favicon.svg';
  const head = [
    `<meta name="description" content="${esc(cfg.desc)}">`,
    `<meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1">`,
    `<link rel="canonical" href="${esc(cfg.url)}">`,
    `<meta property="og:type" content="${esc(cfg.ogType || 'website')}">`,
    `<meta property="og:site_name" content="${esc(site.name)}">`,
    `<meta property="og:locale" content="en_US">`,
    `<meta property="og:title" content="${esc(cfg.title)}">`,
    `<meta property="og:description" content="${esc(cfg.desc)}">`,
    `<meta property="og:url" content="${esc(cfg.url)}">`,
    `<meta property="og:image" content="${esc(ogImg)}">`,
    `<meta name="twitter:card" content="summary_large_image">`,
    `<meta name="twitter:title" content="${esc(cfg.title)}">`,
    `<meta name="twitter:description" content="${esc(cfg.desc)}">`,
    `<meta name="twitter:image" content="${esc(ogImg)}">`,
    ...(cfg.ld ? cfg.ld(cfg.url).map(jsonLd) : [])
  ].join('\n');

  /* 搜索引擎验证码（content/site.json 的 verification 字段填了才注入） */
  const ver = site.verification || {};
  const verTags = [
    ver.google ? `<meta name="google-site-verification" content="${esc(ver.google)}">` : '',
    ver.bing ? `<meta name="msvalidate.01" content="${esc(ver.bing)}">` : '',
    ver.pinterest ? `<meta name="p:domain_verify" content="${esc(ver.pinterest)}">` : ''
  ].filter(Boolean).join('\n');

  html = html.replace('</head>', (verTags ? verTags + '\n' : '') + head + '\n</head>');

  /* 3) 构建期结束：切到运行期的“只挂交互”模式 */
  html = html.replace('data-prerendered="0"', 'data-prerendered="1"');

  /* 4) 内联的 app.js 换成外部引用，避免 140 个页面各存一份 */
  html = html.replace(`<script>${APP_SRC}</script>`,
    `<script src="${cfg.root}assets/js/app.js" defer></script>`);

  const outAbs = path.join(ROOTDIR, cfg.out);
  fs.mkdirSync(path.dirname(outAbs), { recursive: true });
  fs.writeFileSync(outAbs, html, 'utf8');
  return html.length;
}

/* ---------------- 站内搜索页（不预渲染，noindex） ---------------- */
function writeSearchPage() {
  const html = `<!DOCTYPE html>
<html lang="en" data-theme="light">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Search — Huaqiangbei Electronics</title>
<meta name="robots" content="noindex, follow">
<meta name="description" content="Search the 120 hand-picked products on Huaqiangbei Electronics.">
<meta name="theme-color" content="#fbf8f6">
<link rel="icon" href="../assets/images/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" sizes="180x180" href="../assets/images/apple-touch-icon.png">
<script>(function(){try{var t=localStorage.getItem('hqb-electronics-theme');if(t==='dark'){document.documentElement.setAttribute('data-theme','dark');}}catch(e){}})();</script>
<link rel="stylesheet" href="../assets/css/style.css">
</head>
<body data-page="search" data-nav="" data-root="../">
<div id="app"></div>
<script src="../assets/js/app.js" defer></script>
</body>
</html>`;
  fs.mkdirSync(path.join(ROOTDIR, 'search'), { recursive: true });
  fs.writeFileSync(path.join(ROOTDIR, 'search/index.html'), html, 'utf8');
}

/* ---------------- 404 ---------------- */
function write404() {
  const html = `<!DOCTYPE html>
<html lang="en" data-theme="light">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Page not found — Huaqiangbei Electronics</title>
<meta name="robots" content="noindex, follow">
<meta name="theme-color" content="#fbf8f6">
<link rel="icon" href="/assets/images/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" sizes="180x180" href="/assets/images/apple-touch-icon.png">
<link rel="stylesheet" href="/assets/css/style.css">
</head>
<body data-page="home" data-root="/" data-prerendered="1">
<div id="app"></div>
<header class="site-header"><div class="wrap header-inner">
  <a class="brand" href="/"><span class="brand-mark">H</span><span class="brand-wordmark">Huaqiangbei <span class="brand-accent">Electronics</span></span></a>
</div></header>
<main><div class="empty-state"><h1 class="big" style="font-size:64px">404</h1>
<p>That page does not exist. Try <a href="/category/">all products</a> or <a href="/guides/">our buying guides</a>.</p></div></main>
</body>
</html>`;
  fs.writeFileSync(path.join(ROOTDIR, '404.html'), html, 'utf8');
}

/* ---------------- 旧 URL 跳转桩 ---------------- */
function writeStubs() {
  const stub = (title, target) => `<!DOCTYPE html>
<html lang="en"><head><meta charset="UTF-8">
<title>${esc(title)}</title>
<meta name="robots" content="noindex, follow">
<link rel="canonical" href="${esc(BASE + '/' + target)}">
<script>location.replace(${JSON.stringify(target)});</script>
</head><body><p>Moved to <a href="${esc(target)}">${esc(target)}</a>.</p></body></html>`;

  /* 改过 id 的页面：旧地址留跳转桩，避免死链丢权重。
     注意跳转目标必须是相对当前目录的路径，不能是从站根算起的路径。 */
  const RENAMED = {
    'guides/best-tws-earbuds-under-25': 'guides/tws-earbuds-specs-that-matter'
  };
  for (const [from, to] of Object.entries(RENAMED)) {
    const depth = from.split('/').length;
    const rel = '../'.repeat(depth - 1) + to.split('/').slice(depth - 1).join('/') + '/';
    const abs = path.join(ROOTDIR, from);
    fs.mkdirSync(abs, { recursive: true });
    fs.writeFileSync(path.join(abs, 'index.html'), `<!DOCTYPE html>
<html lang="en"><head><meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>This guide has moved — Huaqiangbei Electronics</title>
<meta name="robots" content="noindex, follow">
<meta name="description" content="This buying guide has been renamed. Follow the link to the current version.">
<link rel="canonical" href="${esc(BASE + '/' + to + '/')}">
<script>location.replace(${JSON.stringify(rel)});</script>
</head><body><p>This guide has moved. <a href="${esc(rel)}">Continue to the current version</a>.</p></body></html>`, 'utf8');
  }

  fs.writeFileSync(path.join(ROOTDIR, 'product.html'), `<!DOCTYPE html>
<html lang="en"><head><meta charset="UTF-8">
<title>Product — Huaqiangbei Electronics</title>
<meta name="robots" content="noindex, follow">
<script>
(function(){
  var id = new URLSearchParams(location.search).get('p');
  location.replace(id ? '../p/' + encodeURIComponent(id) + '/' : '../category/');
})();
</script>
</head><body><p>Moved. <a href="../category/">Browse all products</a>.</p></body></html>`, 'utf8');

  fs.writeFileSync(path.join(ROOTDIR, 'guide.html'), `<!DOCTYPE html>
<html lang="en"><head><meta charset="UTF-8">
<title>Guide — Huaqiangbei Electronics</title>
<meta name="robots" content="noindex, follow">
<script>
(function(){
  var id = new URLSearchParams(location.search).get('g');
  location.replace(id ? '../guides/' + encodeURIComponent(id) + '/' : '../guides/');
})();
</script>
</head><body><p>Moved. <a href="../guides/">All buying guides</a>.</p></body></html>`, 'utf8');

  fs.writeFileSync(path.join(ROOTDIR, 'category.html'), `<!DOCTYPE html>
<html lang="en"><head><meta charset="UTF-8">
<title>All products — Huaqiangbei Electronics</title>
<meta name="robots" content="noindex, follow">
<script>
(function(){
  var c = new URLSearchParams(location.search).get('c');
  location.replace(c ? '../category/' + encodeURIComponent(c) + '/' : '../category/');
})();
</script>
</head><body><p>Moved. <a href="../category/">All products</a></p></body></html>`, 'utf8');

  for (const [from, to, label] of [
    ['guides.html', 'guides/', 'All buying guides'],
    ['about.html', 'about/', 'About'],
    ['search.html', 'search/', 'Search']
  ]) {
    fs.writeFileSync(path.join(ROOTDIR, from), stub(label, to.replace(/\/$/, '') + '/'), 'utf8');
  }
}

/* ---------------- sitemap.xml ---------------- */
function writeSitemap() {
  const url = (loc, lastmod, priority, changefreq) =>
    '  <url><loc>' + loc + '</loc>' +
    (lastmod ? '<lastmod>' + lastmod + '</lastmod>' : '') +
    (changefreq ? '<changefreq>' + changefreq + '</changefreq>' : '') +
    '<priority>' + priority.toFixed(1) + '</priority></url>';

  const rows = pages.map((p) => {
    let pr = 0.5, cf = 'monthly';
    if (p.out === 'index.html') { pr = 1.0; cf = 'weekly'; }
    else if (p.out === 'category/index.html') { pr = 0.9; cf = 'weekly'; }
    else if (p.out.startsWith('category/')) { pr = 0.85; }
    else if (p.out === 'guides/index.html') { pr = 0.7; }
    else if (p.out.startsWith('guides/')) { pr = 0.65; }
    else if (p.out.startsWith('p/')) { pr = 0.6; }
    else if (p.page === 'news') { pr = 0.7; cf = 'hourly'; }
    else if (p.out.startsWith('about/')) { pr = 0.3; cf = 'yearly'; }
    else if (p.page === 'doc') { pr = DOC_PRIORITY[p.doc] || 0.3; cf = p.doc === 'faq' ? 'monthly' : 'yearly'; }
    return url(p.url, p.lastmod, pr, cf);
  });

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<!-- 由 tools/prerender.mjs 生成，请勿手改；改站点地址请改 content/site.json 的 url 后重跑 -->
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${rows.join('\n')}
</urlset>
`;
  fs.writeFileSync(path.join(ROOTDIR, 'sitemap.xml'), xml, 'utf8');
}

/* ---------------- robots.txt / .nojekyll ---------------- */
function writeRobots() {
  fs.writeFileSync(path.join(ROOTDIR, 'robots.txt'), `User-agent: *
Allow: /

# 站内搜索结果页是动态模板，不参与收录
Disallow: /search/
# 旧的查询参数地址已全部改为目录式 URL，避免重复内容
Disallow: /*?*

Sitemap: ${BASE}/sitemap.xml
`, 'utf8');
  fs.writeFileSync(path.join(ROOTDIR, '.nojekyll'), '', 'utf8');
}

/* ---------------- 主流程 ---------------- */
(async () => {
  let total = 0;
  for (const cfg of pages) {
    await render(cfg);
    total++;
  }
  writeSearchPage();
  write404();
  writeStubs();
  writeSitemap();
  writeRobots();
  console.log(`✅ 预渲染完成：${total} 个页面 + 搜索页 + 404 + 跳转桩`);
  console.log(`   sitemap.xml ${pages.length} 条 URL，robots.txt 与 .nojekyll 已更新`);
})().catch((e) => {
  console.error('❌ 预渲染失败：', e);
  process.exit(1);
});

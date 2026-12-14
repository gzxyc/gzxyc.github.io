/* ==========================================================================
   华强北英文新闻聚合器
   --------------------------------------------------------------------------
   设计原则（版权与合规）：
   1. 只抓公开 RSS 里已经公开的「标题 + 来源 + 日期 + 原文链接」；
      不抓正文、不抓图片、不做镜像，不把原站内容搬到本站。
   2. 每条配一句本站原创的「背景提示」，按主题从原创句库里取，
      绝不复制 RSS 的 description / 摘要。
   3. 标题保留原样用于指向原文，注明来源并加 nofollow。
   4. 只有英文标题才收录（中文标题直接丢弃）。
   5. 任何源失败都不覆盖已有数据；条数过少也保留旧数据，
      避免定时跑一次就把页面清空。
   ========================================================================== */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const OUT = path.join(ROOT, 'content', 'news.json');
const SELFTEST = process.argv.includes('--selftest');
const MIN_ITEMS = 4;
const MAX_ITEMS = 30;
const MAX_AGE_DAYS = 90;

/* ---------------------------------------------------------------- 新闻源 */
/* Google News RSS 在 GitHub Actions（海外机房）可直连，无需 API Key。
   TechNode 是英文中国科技媒体，提供原文直链，作为补充与兜底。 */
const FEEDS = [
  { label: 'Google News · Huaqiangbei', url: 'https://news.google.com/rss/search?q=Huaqiangbei&hl=en-US&gl=US&ceid=US:en', kind: 'google' },
  { label: 'Google News · Shenzhen electronics', url: 'https://news.google.com/rss/search?q=Shenzhen%20electronics%20market&hl=en-US&gl=US&ceid=US:en', kind: 'google' },
  { label: 'Google News · hardware supply chain', url: 'https://news.google.com/rss/search?q=Shenzhen%20hardware%20supply%20chain&hl=en-US&gl=US&ceid=US:en', kind: 'google' },
  { label: 'Bing News · Huaqiangbei', url: 'https://www.bing.com/news/search?q=Huaqiangbei&format=rss&mkt=en-US', kind: 'google' },
  { label: 'TechNode', url: 'https://technode.com/feed/', kind: 'publisher' }
];

/* ---------------------------------------------------------------- 主题库 */
/* 背景提示全部是本站原创，只描述品类层面的常识，不对单篇报道下断言。 */
const TOPICS = [
  { id: 'ai', label: 'AI hardware', re: /\b(ai|artificial intelligence|smart glasses|glasses|humanoid|robot|机器人的?)\b/i,
    note: 'AI hardware is the category drawing the most attention from Shenzhen right now.' },
  { id: 'trade', label: 'Trade & buyers', re: /\b(apec|buyer|buyers|tourist|tourists|export|exports|trade|tariff|tariffs|customs|shipping|overseas|global)\b/i,
    note: 'Overseas demand is the force reshaping what the district builds and stocks.' },
  { id: 'chip', label: 'Components', re: /\b(chip|chips|semiconductor|semiconductors|component|components|supply chain)\b/i,
    note: 'Component supply is the upstream signal for almost everything sold downstream.' },
  { id: 'drone', label: 'Drones', re: /\b(drone|drones|dji|quadcopter)\b/i,
    note: 'Drones are one of the categories most associated with Huaqiangbei abroad.' },
  { id: 'policy', label: 'Policy', re: /\b(policy|regulation|regulations|rules|government|subsidy|law|tax|refund)\b/i,
    note: 'Local rules affect what can be made, listed and shipped from the district.' },
  { id: 'market', label: 'Market', re: /\b(market|markets|mall|malls|stall|stalls|shop|shops|sales|retail|businesses)\b/i,
    note: 'The wholesale floors are where new products appear before reaching global listings.' }
];
const DEFAULT_TOPIC = { id: 'general', label: 'Shenzhen tech', note: 'A development from Shenzhen’s electronics ecosystem.' };

/* ---------------------------------------------------------------- 工具 */
const decode = (s) => String(s == null ? '' : s)
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"')
  .replace(/&#0*39;/g, "'").replace(/&apos;/g, "'").replace(/&amp;/g, '&')
  .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
  .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)));

const stripTags = (s) => String(s || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();

function inner(block, tag) {
  const m = block.match(new RegExp('<' + tag + '(?:\\s[^>]*)?>([\\s\\S]*?)<\\/' + tag + '>', 'i'));
  if (!m) return '';
  return decode(stripTags(m[1].replace(/^<!\[CDATA\[/, '').replace(/\]\]>$/, '')));
}

/* 中文/日文/韩文及常见非拉丁字母一律不收，保证页面与来源名都是纯英文 */
const CJK = /[\u3400-\u9fff\u3040-\u30ff\uac00-\ud7af\u0400-\u04ff\u0600-\u06ff\u0900-\u097f\u0e00-\u0e7f]/;
/* 必须真正指向华强北/深圳电子产业，不能因为标题里有 chip / robot 就收进来。
   否则会变成泛科技新闻站，既偏离主题又拉低 E-E-A-T。 */
const RELEVANT = /\b(huaqiangbei|shenzhen)\b|\belectronics?\s+(market|hub|district|trade|wholesale|street)\b|hardware silicon valley/i;
/* 只写「深圳 + 电子/硬件」才算华强北相关新闻；纯城市活动、会议预告不算 */
const TECH = /electronics?|huaqiangbei|hardware|chips?|semiconductors?|components?|drones?|robots?|gadgets?|devices?|smartphones?|supply chain|consumer tech/i;
/* 抓取来源不明的条目不收：无法给出可核查的署名，版权链也不清楚 */
const NO_SOURCE = /^(news outlet|unknown|n\/a)$/i;

function topicOf(title) {
  return TOPICS.find((t) => t.re.test(title)) || DEFAULT_TOPIC;
}

function slug(date, title) {
  const key = String(title).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 42);
  return (date || 'undated') + '-' + (key || 'update');
}

/* 只保留「publication RSS 明确给出」的字段 */
function parseFeed(xml, feed) {
  const blocks = String(xml).match(/<item\b[\s\S]*?<\/item>/gi) || [];
  const out = [];
  for (const block of blocks) {
    let title = inner(block, 'title');
    let link = inner(block, 'link');
    const pubDate = inner(block, 'pubDate') || inner(block, 'dc:date');
    let source = '';
    let sourceUrl = '';

    const sm = block.match(/<source\b([^>]*)>([\s\S]*?)<\/source>/i);
    if (sm) {
      source = decode(stripTags(sm[2].replace(/^<!\[CDATA\[/, '').replace(/\]\]>$/, '')));
      const um = sm[1].match(/url="([^"]+)"/i);
      sourceUrl = um ? decode(um[1]) : '';
    }
    if (!source) source = feed.kind === 'publisher' ? 'TechNode' : 'News outlet';
    if (!link) continue;

    /* Google News 标题形如「Headline - Publisher」，去掉尾部来源 */
    if (feed.kind === 'google' && source && source !== 'News outlet') {
      const tail = ' - ' + source;
      if (title.toLowerCase().endsWith(tail.toLowerCase())) title = title.slice(0, -tail.length);
    }
    title = title.replace(/\s+/g, ' ').trim();

    /* 语言与相关性硬过滤（来源名也必须是英文，否则页面会冒出非英文媒体名） */
    if (CJK.test(title) || CJK.test(source)) continue;
    if (NO_SOURCE.test(source) || source === 'News outlet') continue;
    if (title.length < 24 || title.length > 190) continue;
    if (!RELEVANT.test(title) || !TECH.test(title)) continue;

    const d = new Date(pubDate);
    if (Number.isNaN(d.getTime())) continue;
    const date = d.toISOString().slice(0, 10);
    const age = (Date.now() - d.getTime()) / 86400000;
    if (age < -1 || age > MAX_AGE_DAYS) continue;

    const topic = topicOf(title);
    out.push({
      id: slug(date, title),
      title,
      url: link,
      source,
      sourceUrl,
      date,
      topic: topic.label,
      note: topic.note
    });
  }
  return out;
}

async function fetchFeed(feed) {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 25000);
  try {
    const res = await fetch(feed.url, {
      signal: ctl.signal,
      headers: {
        'user-agent': 'Mozilla/5.0 (compatible; HQBNewsAggregator/1.0; +https://gzxyc.github.io/)',
        'accept': 'application/rss+xml, application/xml, text/xml, */*;q=0.8',
        'accept-language': 'en-US,en;q=0.9'
      }
    });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const xml = await res.text();
    if (!/<item\b/i.test(xml)) throw new Error('no <item> in response');
    const list = parseFeed(xml, feed);
    console.log('  ✓ ' + feed.label + ': ' + list.length + ' 条候选');
    return list;
  } finally {
    clearTimeout(timer);
  }
}

/* ---------------------------------------------------------------- 自检 */
if (SELFTEST) {
  const sample = `<rss><channel>
    <item><title>Huaqiangbei finds new global audience ahead of APEC - Shenzhen Daily</title>
    <link>https://news.google.com/rss/articles/ABC123</link><pubDate>Mon, 09 Nov 2026 08:53:00 GMT</pubDate>
    <source url="http://www.szdaily.com">Shenzhen Daily</source></item>
    <item><title>深圳华强北电子市场迎来新变化</title><link>https://example.com/cn</link>
    <pubDate>Mon, 09 Nov 2026 08:53:00 GMT</pubDate><source url="https://example.com">中文源</source></item>
    <item><title>Shenzhen AI glasses sales double as芯片 shortage eases</title>
    <link>https://technode.com/2026/12/11/example/</link><pubDate>Fri, 11 Dec 2026 09:07:23 +0000</pubDate>
    <source url="https://technode.com">TechNode</source></item>
  </channel></rss>`;
  const gn = parseFeed(sample, { kind: 'google' });
  console.log('自检：解析出 ' + gn.length + ' 条（应为 1，中文与无关键词的中英混排应被丢弃）');
  gn.forEach((n) => console.log('  ' + JSON.stringify(n)));
  process.exit(gn.length === 1 ? 0 : 1);
}

/* ---------------------------------------------------------------- 主流程 */
console.log('抓取华强北英文新闻…');
const buckets = await Promise.all(FEEDS.map((f) => fetchFeed(f).catch((e) => {
  console.log('  ✗ ' + f.label + ': ' + e.message);
  return [];
})));

const seen = new Set();
const items = buckets.flat()
  .sort((a, b) => b.date.localeCompare(a.date))
  .filter((n) => {
    const key = n.title.toLowerCase().replace(/[^a-z0-9]/g, '');
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  })
  .slice(0, MAX_ITEMS);

if (items.length < MIN_ITEMS) {
  console.log(`只有 ${items.length} 条，少于安全阈值 ${MIN_ITEMS}；保留现有 content/news.json 不覆盖。`);
  process.exit(0);
}

let previous = { items: [] };
try { previous = JSON.parse(fs.readFileSync(OUT, 'utf8')); } catch { /* 首次运行 */ }

const data = {
  fetchedAt: new Date().toISOString(),
  sourceCount: FEEDS.length,
  intro: 'Headlines about Huaqiangbei and Shenzhen’s electronics trade, collected from public RSS feeds. Titles link to the original publishers.',
  items
};
fs.writeFileSync(OUT, JSON.stringify(data, null, 1) + '\n', 'utf8');
console.log(`已写入 ${items.length} 条 → content/news.json（旧数据 ${(previous.items || []).length} 条）`);
console.log('样本（前 5 条）：');
items.slice(0, 5).forEach((n, i) => console.log('  ' + (i + 1) + '. ' + n.date + ' · ' + n.source + ' · ' + n.title.slice(0, 78)));

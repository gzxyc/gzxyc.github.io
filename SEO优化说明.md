# SEO 优化与搜索引擎收录说明

> 面向 Google / Bing 的整站收录方案。技术改造已经落地，本文说明**为什么这么改**、**选了什么关键词**、以及**上线后你必须做的几件小事**。

---

## 一、先看原来的问题（诊断）

改造前的站点对搜索引擎非常不友好，主要是三处硬伤：

| 问题 | 后果 |
| --- | --- |
| 整站只有 `<div id="app"></div>`，正文全靠 JS 注入 | 谷歌虽然能渲染 JS，但要排进「第二次抓取队列」，慢且不稳定；Bing、Yandex 等基本读不到内容 |
| 所有内容都挂在查询参数上：`product.html?p=xxx`、`guide.html?g=xxx` | 搜索引擎对参数 URL 的抓取预算更小、去重更严，120 个商品页很难全部被索引 |
| 12 个分类的描述是同一个模板套出来的（`Hand-picked X inspired by Shenzhen — ...`） | 典型的重复内容，分类页几乎没有排名机会 |
| 没有结构化数据、没有 canonical、sitemap 无 lastmod | 无法参与富媒体结果，也难判断哪一版是主版本 |

**改造成果**：151 个页面全部在构建期渲染成完整 HTML 静态文件，爬虫不执行 JS 也能读到整段正文。

---

## 二、关键词策略：为什么不打「华强北」这个大词

我实际查过 `huaqiangbei` 这组词的搜索结果，结论有点反直觉：

- 搜 `huaqiangbei electronics` 出来的基本是 **B2B 元器件采购**（华强电子网、立创商城、1688 供应商）和 **旅游/探店攻略**（"去华强北买什么"）。
- 这类搜索者想的是「找供应商」「去深圳怎么逛」，**不是「在亚马逊下单」**。意图不匹配，就算排上去也不产生佣金。

所以本站的关键词金字塔是这样设计的——**从下往上打，先吃能转化的长尾**：

```
        ┌─────────────────────────────┐
   第 1 层  品牌实体词（少量、建立信任）
        │  huaqiangbei electronics / china shenzhen huaqiangbei electronics
        ├─────────────────────────────┤
   第 2 层  型号长尾词（转化最高，主战场）
        │  qcy ht05 melobuds / soundpeats air4 lite / baseus bowie wm02 ...
        ├─────────────────────────────┤
   第 3 层  品类+预算+规格长尾（流量池最大）
        │  best budget tws earbuds / 20000mah power bank 65w / 65w gan charger small
        ├─────────────────────────────┤
   第 4 层  信息型问题词（引流 + 建立专业度）
        │  what is gan charging / how to choose a power bank
        └─────────────────────────────┘
```

**为什么第 2 层（型号词）是主战场**：我抽查了 `QCY HT05`、`SoundPEATS Air4 Lite` 这类词，现在占位的多是 versus.com、gadgets360、什么值得买这类**聚合页或弱内容页**，没有一个是认真的英文评测。这类词搜索量不大，但**搜索的人已经在挑具体型号，离下单只差一步**，而且新站用内容质量就能竞争过。

---

## 三、关键词 → 页面映射（一个页面只打一个主关键词）

### 3.1 分类页（12 个，全部有独立导语正文）

| 页面 | 主关键词 | 页面标题 |
| --- | --- | --- |
| `/category/tws-earbuds/` | best budget tws earbuds | Best Budget TWS Earbuds — 10 Shenzhen Picks |
| `/category/smart-watches/` | budget smartwatch | Budget Smartwatches Worth Buying — 10 Picks |
| `/category/power-banks/` | portable charger / power bank | Best Portable Chargers & Power Banks — 10 Picks |
| `/category/phone-cases/` | magsafe phone case | Phone Cases & MagSafe Accessories — 10 Picks |
| `/category/chargers/` | 65w gan charger | GaN Chargers, Cables & Wireless Pads — 10 Picks |
| `/category/keyboards/` | budget mechanical keyboard | Budget Mechanical Keyboards — 10 Picks |
| `/category/speakers/` | portable bluetooth speaker | Portable Bluetooth Speakers — 10 Picks |
| `/category/smart-home/` | smart plug / led strip | Smart Plugs, LED Strips & Smart Home — 10 Picks |
| `/category/car-accessories/` | dash cam / car phone mount | Car Accessories That Actually Help — 10 Picks |
| `/category/gaming/` | budget gaming mouse | Budget Gaming Gear — Mice, Headsets & Pads |
| `/category/wearables/` | fitness tracker | Fitness Trackers & Smart Scales — 10 Picks |
| `/category/gadgets/` | mini projector | Creative Gadgets & Mini Projectors — 10 Picks |

每页有 **400–560 字符的独立英文导语**（讲这个品类该看哪些参数、哪里有坑），不是模板句，避免重复内容。

### 3.2 商品页（120 个，自动按规则生成）

- 主关键词 = **`{品牌型号} review`** / **`{品牌型号} specs`**
- 标题规则：取真实商品名前 48 字符 + `— Review & Specs`，关键词永远在最前面
- 正文包含：规格表、3 条优点、2 条缺点、主编评语、2 个购买入口、同品类相关指南链接
- 结构化数据：`Product`（含 SKU=ASIN、brand、additionalProperty 规格）+ `BreadcrumbList`

### 3.3 指南页（8 篇，打信息型词）

| 页面 | 主关键词 |
| --- | --- |
| `/guides/buying-from-huaqiangbei/` | buying tech from huaqiangbei |
| `/guides/best-tws-earbuds-under-25/` | best tws earbuds / earbuds specs |
| `/guides/power-bank-buying-guide/` | how to choose a power bank |
| `/guides/gan-chargers-explained/` | what is gan charging |
| `/guides/smart-watch-value-guide/` | budget smart watch |
| `/guides/mechanical-keyboard-first/` | first mechanical keyboard |
| `/guides/phone-accessories-that-matter/` | phone accessories worth buying |
| `/guides/smart-home-starter/` | smart home starter kit |

### 3.4 首页与关于页

- 首页：`huaqiangbei electronics` / `china shenzhen huaqiangbei electronics`（品牌词占位，避免与其他页抢词）
- 关于页：`about huaqiangbei electronics`（信任页，同时承载联盟披露）

### 3.5 新闻页（持续更新型页面）

- `/news/`：`huaqiangbei news` / `shenzhen electronics news` / `huaqiangbei market update`
- 该页主打「时效性 + 行业背景」，不是商品转化页；价值在于给整站补充与华强北主题高度相关的英文内容，
  并为首页、指南页提供内链出口。
- 每 6 小时由 GitHub Actions 抓取公开 RSS 并重建静态页，sitemap 标 `hourly`；
  只存标题、来源、日期、原文链接，正文与图片一律不落地，规避版权风险。
- 页面带 `CollectionPage + ItemList` 结构化数据；标题一律 `nofollow` 指向原媒体。

---

## 四、这次做了哪些技术优化

**收录基础**
- 151 个页面服务端预渲染成静态 HTML（`tools/prerender.mjs`）
- 干净目录式 URL：`/p/{id}/`、`/category/{id}/`、`/guides/{id}/`，不再用 `?p=`
- 旧地址全部保留跳转桩 + `noindex`，无死链、无重复内容
- `sitemap.xml` 151 条，带 `<lastmod>` 与分级 `<priority>`
- `robots.txt` 屏蔽站内搜索页与所有 `?` 参数地址
- `.nojekyll` 已加，避免 GitHub Pages 的 Jekyll 干扰

**逐页 SEO**
- 每页唯一 `<title>`（全部 146 个页面标题零重复，已用脚本校验）
- 每页唯一 `<meta description>`，长度 130–175 字符
- 自指 `<link rel="canonical">`（绝对地址）
- OG + Twitter Card（商品页 `og:type=product`）
- 每页恰好一个 `<h1>`，`<h2>` 分层（34 类检查项全部通过）

**结构化数据**
- 首页：`Organization` + `WebSite`（含 `SearchAction`，可争取站内搜索框富媒体）+ `ItemList`
- 分类页：`CollectionPage` + `ItemList`（列出全部商品）+ `BreadcrumbList`
- 商品页：`Product` + `BreadcrumbList`
- 指南页：`Article` + `BreadcrumbList`

**站内内链（决定抓取深度）**
- 每页可见面包屑：首页 / 全部商品 / 分类 / 商品
- 页脚固定列出全部 12 个分类（全站导流，120 个商品页到分类页只需一跳）
- 分类页 ↔ 相关指南互链；商品页附「买前必读」指南
- 每个商品页链到同品类另外 4 件商品

**性能（影响收录与排名）**
- 商品图按场景取尺寸：卡片 `_AC_SL500_`、详情页 `_AC_SL1000_`，不再一律拉 1500px 原图
- 详情页主图 `loading="eager" fetchpriority="high"`，其余 `loading="lazy"`
- 加 `preconnect` 到 `m.media-amazon.com`
- `app.js` 从每页内联改为外部引用（可缓存，单页体积降到 15–40KB）

**内容质量**
- 12 个分类从模板句改写为独立导语
- 首页 H1 从「Curated for you」改为「Curated from Huaqiangbei」，补上主关键词

---

## 五、上线后你必须做的（决定能不能被收录）

技术就绪只是入场券，**搜索引擎不会自己发现新站**。下面几步是必须的，按顺序做：

### 1. Google Search Console（最重要）

1. 打开 <https://search.google.com/search-console>
2. 选「网址前缀」，填 `https://gzxyc.github.io/`
3. 验证方式选 **HTML 标记**，复制形如 `<meta name="google-site-verification" content="XXXX">` 里的**那串 XXXX**
4. 把它填进 `content/site.json` 的 `verification.google`，然后重新构建并推送：
   ```bash
   npm run build && npm run check
   git add -A && git commit -m "填入 Google 站点验证码" && git push
   ```
   等 GitHub Pages 构建完成（约 1 分钟）再回 Search Console 点「验证」
5. 验证通过后：左侧 **索引 → 站点地图** → 提交 `sitemap.xml`
6. 左侧 **网址检查** → 分别输入首页和 3 个商品页 → 点「请求编入索引」（能加快首次抓取）

> 填 `verification.bing` 可同时拿到 Bing 的验证码，Bing 现在给 ChatGPT 等提供搜索数据，价值比以前高。

### 2. Bing Webmaster Tools

<https://www.bing.com/webmasters> → 可以直接从 Google Search Console 一键导入站点，省去重新验证。导入后同样提交 `sitemap.xml`。

### 3. 别做的三件事

- **不要**用网上那些「一键提交 500 个搜索引擎」的工具，会带来垃圾反链。
- **不要**短时间内批量制造外链（论坛签名、评论链），新站会被判定为操纵排名。
- **不要**让站内搜索页被收录（已用 `noindex` 挡住，不要改）。

---

## 六、预期与现实

诚实说明，避免你产生错误期待：

- **收录**：sitemap 提交后，首页和分类页通常 1–7 天进索引；120 个商品页因为数量多、权重低，可能需要 **2–4 周**陆续收录。这是正常速度，不是出了问题。
- **排名**：新站没有外链、没有品牌信号，短期内**不可能**排到 `power bank`、`wireless earbuds` 这类大词首页，那些位置被 The Verge、Wirecutter、Amazon 自己占着。
- **能打的位置**：型号词（`QCY HT05` 这类）和「品类+预算」长尾。这类词竞争者是聚合站和机器翻译稿，认真写的英文内容有机会。
- **佣金的现实路径**：靠长尾词的零散流量积累，而不是靠一个大词爆量。

## 七、后续增长动作（按性价比排序）

1. **每周新增 1–2 篇指南**，专门回答「{型号} 值得买吗」这类问题词——这是新站最快拿到自然流量的方式。
2. **给已收录的商品页补外链**：在 Reddit 相关版块、Quora 回答里以「我整理了一份对比」的方式自然提及（不要刷）。
3. **商品页增加「对比」内链**：把同品类商品两两成对，写「A vs B」段落，能吃到大量 `X vs Y` 长尾词。
4. **持续更新 `updated` 字段**：sitemap 的 `<lastmod>` 变了，谷歌会重新抓取，对老页面维持权重有效。
5. **观察 Search Console 的「效果」报告**：出现展示但点击率低的关键词，说明标题/描述该改；有展示无排名的，说明内容深度不够。

---

## 八、日常维护命令

```bash
npm install            # 首次
npm run build          # 改完 content/ 里的 JSON 后必须跑，否则线上还是旧 HTML
npm run check          # SEO 体检，必须全绿再推送
npm run verify         # 构建 + SEO 体检 + 数据合规校验，一次做完
node tools/fetch_news.mjs --selftest   # 新闻解析器自检（不联网、不写文件）
node tools/fetch_news.mjs              # 手动抓新闻；失败或条数过少会保留旧数据

python -m http.server 8123   # 本地预览 http://127.0.0.1:8123/
```

**换域名时**：只改 `content/site.json` 的 `url`，再 `npm run build`，
canonical、OG、sitemap、robots 会全部同步更新。

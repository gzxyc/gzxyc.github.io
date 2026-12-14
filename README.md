# 中国深圳华强北电子产品 — 华强北电子选品站

一个以**盈利为目标**的纯静态跨境导购站，垂直定位**深圳华强北电子产品**，通过 **Amazon Associates（亚马逊联盟）** 赚取推广佣金。
全站 120 件商品 / 12 大品类 / 8 篇选购指南，带搜索、筛选、排序和完整的联盟追踪链路。

本站不直接收款、不碰物流、不生产商品内容——只做选品、比对和导购，成交与售后都在亚马逊完成，你赚佣金。

---

## ⚠️ 合规红线（亚马逊联盟与速卖通最大的不同）

亚马逊联盟政策**严禁第三方网站自行展示商品的价格、折扣、销量、评分和评论数**——这些数据只能由亚马逊页面呈现。
因此本站刻意做了如下设计，**这些是硬性要求，不要改回去**：

- 站内**没有任何手写价格、划线价、折扣标签、月销量、星级评分、评论数**；
- 所有购买按钮统一写 **"View on Amazon / Check price on Amazon"**，把访客送到亚马逊看实时价格与评价；
- 商品图片直接引用**亚马逊官方商品图**（`m.media-amazon.com` 直链，符合联盟规则：联盟图应引用亚马逊图床而非下载到自己服务器），并以本站自绘的品类示意图作加载失败时的兜底；
- 页脚与详情页保留亚马逊要求的披露语：**"As an Amazon Associate I earn from qualifying purchases."**；
- 购买链接带 `rel="sponsored"` 标记。

违反上述任一条都可能导致亚马逊警告、追回佣金甚至封号。

---

## 站点现状

| 项目 | 情况 |
| --- | --- |
| 站名 | 中国深圳华强北电子产品（英文正式名：China Shenzhen Huaqiangbei Electronics；页头显示 CHINA · SHENZHEN / Huaqiangbei Electronics） |
| 定位 | 受华强北启发的深圳电子产品选品与导购，成交在亚马逊 |
| 商品 | 120 件，12 大品类（耳机/手表/充电/手机壳/充电器/键盘/音箱/智能家居/车载/游戏/穿戴/创意数码） |
| 内容 | 8 篇选购指南（600–870 词/篇，含 FAQ）+ 120 条差异化商品文案 |
| 新闻 | `/news/` 华强北英文新闻聚合：只存标题/来源/日期/原文链接，定时自动刷新，全静态 |
| 合规页 | 隐私政策 / 使用条款 / 联盟披露 / 编辑方针 / 联系方式 / FAQ（Amazon 审核与 E-E-A-T 必需） |
| 功能 | 全站搜索、分类筛选、4 种排序、深浅主题、响应式 |
| SEO | **151 个页面全部服务端预渲染成静态 HTML**（爬虫不执行 JS 也能读到全文）；干净目录式 URL；逐页唯一 title/description/canonical；Product / Article / BreadcrumbList / ItemList / Organization / WebSite / WebPage / FAQPage 结构化数据（新闻页另带 ItemList）；sitemap 含 lastmod |
| 成交设计 | 原创规格比对、优缺点、评语、多处购买入口、联盟披露；价格/评价交给亚马逊呈现 |
| 图片 | 亚马逊官方商品图直链（每件商品对应真实 ASIN，名/图/链接三者一致），失败时回退本地品类示意图 |
| 佣金 | 双层追踪（商品专属 affLink + 全站 Tracking ID / tag），当前为**占位符，未配置前无佣金** |
| 托管 | 纯静态产物，任何静态托管平台都能直接放（`node_modules` 只是构建期依赖，不上线） |

**⚠️ 最重要的一件事**：现在所有购买链接里是占位符 `YOUR_TRACKING_ID`，
**不配置就拿不到佣金**。请先读 **[佣金配置指南.md](佣金配置指南.md)**，注册亚马逊联盟并配好。

---

## 页面结构（全部是预渲染出的静态目录式 URL）

| URL | 页面 |
| --- | --- |
| `/` | 首页：Hero + 搜索 + 3 卖点 + 12 品类 + 精选 + 最近上架 + 指南 + CTA |
| `/category/` | 全部 120 件商品 |
| `/category/{品类ID}/` | 12 个分类落地页（含独立导语正文，每页一个主关键词） |
| `/p/{商品ID}/` | 120 个商品详情页（规格、优缺点、评语、双购买按钮、相关指南） |
| `/guides/` | 指南列表 |
| `/guides/{指南ID}/` | 8 篇选购指南正文 |
| `/news/` | 华强北英文新闻聚合页（自动更新，含 ItemList 结构化数据，sitemap `hourly`） |
| `/about/` | 关于 + 联盟披露摘要 + 联系方式 |
| `/faq/` | 常见问题（带 FAQPage 结构化数据，可拿问答富摘要） |
| `/editorial/` | 编辑方针：选品标准、核实范围、AI 使用说明、更正流程 |
| `/disclosure/` | 联盟披露（FTC / Amazon 要求的独立页面） |
| `/privacy/` | 隐私政策（含 Amazon 联盟 Cookie 说明） |
| `/terms/` | 使用条款 |
| `/contact/` | 联系方式（真实可达邮箱） |
| `/search/?q=` | 站内搜索（`noindex`，不进 sitemap） |
| `/404.html` | 自定义 404 |

**旧地址全部保留跳转**：`product.html?p=`、`guide.html?g=`、`category.html?c=`、`guides.html`、`about.html`、`search.html`
都会用 JS 跳到对应的新目录式地址，并标 `noindex`，不会产生死链或重复内容。

---

## 目录与职责

| 路径 | 作用 |
| --- | --- |
| `content/site.json` | 站名、卖点、导航、联盟配置（`trackingId` / `linkTemplate` / `searchTemplate`） |
| `content/products.json` | 120 件真实在售商品（真实 ASIN + 官方图直链 + 规格 + 优缺点 + 评语），**无价格/销量/评分字段** |
| `content/categories.json` | 12 个品类 |
| `content/guides.json` | 8 篇选购指南（正文 + `faq` 数组，FAQ 会同时渲染成页面区块与 FAQPage 结构化数据） |
| `content/pages.json` | 6 个合规/信任页的正文（隐私、条款、披露、编辑方针、联系、FAQ） |
| `content/news.json` | 新闻抓取产物（标题/来源/日期/原文链接/原创背景句），由 `fetch_news.mjs` 生成，**不要手改** |
| `assets/js/app.js` | 全站渲染、搜索、排序、追踪链接生成、图片兜底。**构建期被 jsdom 调用生成静态 HTML，运行期只挂交互**（`body[data-prerendered="1"]`） |
| `assets/css/style.css` | 全站样式（中国红主色、深浅主题） |
| `assets/images/` | 12 张品类示意图（兜底用）+ favicon.svg + favicon-32.png + apple-touch-icon.png |
| `tools/prerender.mjs` | **构建脚本**：预渲染 151 个页面 + 注入 SEO 标签与 JSON-LD + 生成 sitemap/robots/404/跳转桩 |
| `tools/fetch_news.mjs` | **新闻抓取**：公开 RSS → 英文/时效/相关性/去重过滤 → `content/news.json`；源失败或条数过少时不覆盖旧数据 |
| `.github/workflows/news.yml` | **定时更新**：每 6 小时抓新闻 → 重建静态页 → 自动提交推送；访客端始终只读静态 HTML |
| `tools/check_seo.mjs` | **SEO 体检**：标题唯一性、canonical 自指、JSON-LD 合法性、死链、h1 唯一、sitemap 一致性 |
| `tools/check_data.cjs` | 数据合规校验（ASIN 格式、官方图直链、`tag=` 归因） |
| `tools/clean_content.cjs` | **内容清洗 + 文案重写**：清脏规格、清伪品牌、从标题补真实参数、调用文案引擎重写 pros/cons/verdict |
| `tools/copy_engine.cjs` | **文案引擎**：按「品类 → 商品类型」分流，只写可追溯的性能断言，缺什么就写「页面没写什么」 |
| `tools/copy_context.cjs` | **品类常识句库**：真实特征不足时补版面，只写品类共性判断，不猜测具体商品能力 |
| `tools/gen_seed.py` / `gen_guides.py` | 早期一次性脚本（**勿再运行**，会写回违规价格字段或覆盖现有文案） |
| `SEO优化说明.md` | **关键词策略、页面关键词映射、Search Console 提交步骤** |
| `佣金配置指南.md` | **如何注册亚马逊联盟、拿 Tracking ID、配置佣金** |

---

## 数据维护

所有内容都在 `content/` 的 JSON 里。**改完内容必须重新构建**，否则线上还是旧的静态 HTML：

```bash
npm install          # 首次：装构建依赖 jsdom
npm run build        # 预渲染全部页面 + 重写 sitemap/robots
npm run check        # SEO 体检，必须全绿再推送
```

商品/分页/指南增删后，`sitemap.xml` 的 URL 列表会跟着自动重算，不用手改。
**站点地址只写在 `content/site.json` 的 `url` 字段**，换域名改它再 `npm run build` 即可
（canonical、OG、sitemap、robots 会全部同步）。

**填入真实商品**（三步）：
1. 在亚马逊找到对应商品，复制它的 **ASIN**（商品页 URL 里 `/dp/` 后面那 10 位字符），填进该商品的 `asin` 字段；
2. 核对 `name`、`specs`、`pros`、`cons`、`verdict` 与实际商品一致；
3. （可选，最准）在亚马逊联盟后台用 SiteStripe 生成带 tag 的专属链接，填进 `affLink`。

**不要**把价格、销量、评分、评论数字写进商品 JSON——这是亚马逊联盟的红线。

### ⚠️ 三个会覆盖手写文案的脚本

`tools/clean_content.cjs`、`tools/copy_engine.cjs`、`tools/copy_context.cjs` 是一套
**批量重写商品文案**的工具链，跑一次会把 `products.json` 里全部 120 件的
`specs` / `pros` / `cons` / `verdict` 重新生成。

- 改单件商品的文案 → 直接改 `products.json`，**不要**再跑 `clean_content.cjs`；
- 改全部商品的句式 → 改 `copy_engine.cjs` 或 `copy_context.cjs`，再重跑；
- 跑之前先备份：`cp content/products.json /tmp/products.bak.json`；
- 想先看结果不落盘：`node tools/clean_content.cjs --dry`。

文案引擎有一条硬规则：**只允许写能从 `specs` / 商品名里核实的性能断言**，
拿不准的一律写成「这个页面没标注 X」。新增句式时请继续遵守，
否则会出现「20W 充电器能给笔记本满速供电」这类事实错误，
对测评站是致命的信任损失。

---

## 新闻模块：自动更新与版权边界

`content/news.json` 由 `tools/fetch_news.mjs` 自动生成，`.github/workflows/news.yml`
每 6 小时跑一次：抓公开 RSS → 过滤 → 重建 151 个静态页 → 提交回仓库。
因此**访客拿到的是纯静态 HTML**，没有运行时请求、没有 API Key、没有数据库，
换任何静态托管平台都能直接跑（只有 GitHub 上靠 Actions 定时刷新内容）。

版权处理是刻意的保守设计：

- 只存 RSS 里公开存在的**标题、媒体名、发布日期、原文链接**；
- **不抓正文、不抓图片、不做镜像**，每页配的「背景提示」是本站原创句库；
- 标题一律 `target="_blank" rel="nofollow noopener noreferrer"` 指向原媒体；
- 中文标题直接丢弃，只保留英文，且必须真的提到华强北/深圳电子产业；
- 页面底部声明版权归原作者，并提供移除请求入口。

想手动刷新：`node tools/fetch_news.mjs && npm run build`。
想改频率：改 `news.yml` 里的 `cron`。想停掉：把 `.github/workflows/news.yml` 删掉即可，
站点会继续显示最后一次抓取的静态内容。

## 上线清单

1. [ ] 按 [佣金配置指南.md](佣金配置指南.md) 注册 Amazon Associates、填好 Tracking ID（`site.json` 的 `affiliate.trackingId`）
2. [ ] 抽查购买按钮链接，确认带 `tag=你的ID`
3. [ ] 逐步把种子商品的 `asin` 换成真实 ASIN（未填时会自动用商品名在亚马逊搜索并带 tag，链接仍有效）
4. [ ] 确认亚马逊联盟后台已报备本站域名并通过审核（一般 1–3 个工作日）
5. [ ] 淘宝/社媒引流时只分享本站链接，不要在邮件里直接发亚马逊联盟链接（违反亚马逊规则）
6. [ ] 换域名时改 `content/site.json` 的 `url`，再 `npm run build` 重新生成 canonical/sitemap/robots
7. [ ] 推送到任意静态托管平台（当前托管在 GitHub Pages：`https://gzxyc.github.io/`）
8. [ ] 确认 `site.json` 的 `email` 是真实可用邮箱
9. [ ] **按 [SEO优化说明.md](SEO优化说明.md) 把站点提交到 Google Search Console 与 Bing，提交 `sitemap.xml`**

---

## 技术约束

- 产物是纯静态 HTML/CSS/JS，无框架、无运行时依赖；页面内的资源路径按层级用相对前缀（`data-root`）计算，站点放根目录或子目录都能跑
- **构建期渲染、运行期不重绘**：`app.js` 检测到 `data-prerendered="1"` 时只挂交互（主题、菜单、排序），不会冲掉预渲染内容
- 链接一律用目录式干净 URL，`url*()` 函数统一生成，不要在页面里手写 `.html` 链接
- 图片直接引用亚马逊官方图直链，卡片取 `_AC_SL500_`、详情取 `_AC_SL1000_`，加载失败依次回退原图 → 本地品类示意图
- 联盟披露与 `sponsored` 标记是亚马逊联盟合规要求，**不要删**
- 归因机制：亚马逊按 `tag` 记录全站 cookie（24 小时），访客点击任一链接后 24 小时内在亚马逊的下单都可能计佣

## 本地预览

```bash
python -m http.server 8123
# 打开 http://127.0.0.1:8123/
```
预渲染后每个 URL 都是真实文件，直接访问 `http://127.0.0.1:8123/p/tws-earbuds-01/` 也能看到完整页面（不依赖 JS 渲染）。

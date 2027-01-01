# EvanderWang.github.io
My personal website, digital garden and travel journal.

# Evander Wang 网站维护手册

英文首页使用 `/`，简体中文首页使用 `/zh/`。本文路径均相对于网站根目录。仓库是 `yishunw977-tech/EvanderWang.github.io`，GitHub Pages 项目地址预计为 <https://yishunw977-tech.github.io/EvanderWang.github.io/>。它与 `yishunw977-tech.github.io` 用户主页仓库不同。

站点以 Astro、TypeScript 和 Tailwind CSS 静态构建。搜索、主题、地图、筛选、目录和相册使用浏览器原生交互，地图按需加载 D3、TopoJSON 与 Natural Earth 数据。无需运行服务端应用或配置付费密钥。页面不会主动上报访问数据。主题和语言保存在本机，浏览器禁用本地存储时也可通过链接切换语言。

## 第一次部署

1. 在 GitHub 仓库的 **Settings → Pages → Build and deployment → Source** 选 **GitHub Actions**。检查 **Actions** 已启用。首次切换前请确认不会替换其他线上站点。
2. 审阅开发分支 `feat/evander-archive` 与 `main` 的差异。合并后才触发正式部署。打开 **Actions → Check and publish the archive**。如在合并后才启用 Pages，可选择 **Run workflow → main**。
3. 等待 `build`、`deploy` 和 `timestamps` 成功，检查部署任务给出的地址、中文页、`rss.xml` 和 `sitemap-index.xml`。Pull Request 仅执行构建检查。依赖用 npm 锁文件固定，工作流使用固定的官方 Action 提交。
4. 只有时间回写任务使用 `contents: write`。部署任务仅请求 `pages: write` 和 `id-token: write`，其余任务只读仓库。若组织或分支规则禁止直接写入，前台仍可从 Git 历史生成时间，但 CMS 内时间列可能过期。保持现有保护规则，按仓库策略授权受信任的写入流程。不要在网页或仓库中填令牌。

### 从交付的 Git bundle 恢复开发分支

若开发分支尚未推送，可以给当前 GitHub 连接授予该仓库的访问权后重试。也可以把 `EvanderWang.bundle` 放在本地 Git 客户端可读取的位置，在具备该仓库写权限和工作流文件写权限的账户下执行以下命令。最后一步仅向开发分支提交，不会强制覆盖远端引用。

```sh
git clone --branch feat/evander-archive EvanderWang.bundle evander-site
cd evander-site
git remote set-url origin https://github.com/yishunw977-tech/EvanderWang.github.io.git
git fetch origin
git diff --stat origin/main...HEAD
git push --set-upstream origin HEAD:refs/heads/feat/evander-archive
```

在 GitHub 中选择 **Compare & pull request**，确认目标分支为 `main` 后进行审阅。普通源码 ZIP 也可在本地运行，但恢复时间历史时应使用完整的 Git 仓库或 bundle。

## 登录和日常发布

- 在手机或电脑上打开 [Pages CMS](https://app.pagescms.org/)，使用 **Sign in with GitHub**。首次按提示安装 Pages CMS GitHub App，选择仓库所有者并只授予本仓库访问权。它与让编程助手推送代码的连接分开授权。
- 在 Projects 打开 **EvanderWang.github.io → main**，或从网站 `/admin/` 进入。后台根据根目录的 `.pages.yml` 生成编辑器，授权后由 Pages CMS 写入 GitHub。若主分支还没合并配置，请先选开发分支核对表单。无需自动重新生成配置。
- 手机可将管理入口添加到主屏幕。**Articles → New entry**，填写标题、英文小写短链接、语言、分类、摘要和正文。可上传封面、设置标签和 Featured。Markdown 的数学公式、代码块可用 Source 模式编辑。文章正文建议从二级标题开始。
- Draft 默认打开。发布时关闭 **Draft** 并保存，核对 GitHub 中的提交和 Actions 状态。等时间回写完毕再刷新编辑器，避免在过期表单里继续保存。站点只渲染明确写入 `draft: false` 的条目。没有排期发布功能。
- 编辑已有记录后保存即可更新。删除前先备份。如只需下架，重新打开 Draft 后保存。删除文件不会清除 Git 历史、他人副本或缓存。
- 同一篇文章的中英文稿使用不同的 slug、不同的语言和相同的 **Translation key**。未配对时只切换界面语言并保留原文，系统不代写译稿。修改 slug 会改变公开地址，建议长期保持不变。
- **Projects** 支持概述、动机、技术栈、截图、挑战、收获、GitHub 和演示地址。勾选 Featured 才会进入首页精选。**Bookshelf** 支持书籍、电影、纪录片、状态、评分和笔记。没有相关内容时，首页隐藏最近内容列表，统计仅基于公开条目。

## 补录旅行

在 **Travel → New entry** 填写标题、slug、目的国家或地区、大洲、城市和实际旅行日期。国家采用 ISO 两字母代码，表单显示名称。每次到访独立保存，即使目的地相同也请使用新条目。国家数按代码去重，城市数按国家代码和城市名去重。跨年旅程按开始年份归档，年份筛选和时间轴均使用实际开始时间。

| 记得的精度 | Travel date precision | Actual start 输入示例 | 规则 |
| --- | --- | --- | --- |
| 年 | year | `2016` | 只显示年份 |
| 月 | month | `2016-07` | 只显示年月 |
| 日 | day | `2026-07-12` | 结束日也精确到日时计算天数 |

结束时间可留空，填写时使用同样的精度。开始和结束为同一天时算 1 天。测试中 2026 年 7 月 12 日至 16 日为 5 天，即使首次提交公开版本是 12 月 30 日。上述数据仅用于说明。代码不会自动建旅行记录。只有确切的往年出发日会在访客本地对应月日触发 **On this day**。默认按最近到访排序，也可选择最近发布、最早到访或最近更新。

地图与地球仪使用简化的地理边界。小岛和未单列的部分地区用概略位置标注，地图不表示政治立场。移动端和较低并发能力的设备优先列表，可手动开启地图。点击地区筛选相关记录，再次点击或清空筛选即可恢复。发布前请确认行程已经结束。

## 照片和明信片

1. **上传之前**在本地导出清理过的副本，遮挡姓名、详细地址、私人消息、条码、二维码、追踪号码和学校等定位信息，并去除 GPS、EXIF。不要上传需要保密的原件。媒体上传本身就可能产生一次公开提交。
2. 在封面、正文、Gallery、Screenshots 或 Media Library 中上传 JPEG、PNG、WebP 或 AVIF，每张不超过 10 MB。CMS 随机命名文件，写入 `content/media/`。正文可用 `![描述](/media/文件名.jpg)`。不要手动加仓库路径。构建会按需生成最长 1680 像素宽的 WebP 版本，移除元数据并添加响应式来源。远程嵌入图片和原始 HTML 不会直接渲染。不要把原图放在 `public/`。
3. 在 **Postcards** 选择 Received 或 Sent，填写对方国家或地区和可公开的城市，上传正面、邮票、邮戳。寄出与收到日期可分开填写，两者齐全才计算相差的天数，寄出当天收到为 0 天。收到的卡按收到年份归档，寄出的卡按寄出年份归档，缺失时使用另一实际日期。可填写距离、说明、收藏集和标签。
4. 如希望展示邮路，填写另一端的国家或地区。只画两国概略位置之间的示意线。留空则不画线路。点击照片放大，点标题查看详情。

**公开仓库不提供私密草稿。** Draft 只影响网站、搜索索引、RSS、统计和站点地图。公开 GitHub 的文件、历史提交和上传图片仍可被阅读。真正私密的内容请在受控的离线工具中准备。原图中的可见敏感文字不会被构建自动识别或打码。

## 个人信息与备份

- 在 **About** 修改首页问候、三行标语、简介、兴趣、学习经历、技能和 Aspirations。后缀 Zh 为简体中文。留空的技能列表不会显示。**Now** 独立维护近期学习、阅读、开发、关注内容，更新时间自动生成。
- 在 **Site Settings** 修改站名、公开 GitHub、邮箱和其他 HTTPS 链接。留空即隐藏。初始只配置了仓库所有者的公开 GitHub 地址。
- 备份应保留提交历史。在自己的安全存储中执行以下命令，保存镜像和 bundle，并另存 GitHub 中的 Pages、自定义域名、权限与 DNS 设置。仓库之外的设置不包含在 Git 备份中。

```sh
git clone --mirror https://github.com/yishunw977-tech/EvanderWang.github.io.git evander-backup.git
git -C evander-backup.git bundle create ../evander-backup.bundle --all
git -C evander-backup.git bundle verify ../evander-backup.bundle
```

以后备份先运行 `git -C evander-backup.git remote update`，再以新文件名创建 bundle。恢复时 `git clone evander-backup.bundle evander-restored`。误发密钥应先撤销密钥，误发个人信息应先停止公开并按 GitHub 的敏感数据清除流程处理。

## 绑定独立域名

没有独立域名也可用免费的 GitHub Pages 地址。已有域名时先在 GitHub 验证所有权，随后在 **Settings → Pages → Custom domain** 填入域名。子域名的 CNAME 指向 `yishunw977-tech.github.io`，不要附带仓库路径。根域的 A、AAAA 或 ALIAS 按 GitHub 当时的官方文档设置。证书就绪后开启 Enforce HTTPS。

在 **Settings → Secrets and variables → Actions → Variables** 添加普通仓库变量 `SITE_URL`，例如 `https://www.example.com`。选择 **Run workflow** 重建。此时使用根路径，并更新 canonical、Open Graph、RSS 与 sitemap。自定义 Actions 部署通过 Pages 设置管理域名。取消绑定时先移除指向 GitHub 的 DNS 记录，再调整 Pages 设置、删除变量并重新部署。

## 项目布局

| 路径 | 内容 |
| --- | --- |
| `.pages.yml` | Pages CMS 表单、共享字段、上传限制、只读时间与排序 |
| `content/{writing,travel,projects,postcards,bookshelf}/` | 每条记录一个 Markdown 文件，YAML 头保存元数据，正文是内容 |
| `content/{about,now,settings}.yml` | 简介、近况与公开联系方式 |
| `content/media/` | 清理过、可在公开仓库分发的上传文件 |
| `src/pages/` | 双语静态路由、详情和归档、搜索 JSON、RSS、404 |
| `src/layouts/`、`src/components/`、`src/styles/` | 布局、可复用组件、主题和响应式样式 |
| `src/lib/` | 日期、类型校验、Markdown、地图、检索与交互 |
| `scripts/` | Git 时间、路径、内容与媒体准备、静态预览 |
| `public/` | 插画、图标和许可证。生成的 media 子目录不进 Git |
| `tests/` | 内容契约、独立 Git 历史、跨路径浏览器测试 |
| `.github/workflows/pages.yml` | 构建、部署和时间字段同步 |

### 日期机制

Pages CMS 自动生成稳定的 UUID 文件名，修改标题和 slug 不改变 Git 路径。构建以完整仓库的 `git log --first-parent` 提交顺序为准，逐个检查相同 ID 的版本。首次出现 `draft: false` 的提交时间为 publishedAt，最后一次有效内容变更为 updatedAt，采用 UTC。重新下架和发布保留首发时间。日期表示首次标记公开的提交时间，可能早于 Pages 实际上线几分钟。自动回写只改时间字段，不计作新编辑。首页、文章归档和 RSS 使用 publishedAt，旅行和明信片使用各自的实际日期。

请保留 UUID、文件路径和完整 Git 历史，避免重写历史。工作流使用 `fetch-depth: 0`。构建直接从历史读取时间，无需等回写提交。只在 `main` 上运行的同步任务会检查远端是否已前进，绝不强推。由默认 GITHUB_TOKEN 产生的同步提交不会递归触发同一工作流。本地尚未提交的新增内容仅为预览使用文件修改时间。不要拿浅克隆或下载的源码 ZIP 重建历史。

### 开发与验证

推荐 Node.js 24 LTS，使用仓库的锁文件安装依赖。

```sh
npm ci
npm run dev
npm test
npm run check
npm run build
npm run preview
```

开发地址一般是 <http://localhost:4321/>，按终端实际端口访问。重新启动前可以通过 `npx astro dev stop` 停止后台开发进程。生产输出在 `dist/`。不要直接用 file 协议打开 HTML。脚本默认在本地使用根路径。在 Bash 下可用 `GITHUB_REPOSITORY=yishunw977-tech/EvanderWang.github.io npm run build` 模拟项目仓库发布。用户主页仓库会自动用根路径。BASE_PATH 可在本地覆盖。

运行 `npm run build` 后运行 `npm run test:browser`。若缺浏览器，先 `npx playwright install chromium`，或设置 CHROMIUM_PATH。测试在 `test-results/` 下创建临时仓库和截图，不修改正式内容。检查六种宽度、中英文、主题、导航、搜索、地图、触屏、时间线、独立文章刷新、公式、代码、隐私过滤和媒体。CI 运行无需浏览器的测试、类型检查与生产构建。依赖升级时请复查 package.json 中 KaTeX、SVGO 解析依赖的安全版本覆盖，并重跑上述验证。

### 官方参考

[Pages CMS 快速开始](https://pagescms.org/docs/quick-start/) · [内容配置](https://pagescms.org/docs/configuration/content/) · [媒体](https://pagescms.org/docs/configuration/media/) · [日期字段](https://pagescms.org/docs/configuration/fields/date/) · [Astro 部署](https://docs.astro.build/en/guides/deploy/github/) · [GitHub Pages 工作流](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages) · [自定义域名](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site) · [Tailwind 与 Astro](https://tailwindcss.com/docs/installation/framework-guides/astro)

# 更新日志

本文件记录 DSH Dock 各版本的变更，新版本在上。格式固定为：版本标题（`## v<版本号> — <日期>`）+ 分类小节（新增 / 修复 / 变更 / 移除）。模板见 [docs/TEMPLATES.md](docs/TEMPLATES.md)。

## v0.1.1-rc.2.6.9 — 2026-08-22

官方 DSH 运行时升级到 0.1.1-rc.2，并新增 OpenCode Zen / Go 实时模型发现：每次用户主动刷新都读取当前 `/models`，目录外的新模型可以通过官方 Models 页面选择、保存和调用。

### 新增

- **OpenCode 实时模型发现插件**：新增内置 `dsh-desktop-opencode-models` Cordis 插件，只装饰官方 `llm-pi-ai` model-discovery 注册；`opencode` 与 `opencode-go` 每次刷新分别查询当前 Zen / Go endpoint，其他 provider 继续使用官方行为。
- **逐模型协议补全**：对实时目录中新出现、当前 pi-ai catalog 尚未收录的模型，使用 Models.dev provider 元数据补充模型自己的 wire protocol，不对整条混合协议 route 强制设置统一 `api`。成功解析的非敏感路由元数据写入 DSH Home 下的 bootstrap cache，确保保存后和重启后仍能通过官方 adapter 校验。
- **元数据源离线降级**：Models.dev API 与公开源码都不可达时，已成功取得的 OpenCode 实时列表不再被阻塞；目录外模型采用 OpenCode provider 声明的 OpenAI-compatible 默认协议，并在后续刷新继续尝试逐模型 override。

### 变更

- **官方 DSH 运行时升级 0.1.0-rc.8 → 0.1.1-rc.2**：同步获得 DeepSeek 视觉模型更新、Files API 图片上传与复用、按模型要求自动缩放和格式转换、Markdown 表格与交互优化，以及上游安全修复。
- **桌面 runtime 根依赖更新**：全部显式 `@deepseek-ai/dsh*` 包锁定到 0.1.1-rc.2，并补充新版 pi-ai adapter 所需的 `@deepseek-ai/dsh-authorization`；打包后端继续使用 Node.js 24.18.1。
- **内置插件 runtime exports 扩展**：除 `@deepseek-ai` 外，部署期也向内置宿主插件暴露官方 adapter 使用的 `@earendil-works` scope，不在插件目录复制依赖。
- **九插件规范化整改**：所有正式插件统一采用固定 README 契约、host/client 测试、逻辑分区和分发一致性门禁；检查器会阻止 hash 类选择器、官方 DOM 根劫持、`!important`、服务方法替换与 localStorage 持久化回归。
- **Workbench 改用官方扩展面**：右侧工作台从修改 ConversationRoot Grid 迁移到 `shell.overlay`，开合按钮继续使用 `conversation.session.header.utilities`，不再查询或改写官方对话 DOM。

### 修复

- **启动时报 `exports is not defined`**：OpenCode 插件的最小 client half 改为符合当前 ModuleLoader 契约的显式 CommonJS facade，不再引用未定义的顶层 `exports`。
- **原生 OpenCode / OpenCode Go 刷新仍返回旧目录**：官方 discovery 对 pi-ai 已知 provider 会直接返回安装时 catalog；插件现在只对两个明确 route 绕过该短路并请求实时 `/models`。
- **采用新模型时保存报 `needs an api`**：目录外候选在进入官方设置写路径前补齐逐模型协议，保留同一路由中 `openai-responses`、`openai-completions`、Anthropic 与 Google 模型各自的 wire protocol。
- **Models.dev 不可达导致刷新失败**：辅助元数据网络失败不再覆盖已成功的 OpenCode listing；API key、Authorization header 和 credential store 内容均不进入日志或持久化元数据。
- **功能增强局部失败**：子插件开关改为逐项加载和 `Promise.allSettled` 保存，只提交变更项；失败行不再阻断其他插件，成功后无需刷新页面。
- **文件插件越界接管**：删除对 `workspaces.openPath` 的运行时替换以及自建系统打开路由；六类 viewer 全部注册进工作台公开服务，未知类型只调用官方打开服务。
- **更新缓存误报**：过期缓存兜底增加 `fromCache` 标记，网络失败时明确提示缓存结果，不再误报“已是最新版本”；同时删除依赖官方 CSS-module hash 类名的侧栏布局覆盖。

### 移除

- **`dsh-desktop-ui`**：新版 DSH 已原生提供会话日志导出等能力，剩余功能依赖 hash 类、URL hash 与私有 DOM 的视觉覆盖，维护成本和升级风险高于价值。
- **`dsh-desktop-browser`**：未进入正式分发且功能未完成；与官方 Web 工具能力重叠，额外 WebContentsView 控制面带来不必要的安全和维护负担。

## v0.1.0-rc.8.6.8 — 2026-08-21

桌面端正式启用 `DSH Dock` 独立品牌，完成主图标、字标和辅助形象的统一，并补充项目与上游品牌关系说明。

### 新增

- **完整品牌资源**：新增透明主标记、常规与反色字标，以及重新绘制的单色线条鲸鱼辅助形象；启动页和 README 同步接入。
- **品牌说明文档**：明确 DSH Dock 是独立的非官方社区封装，说明品牌改动、素材使用边界和兼容性保留策略。

### 变更

- **应用品牌统一为 DSH Dock**：安装后的程序名、快捷方式、托盘提示、加载页、启动错误标题和更新设置说明统一使用新名称。
- **主图标改为终端 Dock 标记**：使用开放式终端框、命令提示符和向外延伸的底部轨道，强化桌面终端工具的产品识别度。
- **不再复用上游原品牌素材**：上游鲸鱼标识不再作为应用主图标或字标使用。这样可以降低用户将本项目误认为官方客户端或官方背书产品的可能性，并更清楚地区分上游软件与社区桌面封装的素材权属。新的辅助鲸鱼为独立重绘，仅作低权重装饰。
- **升级兼容保持不变**：内部 `appId`、GitHub 仓库和安装包文件名前缀继续保留，现有安装会沿用登记的安装位置和自动更新链路；全新安装默认目录使用 `DSH Dock`。

## v0.1.0-rc.8.6.7 — 2026-08-21

官方 DSH 运行时升级到 0.1.0-rc.8，桌面端同步采用独立品牌名称与图标，并修复 rc.8 下内置工作台插件延迟注册时可能重复安装的问题。

### 新增

- **可复现的 DSH 版本同步**：`sync:dsh` 新增 `DSH_VERSION` 选择器；默认继续跟随 npm `latest`，也可显式指定 `0.1.0-rc.8` 或 dist-tag。同步前会校验选择器、解析 npm 10 / npm 12 的版本输出，并将全部 DSH 运行时根依赖精确锁定到同一版本。
- **同步逻辑回归测试**：覆盖版本选择器、npm 输出兼容、依赖桶保持和桌面版本递增；CI / 发布流程在干净安装后新增完整依赖树校验。

### 变更

- **官方 DSH 运行时升级 0.1.0-rc.7 → 0.1.0-rc.8**：全部显式 `@deepseek-ai/dsh*` 依赖升至 rc.8。随上游获得 DeepSeek 原生多模态、图片附件贯通 slash command、文件 / 会话引用、Windows 持久 PowerShell、Codex / Claude Code 可安装 Provider 与命名实例、模型批量选择，以及请求重试、兼容网关和多项 Web UI 修复。
- **数据兼容策略不变**：桌面端继续使用现有 Web Profile 与 JSONL 会话持久化，没有启用 rc.8 的可选 SQLite 持久化层，因此普通用户升级无需迁移会话数据库；已自行启用 SQLite 插件的用户应先备份并按上游 v2 布局说明处理。
- **品牌呈现调整**：用户可见名称与快捷方式统一为 `DSH Desktop`，加载页、托盘与启动错误标题同步更新；官方鲸鱼标识替换为独立的终端窗口图标。为确保覆盖安装、Windows 通知和现有快捷方式升级连续性，内部 `appId` 保持不变。
- **构建依赖整理**：pnpm 11.21.0 → 11.22.0；移除未被项目直接使用的根 `node-gyp`，原生模块仍通过 `@electron/rebuild` 使用兼容版本；显式声明 React / ReactDOM 与 Squirrel Windows 构建 peer 根依赖。

### 修复

- **rc.8 延迟服务竞态**：文件、Git 与开发中的浏览器插件在配置收敛前等待 `desktop.workbench` 服务时，旧重试任务会在 disposer 之后继续执行，导致 `duplicate tab id`。重试现在持有可取消计时器并检查 disposed 状态，完整打包应用不再产生重复注册错误。
- **启动时误开系统浏览器**：rc.8 将 `dsh web` 改为默认打开浏览器；桌面端启动后端时现在显式传入 `--no-open`，只显示 Electron 应用窗口。
- **依赖锁文件标准安装兼容**：同步脚本仍可处理 DSH 复杂 peer 图，生成后的锁文件已用 Node.js 24 + npm 10 的标准 `npm ci` 与 `npm ls --all` 验证，不依赖开发机残留模块。

## v0.1.0-rc.7.6.6 — 2026-08-18

官方 DSH 运行时升级到 0.1.0-rc.7，并把两张设置卡片迁移到 rc.7 的 keyed 设置插槽契约；内置浏览器（dsh-desktop-browser）开发中暂不随安装包分发。

### 变更

- **官方 DSH 运行时升级 0.1.0-rc.6 → 0.1.0-rc.7**：全部 `@deepseek-ai/dsh*` 依赖升至 rc.7；node-pty 升至 1.2.0-beta.15（PTY 平台兼容性改善）、极简模式持久 Bash 卡顿修复、max-token 截断会话续跑修复、提问卡片折叠等官方更新随运行时生效。
- **设置卡片迁移到 rc.7 keyed 契约**：官方 0.1.0-rc.7 起 `settings.plugin.item` 由 list 槽改为**按 settings 命名空间 keyed**（插件可自行注册设置卡片）：
  - `dsh-desktop-features`：宿主半新增 `@deepseek-ai/dsh-settings` 命名空间登记（`desktop-features`，空 schema 作配对 key），client 卡片注册从 `id/order` 改为 `key: "desktop-features"`;
  - `dsh-desktop-ui`：宿主半登记 `desktop-ui` 命名空间（五键 boolean schema），`/api/desktop-ui/config` 优先读写设置存储，旧 `desktop-ui.json` 一次性种子并入 + 每次写入同步镜像（降级回旧版本不丢配置），无 settings 服务时退化为纯文件；client 卡片注册改为 `key: "desktop-ui"`。
- **依赖调整**：新增 `@deepseek-ai/dsh-settings`、`@deepseek-ai/schemastery`（宿主插件登记设置命名空间所需）。
- **构建脚本内置 Electron 下载镜像默认值**：新增 `scripts/electron-builder.mjs` 包装器，`dist` / `dist:offline` 经其启动 electron-builder——未设置环境变量时默认使用 npmmirror 镜像（`ELECTRON_MIRROR` / `ELECTRON_BUILDER_BINARIES_MIRROR`），GitHub 二进制被墙的网络下也能构建；已设置的环境变量优先。

### 修复

- **内置插件宿主半的运行时依赖解析**：`dsh-desktop-features` / `dsh-desktop-ui` 宿主半 import `@deepseek-ai/dsh-settings` 时，因插件部署在 `builtin-plugins` 下、Node 裸导入解析够不到运行时 node_modules，直接 `dsh web` 启动会报 `ERR_MODULE_NOT_FOUND`。部署期新增 `builtin-plugins/node_modules/@deepseek-ai` junction（指向运行时 `@deepseek-ai` 目录，运行时升级自动重建）。
- **`dsh-desktop-features` 宿主半重复导出**：`SETTINGS_NAMESPACE` 同时经 `export const` 与导出列表导出导致 `SyntaxError: Duplicate export`，已修复并补回归测试（`test/desktop-features-config.test.mjs`）。
- **设置卡片双兼容迁移桥**：`settings.plugin.item` 注册同时携带 `key` 与 `id`——槽位校验按声明种类走，rc.6 旧运行时声明 list 要求 `id`（否则 `requires options.id` 导致插件加载失败），rc.7 声明 keyed 要求 `key`、完全忽略多余 `id`；两个运行时的安装包都能正常注册并渲染卡片，官方运行时全线 rc.7 后 `id` 可移除。
- **修复桌面端启动失败（junction 路径 bug）**：`prepareBundledPlugins` 计算运行时 `node_modules` 根时，打包模式误用 `path.join(selectedRuntimeDirectory, 'node_modules')`，`selectedRuntimeDirectory` 实际指向 `runtime-cache/current/node_modules/@deepseek-ai/dsh`，得到 `…\dsh\node_modules\@deepseek-ai`（不存在）→ `ensurePluginRuntimeExports` 抛「Bundled runtime packages are missing」→ 桌面端每次启动都失败且安装版必现。统一改为 `path.dirname(path.dirname(selectedRuntimeDirectory))`（两种模式同一公式），已验证桌面端完整启动。
- **剪除不再分发插件在 web profile 里的引用**：某内置插件从安装包移除后（如暂不分发的 `dsh-desktop-browser`），其旧注册记录仍留在 `~/.dsh/profiles/web/package.json`（dependencies 的 `link:` 条目 + bundles 行），后端每次启动解析幽灵 link 而失败，且 profile 属用户数据、重装不清 → 无法恢复。部署期新增 `pruneBundledPluginReferences`：幂等移除所有不在当前分发包集合内的 `dsh-desktop-*` 引用（不触碰用户自建插件），并补回归测试（`test/builtin-plugin.test.mjs`）。

### 移除

- 内置浏览器（dsh-desktop-browser）暂不随安装包分发：`build.extraResources.plugins` 过滤器排除该目录；仓库源码保留，开发模式（`npm start`）仍会自动部署调试；`browser-controller.mjs` 纳入 `build.files` 打包（主进程静态 import 依赖）。

## v0.1.0-rc.6.6.5 — 2026-08-16

修复自动更新全流程在真实环境暴露的一系列问题（6.6.4 首次上线后经多轮实测定位），并完成弹窗 / 侧栏按钮的 UI 打磨。现状：安装版检测到新版本后**立即弹窗**（插件侧判定，不再依赖 electron-updater 的慢速检查）→「立即更新」开始下载并显示进度 → 下载完成弹窗「立即重启安装」（退出时自动安装）；侧栏「更新」按钮随阶段显示「更新 / 下载中 x% / 重启安装」；「下次不再自动提醒」勾选后同版本不再弹窗、按钮保留。

### 新增

- 弹窗 UI 打磨：版本对比行（当前版本 → 新版本，新版本高亮）、发布说明按 **Markdown 渲染**（标题 / 列表 / 加粗 / 斜体 / 行内代码 / 链接，限高滚动，链接点击交给系统浏览器）、进度条渐变流动动画、按钮 hover 反馈、淡入动画、Escape / 遮罩 / 右上角均可关闭。
- 侧栏按钮布局重构：有更新时侧栏 foot 区切换为 flex 横排（设置按钮 `flex:1` 占满剩余、更新按钮 `flex:0` 自然宽度、8px 间距），设置按钮 hover 高亮不再与更新按钮交叠；无更新时布局完全还原。

### 修复

- **启动不弹窗（根治）**：此前弹窗依赖 electron-updater 的启动检查，而该检查在部分网络（直连 GitHub API 慢、需 6-7 分钟）下迟迟不完成，且成功后会写 1 小时节流记录导致后续启动直接跳过检查——表现为反复重启始终没有弹窗。改为**插件侧直接判定并弹窗**（Chromium 走系统代理 + 本地缓存，秒级），electron-updater 仅负责下载与安装；「立即更新」时若启动检查被跳过 / 仍在进行，按需补查再下载。
- **弹窗可见但所有按钮无响应（根治）**：更新弹窗此前用独立 React root 渲染，其事件委托在该环境失效（原生探针证实点击到达 DOM 但 React 处理器全部不触发，桌面窗口与浏览器页面均复现）。改为**纯原生 DOM 实现**（与 toast / 托盘同机制），遮罩、按钮、Escape 全部原生事件监听。
- **主进程诊断日志不落盘**：`logStream` 是 `startBackend` 的局部变量，主进程自身的日志（含自动更新错误）从未写入 `backend.log`，排查全靠内存缓冲。已提升为模块级，主进程日志与后端输出同文件记录。
- **启动初始化被 loadURL 卡死**：`mainWindow.loadURL` 的 promise 在个别环境下不落定（页面已显示但 did-finish-load 未触发），死等导致 launch() 之后的所有初始化（含自动更新）永不执行。已加 60 秒超时兜底。
- **缓存误清更新状态**：过期缓存（旧版本号）会覆盖主进程事件带来的新版本状态，导致按钮/弹窗状态丢失。已修正比较逻辑（旧缓存不再覆盖新状态），并支持页面重载后由主进程补发轻量事件恢复按钮。
- **侧栏设置按钮消失 / 布局错乱**：早期横排方案未清除官方 `.footerActions` 的 `width:100%`，设置按钮被挤出行外；已显式 `width:auto` 并用 `row-reverse` 实现「设置居左、更新居右」的稳定布局。
- 节流 / 限流保护（6.6.3 引入）保留：检查结果 1 小时缓存、启动检查节流、失败兜底与原因区分提示。

### 变更

- 更新弹窗由 React 组件改为原生 DOM 实现（见修复项）；「检查更新」设置分区与侧栏按钮共用同一弹窗。
- 移除开发期诊断日志（launch 步骤、事件明细、插件侧标记通道），保留自动更新错误记录。

## v0.1.0-rc.6.6.4 — 2026-08-16

自动更新改为标准更新流程：检测到新版本不再静默下载，先弹窗询问「立即更新 / 暂不」，确认后显示下载进度条，下载完成弹窗「立即重启安装」；左侧栏底部新增「更新」按钮（与设置按钮同排，仅展开态且有新版本时显示，点击打开同一弹窗）；弹窗新增「下次不再自动提醒」勾选，勾选后同版本不再自动弹窗（侧栏「更新」按钮保留），新版本出现会重新提醒。

### 新增

- 标准更新流程（安装版）：electron-updater 不再自动下载（autoDownload=false），检测到新版本后主进程通知页面弹窗；「立即更新」才开始下载，弹窗内显示进度条（百分比 + 已下载/总大小），下载完成弹窗「立即重启安装 / 暂不」（暂不则退出应用时自动安装）。
- 左侧栏「更新」按钮：注册在官方 `sidebar.footer.action` 槽位（设置按钮旁），仅展开态显示（收起侧栏不显示、不影响设置按钮图标），仅存在新版本时显示；点击打开与自动弹窗同一个更新弹窗。
- 弹窗「下次不再自动提醒」：勾选后该版本不再自动弹窗（`$DSH_HOME/desktop-update-prompt.json` 记录版本号），更新入口保留为侧栏「更新」按钮；更新到更新的版本后会再次提醒。
- 更新事件主进程 → 页面通道：发现更新 / 下载进度 / 下载完成经 `dsh-desktop-update-event` CustomEvent 推送（页面未就绪时暂存、加载完成后补发）；页面 → 主进程命令经 console 标记（start / dismiss / quit-install）。

### 变更

- 移除主进程原生「更新已就绪」对话框，统一由页面弹窗承载（样式与 UI 一致）。
- 便携版不受影响：保留启动下载提示与「前往下载」直链（弹窗动作自动降级为打开下载页）。

## v0.1.0-rc.6.6.3 — 2026-08-16

修复「检查更新」在 GitHub API 限流（60 次/小时/IP，运营商 NAT 下多用户共享出口 IP 易耗尽）或网络异常时报「检查更新失败」的问题：检查结果改为带 1 小时本地缓存（`$DSH_HOME/desktop-updates-cache.json`，跨重启可用），缓存有效期内不再重复请求 GitHub API；请求失败时用旧缓存兜底，仅在完全无缓存时提示失败，且提示按原因区分（接口限流 / 网络异常）。安装版启动时的自动检查（electron-updater）增加节流：成功检查后 1 小时内不再重复检查，失败则清除节流记录、下次启动立即重试。

### 修复

- 设置页「检查更新」失败兜底：GitHub API 请求成功结果写入本地缓存（host 持久化，跨重启可用），1 小时内重复检查直接读缓存不再打 API；请求失败（限流 / 网络）且存在旧缓存时用旧缓存兜底展示，不再一律弹「检查更新失败」。
- 失败提示区分原因：接口限流（HTTP 403/429）提示「GitHub 接口限流，请稍后再试」，网络异常提示「请检查网络或代理设置」，便于定位。
- 安装版启动自动检查节流（`update-throttle.mjs`）：electron-updater 成功检查后 1 小时内不再重复检查（未认证 GitHub API 限流保护）；检查失败时清除节流记录，下次启动立即重试，不影响更新发现时效。

## v0.1.0-rc.6.6.2 — 2026-08-16

新增自动更新：安装版（NSIS）启动后自动检查更新、自动下载、退出时自动安装，下载完成后弹窗可「立即重启并安装」；便携版启动时静默检查，发现新版本弹 15 秒可点击提示直达下载。设置页「检查更新」发现新版本后按安装方式直达对应安装包直链。发布流程同步发布 electron-updater 所需的更新元数据（latest.yml + *.blockmap）。由 Can-can2026 贡献（PR #5）。

### 新增

- 自动更新（安装版）：启动后自动检查 GitHub Releases 是否有新版本，有则后台自动下载，退出时自动安装；下载完成后弹窗「立即重启并安装 / 稍后」。更新失败静默记录到日志，不影响正常使用（可到设置页手动检查）。
- 便携版启动检查：便携版无法在运行中替换自身 exe，启动时静默检查新版本，发现更新在窗口顶部弹 15 秒可点击提示「发现新版本 X，点击下载」，点击直达对应安装包下载。
- 检查更新直达下载：设置页「检查更新」发现新版本后按安装方式（便携版 → portable，安装版 → setup）直达对应安装包直链下载，不再停留在 Release 页面。
- 发布流程更新元数据：GitHub Releases 随安装包一并发布 electron-updater 所需的 `latest.yml` 与 `*.blockmap`（差分更新），自动更新依赖此元数据。

### 变更

- 版本号升级至 0.1.0-rc.6.6.2；此前版本（≤ v0.1.0-rc.6.6.1）的安装包不含更新元数据，需手动下载升级至本版本，之后即可享受自动更新。

## v0.1.0-rc.6.6.1 — 2026-08-15

修复深色模式下窗口控制按钮（最小化 / 最大化 / 关闭）不可见的问题；新增「关闭到后台」行为：关闭窗口默认最小化到系统托盘，本地 Web 服务与地址保持不变。

### 新增

- 关闭到后台（可记住选择）：首次点击窗口关闭按钮时询问「最小化到后台 / 直接关闭」（可勾选「记住我的选择，以后不再询问」，配置存于 `$DSH_HOME/desktop-close.json`）。选择最小化后窗口隐藏到系统托盘（托盘菜单：显示主窗口 / 关闭行为设置… / 退出），本地后端与端口保持运行，下次打开仍是同一 Web 地址；托盘「退出」或选择直接关闭才会停止后端并完全退出。已记住的选择可通过托盘菜单「关闭行为设置…」随时修改（取消勾选即清除记忆）。勾选「记住我的选择」且选择最小化到后台时，弹一次系统通知说明如何彻底退出（取消记忆后再次勾选会再提醒，平时最小化到后台不打扰）。
- 托盘右键新增「新建任务」「添加工作区」「检查更新」：新建任务与添加工作区通过新插件 `dsh-desktop-tray`（页面端命令桥，监听主进程注入的 DOM 事件）调用官方客户端服务——新建任务沿用当前工作区开新会话，添加工作区弹原生目录选择器并把所选目录注册为工作区后进入；检查更新由主进程直连 GitHub Releases API（与设置页同一来源，走系统代理），有新版时弹原生对话框展示版本与更新说明并可直接跳转下载页。三个命令触发时都会先把主窗口带到前台，后台最小化时使用也能立即看到结果。
- 窗口状态记忆：窗口大小、位置、最大化与全屏状态随用随存（`$DSH_HOME/desktop-window.json`，300ms 防抖 + 退出前落盘），下次启动按原位置 / 原大小 / 原状态恢复；恢复前会对照当前显示器工作区校验，窗口被移到已断开的显示器或越界时自动拉回可见区域，显示器布局变化不会把窗口丢到屏幕外。
- 安装程序显示安装详情：NSIS 安装界面从隐藏详情（`ShowInstDetails nevershow` + `SetDetailsPrint none`）改为显示逐文件安装详情，安装进度一目了然（`scripts/patch-nsis-templates.mjs` 扩展，构建前自动应用，附单元测试）。
- 聊天界面增强（`dsh-desktop-ui`）：「打开工作区」独立开关——页签行右端显示「打开工作区」按钮（以资源管理器方式打开当前工作区，与官方 startSession 同一工作区判定）；「会话日志导出」开关保留——常驻隐藏官方英文「Session log」按钮（视觉增强 CSS），改由本插件的中文「导出会话」按钮替代（注册在独立 id 下与官方不冲突），与打开工作区按钮并排统一样式；「聊天界面微调」开关承载思考文案限高 240px 内部滚动与「载入历史…」提示居中；底栏统计信息改为占满整行不换行、超长以省略号收尾。

### 修复

- 修复聊天页插件加载失败（Failed to load plugins / dsh-desktop-ui）：此前自定义「导出会话」按钮与官方 `dsh-session-log-export` 插件在 `conversation.session.header.utilities` 槽位注册同名条目（session-log-download）——官方升级已把导出按钮移入该槽位，两者同 id 同优先级冲突；改为注册独立 id（`dsh-desktop-ui-session-log-download`）并常驻隐藏官方英文按钮，冲突消除。该回归已通过真实环境复现验证（插桩定位 → 修复后无报错）。
- 窗口控制按钮符号随主题实时变色：主进程监听页面的主题标记（`body[data-ds-dark-theme]`，官方 UI 与全部内置皮肤统一以此切换调色板），通过 `setTitleBarOverlay` 在深浅色之间切换符号颜色（浅色主题深色符号 / 深色主题浅色符号），切换主题无需重启即生效。
- 启动阶段与系统配色对齐：加载页跟随操作系统深浅色，窗口初始背景色与窗口控制按钮符号颜色也按系统配色设置（深色系统下启动不再短暂白底 + 深色符号）。
- 重新安装 / 覆盖安装时桌面快捷方式保持原位：此前手动重装会先由旧版卸载器删除桌面快捷方式再重建，Windows 会把图标挪到桌面图标网格末尾；新增 `scripts/patch-nsis-templates.mjs`（构建前自动应用，附单元测试）让 NSIS 在同目录重装时走 electron-builder 官方的保留快捷方式机制（与自动更新行为一致），快捷方式文件原地保留、桌面位置不变；全新安装与更换安装目录的行为不受影响。

### 变更

- 工作台迁移到对话页内部右侧分栏：`dsh-desktop-workbench` 从官方布局右侧分栏（grid 第四列）改为**对话页（chat 视图）内 grid 分栏**——文件 / Git 面板显示在聊天界面对话页的右边、官方「对话 / 轨迹」页签栏下方，**仅对话页签激活时显示**（切到轨迹页自动隐藏，切回恢复）；打开方式改为官方 Header 页签行右端的 [|] 按钮（官方 `IconPanelLeftOutline16` 水平翻转成右侧面板样式，与打开工作区 / 导出会话同排同风格，打开时高亮），删除工作台独立 Header、「工作台」标题字样、右侧细条按钮与官方页签行对齐；列挂在与 scrollBody 平级的对话页根上（滚动条留在聊天文本区右缘、工作台滚轮不操控聊天区），列高撑满对话区视口；拖拽热区透明化（分割线即拖拽，不做点击收起），拖拽调宽改为同步写入（不再经 rAF 节流，实时跟手不卡顿），关闭统一走 [|] 按钮；切换会话自动关闭工作台并重置页签/文件内容；已安装功能插件但未选中标签时显示「选择一个功能标签页」引导文案（原「工作台为空」仅用于真正无插件时）；按会话布局持久化保留；服务契约扩展 toggle / setOpen / isOpen / onOpenChange。
- 文件插件四个功能图标（目录树显隐 / 刷新 / 在资源管理器中显示 / 自动换行）从 14px 调大到 16px。

### 补充（2026-08-16，随正式发布）

- **加载页与官方 boot 界面对齐**：居中卡片改为「HARNESS」字标 + 官方同款 20px 圆环 spinner + 12px 状态提示（保留动态进度文案与窗口拖动条），配色改用官方设计 token 的实际解析值（浅色 `#ffffff` 底 / 中性 `#0f1115` 品牌色，深色 `#151517` / `#f9fafb`），移除加载页鲸鱼图与 `favicon.svg`；窗口初始背景色同步为 `#ffffff`。

### 修复（2026-08-16，随正式发布）

- 历史消息加载时禁止打开工作台：检测官方 ChatView 的「载入历史…」提示（`openState=loading` 时 `[data-chat-flow]` 内唯一的叶子文本），加载期间 [|] 按钮禁用并提示「历史消息加载中，请稍候」，服务层同时拒绝 `toggle` / `setOpen(true)`，避免加载中的布局干扰。
- AI 对话期间插件持续闪烁：官方 `sessions.list` 在流式输出中因投影 / 任务帧高频通知（快照本身不比较），文件 / Git 面板的会话 store 增加幂等保护（current / cwd 未变不重发），目录树不再被反复清空重载、Git 面板不再被高频重渲染。
- AI 对话中右键菜单被自动关闭：删除随滚动关闭菜单的路径（菜单为 fixed 定位，任何滚动都不影响其位置；实测真实滚动事件不传播到 window / document 的 capture 监听，原逻辑对真实滚动本就无效），仅保留 Escape 与菜单外点击关闭。
- 目录树展开状态跨页签保留：文件 ↔ Git 页签来回切换时，目录展开状态与内容缓存提升为模块级 store（组件卸载重挂不再丢失），会话 / cwd 变化时自动清空，不同项目不串扰；顺带修复目录加载并发守卫（陈旧闭包 state 改用 ref）。
- 偏好持久化跨重启失效：文件目录显隐 / 树宽度 / 自动换行、Git 列表宽度 / 历史高度（localStorage 因后端端口每次启动变化而整体失效）迁移到 host 端 `desktop-workbench.json`（新增 `/api/desktop-workbench/prefs`，白名单 + 钳制 + 防抖写回）；Git 仓库选择按会话写入布局文档（layout 改 merge 语义，框架与功能插件各写各的字段，null 清除），会话切换时校验保存值仍在仓库列表才恢复。

### 新增（2026-08-16，随正式发布）

- 完成提醒通知点击后直接跳转到相关聊天窗口：通知点击从仅带回前台升级为 `window.focus()` + `sessions.open(sessionId)` 切换官方当前会话（通知发出后可能已切到别的会话，显式跳回）；最小化时渲染进程无法恢复窗口，新增 console 标记通道（`__DSH_DESKTOP_WAKE__:`）请求主进程 `showMainWindow`（restore + show + focus）。

## v0.1.0-rc.6.6.0 — 2026-08-15

大版本更新：新增文件工作台与 Git 面板两大功能增强（工作台内文件浏览预览 / 查看改动暂存提交），工作台加载默认收起，右键菜单打开工作区可靠性修复，版本线升至 6.6。

### 新增

- 工作台框架（`dsh-desktop-workbench`）：官方布局右侧分栏容器（grid 第四列，CSS 变量接管渲染值，与官方 React 解耦）+ 官方同款两行 header 与下划线页签 + `desktop.workbench` 服务（registerTab / registerViewer / openFile / 布局按会话持久化）+ 拖拽调宽 / 窄宽自动收起 + 主页签栏只承载功能插件页签（框架不内置页签）。
- 文件工作台（`dsh-desktop-files`，功能增强开关，order 10）：工作台新增「文件」页签。右侧懒加载目录树（依赖 / 缓存 / 版本库目录与隐藏条目过滤、类型图标、折叠状态记忆、拖拽调宽）；打开的文件以子页签分页预览——图片（滚轮缩放 / 拖拽平移 / 双击复位）、视频 / 音频（Range 流式，可拖动进度）、Markdown（GFM 渲染）、PDF、代码 / 文本（行号 + 语法高亮 + 自动换行切换）、JSON；路径栏显示相对会话工作区的路径并支持「在资源管理器中显示」；对话中的文件链接自动在页签中打开（选择性拦截 `workspaces.openPath`，目录放行官方实现）；无法预览的文件（如 Office）提供「用系统应用打开」按钮。
- Git 面板（`dsh-desktop-git`）：工作台新增「Git」页签（功能增强开关，order 30）。顶部显示当前分支，左侧暂存区 / 工作区文件分组列表（状态徽标 + hover 暂存 / 取消暂存 / 还原操作），点击文件在右侧查看 VSCode 式 unified diff（行号双 gutter + 增删高亮，暂存区 / 工作区视图可切换，二进制文件与超大 diff 有提示）；底部提交区（Ctrl+Enter 提交，成功 / 失败有反馈）与提交历史列表。顶部仓库下拉可切换到会话目录内的任意 git 仓库（自动扫描子目录，覆盖仓库不在工作区根目录的场景）；文件列表与历史区支持拖拽调整尺寸（记忆到本地）。
- 纯 git CLI 代理：host 端 `/api/desktop-git/*`（repos / status / diff / log / stage / unstage / commit / restore），不设置身份（提交失败时展示 git 的「请配置 user.name / user.email」提示）、无 push / pull / fetch；所有路径与仓库目录（repo 参数）经会话 cwd 白名单校验（越界 403）；无文件 watcher，手动刷新。
- 右键菜单「在资源管理器中打开工作区」可靠性修复：host 新增 `/api/desktop-context-menu/open-workspace` 路由（系统 ShellExecute 打开目录，500ms 节流，仅接受目录），client 改为直接调用官方 `workspaces.openPath`（与 better-sidebar 同款，目录放行给 files 插件的包装）。

### 变更

- 工作台会话加载时默认收起（不恢复上次开合状态）：避免面板组件在会话 / 服务未就绪时挂载引发的插件初始化竞态；宽度与活动页签仍按上次记忆恢复，当前会话内的开合选择实时持久化。
- 移除 Office（docx / pptx / xlsx）预览支持：浏览器端渲染效果不佳，改为在「无法预览」提示中提供「用系统应用打开」按钮调起本机 Word / Excel / PowerPoint。
- 版本线从 6.5 升至 6.6（补丁线归零）。

## v0.1.0-rc.6.5.10 — 2026-08-15

完成提醒支持 AI 调起询问场景；修复列表快照频繁变化导致完成边缘被吞掉的问题。

### 新增

- AI 调起询问时也弹出通知：待回应交互（pending）从无到有且窗口不在前台时，工具审批弹「需要你的确认」（含工具名），提问弹「需要你的回应」（含问题文本）；同一询问只提醒一次，回应清空后新询问再次提醒。与完成提醒共用同一开关。

### 修复

- 完成提醒的会话跟随逻辑只在当前会话变化时重建订阅：此前 `sessions.list` 快照随会话活动频繁变化，每次变化都会重置 running 基线（被当作首次观察），导致「回复完成」边缘被吞掉、从不触发通知。
- 完成判定实时读取 `document.hasFocus()`，与焦点事件双保险。

## v0.1.0-rc.6.5.9 — 2026-08-15

完成提醒的可靠性修复：确保系统通知在 Windows 上能真正显示。

### 修复

- 主进程设置 AppUserModelID（`ai.deepseek.harness.desktop`）：Windows 的 HTML5 通知（toast）只有在应用持有有效 AppUserModelID 时才会显示，此前通知会静默失败。
- 完成提醒在 `sessions` 客户端服务尚未就绪时延迟重试安装（最多 20 次 × 500ms），不再因插件先于核心服务启动而永久失效。

## v0.1.0-rc.6.5.8 — 2026-08-14

新增「完成提醒」功能增强：回复完成且窗口不在前台时，在右下角弹出系统通知。

### 新增

- 完成提醒（`dsh-desktop-notify`）：订阅当前会话，回复完成（running 结束）且应用窗口不在前台（失焦 / 最小化）时，通过系统通知在右下角提醒，正文带回复文本预览（出错时提示「回复出错了」）；点击通知回到应用。窗口在前台时不打扰。
- Windows 通知走系统 toast 的身份归因（AppUserModelID），通知以应用名义显示。

## v0.1.0-rc.6.5.7 — 2026-08-14

新增视觉增强与功能增强开关体系：桌面定制全部收敛到设置页，哪些生效由用户自己决定。

### 新增

- 视觉增强（`dsh-desktop-ui`）：设置页「插件 > 视觉增强」卡片提供三个开关——设置抽屉、会话日志导出、统计栏整宽，全部默认开启，保存后自动刷新；配置持久化在 `~/.dsh/desktop-ui.json`。
- 功能增强（`dsh-desktop-features`）：设置页「插件 > 功能增强」聚合卡片，对齐视觉增强卡片模板，统一「重置 / 保存」，不再每个功能一个保存按钮。
- 检查更新（`dsh-desktop-updates`）：设置侧边栏新增「检查更新」页，显示应用版本 / DSH 组件 / 系统 / 安装方式，手动检查 GitHub Releases，发现新版本时弹窗选择「前往下载」或「暂不」。
- 右键菜单（`dsh-desktop-context-menu`）：右键输入框可剪切 / 复制 / 粘贴 / 全选；右键工作区可打开所在文件夹；右键选中内容可直接复制。
- 每个功能增强都是独立插件（各自携带 host/client 两半），通过数据接口注册进功能增强聚合卡片，新增功能无需改动聚合卡片本身。

### 变更

- 移除「插件列表」页，内置插件无需再手动管理。
- 版本号改为跟随官方 DSH 版本并递增补丁线（`0.1.0-rc.6.5.3 → 0.1.0-rc.6.5.7`），沿用官方 tag 前缀。

## v0.1.0-rc.6.5.3 — 2026-08-14

设置抽屉关闭逻辑修复。

### 修复

- 设置抽屉仅在真正点击遮罩（面板外的暗色区域）时关闭。此前的关闭动画垫片把设置面板外的任意点击都当作遮罩点击，导致与浮层 UI（下拉框弹层、预设查看弹窗）交互时会误关整个设置页。

## v0.1.0-rc.6.5.2 — 2026-08-14

桌面体验打磨：从侧边栏打开工作区文件夹。

### 新增

- 侧边栏中右键工作区可选择「在资源管理器中打开」，通过官方 `host.openPath` API 在 Windows 资源管理器中定位工作区目录。

### 变更

- 移除桌面端原生打开桥（`native-open-bridge.mjs`）。路径打开统一由官方 Host opener 承担，其 `Invoke-Item` 子进程环境已由后端 preload 清洗；此前 Electron 镜像会在页面发起的请求上把每个文件夹二次打开。

### 修复

- 有模态对话框（设置抽屉、会话日志导出弹窗等）打开时禁用头部拖拽区。Electron 在窗口层对拖拽区做命中测试，覆盖在头部上方的浮层会把点击当作窗口拖动——设置抽屉顶部一行（标题、操作、关闭按钮）因此无法点击。对话框关闭后拖拽区自动恢复。

## v0.1.0-rc.6.5.1 — 2026-08-14

rc.6.5 预览版的跟进：恢复窗口拖拽且不遮挡会话头部。

### 修复

- 以会话头部作为窗口拖拽区，按钮通过 `no-drag` 豁免，因此会话面包屑与头部操作（任务、子代理、会话日志导出）保持可点击，同时仍可通过头部空白区域拖动窗口。启动页保留独立拖拽条。
- 修复拖拽区选择器未生效的问题：插槽出口会把内容包在 `display: contents` 的 `<div data-slot>` 中，选择器改为锚定 `conversation.session.header` 插槽后拖拽区才真正生效。

## v0.1.0-rc.6.5 — 2026-08-14

桌面集成预览版，仍然打包未修改的 DeepSeek Harness `0.1.0-rc.6`。

### 修复

- 在官方 Host 请求完成后，设置文件与工作区目录通过 Windows 原生 shell 打开，避免 VS Code 等应用继承 Electron 的 Node 模式。
- 额外兼容性防护：从 DSH 原生 opener 子进程中清除仅后端需要的 `ELECTRON_RUN_AS_NODE` 与 `NODE_OPTIONS`。

### 新增

- 随应用内置 `dsh-desktop-ui` 插件。首次使用或内置插件内容变化后自动安装并启用一次，之后保持用户的启停选择。
- 产出 x64 与 ia32 的安装包和便携版：ia32 运行时交叉编译上游 `node-pty` 原生模块，并附带匹配的 32 位 7-Zip 解压器。
- 新增基于 tag 的预览发布工作流与按架构命名的产物。

### 变更（2026-08-14）

- 后端改由内置的官方 Node.js 24 运行时运行，不再使用 Electron-as-Node。Electron 运行时下，原生工作区目录选择器（koffi）致命崩溃——选择文件夹后「打开工作区」失败，且 node-pty 输出事件不触发，导致 `backend.log` 长期无日志。两者均已恢复：原生文件夹对话框重新可用，后端日志正常写入。
- 后端输出改由普通隐藏管道捕获，不再使用无头 ConPTY。
- 移除 ia32 构建；x64 是唯一受支持的架构（Node 24 无 32 位构建），安装包改为内置官方 `node.exe`（v24.18.1）运行时。

### 验证

- 7 项自动化测试覆盖原生打开桥、Electron 环境清洗、工具链与内置插件生命周期。
- 隔离 Home 的 UI 冒烟测试确认：`settings.yaml` 能在 VS Code 中打开、desktop-ui 显示为已启用、同版本重启后手动停用保持生效。
- 修订后的构建全链路冒烟：后端运行在内置 `node.exe` 上、日志写入 `backend.log`、`host.pickDirectory` 能打开并关闭原生文件夹对话框而不崩溃，核心 API（sessions、host describe）正常响应。

## v0.1.0-rc.6.4 — 2026-08-14

DSH Desktop 的首个公开预览版，打包 DeepSeek Harness `0.1.0-rc.6`。

### 亮点

- 原生 Windows 桌面窗口中呈现官方 DSH Web UI，不改动上游源码。
- 共用 `~/.dsh` 配置、会话、Profiles、凭据与持久插件。
- 自带 DSH、Node 与 pnpm 工具链，无需全局安装 DSH。
- 增量运行时缓存与 NSIS block map 生成。
- 无头 ConPTY 后端与隐藏的 Windows 沙箱控制台窗口。
- 验证了 PowerShell 输出、非零退出码、后台任务与工作区文件写入。

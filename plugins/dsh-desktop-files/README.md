# dsh-desktop-files

为工作台提供目录树和六类文件预览器。

- **宿主**：安全读取目录、文本与允许的媒体文件。
- **客户端**：注册 Files 页签及 image/video/audio/markdown/pdf/code viewer。
- **安全模型**：会话 cwd 白名单、realpath 防符号链接逃逸、类型与大小上限。

> 质量结论：通过 `desktop.workbench` 服务接入，不替换官方 `workspaces.openPath`。

## 目录

1. [架构总览](#1-架构总览)
2. [与官方 DSH 的集成方式](#2-与官方-dsh-的集成方式)
3. [宿主 API 契约](#3-宿主-api-契约)
4. [安全模型](#4-安全模型)
5. [客户端行为契约](#5-客户端行为契约)
6. [解析 / 渲染契约](#6-解析--渲染契约)
7. [已知缺陷与风险](#7-已知缺陷与风险)
8. [已修复缺陷](#8-已修复缺陷)
9. [加固建议](#9-加固建议)
10. [维护与升级检查清单](#10-维护与升级检查清单)

## 1. 架构总览

Host 注册 config/tree/text/file 四条路由；client 跟随当前 session cwd，维护目录缓存和最多 20 个文件子页签。

依赖注入：host `webServer`、`sessions`；client `slots`、`locale`，运行时获取 `desktop.workbench`、`sessions`、`workspaces`。

## 2. 与官方 DSH 的集成方式

| 位置                    | 条目                  | 用途                       |
| ----------------------- | --------------------- | -------------------------- |
| `desktop.features.item` | `files`, order 10     | 开关                       |
| `desktop.workbench`     | tab `files`, order 10 | 文件面板                   |
| `desktop.workbench`     | 6 个 viewer           | 公共文件预览契约           |
| `workspaces.openPath`   | 只调用                | 无 viewer 时用系统应用打开 |

无官方 DOM 依赖；不拦截对话文件链接。

## 3. 宿主 API 契约

| 路由                        | 方法          | 说明                            |
| --------------------------- | ------------- | ------------------------------- |
| `/api/desktop-files/config` | GET/HEAD/POST | 开关                            |
| `/api/desktop-files/tree`   | GET/HEAD      | 懒加载目录                      |
| `/api/desktop-files/text`   | GET/HEAD/POST | 读取或原子写入文本              |
| `/api/desktop-files/file`   | GET/HEAD      | 图片/PDF整读、音视频 Range 流式 |

错误使用 400/403/404/405/413/415；所有文件路由要求 session。

## 4. 安全模型

路径先相对 session cwd 解析，再用 realpath 校验仍在根内；写入校验最近存在祖先。文本上限 2 MiB，图片/PDF 10 MiB，媒体类型白名单；隐藏项和依赖、缓存、构建目录不进入树。

## 5. 客户端行为契约

会话 cwd 变化时清空树缓存；同会话的高频 sessions 通知幂等。目录树点击在插件内打开子页签；未知类型按钮只调用官方系统打开服务。目录显隐和宽度经 host prefs 持久化。

## 6. 解析 / 渲染契约

Markdown 使用官方 `MarkdownText`，代码使用官方 `ReadBlock`，不覆盖其内部 DOM；媒体使用安全端点和浏览器原生元素。扩展名按小写精确匹配 viewer。

## 7. 已知缺陷与风险

> 无已确认功能级缺陷。🔵 Office 等未知类型无法内嵌预览，只能交给系统应用。

## 8. 已修复缺陷

| 缺陷                                      | 修复                             |
| ----------------------------------------- | -------------------------------- |
| 覆盖 `workspaces.openPath`                | 删除猴子补丁，官方行为保持不变   |
| 自建 `cmd /c start` 路由可扩大执行面      | 删除路由，改用官方服务           |
| viewer 仅存在于插件内部                   | 六类 viewer 同步注册到工作台服务 |
| 覆盖 `ReadBlock` 私有 DOM 和 `!important` | 完全采用官方原生渲染             |

## 9. 加固建议

1. DSH 若提供文件打开槽位，再接入对话文件链接的内部预览动作。

## 10. 维护与升级检查清单

- [ ] `desktop.workbench` viewer 契约未变
- [ ] `sessions.list` 快照仍含 current/byId/cwd
- [ ] `workspaces.openPath(path)` 签名未变
- [ ] 实测路径逃逸、符号链接、大小上限、Range 和六类预览

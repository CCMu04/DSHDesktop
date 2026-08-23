# dsh-desktop-updates

提供版本信息、手动检查和安装版/便携版更新入口。

- **宿主**：版本信息、开关和 GitHub release 缓存。
- **客户端**：设置分区、侧栏动作和更新状态机。
- **开关**：`desktop.features.item`，id `updates`。

> 质量结论：入口均使用官方槽位，不依赖官方 CSS-module 类名。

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

Host 暴露 config/version/latest-cache；client 从 GitHub Releases 获取最新版本，维护 idle/available/downloading/downloaded 状态并通过桌面壳 marker 驱动更新器。

依赖注入：host `webServer`；client `slots`、`locale`。

## 2. 与官方 DSH 的集成方式

| 位置                    | 条目                         | 用途               |
| ----------------------- | ---------------------------- | ------------------ |
| `desktop.features.item` | `updates`, order 10          | 开关               |
| `settings.section`      | `desktop-updates`, order 100 | 检查更新页         |
| `sidebar.footer.action` | `desktop-updates-action`     | 有更新时的快捷入口 |

无官方 DOM 依赖；按钮只设置插件自有类。

## 3. 宿主 API 契约

`/config` 读写开关；`/version` 返回 app/DSH/系统/架构/安装方式；`/latest-cache` 读写经过字段和大小收窄的 release 缓存。所有文档原子写入 `$DSH_HOME`。

## 4. 安全模型

release notes 先转义再做有限 Markdown 渲染；链接只交给系统浏览器。缓存字段和长度受限；下载资产只接受 release 中的 `.exe` URL，实际安装由主进程更新器控制。

## 5. 客户端行为契约

一小时内使用新鲜缓存；网络失败使用旧缓存时返回 `fromCache` 并明确提示，绝不显示“已是最新版本”。安装版进入下载/安装状态机，便携版跳转资产下载。

## 6. 解析 / 渲染契约

版本比较按数字段和预发布段归一化；release notes 仅支持标题、列表、段落、代码和链接的有限子集，并先进行 HTML 转义。

## 7. 已知缺陷与风险

> 无已确认功能级缺陷。🔵 GitHub 未认证 API 仍受 IP 配额限制，缓存只降低频率。

## 8. 已修复缺陷

| 缺陷                          | 修复                                    |
| ----------------------------- | --------------------------------------- |
| 旧缓存误报“已是最新”          | 失败回退增加 `fromCache` 并显示缓存提示 |
| hash 类选择器调整官方侧栏布局 | 删除选择器，完全交给官方槽位            |
| 开关保存需刷新                | 成功后立即重装功能                      |

## 9. 加固建议

1. 将来可把 release 请求移到 host，统一代理、ETag 和速率限制处理。

## 10. 维护与升级检查清单

- [ ] 三个官方槽位签名和 owner props 未变
- [ ] GitHub Releases API 字段与资产命名仍兼容
- [ ] 主进程 update marker 协议未变
- [ ] 实测在线、新鲜缓存、过期缓存+断网、限流、安装版和便携版

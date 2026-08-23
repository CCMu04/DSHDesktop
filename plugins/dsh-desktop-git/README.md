# dsh-desktop-git

为工作台提供仓库状态、暂存、提交、历史与 diff 查看。

- **宿主**：以参数数组执行 Git，并限制仓库与文件路径。
- **客户端**：注册 Git 页签，所有用户操作都有明确反馈。
- **开关**：`desktop.features.item`，id `git`。

> 质量结论：通过工作台服务集成，无官方 DOM 依赖。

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

Host 提供 config/repos/status/diff/log/stage/unstage/commit/restore 路由；client 在工作台展示仓库、改动、diff 和历史。

依赖注入：host `webServer`、`sessions`；client `slots`、`locale`，运行时获取 `desktop.workbench` 与 `sessions`。

## 2. 与官方 DSH 的集成方式

| 位置                    | 条目                | 用途     |
| ----------------------- | ------------------- | -------- |
| `desktop.features.item` | `git`, order 20     | 开关     |
| `desktop.workbench`     | tab `git`, order 20 | Git 面板 |

无官方 DOM 依赖。会话 cwd 仅来自 `sessions.list`。

## 3. 宿主 API 契约

读取路由为 `/repos`、`/status`、`/diff`、`/log`；写操作为 `/stage`、`/unstage`、`/commit`、`/restore`；`/config` 遵循通用开关契约。响应均为有界 JSON。

## 4. 安全模型

只使用 `spawn(command,args)`，不启用 shell；仓库必须位于会话 cwd 内，文件路径必须位于选定仓库内；命令、输出和请求体均有超时或大小上限；restore 要求客户端显式确认。

## 5. 客户端行为契约

仓库、列表宽度和历史高度按契约持久化；选择文件加载 diff；写操作成功后刷新状态，失败保留当前选择并显示错误。

## 6. 解析 / 渲染契约

状态使用 porcelain `-z` 解析，文件名不按换行切分；diff 与 log 有输出上限并作为文本渲染，不使用 `innerHTML`。

## 7. 已知缺陷与风险

> 无已确认功能级缺陷。🔵 超大型仓库可能达到输出上限，需要用户缩小操作范围。

## 8. 已修复缺陷

| 缺陷             | 修复                          |
| ---------------- | ----------------------------- |
| 路径可能逃离仓库 | 统一 resolve + 根目录边界校验 |
| 开关保存后需重载 | 保存成功立即重装行为          |

## 9. 加固建议

1. 后续可为大仓库增加分页 status 协议和取消信号。

## 10. 维护与升级检查清单

- [ ] `desktop.workbench` 与 `sessions.list` 契约未变
- [ ] Git 参数仍不经过 shell
- [ ] 实测重命名、空格/中文文件名、二进制 diff 和 restore 确认
- [ ] 九条 host 路由无冲突

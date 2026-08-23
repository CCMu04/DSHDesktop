# dsh-desktop-workbench

为 Files、Git 等插件提供可扩展的右侧浮动工作台。

- **宿主**：持久化开关、会话布局和全局偏好。
- **客户端**：提供 `desktop.workbench` 服务，通过官方 overlay 渲染。
- **开关**：`desktop.features.item`，id `workbench`。

> 质量结论：已从官方对话 DOM Grid 劫持迁移到 `shell.overlay`，不修改官方布局。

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

Host 暴露 config/layout/prefs；client 提供 tab/viewer 注册表、动作通道和开合状态。工作台仅在 Header 工具槽位挂载期间通过 overlay 显示。

依赖注入：host `webServer`；client `slots`、`locale`，运行时获取 `sessions`。

## 2. 与官方 DSH 的集成方式

| 位置                                    | 条目                              | 用途            |
| --------------------------------------- | --------------------------------- | --------------- |
| `desktop.features.item`                 | `workbench`, order 5              | 总开关          |
| `conversation.session.header.utilities` | `workbench-toggle`, order 35      | 开合按钮        |
| `shell.overlay`                         | `dsh-desktop-workbench`, order 40 | 面板表面        |
| `ctx.provide`                           | `desktop.workbench`               | tab/viewer 服务 |

无官方 DOM 选择器、MutationObserver 或服务方法替换。

## 3. 宿主 API 契约

`/config` 读写总开关；`/layout?session=` 以 merge 语义持久化宽度和会话字段；`/prefs` 只接受 schema 白名单中的 files/git 偏好。请求体、会话数和字符串长度均有限制。

## 4. 安全模型

host 只写 `$DSH_HOME/desktop-workbench.json`，采用原子替换；未知字段丢弃。client 的 viewer/component 来自已安装插件，不执行用户文本。

## 5. 客户端行为契约

服务支持 registerTab/registerViewer/activateTab/updateTab/openFile/closeFile/collapse/subscribe；重复 id 明确抛错。Header 卸载时仅隐藏 overlay，不丢失当前开合状态；拖拽只修改插件自有节点宽度。

## 6. 解析 / 渲染契约

viewer 按小写扩展名和 order 匹配；面板内容由注册组件渲染并有错误边界。工作台 CSS 只使用插件自有类。

## 7. 已知缺陷与风险

> 无已确认功能级缺陷。🔵 浮层会覆盖右侧部分对话内容，而不是压缩官方布局；这是遵守官方扩展边界的明确取舍。

## 8. 已修复缺陷

| 缺陷                                      | 修复                       |
| ----------------------------------------- | -------------------------- |
| 查询 `[data-phase]` 并强制官方根变成 Grid | 迁移到官方 `shell.overlay` |
| MutationObserver 自愈重挂官方子树         | 生命周期改由槽位管理       |
| 拖拽使用 `!important` 禁止官方 transition | 宽度只写插件自有节点       |

## 9. 加固建议

1. DSH 若新增正式可调整宽度的侧面板槽位，迁移以恢复非覆盖式布局。

## 10. 维护与升级检查清单

- [ ] `shell.overlay`、Header utilities 和 slot owner props 未变
- [ ] `desktop.workbench` 服务与 Files/Git 消费方同步
- [ ] layout/prefs 白名单覆盖所有实际键
- [ ] 实测会话切换、离开会话页、拖拽、viewer 匹配和禁用

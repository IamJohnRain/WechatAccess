
# WeChat ClawBot Integration Design (Full Channel)

**Date:** 2026-04-13  
**Author:** Claude Code  
**Status:** Final

## 一、概述 (Overview)

基于微信刚开放的 ClawBot 插件协议，构建一个完整的 Claude Code channel。支持双向对话、权限审批、任务结果推送、实时进度展示等功能。

### 目标 (Goals)
- 混合模式：支持技能模式 + 独立守护进程模式
- 权限审批：Claude 请求工具时，微信收到消息，回复 y/n 审批
- 任务结果推送：工具执行结果、Claude 最终回复推送到微信
- 实时进度：工具调用进度、思考过程实时推送到微信
- 微信对话：在微信中直接给 Claude 发消息，触发任务
- 斜杠命令：微信中使用 /model, /clear, /status 等命令
- 会话持久化：跨消息恢复上下文

### 非目标 (Non-Goals)
- 多账号支持 - 初始版本仅支持单账号
- 群聊支持 - 初始版本仅支持私聊

---

## 二、架构设计 (Architecture)

### 2.1 整体架构图

```
┌─────────────────────────────────────────────────────────┐
│                     用户交互层                            │
├──────────────────────┬──────────────────────────────────┤
│   微信 (手机)        │   Claude Code 终端                │
└──────────┬───────────┴───────────────┬──────────────────┘
           │                              │
           │ ilink bot API               │ 技能命令
           │                              │
┌──────────▼──────────────────────────────▼──────────────────┐
│                    wechat-clawbot 层                        │
├─────────────────────────────────────────────────────────────┤
│  ┌─────────────────┐    ┌─────────────────────────────┐   │
│  │  技能入口      │    │     独立守护进程             │   │
│  │  (index.ts)   │    │     (daemon.ts)              │   │
│  └────────┬────────┘    └──────────┬──────────────────┘   │
│           │                           │                       │
│  ┌────────▼───────────────────────────▼──────────────────┐  │
│  │                    核心业务层                            │  │
│  ├─────────────────────────────────────────────────────────┤  │
│  │  ┌──────────────┐  ┌──────────────┐  ┌─────────────┐ │  │
│  │  │  消息监控    │  │  消息发送    │  │  权限审批    │ │  │
│  │  │  (monitor)   │  │  (sender)    │  │  (broker)    │ │  │
│  │  └──────────────┘  └──────────────┘  └─────────────┘ │  │
│  │  ┌──────────────┐  ┌──────────────┐  ┌─────────────┐ │  │
│  │  │  会话管理    │  │  命令路由    │  │  配置管理    │ │  │
│  │  │  (session)   │  │  (commands)  │  │  (config)    │ │  │
│  │  └──────────────┘  └──────────────┘  └─────────────┘ │  │
│  └─────────────────────────────────────────────────────────┘  │
│                           │                                    │
│  ┌────────────────────────▼───────────────────────────────┐  │
│  │              Claude SDK 集成层                           │  │
│  │              (claude/provider.ts)                       │  │
│  └─────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
                           │
┌──────────────────────────▼──────────────────────────┐
│          @anthropic-ai/claude-agent-sdk             │
└─────────────────────────────────────────────────────┘
```

### 2.2 目录结构 (Directory Structure)

```
wechat-clawbot/
├── index.ts                    # Skill 入口点
├── daemon.ts                   # 独立守护进程入口
├── package.json
├── tsconfig.json
└── src/
    ├── api/
    │   ├── types.ts            # 协议类型定义（已有）
    │   └── api.ts              # API 客户端实现（已有）
    ├── auth/
    │   └── login.ts            # 扫码登录流程（已有）
    ├── monitor/
    │   └── poll.ts             # 长轮询接收消息（已有）
    ├── messaging/
    │   └── send.ts             # 发送消息（已有）
    ├── storage/
    │   └── state.ts            # 状态持久化（已有）
    ├── util/
    │   └── logger.ts           # 日志工具（已有）
    ├── claude/
    │   └── provider.ts         # Claude SDK 集成（新增）
    ├── permission/
    │   └── broker.ts           # 权限审批 broker（新增）
    ├── session/
    │   └── store.ts            # 会话存储（新增）
    ├── commands/
    │   └── router.ts           # 斜杠命令路由（新增）
    └── config.ts               # 配置管理（新增）
```

### 2.3 核心组件职责

| 组件 | 职责 |
|------|------|
| `index.ts` | Claude Code 技能入口，提供 `/wechat login/start/stop/status/test` 命令 |
| `daemon.ts` | 独立守护进程入口，`npm run daemon start/stop/status` |
| `src/claude/provider.ts` | Claude SDK 集成，处理文本流、思考预览、权限回调 |
| `src/permission/broker.ts` | 权限审批 broker，管理 pending permissions、超时处理 |
| `src/session/store.ts` | 会话存储，聊天历史持久化 |
| `src/commands/router.ts` | 斜杠命令路由（/help, /clear, /model, /status 等） |
| `src/config.ts` | 配置管理 |
| `src/monitor/poll.ts` | 微信消息监控（长轮询）（已有） |
| `src/messaging/send.ts` | 微信消息发送（已有） |
| `src/auth/login.ts` | 微信扫码登录（已有） |
| `src/util/logger.ts` | 日志工具（已有） |

### 2.4 数据持久化结构

```
.wechat-storage/
├── accounts/              # 微信账号凭证
│   └── {accountId}.json  # 每个账号一个文件（token, baseUrl, userId）
├── config.json            # 全局配置（工作目录、模型、权限模式、系统提示词）
├── sessions/              # 会话数据
│   └── {accountId}.json  # 每个账号的会话状态（chat history, sdkSessionId）
├── sync_buf               # getUpdates 同步缓冲（防止重复消息）
└── logs/                  # 运行日志
    └── {date}.log         # 每日轮转
```

---

## 三、认证方案 (Authentication)

### 3.1 微信侧认证

- 扫码登录（现有实现）
- Token 持久化到 `.wechat-storage/accounts/`

### 3.2 Claude Code SDK 认证

- 不需要额外认证！SDK 使用本地 Claude Code 的认证状态
- 通过 `@anthropic-ai/claude-agent-sdk` 直接调用，复用 Claude Code 终端的登录状态

### 3.3 双模式认证流程

**技能模式：**
```
用户在终端: /wechat start
    ↓
技能加载已保存的微信账号
    ↓
复用当前 Claude Code 终端的 SDK 会话
    ↓
开始双向工作
```

**守护进程模式：**
```
npm run daemon start
    ↓
加载已保存的微信账号
    ↓
通过 SDK 创建新的 Claude 会话
    ↓
独立运行
```

---

## 四、数据流程 (Data Flow)

### 4.1 微信 → Claude 流程

```
用户在微信发消息
    ↓
monitor 收到消息
    ↓
提取文本/图片
    ↓
检查是否是权限回复 (y/n)
    ↓
检查是否是斜杠命令 (/)
    ↓
普通消息 → 调用 claudeQuery()
    ↓
onText/onThinking 实时推送
    ↓
onPermissionRequest 发送审批
    ↓
结果发回微信
```

### 4.2 Claude → 微信 流程

```
Claude 请求工具
    ↓
onPermissionRequest 回调
    ↓
permission broker 创建 pending
    ↓
发送权限消息到微信
    ↓
等待用户回复 y/n 或超时
    ↓
返回结果给 Claude
```

---

## 五、错误处理 (Error Handling)

| 场景 | 处理方式 |
|------|----------|
| 微信 Token 过期 | 提示用户重新扫码登录 |
| 权限请求超时 | 自动拒绝，通知用户（默认 120 秒） |
| Claude SDK 错误 | 重试 3 次，指数退避 |
| 微信消息发送失败 | 限频时自动重试，指数退避 |
| 会话 resume 失败 | 回退到新会话 |
| 消息过长 | 自动分块发送（每块 2048 字符） |

---

## 六、命令行接口 (CLI Interface)

### 6.1 技能命令（在 Claude Code 终端）

```
/wechat login    # 扫码登录
/wechat start    # 启动监控
/wechat stop     # 停止监控
/wechat status   # 查看状态
/wechat test     # 自验证测试
```

### 6.2 守护进程命令

```
npm run daemon -- setup    # 首次设置
npm run daemon -- start    # 启动
npm run daemon -- stop     # 停止
npm run daemon -- status   # 查看状态
npm run daemon -- logs     # 查看日志
```

### 6.3 微信斜杠命令（在微信中）

| 命令 | 说明 |
|------|------|
| `/help` | 显示帮助 |
| `/clear` | 清除当前会话（重新开始） |
| `/reset` | 完全重置（包括工作目录等设置） |
| `/model &lt;名称&gt;` | 切换 Claude 模型 |
| `/permission &lt;模式&gt;` | 切换权限模式 |
| `/prompt [内容]` | 查看或设置系统提示词（全局生效） |
| `/status` | 查看当前会话状态 |
| `/cwd [路径]` | 查看或切换工作目录 |
| `/skills` | 列出已安装的 Claude Code Skill |
| `/history [数量]` | 查看最近 N 条对话记录 |
| `/compact` | 压缩上下文（开始新 SDK 会话，保留历史） |
| `/undo [数量]` | 撤销最近 N 条对话 |
| `/&lt;skill&gt; [参数]` | 触发任意已安装的 Skill |

### 6.4 权限模式

| 模式 | 说明 |
|------|------|
| `default` | 每次工具使用需手动审批 |
| `acceptEdits` | 自动批准文件编辑，其他需审批 |
| `plan` | 只读模式，不允许任何工具 |
| `auto` | 自动批准所有工具（危险模式） |

---

## 七、日志规范 (Logging)

遵循全局开发原则，所有关键操作必须有 debug 日志：

```
[DEBUG][wechat-clawbot] 开始初始化...
[DEBUG][wechat-clawbot] 初始化完成
[INFO][wechat-clawbot] 收到消息 from=xxx@im.wechat
[DEBUG][wechat-clawbot] 发送 typing 状态
[INFO][wechat-clawbot] 回复消息已发送
[ERROR][wechat-clawbot] 操作失败: 错误原因
```

---

## 八、实现顺序 (Implementation Order)

1. 从 `wechat-claude-code` 复制核心文件（claude/provider.ts, permission/broker.ts, session/store.ts, commands/router.ts, config.ts）
2. 整合现有代码（api, auth, monitor, messaging, storage, util）
3. 实现 `daemon.ts` 独立守护进程入口
4. 更新 `index.ts` 技能入口，支持完整功能
5. 更新 `package.json`，添加依赖和脚本
6. 自验证测试
7. 全量验证


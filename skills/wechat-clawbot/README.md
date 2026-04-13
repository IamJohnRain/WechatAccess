# wechat-clawbot

将 Claude Code 接入微信，支持实时对话、权限审批、任务执行。

## 功能特性

- 📱 **微信消息实时接收与回复**
- 🤖 **完整的 Claude Code SDK 集成**
- 🔐 **灵活的权限审批机制**
- 💬 **会话历史持久化**
- ⚡ **流式文本输出**
- 🖼️ **图片消息支持**
- 🎯 **斜杠命令系统**

## 快速开始

### 前置要求

- Node.js 18+
- npm 或 yarn
- 微信 ClawBot 插件（微信测试版）

### 安装

```bash
cd wechat-clawbot
npm install
```

### 配置

#### 1. 首次设置（扫码登录）

```bash
npm run setup
```

这会：
- 生成微信登录二维码
- 等待你用微信扫码
- 配置工作目录

#### 2. 启动守护进程

```bash
# 方式一：独立守护进程模式
npm run daemon

# 方式二：Claude Code 技能模式
# 在 Claude Code 中使用 /wechat start 命令
```

## 使用方式

### 混合模式（推荐）

wechat-clawbot 支持两种运行模式，可以同时使用：

#### 1. 技能模式（在 Claude Code 内）

在 Claude Code 终端中使用：

```
/wechat login    # 登录指引
/wechat start    # 启动微信监控
/wechat stop     # 停止微信监控
/wechat status   # 查看状态
/wechat test     # 运行自检测试
```

#### 2. 独立守护进程模式

在后台持续运行：

```bash
npm run setup    # 首次设置
npm run daemon   # 启动守护进程
```

### 微信内使用

启动后，直接在微信中给机器人发消息：

#### 普通对话

```
你好，请帮我写一个 Python 排序算法
```

#### 图片分析

发送一张图片，机器人会自动分析图片内容。

#### 斜杠命令

| 命令 | 说明 |
|------|------|
| `/help` | 显示帮助信息 |
| `/clear` | 清除当前任务/中断处理 |
| `/model <name>` | 切换模型 (sonnet/opus/haiku) |
| `/permission <mode>` | 设置权限模式 (auto/ask/require) |
| `/prompt <text>` | 设置自定义系统提示词 |
| `/status` | 查看当前状态 |
| `/cwd <path>` | 设置工作目录 |
| `/skills` | 列出可用技能 |
| `/history [n]` | 查看最近 n 条对话 |
| `/compact` | 压缩历史记录 |
| `/undo` | 撤销上一条消息 |

## 项目结构

```
wechat-clawbot/
├── src/
│   ├── wechat/              # 微信相关模块
│   │   ├── api.ts          # 微信 API 包装
│   │   ├── types.ts        # 类型定义
│   │   ├── login.ts        # 登录流程
│   │   ├── monitor.ts      # 消息监控
│   │   ├── send.ts         # 消息发送
│   │   ├── accounts.ts     # 账号管理
│   │   ├── media.ts        # 媒体处理
│   │   └── sync-buf.ts     # 同步缓冲
│   ├── claude/              # Claude 集成
│   │   └── provider.ts     # Claude SDK 提供者
│   ├── session/             # 会话管理
│   │   └── store.ts        # 会话存储
│   ├── permission/          # 权限管理
│   │   └── broker.ts       # 权限代理
│   ├── commands/            # 命令系统
│   │   └── router.ts       # 命令路由
│   ├── storage/             # 存储（来自 openclaw）
│   ├── auth/                # 认证（来自 openclaw）
│   ├── monitor/             # 监控（来自 openclaw）
│   ├── messaging/           # 消息（来自 openclaw）
│   ├── api/                 # API（来自 openclaw）
│   ├── util/
│   │   └── logger.ts       # 日志工具
│   ├── constants.ts         # 常量定义
│   └── config.ts            # 配置管理
├── daemon.ts                # 独立守护进程入口
├── index.ts                 # Claude Code 技能入口
├── package.json
└── tsconfig.json
```

## 配置说明

配置文件存储在 `.wechat-storage/config.json`：

```json
{
  "workingDirectory": "/path/to/work",
  "permissionMode": "ask",
  "systemPrompt": "自定义系统提示词"
}
```

### 权限模式

- `auto`: 自动允许所有操作（不推荐）
- `ask`: 每次操作询问确认（默认）
- `require`: 必须确认，不可自动

## 开发

```bash
# 监听模式编译
npm run dev

# 构建
npm run build

# 运行设置
npm run setup

# 运行守护进程
npm run daemon
```

## 协议说明

基于微信 ClawBot 协议：

- `getUpdates`: 长轮询获取消息
- `sendMessage`: 发送消息
- `getConfig`: 获取配置
- `sendTyping`: 发送输入状态

## 故障排除

### 二维码过期

重新运行 `npm run setup` 生成新的二维码。

### 会话过期

微信会话有时效性，过期后重新扫码绑定。

### 权限请求超时

权限请求默认 5 分钟超时，超时后重新发送请求即可。

## 许可证

MIT License

## 致谢

- 微信 ClawBot 插件
- @tencent-weixin/openclaw-weixin
- @anthropic-ai/claude-agent-sdk

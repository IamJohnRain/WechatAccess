
# WeChat ClawBot Integration for Claude Code

基于微信刚开放的 ClawBot 插件协议，将 Claude Code 直接接入微信。

## 功能特性

- ✅ 微信扫码登录
- ✅ 接收微信消息（文本）
- ✅ 发送消息到微信（文本）
- ✅ 输入状态指示（Typing Indicator）
- ✅ 会话状态持久化

---

## 如何集成进 Claude Code

### 方法一：将技能复制到 Claude Code 技能目录

这是最简单的方法，让 Claude Code 直接加载这个技能。

#### 步骤 1：编译 TypeScript

```bash
cd skills/wechat-clawbot
npm install
npm run build
```

#### 步骤 2：复制到 Claude Code 技能目录

将 `skills/wechat-clawbot` 目录复制到您的 Claude Code 技能目录：

**Windows:**
```
复制到: C:\Users\您的用户名\.claude\skills\wechat-clawbot\
```

**macOS/Linux:**
```
复制到: ~/.claude/skills/wechat-clawbot/
```

#### 步骤 3：重启 Claude Code

重启 Claude Code，新技能就会自动加载！

---

### 方法二：直接在项目中使用

如果您想在当前项目中直接使用，在 Claude Code 中打开 `D:\code\WechatAccess` 目录即可。

技能文件位于 `skills/wechat-clawbot/` 目录下。

---

## 项目结构

```
wechat-clawbot/
├── README.md                    # 项目文档（本文件）
├── skills/wechat-clawbot/      # Claude Code 技能主目录
│   ├── index.ts                 # 技能入口点（TypeScript 源文件）
│   ├── index.js                 # 编译后的 JavaScript 文件（运行时使用）
│   ├── package.json             # 依赖配置
│   ├── tsconfig.json            # TypeScript 配置
│   └── src/
│       ├── api/
│       │   ├── types.ts         # 协议类型定义
│       │   └── api.ts           # API 客户端实现
│       ├── auth/
│       │   └── login.ts         # 扫码登录流程
│       ├── monitor/
│       │   └── poll.ts          # 长轮询监控消息
│       ├── messaging/
│       │   └── send.ts          # 发送消息和 Typing 状态
│       ├── storage/
│       │   └── state.ts         # 状态持久化（账号、同步缓存）
│       └── util/
│           └── logger.ts        # 日志工具
└── docs/                        # 设计文档和实现计划
    └── superpowers/
        ├── specs/               # 设计规范
        └── plans/               # 实现计划
```

---

## 快速开始

### 前置条件

- Node.js 18+
- Claude Code 环境
- 已安装 `@tencent-weixin/openclaw-weixin` 相关依赖（已在 package.json 中）

### 使用命令

在 Claude Code 中输入以下命令：

```bash
# 扫码登录微信
/wechat login

# 启动消息监控
/wechat start

# 停止消息监控
/wechat stop

# 查看当前状态
/wechat status

# 运行自验证测试
/wechat test
```

---

## 协议说明

本项目基于 `@tencent-weixin/openclaw-weixin` 包的协议实现：

### API 端点

所有端点使用 `POST`，请求和响应均为 JSON：

| 端点 | 路径 | 说明 |
|------|------|------|
| getUpdates | `ilink/bot/getupdates` | 长轮询获取新消息 |
| sendMessage | `ilink/bot/sendmessage` | 发送消息 |
| getUploadUrl | `ilink/bot/getuploadurl` | 获取 CDN 上传 URL |
| getConfig | `ilink/bot/getconfig` | 获取账号配置 |
| sendTyping | `ilink/bot/sendtyping` | 发送 typing 状态 |

### 请求头

```
Content-Type: application/json
AuthorizationType: ilink_bot_token
Authorization: Bearer &lt;token&gt;
X-WECHAT-UIN: &lt;random uint32 base64&gt;
```

---

## 开发指南

### 构建项目

```bash
cd skills/wechat-clawbot
npm install
npm run build
```

### 代码规范

遵循以下原则：
- 每个文件一个清晰职责
- 完善的 debug 日志输出
- 命令行可测性
- 步步验证，全量过关

---

## 设计文档

- [设计规范](docs/superpowers/specs/2026-04-13-wechat-clawbot-integration-design.md)
- [实现计划](docs/superpowers/plans/2026-04-13-wechat-clawbot-integration-plan.md)

---

## 许可证

MIT


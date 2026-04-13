import { logger } from '../util/logger.js';
import type { Session } from '../session/store.js';

export interface CommandContext {
  accountId: string;
  session: Session;
  updateSession: (partial: Partial<Session>) => void;
  clearSession: () => void;
  getChatHistoryText: (limit?: number) => string;
  rejectPendingPermission: () => boolean;
  text: string;
}

export interface CommandResult {
  handled: boolean;
  reply?: string;
  claudePrompt?: string;
}

const HELP_TEXT = `可用命令:
/help - 显示帮助
/clear - 清除当前会话（重新开始）
/reset - 完全重置（包括工作目录等设置）
/model <名称> - 切换 Claude 模型
/permission <模式> - 切换权限模式 (default/acceptEdits/plan/auto)
/prompt [内容] - 查看或设置系统提示词
/status - 查看当前会话状态
/cwd [路径] - 查看或切换工作目录
/skills - 列出已安装的 Claude Code Skill
/history [数量] - 查看最近 N 条对话记录
/compact - 压缩上下文（开始新 SDK 会话，保留历史）
/undo [数量] - 撤销最近 N 条对话`;

export function routeCommand(ctx: CommandContext): CommandResult {
  const text = ctx.text.trim();

  if (text === '/help') {
    return { handled: true, reply: HELP_TEXT };
  }

  if (text === '/clear') {
    ctx.rejectPendingPermission();
    ctx.updateSession({
      sdkSessionId: undefined,
      chatHistory: [],
      state: 'idle',
    });
    return { handled: true, reply: '✅ 会话已清除' };
  }

  if (text === '/reset') {
    ctx.clearSession();
    return { handled: true, reply: '✅ 已完全重置，请重新发送消息' };
  }

  if (text.startsWith('/model ')) {
    const model = text.slice('/model '.length).trim();
    if (!model) {
      return { handled: true, reply: `当前模型: ${ctx.session.model || '(默认)'}` };
    }
    ctx.updateSession({ model });
    return { handled: true, reply: `✅ 模型已切换为: ${model}` };
  }

  if (text.startsWith('/permission ')) {
    const mode = text.slice('/permission '.length).trim() as any;
    const validModes = ['default', 'acceptEdits', 'plan', 'auto'];
    if (!validModes.includes(mode)) {
      return { handled: true, reply: `无效的权限模式。可选: ${validModes.join(', ')}` };
    }
    ctx.updateSession({ permissionMode: mode });
    return { handled: true, reply: `✅ 权限模式已切换为: ${mode}` };
  }

  if (text.startsWith('/prompt')) {
    const prompt = text.slice('/prompt'.length).trim();
    if (!prompt) {
      return { handled: true, reply: `当前系统提示词: ${ctx.session.systemPrompt || '(未设置)'}` };
    }
    ctx.updateSession({ systemPrompt: prompt });
    return { handled: true, reply: `✅ 系统提示词已设置` };
  }

  if (text === '/status') {
    return {
      handled: true,
      reply: `状态: ${ctx.session.state}
工作目录: ${ctx.session.workingDirectory}
模型: ${ctx.session.model || '(默认)'}
权限模式: ${ctx.session.permissionMode || 'default'}
历史消息: ${ctx.session.chatHistory.length} 条`,
    };
  }

  if (text.startsWith('/cwd')) {
    const cwd = text.slice('/cwd'.length).trim();
    if (!cwd) {
      return { handled: true, reply: `当前工作目录: ${ctx.session.workingDirectory}` };
    }
    ctx.updateSession({ workingDirectory: cwd });
    return { handled: true, reply: `✅ 工作目录已切换为: ${cwd}` };
  }

  if (text === '/skills') {
    return { handled: true, reply: '⚠️ 技能列表功能需要访问 Claude Code 内部 API' };
  }

  if (text.startsWith('/history')) {
    const limitStr = text.slice('/history'.length).trim();
    const limit = limitStr ? parseInt(limitStr, 10) : 10;
    const history = ctx.getChatHistoryText(limit);
    return { handled: true, reply: history || '暂无历史消息' };
  }

  if (text === '/compact') {
    ctx.updateSession({ sdkSessionId: undefined });
    return { handled: true, reply: '✅ 上下文已压缩（保留历史）' };
  }

  if (text.startsWith('/undo')) {
    const countStr = text.slice('/undo'.length).trim();
    const count = countStr ? parseInt(countStr, 10) : 1;
    const newHistory = ctx.session.chatHistory.slice(0, -count * 2);
    ctx.updateSession({ chatHistory: newHistory, sdkSessionId: undefined });
    return { handled: true, reply: `✅ 已撤销最近 ${count} 条对话` };
  }

  if (text.startsWith('/')) {
    const skillName = text.split(' ')[0].slice(1);
    return {
      handled: true,
      claudePrompt: `请触发 "${skillName}" 技能，参数: ${text}`,
    };
  }

  return { handled: false };
}

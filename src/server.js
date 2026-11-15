// MCP stdio 服务器（萌娘百科单站）：moe_search / moe_get / moe_comments。
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import { VERSION } from './core.js';
import { search, get, comments } from './site.js';

export function buildServer() {
  const server = new McpServer(
    { name: 'moegirl-wiki-mcp', version: VERSION },
    {
      instructions: [
        '萌娘百科（zh.moegirl.org.cn）垂直检索工具：泛 ACG / 二次元梗 / 番剧 / 角色条目。纯文本、匿名免费、自带串行限速与磁盘缓存。',
        '用法：先 moe_search 拿标题列表 → moe_get 只取导语＋章节目录 → 需要细节时再用 section 参数取指定章节。不要把整篇条目灌进上下文。',
        '搜索 0 命中时工具会自动尝试梗别名表；仍无结果请换正式名称或日文/英文原名重试。',
        '网友评论用 moe_comments（萌百独立评论服务，含用户名 / IP 属地等公开字段）。',
        '内容 CC BY-NC-SA 4.0：仅限非商业参考与摘要，须署名＋来源链接，不得全文转载或用于商业 AI 训练。引用时保留返回结果里的 url。',
        '不要并发连发请求；工具内部已串行限速，缓存命中时零网络开销。',
      ].join('\n'),
    },
  );

  const ok = data => ({ content: [{ type: 'text', text: JSON.stringify(data) }] });
  const fail = e => ({ content: [{ type: 'text', text: JSON.stringify({ error: String(e?.message || e) }) }], isError: true });

  server.registerTool('moe_search', {
    description: '全文搜索萌娘百科条目，返回紧凑结果列表（标题/摘要≤150字/链接）。0 命中时自动尝试梗别名（如 红白→博丽灵梦）。这是三级检索的第一级。',
    inputSchema: {
      query: z.string().describe('搜索关键词，中文/日文/英文均可，如：博丽灵梦 / 番剧名 / 十万巫女'),
      limit: z.number().int().min(1).max(20).optional().describe('返回条数，默认 6'),
      offset: z.number().int().min(0).optional().describe('翻页偏移，默认 0'),
    },
  }, async ({ query, limit, offset }) => {
    try { return ok(await search(query, limit ?? 6, offset ?? 0)); } catch (e) { return fail(e); }
  });

  server.registerTool('moe_get', {
    description: '取萌娘百科条目内容（三级检索第二/三级）。不传 section：返回导语（≤1200字）＋章节目录（各章字数），用于决定读哪章。传 section（章节名或 1 起序号）：返回该章全文（默认上限 3000 字，超出标记 truncated）。',
    inputSchema: {
      title: z.string().describe('条目标题（moe_search 返回的 title）'),
      section: z.string().optional().describe('章节名或序号（"1"、"2"…）。省略则只返回导语＋目录'),
      maxChars: z.number().int().min(200).max(20000).optional().describe('章节字数上限，默认 3000'),
    },
  }, async ({ title, section, maxChars }) => {
    try { return ok(await get(title, { section, maxChars: maxChars ?? 3000 })); } catch (e) { return fail(e); }
  });

  server.registerTool('moe_comments', {
    description: '取萌娘百科条目的网友评论（独立评论服务，含用户名/正文/时间/IP 属地等公开字段）。返回紧凑列表，适合了解社区观点与梗的用法。',
    inputSchema: {
      title: z.string().describe('条目标题'),
      limit: z.number().int().min(1).max(50).optional().describe('评论条数，默认 10'),
    },
  }, async ({ title, limit }) => {
    try { return ok(await comments(title, limit ?? 10)); } catch (e) { return fail(e); }
  });

  return server;
}

export async function runStdio() {
  const server = buildServer();
  await server.connect(new StdioServerTransport());
}
// npm test —— MCP stdio 冒烟测试（萌娘百科单站）：initialize → tools/list → 三工具各调一次 → 错误路径。
// 需要联网（真实打萌百，内置限速，约 20~40 秒）。
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const bin = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'bin', 'moegirl-wiki-mcp.js');
const client = new Client({ name: 'smoke-client', version: '1.0' });
let failed = 0;
const check = (name, cond, extra = '') => {
  console.log((cond ? '  PASS ' : '  FAIL ') + name + (extra ? '  ' + extra : ''));
  if (!cond) failed++;
};

await client.connect(new StdioClientTransport({ command: process.execPath, args: [bin] }));
console.log('== initialize OK ==');
check('instructions 已下发', (client.getInstructions() || '').length > 0);

const { tools } = await client.listTools();
check('三个工具齐全', ['moe_search', 'moe_get', 'moe_comments'].every(n => tools.some(t => t.name === n)), tools.map(t => t.name).join(','));

const call = async (name, args) => {
  const r = await client.callTool({ name, arguments: args });
  return { err: !!r.isError, j: JSON.parse(r.content[0].text) };
};

const s = await call('moe_search', { query: '博丽灵梦', limit: 3 });
check('moe_search', !s.err && s.j.hits?.length > 0, s.j.hits?.[0]?.title);

const g = await call('moe_get', { title: '博丽灵梦' });
check('moe_get 导语+目录', !g.err && Array.isArray(g.j.sections), 'totalChars=' + g.j.totalChars);

const sec = await call('moe_get', { title: '博丽灵梦', section: '二次设定' });
check('moe_get 指定章节', !sec.err && (sec.j.text || '').length > 0, 'chars=' + (sec.j.text || '').length);

const c = await call('moe_comments', { title: '博丽灵梦', limit: 5 });
check('moe_comments (gRPC)', !c.err && Array.isArray(c.j.comments), 'count=' + c.j.count);

const bad = await call('moe_get', { title: '不存在的条目XYZ123' });
check('错误路径返回 isError', bad.err && !!bad.j.error);

await client.close();
console.log(failed ? `== ${failed} 项失败 ==` : '== 全部通过 ==');
process.exit(failed ? 1 : 0);
#!/usr/bin/env node
// moegirl-wiki-mcp 入口：无参数/stdio 参数 → MCP 服务器；search/get/comments → 命令行直用。
const USAGE = `moegirl-wiki-mcp — 萌娘百科 垂直检索 MCP

用法:
  moegirl-wiki-mcp                       以 stdio MCP 服务器运行（供 Qoder/Claude 等客户端连接）
  moegirl-wiki-mcp search <关键词> [条数]
  moegirl-wiki-mcp get <条目标题> [章节名或序号]
  moegirl-wiki-mcp comments <条目标题> [条数]

示例:
  moegirl-wiki-mcp search 博丽灵梦
  moegirl-wiki-mcp get 博丽灵梦 二次设定
  moegirl-wiki-mcp comments 博丽灵梦 20

环境变量:
  MOEGIRL_WIKI_CACHE   缓存目录（默认 ~/.cache/moegirl-wiki-mcp）
`;

const [cmd, ...rest] = process.argv.slice(2);

if (!cmd || cmd === 'stdio' || cmd === '--stdio') {
  const { runStdio } = await import('../src/server.js');
  await runStdio();
} else if (cmd === 'help' || cmd === '--help' || cmd === '-h') {
  process.stdout.write(USAGE);
} else if (cmd === 'search' || cmd === 'get' || cmd === 'comments') {
  const [arg, extra] = rest;
  if (!arg) {
    process.stderr.write(USAGE);
    process.exit(1);
  }
  try {
    const site = await import('../src/site.js');
    let out;
    if (cmd === 'search') out = await site.search(arg, extra ? Number(extra) : 6);
    else if (cmd === 'get') out = await site.get(arg, { section: extra });
    else out = await site.comments(arg, extra ? Number(extra) : 10);
    process.stdout.write(JSON.stringify(out, null, 2) + '\n');
  } catch (e) {
    process.stderr.write('错误: ' + (e?.message || e) + '\n');
    process.exit(1);
  }
} else {
  process.stderr.write('未知命令: ' + cmd + '\n\n' + USAGE);
  process.exit(1);
}
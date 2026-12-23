# MoegirlMCP

[![License: MITNC-1.0](https://img.shields.io/badge/License-MITNC--1.0-red.svg)](https://github.com/the-shop/mitnc/blob/main/LICENSE)
[![declauded](https://raw.githubusercontent.com/delip/declauded/main/declauded.svg)](https://github.com/delip/declauded)


```
谁也不希望当你发送一个可爱的Ciallo～(∠・ω< )⌒★给大模型，然后在等待了数十分钟的深度求索♂之后回复你一个毫不相干的内容吧。
```

萌娘百科（zh.moegirl.org.cn）检索 MCP：搜索条目 / 取正文 / 取网友评论。纯文本、匿名免费，stdio 接入，Node ≥ 18。
工具：`moe_search` · `moe_get` · `moe_comments`。东方 Project 专门检索用配套的 [THBwikiMCP](https://github.com/ODO-TECH/THBwikiMCP)。

## 为什么新增 Skill？（给上下文减负）

MCP 是常驻的：server 一旦接进客户端，工具定义就跟着每一个回合；而一次 `get` 若不加节制，整页萌百条目足以把上下文推到悬崖边。所以我们把改好的独立 skill 放进了本仓库的 [`skills/moegirl-wiki/`](skills/moegirl-wiki/)：

- `SKILL.md` 只在真要查泛 ACG / 二次元时按需加载，不查就不占上下文；
- `scripts/cli.js` 是零依赖的 Node 兜底——MCP 没连通时直接跑，不需要 `npm install`；
- 输出依旧克制：`search` 每条摘要 ≤150 字；`get` 不带章节只给导语（≤1200 字）＋章节目录，指定章节才给正文（默认 ≤3000 字）；评论区只在需要社区观点、梗的实际用法或争议点时再取。

> 我们不想让彼此喜欢的角色成为压垮上下文的最后一根稻草。

### 装 Skill

- 从本仓库的 [Releases](https://github.com/ODO-TECH/MoegirlMCP/releases/latest) 下载 `moegirl-wiki.zip`，解压到客户端的 skills 目录（如 `~/.claude/skills/`、`~/.codex/skills/`，以你用的客户端为准），得到 `<skills目录>/moegirl-wiki/SKILL.md`。
- 或者直接把仓库里的 [`skills/moegirl-wiki/`](skills/moegirl-wiki/) 整个目录复制过去。
- 不需要 `npm install`，Node ≥ 18 即可直跑。MCP 照常可用；两者同装时，skill 内的约定是优先走已连通的 MCP，MCP 未连通才用本地脚本。如果只想省上下文，也可以只装 skill、不注册 MCP。

## 部署（MCP JSON）

在客户端（Qoder / Claude Desktop 等）的 MCP 配置里加入：

```json
{
  "mcpServers": {
    "moegirl-wiki": {
      "command": "npx",
      "args": ["-y", "github:ODO-TECH/MoegirlMCP"]
    }
  }
}
```

- 发布到 npm 后，`args` 可简化为 `["-y", "moegirl-wiki-mcp"]`。
- 本地源码：先 `npm install`，再改用 `"command": "node"`、`"args": ["/绝对路径/MoegirlMCP/bin/moegirl-wiki-mcp.js"]`。
- Windows 若 `npx` 不在客户端 PATH：`command` 用 node 绝对路径（如 `C:\Program Files\nodejs\node.exe`）＋ bin 绝对路径。

## 限流

萌百有软限流：快速连发约 7 次即触发、停约 20 秒恢复，上百请求极易触 WAF。工具已内置串行限速（间隔 2.5s）＋失败退避＋磁盘缓存；请勿并发连发。仓库里的 Skill CLI 走另一套适合按需单发的节流：单站并发 ≤5、请求起点间隔 400ms（时间戳落盘，跨进程共享）＋ 20s 失败退避，同样带磁盘缓存；仍然别硬冲。

## 许可

- 代码：MITNC-1.0 (MIT + NO CLAUDE) © ODO-TECH。
- 萌百内容：CC BY-NC-SA 4.0，仅限非商业参考/摘要，须署名＋来源链接，不得全文转载或用于商业训练。工具只做按需检索，不做全文镜像。
- 本仓库内的 Skill（`skills/moegirl-wiki/`）同属 MITNC-1.0；用 skill 检索到的萌百内容仍适用上面 CC BY-NC-SA 4.0 的引用要求。
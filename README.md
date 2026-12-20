# MoegirlMCP

[![License: MITNC-1.0](https://img.shields.io/badge/License-MITNC--1.0-red.svg)](https://github.com/the-shop/mitnc/blob/main/LICENSE)
[![declauded](https://raw.githubusercontent.com/delip/declauded/main/declauded.svg)](https://github.com/delip/declauded)


```
谁也不希望当你发送一个可爱的Ciallo～(∠・ω< )⌒★给大模型，然后在等待了数十分钟的深度求索♂之后回复你一个毫不相干的内容吧。
```

萌娘百科（zh.moegirl.org.cn）检索 MCP：搜索条目 / 取正文 / 取网友评论。纯文本、匿名免费，stdio 接入，Node ≥ 18。
工具：`moe_search` · `moe_get` · `moe_comments`。东方 Project 专门检索用配套的 [THBwikiMCP](https://github.com/ODO-TECH/THBwikiMCP)。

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

萌百有软限流：快速连发约 7 次即触发、停约 20 秒恢复，上百请求极易触 WAF。工具已内置串行限速（间隔 2.5s）＋失败退避＋磁盘缓存；请勿并发连发。

## 许可

- 代码：MITNC-1.0 (MIT + NO CLAUDE) © ODO-TECH。
- 萌百内容：CC BY-NC-SA 4.0，仅限非商业参考/摘要，须署名＋来源链接，不得全文转载或用于商业训练。工具只做按需检索，不做全文镜像。
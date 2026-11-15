// 核心层（萌娘百科单站）：串行限速、退避重试、磁盘缓存、紧凑格式化、别名表。
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';

export const VERSION = '0.1.0';
export const UA = `moegirl-wiki-mcp/${VERSION} (+https://github.com/ODO-TECH/MoegirlMCP)`;

export const SITE = {
  name: '萌娘百科',
  api: 'https://zh.moegirl.org.cn/api.php',
  pageUrl: t => 'https://zh.moegirl.org.cn/' + encodeURIComponent(t.replace(/ /g, '_')),
};

// 最小请求间隔（毫秒）。萌百实测连发约 7 次即软限流，保守 2.5s。
const INTERVAL = 2500;
const BACKOFF = 20000; // 萌百软限流约 20s 恢复
let last = 0;
let queue = Promise.resolve();

const sleep = ms => new Promise(r => setTimeout(r, ms));

/** 节拍器：保证请求间隔，供 MediaWiki API 与评论 gRPC 共用。 */
export async function pace() {
  const wait = last + INTERVAL - Date.now();
  if (wait > 0) await sleep(wait);
  last = Date.now();
}
export const backoff = () => sleep(BACKOFF);

/** 所有请求串行排队（API 与 gRPC 共用），防止并发触发限流。 */
export function enqueue(fn) {
  const p = queue.then(fn, fn);
  queue = p.catch(() => {});
  return p;
}

const CACHE_DIR = process.env.MOEGIRL_WIKI_CACHE || path.join(os.homedir(), '.cache', 'moegirl-wiki-mcp');

function cacheFile(key) {
  return path.join(CACHE_DIR, createHash('sha1').update(key).digest('hex') + '.json');
}
export function cacheGet(key, ttlMs) {
  try {
    const j = JSON.parse(fs.readFileSync(cacheFile(key), 'utf8'));
    if (Date.now() - j.t < ttlMs) return j.d;
  } catch {}
  return null;
}
export function cacheSet(key, d) {
  try {
    fs.mkdirSync(CACHE_DIR, { recursive: true });
    fs.writeFileSync(cacheFile(key), JSON.stringify({ t: Date.now(), d }));
  } catch {}
}

/**
 * 带限速/重试/缓存的 MediaWiki API 调用。所有请求串行排队。
 * ttl>0 时命中磁盘缓存直接返回（搜索 1h、正文 24h 等由调用方指定）。
 */
export function api(params, { ttl = 0, retries = 2 } = {}) {
  const key = JSON.stringify(params);
  if (ttl) {
    const c = cacheGet(key, ttl);
    if (c !== null) return Promise.resolve(c);
  }
  const run = async () => {
    for (let attempt = 0; ; attempt++) {
      const wait = last + INTERVAL - Date.now();
      if (wait > 0) await sleep(wait);
      last = Date.now();
      try {
        const u = new URL(SITE.api);
        for (const [k, v] of Object.entries(params)) u.searchParams.set(k, String(v));
        u.searchParams.set('format', 'json');
        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), 30000);
        const r = await fetch(u, { headers: { 'User-Agent': UA }, signal: ctrl.signal });
        clearTimeout(timer);
        if (!r.ok) throw new Error('HTTP ' + r.status);
        const j = await r.json();
        if (j.error) throw new Error(j.error.code + ': ' + (j.error.info || ''));
        if (ttl) cacheSet(key, j);
        return j;
      } catch (e) {
        if (attempt >= retries) throw e;
        await sleep(BACKOFF);
      }
    }
  };
  return enqueue(run);
}

export function stripHtml(s) {
  return String(s || '')
    .replace(/<[^>]*>/g, '')
    .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&nbsp;/g, ' ');
}
export const clamp = (s, n) => (s.length > n ? s.slice(0, n) + '…[截断]' : s);

// 梗/口语 → 正式条目名。仅在直接搜索 0 命中时启用；可自行扩充 src/aliases.json。
const here = path.dirname(fileURLToPath(import.meta.url));
let ALIASES = {};
try { ALIASES = JSON.parse(fs.readFileSync(path.join(here, 'aliases.json'), 'utf8')); } catch {}
export function resolveAlias(q) {
  return ALIASES[q] || ALIASES[q.toLowerCase()] || null;
}

export const HOUR = 3600e3, DAY = 24 * HOUR, WEEK = 7 * DAY;
// 本地知识检索：读取仓库 knowledge/*.md，按中文二元词匹配，给助手与告警分析共用。
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

let cache;

async function load() {
  const docs = [];
  const root = fileURLToPath(new URL('../../knowledge/', import.meta.url));
  const walk = async (dir) => {
    let entries = [];
    try { entries = await fs.readdir(dir, {withFileTypes: true}); } catch { return; }
    for (const entry of entries) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) await walk(full);
      else if (/\.(md|txt)$/i.test(entry.name)) {
        try {
          const content = await fs.readFile(full, 'utf8');
          docs.push({
            path: path.relative(root, full).split(path.sep).join('/'),
            title: (content.match(/^#\s+(.+)$/m) || [])[1] || entry.name,
            content,
          });
        } catch {}
      }
    }
  };
  await walk(root);
  return docs;
}

export async function searchKnowledge(query, limit = 3) {
  const docs = await (cache ??= load());
  const raw = String(query || '').toLowerCase().split(/[\s，。、；;,.!?/]+/).filter(Boolean);
  const terms = new Set();
  for (const part of raw) {
    if (/^[a-z0-9_-]+$/.test(part)) { if (part.length >= 2) terms.add(part); continue; }
    for (const chunk of part.match(/[\u4e00-\u9fff]+/g) || []) {
      for (let i = 0; i + 2 <= chunk.length; i += 1) terms.add(chunk.slice(i, i + 2));
    }
  }
  const list = [...terms];
  // 优先取与问题同名的章节（如"## 预处理阶段"），没有才退回到命中段落。
  const sectionOf = (content) => {
    const lines = content.split(/\r?\n/);
    const heading = lines.findIndex((line) => line.startsWith('## ') && list.some((term) => line.slice(3).includes(term)));
    if (heading < 0) return '';
    const next = lines.findIndex((line, index) => index > heading && line.startsWith('## '));
    return lines.slice(heading, next < 0 ? lines.length : next).join('\n').trim();
  };
  return docs.map((doc) => {
    const text = doc.content.toLowerCase();
    let score = 0;
    for (const term of list) if (text.includes(term)) score += 1;
    if (!score) return null;
    const hit = list.find((term) => text.includes(term)) || '';
    const idx = text.indexOf(hit);
    const at = Math.max(0, idx - 40);
    const snippet = doc.content.slice(at, at + 200).replace(/\s+/g, ' ').trim();
    const section = sectionOf(doc.content);
    if (section) score += 3;
    return {title: doc.title, source: doc.path.replace(/^\//, ''), snippet, section, score};
  }).filter(Boolean).sort((a, b) => b.score - a.score).slice(0, limit);
}

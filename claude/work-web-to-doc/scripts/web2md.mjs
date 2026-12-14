#!/usr/bin/env node
// 웹 페이지(또는 브라우저에서 저장한 HTML 파일)의 본문만 마크다운으로 바꾼다. 모든 처리는 이 컴퓨터에서 한다.
//   node web2md.mjs <URL | 파일.html> [-o 결과.md]
// 처음 한 번: 이 폴더에서 npm ci
// 로그인이 필요한 페이지는 브라우저에서 "다른 이름으로 저장(HTML)" 후 파일 경로를 넘긴다.
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { JSDOM } from 'jsdom';
import { Readability, isProbablyReaderable } from '@mozilla/readability';
import TurndownService from 'turndown';

function turndown() {
  const td = new TurndownService({ headingStyle: 'atx', codeBlockStyle: 'fenced', bulletListMarker: '-' });
  td.remove(['script', 'style', 'noscript', 'iframe']);
  // 표는 마크다운 표로 (turndown 기본은 표를 HTML 그대로 남기지 않고 글자만 이어 붙인다)
  td.addRule('table', {
    filter: 'table',
    replacement(_content, node) {
      const rows = [...node.querySelectorAll('tr')].map((tr) =>
        [...tr.children].map((c) => c.textContent.replace(/\s+/g, ' ').replace(/\|/g, '\\|').trim()));
      if (rows.length === 0) return '';
      const width = Math.max(...rows.map((r) => r.length));
      const line = (r) => `| ${[...r, ...Array(width - r.length).fill('')].join(' | ')} |`;
      return `\n\n${line(rows[0])}\n| ${Array(width).fill('---').join(' | ')} |\n${rows.slice(1).map(line).join('\n')}\n\n`;
    },
  });
  return td;
}

export function htmlToMarkdown(html, source) {
  const url = /^https?:\/\//.test(source) ? source : 'http://localhost/';
  const dom = new JSDOM(html, { url });
  const doc = dom.window.document;
  for (const a of doc.querySelectorAll('a[href]')) a.setAttribute('href', a.href);
  const fallbackTitle = doc.title || '';
  const article = isProbablyReaderable(doc) ? new Readability(doc.cloneNode(true)).parse() : null;
  const fallback = !article || !article.content;
  let bodyHtml;
  if (fallback) {
    for (const el of doc.querySelectorAll('nav, header, footer, aside, script, style, noscript')) el.remove();
    bodyHtml = doc.body ? doc.body.innerHTML : html;
  } else {
    bodyHtml = article.content;
  }
  const title = (!fallback && article.title) || fallbackTitle;
  // turndown에 문자열 대신 jsdom 노드를 넘긴다 (표 규칙이 querySelectorAll을 쓴다)
  const box = doc.createElement('div');
  box.innerHTML = bodyHtml;
  const body = turndown().turndown(box).trim();
  const head = `${title ? `# ${title}\n\n` : ''}출처: ${source}\n\n`;
  return { title, markdown: head + body + '\n', fallback };
}

async function readInput(src) {
  if (/^https?:\/\//.test(src)) {
    const res = await fetch(src, { headers: { 'User-Agent': 'Mozilla/5.0 (web2md)' }, redirect: 'follow' });
    if (!res.ok) throw new Error(`가져오기 실패: HTTP ${res.status} ${src}`);
    return res.text();
  }
  return fs.readFileSync(src, 'utf8');
}

async function main(argv) {
  const o = argv.indexOf('-o');
  const out = o >= 0 ? argv[o + 1] : null;
  const src = argv.find((a, i) => a !== '-o' && (o < 0 || i !== o + 1));
  if (!src || (o >= 0 && !out)) {
    console.error('사용: node web2md.mjs <URL | 파일.html> [-o 결과.md]');
    return 2;
  }
  try {
    const { markdown, fallback } = htmlToMarkdown(await readInput(src), src);
    if (fallback) console.error('알림: 본문을 찾지 못해 페이지 전체를 변환했다. 메뉴 등이 섞였을 수 있다.');
    if (out) fs.writeFileSync(out, markdown); else process.stdout.write(markdown);
    return 0;
  } catch (e) {
    console.error(e.message);
    return 1;
  }
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = await main(process.argv.slice(2));
}

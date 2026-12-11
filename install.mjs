#!/usr/bin/env node
// 업무 자동화 skill 설치. 이 리포의 work-* 항목만 복사(덮어쓰기)하고 다른 항목은 건드리지 않는다.
//   node install.mjs                 skill + prompt 파일 설치
//   node install.mjs --skills-only   Agent Skills만
//   node install.mjs --prompts-only  VS Code 프롬프트 파일만
// 갱신: git pull 후 다시 실행.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export function installTargets({ platform, home, appData }) {
  const p = platform === 'win32' ? path.win32 : path.posix;
  const skills = p.join(home, '.copilot', 'skills');
  if (platform === 'win32') return { skills, prompts: p.join(appData, 'Code', 'User', 'prompts') };
  if (platform === 'darwin') return { skills, prompts: p.join(home, 'Library', 'Application Support', 'Code', 'User', 'prompts') };
  return { skills, prompts: p.join(home, '.config', 'Code', 'User', 'prompts') };
}

export function install({ repoRoot, targets, only }) {
  const done = [];
  if (only !== 'prompts') {
    const src = path.join(repoRoot, 'skills');
    for (const name of fs.readdirSync(src).filter((n) => n.startsWith('work-'))) {
      const dst = path.join(targets.skills, name);
      fs.rmSync(dst, { recursive: true, force: true });
      fs.cpSync(path.join(src, name), dst, { recursive: true });
      done.push(dst);
    }
  }
  if (only !== 'skills') {
    const src = path.join(repoRoot, 'prompts');
    fs.mkdirSync(targets.prompts, { recursive: true });
    for (const name of fs.readdirSync(src).filter((n) => n.startsWith('work-') && n.endsWith('.prompt.md'))) {
      const dst = path.join(targets.prompts, name);
      fs.copyFileSync(path.join(src, name), dst);
      done.push(dst);
    }
  }
  return done;
}

function main(argv) {
  const only = argv.includes('--skills-only') ? 'skills' : argv.includes('--prompts-only') ? 'prompts' : undefined;
  const targets = installTargets({
    platform: process.platform,
    home: os.homedir(),
    appData: process.env.APPDATA || path.join(os.homedir(), 'AppData', 'Roaming'),
  });
  const repoRoot = path.dirname(fileURLToPath(import.meta.url));
  const done = install({ repoRoot, targets, only });
  for (const d of done) console.log(`설치: ${d}`);
  console.log(`${done.length}개 설치 완료. VS Code를 다시 열면 반영된다.`);
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) main(process.argv.slice(2));

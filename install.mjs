#!/usr/bin/env node
// 업무 자동화 skill 설치. 이 리포의 work-* 항목만 복사(덮어쓰기)하고 다른 항목은 건드리지 않는다.
//   node install.mjs                 skill + prompt 파일 설치
//   node install.mjs --skills-only   Agent Skills만
//   node install.mjs --prompts-only  VS Code 프롬프트 파일만
//   node install.mjs --claude-zip    Claude 채팅 업로드용 ZIP을 claude-zip/ 에 만든다(설치는 안 함)
// 갱신: git pull 후 다시 실행.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import zlib from 'node:zlib';

export function installTargets({ platform, home, appData }) {
  const p = platform === 'win32' ? path.win32 : path.posix;
  const skills = p.join(home, '.copilot', 'skills');
  if (platform === 'win32') return { skills, prompts: p.join(appData, 'Code', 'User', 'prompts') };
  if (platform === 'darwin') return { skills, prompts: p.join(home, 'Library', 'Application Support', 'Code', 'User', 'prompts') };
  return { skills, prompts: p.join(home, '.config', 'Code', 'User', 'prompts') };
}

// skill 안의 도구(package-lock.json이 있는 폴더)는 의존성을 설치한다.
function npmCi(cwd) {
  const r = spawnSync('npm', ['ci', '--omit=dev', '--no-audit', '--no-fund'], { cwd, stdio: 'inherit', shell: process.platform === 'win32' });
  return r.status === 0;
}

function lockDirs(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    if (e.name === 'node_modules') return [];
    const p = path.join(dir, e.name);
    if (e.isDirectory()) return lockDirs(p);
    return e.name === 'package-lock.json' ? [dir] : [];
  });
}

export function install({ repoRoot, targets, only, run = npmCi }) {
  const done = [];
  if (only !== 'prompts') {
    const src = path.join(repoRoot, 'skills');
    for (const name of fs.readdirSync(src).filter((n) => n.startsWith('work-'))) {
      const dst = path.join(targets.skills, name);
      fs.rmSync(dst, { recursive: true, force: true });
      fs.cpSync(path.join(src, name), dst, { recursive: true });
      done.push(dst);
      for (const d of lockDirs(dst)) {
        if (!run(d)) console.error(`경고: 의존성 설치 실패 — ${d} 에서 npm ci 를 직접 실행한다.`);
      }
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

// --- Claude 채팅 업로드용 ZIP (외부 도구 없이 Node 내장 zlib만 쓴다) ---
const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

function crc32(buf) {
  let c = 0xffffffff;
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function filesIn(dir, base = dir) {
  return fs.readdirSync(dir, { withFileTypes: true })
    .filter((e) => e.name !== 'node_modules' && e.name !== '.DS_Store')
    .sort((a, b) => a.name.localeCompare(b.name))
    .flatMap((e) => {
      const p = path.join(dir, e.name);
      return e.isDirectory() ? filesIn(p, base) : [path.relative(base, p)];
    });
}

// dir 안의 파일을 rootName/ 아래에 담은 ZIP. 이름은 UTF-8(플래그 bit 11), 날짜는 1980-01-01 고정.
export function zipDir(dir, rootName) {
  const locals = [];
  const centrals = [];
  let offset = 0;
  for (const rel of filesIn(dir)) {
    const name = Buffer.from(`${rootName}/${rel.split(path.sep).join('/')}`, 'utf8');
    const data = fs.readFileSync(path.join(dir, rel));
    const packed = zlib.deflateRawSync(data);
    const crc = crc32(data);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(0x0800, 6);
    local.writeUInt16LE(8, 8);
    local.writeUInt16LE(0, 10);
    local.writeUInt16LE(0x21, 12);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(packed.length, 18);
    local.writeUInt32LE(data.length, 22);
    local.writeUInt16LE(name.length, 26);
    local.writeUInt16LE(0, 28);
    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(20, 4);
    central.writeUInt16LE(20, 6);
    local.copy(central, 8, 6, 30);
    central.writeUInt32LE(offset, 42);
    locals.push(local, name, packed);
    centrals.push(central, name);
    offset += local.length + name.length + packed.length;
  }
  const cd = Buffer.concat(centrals);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(centrals.length / 2, 8);
  end.writeUInt16LE(centrals.length / 2, 10);
  end.writeUInt32LE(cd.length, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, cd, end]);
}

// claude/work-* 마다 <outDir>/<이름>.zip. outDir는 매번 비우고 다시 만든다(지워진 skill의 ZIP이 남지 않게).
export function claudeZips({ repoRoot, outDir }) {
  const src = path.join(repoRoot, 'claude');
  if (!fs.existsSync(src)) throw new Error(`claude 폴더 없음: ${src}`);
  fs.rmSync(outDir, { recursive: true, force: true });
  fs.mkdirSync(outDir, { recursive: true });
  return fs.readdirSync(src).filter((n) => n.startsWith('work-')).sort().map((name) => {
    const dst = path.join(outDir, `${name}.zip`);
    fs.writeFileSync(dst, zipDir(path.join(src, name), name));
    return dst;
  });
}

function main(argv) {
  const repoRoot = path.dirname(fileURLToPath(import.meta.url));
  if (argv.includes('--claude-zip')) {
    const made = claudeZips({ repoRoot, outDir: path.join(repoRoot, 'claude-zip') });
    for (const z of made) console.log(`ZIP: ${z}`);
    console.log(`${made.length}개 ZIP 완료. Claude 채팅 설정 → 기능 → Skills에서 하나씩 업로드한다.`);
    return;
  }
  const only = argv.includes('--skills-only') ? 'skills' : argv.includes('--prompts-only') ? 'prompts' : undefined;
  const targets = installTargets({
    platform: process.platform,
    home: os.homedir(),
    appData: process.env.APPDATA || path.join(os.homedir(), 'AppData', 'Roaming'),
  });
  const done = install({ repoRoot, targets, only });
  for (const d of done) console.log(`설치: ${d}`);
  console.log(`${done.length}개 설치 완료. VS Code를 다시 열면 반영된다.`);
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) main(process.argv.slice(2));

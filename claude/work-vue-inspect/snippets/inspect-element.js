// work-vue-inspect — 선택한 요소의 정보 묶음을 클립보드에 복사하는 Chrome DevTools 스니펫.
// 사용: Elements 패널에서 요소를 고른다(Ctrl+Shift+C) → Sources > Snippets에서 이 스니펫 실행(Ctrl+Enter)
//       → AI 채팅에 /work-vue-inspect 입력 후 붙여넣기.
// 페이지를 바꾸지 않는다. 이메일·전화번호·6자리 이상 숫자열은 ***로 가린다.
(() => {
  let el = typeof $0 !== 'undefined' ? $0 : globalThis.$0;
  if (el && el.nodeType !== 1 && el.parentElement) el = el.parentElement; // 글자·주석 노드를 골랐을 때
  if (!el || el.nodeType !== 1) {
    console.log('[inspect] Elements 패널에서 요소를 먼저 선택한 뒤 다시 실행하세요.');
    return;
  }

  const MASKS = [
    /[\w.+-]+@[\w-]+(\.[\w-]+)+/g,
    /(\+?\d{1,3}[-.\s]?)?\(?\d{2,4}\)?[-.\s]\d{3,4}[-.\s]\d{4}/g,
    /\d{6,}/g,
  ];
  const mask = (s) => MASKS.reduce((t, re) => t.replace(re, '***'), String(s));
  // 가린 뒤에 자른다 — 먼저 자르면 경계에 걸친 개인정보 일부가 남는다
  const cut = (raw, n) => { const s = mask(raw); return s.length > n ? `${s.slice(0, n)}…(${s.length - n}자 생략)` : s; };
  const deepMask = (v) => {
    if (typeof v === 'string') return mask(v);
    if (Array.isArray(v)) return v.map(deepMask);
    if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, deepMask(x)]));
    return v;
  };

  const label = (n) => {
    let s = n.tagName.toLowerCase();
    if (n.id) return `${s}#${n.id}`;
    const cls = [...n.classList].slice(0, 3);
    if (cls.length) s += `.${cls.join('.')}`;
    const p = n.parentElement;
    if (p) {
      const same = [...p.children].filter((c) => c.tagName === n.tagName);
      if (same.length > 1) s += `:nth-of-type(${same.indexOf(n) + 1})`;
    }
    return s;
  };
  const selectorPath = (n) => {
    const parts = [];
    for (let c = n; c && c.nodeType === 1 && c !== document.documentElement; c = c.parentElement) {
      parts.unshift(label(c));
      if (c.id) break;
    }
    return parts.join(' > ');
  };

  const r = el.getBoundingClientRect();
  const cs = getComputedStyle(el);
  const STYLE_KEYS = ['display', 'position', 'top', 'left', 'right', 'bottom', 'width', 'height', 'min-width', 'max-width',
    'margin', 'padding', 'box-sizing', 'flex', 'flex-direction', 'justify-content', 'align-items', 'gap', 'grid-template-columns',
    'font-family', 'font-size', 'font-weight', 'line-height', 'color', 'background-color', 'border', 'border-radius',
    'z-index', 'overflow', 'opacity', 'visibility', 'cursor', 'text-align', 'white-space'];
  const styles = Object.fromEntries(STYLE_KEYS.map((k) => [k, cs.getPropertyValue(k)]).filter(([, v]) => v !== ''));

  const cssRules = [];
  let unreadableSheets = 0;
  let cssRulesTruncated = false;
  const MAX_RULES = 30;
  // @media·@supports·@layer·@container 머리부분을 그대로 조건으로 쓴다 (브라우저마다 속성 이름이 달라서)
  const conditionOf = (rule) => {
    const t = rule.cssText || '';
    const i = t.indexOf('{');
    return t.startsWith('@') && i > 0 ? t.slice(0, i).trim() : null;
  };
  const walkRules = (rules, conds, source) => {
    for (const rule of rules) {
      if (rule.styleSheet) { // @import
        try { walkRules(rule.styleSheet.cssRules, conds, rule.href || source); } catch { unreadableSheets += 1; }
        continue;
      }
      if (rule.selectorText) {
        let hit = false;
        try { hit = el.matches(rule.selectorText); } catch { /* 지원하지 않는 선택자 */ }
        if (hit) {
          if (cssRules.length >= MAX_RULES) cssRulesTruncated = true;
          else cssRules.push({ selector: rule.selectorText, css: rule.style.cssText, condition: conds.join(' ') || null, source });
        }
      }
      if (rule.cssRules && rule.cssRules.length) { // @media·@supports·@layer·@container·중첩 규칙
        const c = rule.selectorText ? null : conditionOf(rule);
        walkRules(rule.cssRules, c ? [...conds, c] : conds, source);
      }
    }
  };
  for (const sheet of document.styleSheets) {
    let rules;
    try { rules = sheet.cssRules; } catch { unreadableSheets += 1; continue; }
    walkRules(rules, [], sheet.href || 'inline <style>');
  }

  const accessibility = {};
  for (const a of el.attributes) {
    if (a.name === 'role' || a.name.startsWith('aria-') || ['alt', 'title', 'tabindex', 'for', 'name', 'type'].includes(a.name)) accessibility[a.name] = a.value;
  }
  if (el.id) {
    const lab = [...document.querySelectorAll('label[for]')].find((l) => l.htmlFor === el.id);
    if (lab) accessibility.labelText = cut(lab.textContent.trim(), 100);
  }

  const parents = [];
  for (let p = el.parentElement, i = 0; p && i < 3; p = p.parentElement, i += 1) {
    parents.push({ tag: p.tagName.toLowerCase(), id: p.id || null, classes: [...p.classList], childCount: p.children.length });
  }

  // Vue 흔적 — 운영 빌드에서는 남지 않는 정보가 많다. 없으면 비워 두고 이유를 적는다.
  const vue = { detected: false, major: null, version: null, components: [], componentsSource: null, componentsNote: null, scopedAttrs: [] };
  const appHost = document.querySelector('[data-v-app]') || [...document.querySelectorAll('body *')].find((n) => n.__vue_app__);
  const app = appHost && appHost.__vue_app__;
  if (app || appHost || globalThis.__VUE__) { vue.detected = true; vue.major = 3; vue.version = (app && app.version) || null; }
  let v2 = null;
  for (let c = el; c && !v2; c = c.parentElement) v2 = c.__vue__ || null;
  if (v2) { vue.detected = true; vue.major = 2; vue.version = (v2.$root && v2.$root.constructor && v2.$root.constructor.version) || null; }
  if (!vue.version && globalThis.Vue && globalThis.Vue.version) vue.version = globalThis.Vue.version;

  const INTERNAL = new Set(['KeepAlive', 'BaseTransition', 'Transition', 'TransitionGroup', 'Teleport', 'Suspense', 'AsyncComponentWrapper', 'RouterView', 'RouterLink']);
  const nameOf3 = (type) => {
    if (!type) return null;
    let n = null;
    if (typeof type === 'function') n = type.displayName || null; // 함수형 컴포넌트의 name은 압축된 이름일 수 있다
    else n = type.name || type.__name || (type.__file ? type.__file.split(/[\\/]/).pop().replace(/\.vue$/, '') : null);
    if (!n || n.length < 2 || INTERNAL.has(n)) return null;
    return n;
  };
  // 1) 개발 빌드: 요소에 __vueParentComponent가 붙어 있다
  let inst = null;
  for (let c = el; c && !inst; c = c.parentElement) inst = c.__vueParentComponent || null;
  for (let i = inst; i; i = i.parent) { const n = nameOf3(i.type); if (n) vue.components.push(n); }
  if (vue.components.length) vue.componentsSource = 'element';
  // 2) 운영 빌드: 마운트 컨테이너의 _vnode 트리를 내려가며 이 요소를 그린 컴포넌트를 찾는다
  if (!vue.components.length && vue.major === 3) {
    // 트리를 한 번만 돌며 '요소 → 컴포넌트 체인' 색인을 만든 뒤, 요소와 조상을 차례로 찾아본다
    const index = new Map();
    let budget = 500000;
    const stack = [...document.querySelectorAll('[data-v-app]')].map((n) => [n._vnode, []]).filter(([v]) => v);
    while (stack.length && budget > 0) {
      budget -= 1;
      const [vnode, chain] = stack.pop();
      if (!vnode || typeof vnode !== 'object') continue;
      if (vnode.component) {
        const n = nameOf3(vnode.component.type);
        stack.push([vnode.component.subTree, n ? [n, ...chain] : chain]);
        continue;
      }
      if (vnode.el && vnode.el.nodeType === 1 && !index.has(vnode.el)) index.set(vnode.el, chain);
      if (vnode.suspense && vnode.suspense.activeBranch) stack.push([vnode.suspense.activeBranch, chain]);
      if (Array.isArray(vnode.children)) for (const ch of vnode.children) stack.push([ch, chain]);
    }
    for (let c = el; c; c = c.parentElement) {
      const got = index.get(c);
      if (got && got.length) { vue.components = got; vue.componentsSource = 'vnode-tree'; break; }
    }
    if (budget <= 0) vue.componentsNote = '페이지가 커서 컴포넌트 트리를 끝까지 보지 못했다.';
  }
  for (let i = v2; i; i = i.$parent) { const n = i.$options && (i.$options.name || i.$options._componentTag); if (n) vue.components.push(n); }
  if (v2 && vue.components.length) vue.componentsSource = 'vue2-instance';
  if (vue.detected && vue.components.length === 0) {
    vue.componentsNote = '컴포넌트 이름을 찾지 못했다(운영 빌드에서 이름이 지워졌거나 트리에 닿지 못함). data-v-* 속성과 클래스 이름으로 추정해야 한다.';
  }
  for (let c = el; c; c = c.parentElement) {
    for (const a of c.attributes || []) if (a.name.startsWith('data-v-') && a.name !== 'data-v-app' && !vue.scopedAttrs.includes(a.name)) vue.scopedAttrs.push(a.name);
    if (vue.scopedAttrs.length >= 10) break;
  }

  const report = deepMask({
    tool: 'work-vue-inspect snippet v1',
    page: { url: location.origin + location.pathname, queryKeys: [...new URLSearchParams(location.search).keys()], title: document.title, capturedAt: new Date().toISOString(), viewport: { width: innerWidth, height: innerHeight } },
    element: {
      tag: el.tagName.toLowerCase(),
      selector: selectorPath(el),
      rect: { x: Math.round(r.x), y: Math.round(r.y), width: Math.round(r.width), height: Math.round(r.height) },
      html: cut(el.outerHTML, 4000),
      text: cut((el.innerText || el.textContent || '').trim(), 500),
    },
    styles,
    cssRules,
    cssRulesTruncated,
    unreadableSheets,
    accessibility,
    parents,
    vue,
    scripts: [...document.scripts].map((s) => s.src).filter(Boolean).slice(0, 20),
  });

  const json = JSON.stringify(report, null, 2);
  // DevTools의 copy()만 믿는다. 페이지가 copy라는 이름을 덮어썼으면 콘솔 출력으로 대신한다.
  const copyFn = typeof copy === 'function' ? copy : null;
  if (copyFn) {
    copyFn(json);
    console.log(`[inspect] ${report.element.selector} 정보를 클립보드에 복사했습니다 (${json.length}자). AI 채팅에 /work-vue-inspect 입력 후 붙여넣으세요.`);
  } else {
    console.log('[inspect] 클립보드 복사를 쓸 수 없습니다. 아래 출력을 직접 복사해 /work-vue-inspect 뒤에 붙여넣으세요.');
    console.log(json);
  }
})();

// 2026 인공지능 활용 선도교사 후속전문연수 — 바이브코딩 실습 페이지(중등심화)
// 4·5·6차시 및 사전 준비 페이지 공통 스크립트 (localStorage 기반 진행률·변수 치환·빈칸 자동 저장·프롬프트 복사)

const STORAGE_PREFIX = 'vibe27_agvs_';

const store = {
  get(key, fallback) {
    try {
      const raw = localStorage.getItem(STORAGE_PREFIX + key);
      return raw === null ? fallback : JSON.parse(raw);
    } catch {
      return fallback;
    }
  },
  set(key, val) {
    try {
      localStorage.setItem(STORAGE_PREFIX + key, JSON.stringify(val));
    } catch { /* 스토리지 제한 환경 무시 */ }
  },
};

const DEFAULTS = {
  subject: '고2 인공지능 기초 · 생성형 AI의 원리',
  app: '수준별 학습자료 변환기',
  repo: 'level-reader',
  classCode: '1-3',
};

const PAGE_STEP_COUNTS = {
  index: 5,
  s4: 11,
  s5: 13,
  s6: 12,
};

const esc = (s) => String(s)
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;');

let vars = store.get('vars', {});
let checks = store.get('checks', {});
let showAdv = store.get('adv', true);

function valFor(key) {
  const v = (vars[key] || '').trim();
  return v || DEFAULTS[key] || `{${key}}`;
}

function fillPlain(raw) {
  return raw.replace(/\{(subject|app|repo|classCode)\}/g, (_, k) => valFor(k));
}

function fillHtml(raw) {
  return esc(raw).replace(/\{(subject|app|repo|classCode)\}/g, (_, k) => `<mark>${esc(valFor(k))}</mark>`);
}

function renderPrompts() {
  document.querySelectorAll('pre[data-raw]').forEach((pre) => {
    pre.innerHTML = fillHtml(pre.dataset.raw);
  });
  document.querySelectorAll('[data-var-raw]').forEach((el) => {
    el.textContent = fillPlain(el.dataset.varRaw);
  });
}

async function copyText(text, btn, fallbackNode) {
  let ok = false;
  try {
    await navigator.clipboard.writeText(text);
    ok = true;
  } catch {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      ok = document.execCommand('copy');
      ta.remove();
    } catch { /* fallback selection */ }
  }
  if (!ok && fallbackNode) {
    const r = document.createRange();
    r.selectNodeContents(fallbackNode);
    const sel = window.getSelection();
    sel.removeAllRanges();
    sel.addRange(r);
  }
  const orig = btn.dataset.origLabel || btn.textContent;
  btn.dataset.origLabel = orig;
  btn.textContent = ok ? '복사됨 ✓' : '선택됨 · Ctrl+C';
  btn.classList.add('ok');
  setTimeout(() => {
    btn.textContent = orig;
    btn.classList.remove('ok');
  }, 1600);
}

function updateProgress() {
  const pageId = document.body.dataset.page;
  // 현재 페이지 내 체크박스 기준으로 실제 진행률 계산
  const pageBoxes = [...document.querySelectorAll('input[type="checkbox"][data-key]')];
  const visibleBoxes = pageBoxes.filter((el) => !el.closest('.section.adv.hidden-adv'));
  if (visibleBoxes.length) {
    const done = visibleBoxes.filter((el) => el.checked).length;
    const pct = Math.round((done / visibleBoxes.length) * 100);
    const pbar = document.getElementById('pbar');
    const ptxt = document.getElementById('ptxt');
    if (pbar) pbar.style.width = `${pct}%`;
    if (ptxt) ptxt.textContent = `${pct}% 완료 (${done}/${visibleBoxes.length})`;
    // 현재 페이지 최신 총 개수도 저장해 다른 페이지의 사이드바 진행률에 반영
    const counts = store.get('counts', {});
    counts[pageId] = visibleBoxes.length;
    store.set('counts', counts);
  }

  // 좌측 사이드바 모든 차시 진행률 갱신
  const savedCounts = { ...PAGE_STEP_COUNTS, ...store.get('counts', {}) };
  document.querySelectorAll('.sbtn[data-page-id]').forEach((a) => {
    const pid = a.dataset.pageId;
    const total = savedCounts[pid] || 1;
    const prefix = `${pid}.`;
    const doneCount = Object.keys(checks).filter((k) => k.startsWith(prefix) && checks[k]).length;
    const pct = Math.min(100, Math.round((doneCount / total) * 100));
    const fill = a.querySelector('.bar i');
    const txt = a.querySelector('.pct-txt');
    if (fill) fill.style.width = `${pct}%`;
    if (txt) txt.textContent = `${pct}%`;
    a.classList.toggle('done', pct === 100);
  });
}

function applyAdvToggle() {
  document.querySelectorAll('.section.adv').forEach((sec) => {
    sec.classList.toggle('hidden-adv', !showAdv);
  });
  const advT = document.getElementById('v-adv-t');
  if (advT) advT.textContent = showAdv ? '보기' : '숨김';
  updateProgress();
}

function initHeaderSettings() {
  const form = document.getElementById('settings');
  if (form) form.addEventListener('submit', (e) => e.preventDefault());

  ['subject', 'app', 'repo', 'classCode'].forEach((k) => {
    const el = document.getElementById('v-' + k);
    if (!el) return;
    el.value = vars[k] || '';
    el.addEventListener('input', () => {
      vars[k] = el.value;
      store.set('vars', vars);
      renderPrompts();
    });
  });

  const advEl = document.getElementById('v-adv');
  if (advEl) {
    advEl.checked = showAdv;
    advEl.addEventListener('change', () => {
      showAdv = advEl.checked;
      store.set('adv', showAdv);
      applyAdvToggle();
    });
  }
}

function initCheckboxes() {
  document.querySelectorAll('input[type="checkbox"][data-key]').forEach((cb) => {
    const k = cb.dataset.key;
    cb.checked = !!checks[k];
    cb.closest('.step')?.classList.toggle('checked', cb.checked);
    cb.addEventListener('change', () => {
      if (cb.checked) checks[k] = true;
      else delete checks[k];
      store.set('checks', checks);
      cb.closest('.step')?.classList.toggle('checked', cb.checked);
      updateProgress();
    });
  });

  const resetBtn = document.getElementById('reset');
  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      const pageId = document.body.dataset.page;
      document.querySelectorAll('input[type="checkbox"][data-key]').forEach((cb) => {
        cb.checked = false;
        cb.closest('.step')?.classList.remove('checked');
        delete checks[cb.dataset.key];
      });
      // 페이지 prefix 정리
      Object.keys(checks).forEach((k) => {
        if (k.startsWith(pageId + '.')) delete checks[k];
      });
      store.set('checks', checks);
      updateProgress();
    });
  }
}

function initPromptCopy() {
  // 초기 <pre> 내용 및 본문·표·체크리스트 안의 {변수}를 data-raw로 보존
  document.querySelectorAll('.prompt pre').forEach((pre) => {
    if (!pre.dataset.raw) pre.dataset.raw = pre.textContent.trim();
  });
  document.querySelectorAll('.manual code, .guide-table code, .step .st, .note code').forEach((el) => {
    if (/\{(subject|app|repo|classCode)\}/.test(el.textContent)) {
      el.dataset.varRaw = el.textContent;
    }
  });
  renderPrompts();

  document.addEventListener('click', (e) => {
    const btn = e.target.closest('.copy');
    if (!btn) return;
    const pre = btn.closest('.prompt')?.querySelector('pre');
    if (!pre) return;
    copyText(fillPlain(pre.dataset.raw), btn, pre);
  });
}

function initFillableForms() {
  // 연수생이 직접 작성하는 빈칸 필드(data-fill="고유키") 자동 저장 + 프롬프트 조합 복사
  const savedFills = store.get('fills', {});
  document.querySelectorAll('[data-fill]').forEach((el) => {
    const k = el.dataset.fill;
    if (savedFills[k] !== undefined) el.value = savedFills[k];
    el.addEventListener('input', () => {
      savedFills[k] = el.value;
      store.set('fills', savedFills);
      const badge = el.closest('.fill-card')?.querySelector('.fill-saved');
      if (badge) badge.textContent = '이 브라우저에 자동 저장됨';
    });
  });

  // 작성 내용 프롬프트 조합 복사
  document.querySelectorAll('.btn-copy-fill').forEach((btn) => {
    btn.addEventListener('click', () => {
      const card = btn.closest('.fill-card');
      if (!card) return;
      const prefix = btn.dataset.prefix || '';
      const suffix = btn.dataset.suffix || '';
      const lines = [];
      if (prefix) lines.push(fillPlain(prefix), '');
      card.querySelectorAll('[data-fill]').forEach((el) => {
        const label = el.dataset.label || el.id;
        const val = el.value.trim() || '(직접 작성 필요)';
        lines.push(`- ${label}: ${val}`);
      });
      if (suffix) lines.push('', fillPlain(suffix));
      copyText(lines.join('\n'), btn);
    });
  });

  // 카드별 빈칸 초기화
  document.querySelectorAll('.btn-clear-fill').forEach((btn) => {
    btn.addEventListener('click', () => {
      const card = btn.closest('.fill-card');
      if (!card) return;
      card.querySelectorAll('[data-fill]').forEach((el) => {
        el.value = '';
        delete savedFills[el.dataset.fill];
      });
      store.set('fills', savedFills);
      const badge = card.querySelector('.fill-saved');
      if (badge) badge.textContent = '초기화됨';
    });
  });
}

function initMemo() {
  const memo = document.getElementById('memo');
  if (!memo) return;
  const pageId = document.body.dataset.page || 'index';
  memo.value = store.get('memo:' + pageId, '');
  memo.addEventListener('input', () => {
    store.set('memo:' + pageId, memo.value);
  });
}

document.addEventListener('DOMContentLoaded', () => {
  initHeaderSettings();
  initPromptCopy();
  initCheckboxes();
  initFillableForms();
  initMemo();
  applyAdvToggle();
});

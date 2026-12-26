'use strict';

/* ======================== ДАННЫЕ ПО УМОЛЧАНИЮ ======================== */

const MONTHS = ['января','февраля','марта','апреля','мая','июня','июля','августа','сентября','октября','ноября','декабря'];
const LS_KEY = 'practika-konstruktor-v2';

const DEFAULT_SAFETY = [
  { type: 'Вводный инструктаж', date: '', who: '' },
  { type: 'Повторный инструктаж на рабочем месте', date: '', who: '' },
  { type: 'Повторный инструктаж, связанный с переменой рабочего места', date: '', who: '' }
];

const OK = [
  'ОК 1. Выбирать способы решения задач профессиональной деятельности применительно к различным контекстам',
  'ОК 2. Использовать современные средства поиска, анализа и интерпретации информации и информационных технологий для выполнения задач профессиональной деятельности',
  'ОК 3. Планировать и реализовывать собственное профессиональное и личностное развитие, предпринимательскую деятельность в профессиональной сфере, использовать знания по правовой и финансовой грамотности в различных жизненных ситуациях',
  'ОК 4. Эффективно взаимодействовать и работать в коллективе и команде',
  'ОК 5. Осуществлять устную и письменную коммуникацию на государственном языке Российской Федерации с учетом особенностей социального и культурного контекста',
  'ОК 6. Проявлять гражданско-патриотическую позицию, демонстрировать осознанное поведение на основе традиционных российских духовно-нравственных ценностей, в том числе с учетом гармонизации межнациональных отношений, применять стандарты антикоррупционного поведения',
  'ОК 7. Содействовать сохранению окружающей среды, ресурсосбережению, применять знания об изменении климата, принципы бережливого производства, эффективно действовать в чрезвычайных ситуациях',
  'ОК 8. Использовать средства физической культуры для сохранения и укрепления здоровья в процессе профессиональной деятельности и поддержания необходимого уровня физической подготовленности',
  'ОК 9. Пользоваться профессиональной документацией на государственном и иностранном языках'
];

const PK = [
  'ПК 11.1. Осуществлять сбор, обработку и анализ информации для проектирования баз данных',
  'ПК 11.2. Проектировать базу данных на основе анализа предметной области',
  'ПК 11.3. Разрабатывать объекты базы данных в соответствии с результатами анализа предметной области',
  'ПК 11.4. Реализовывать базу данных в конкретной системе управления базами данных',
  'ПК 11.5. Администрировать базы данных',
  'ПК 11.6. Защищать информацию в базе данных с использованием технологии защиты информации'
];

const FIXED_ACADEMIC_YEAR = '2026 – 2027';
const ATT_WORK_ROWS = 16;
const TASKS_PAGE1_LINES = 17;
const TASKS_CONT_LINES = 26;
const TS_ROWS_PER_COL = 19;
const ENTRIES_PER_PAGE = 16;
const MAX_TOASTS = 3;

function makePracticeDefaults(extra = {}) {
  return {
    from: '',
    to: '',
    issueDate: '',
    hours: '',
    weeks: '',
    org: '',
    address: '',
    supervisor: '',
    supervisorPost: '',
    collegeSupervisor: '',
    grade: '',
    level: '',
    okLevels: {},
    pkLevels: {},
    attWorks: '',
    attQuality: '',
    safety: DEFAULT_SAFETY.map(r => ({ ...r })),
    ts: {},
    entryDates: '',
    works: '',
    taskRows: [],
    ...extra
  };
}

const DEFAULT = {
  student: {
    fio: '',
    gender: '',
    course: '',
    group: '',
    specialty: ''
  },
  module: {
    code: '',
    name: ''
  },
  study: makePracticeDefaults(),
  prod: makePracticeDefaults({
    director: '',
    directorPost: '',
    basis: '',
    bank: ''
  }),
  contract: {
    number: '',
    date: ''
  }
};

const BRANCH = {
  directorShort: 'Кобзарь Т.А.',
  directorFull: 'Кобзарь Татьяна Анатольевна',
  directorFullGen: 'Кобзарь Татьяны Анатольевны',
  position: 'и.о. директора',
  basis: 'Положения о филиале, доверенности № 50 от 26.08.2025 г.',
  address: '659332, Алтайский край, г. Бийск, ул. Социалистическая, 123/1',
  phone: '8 (385-4) 24-01-47',
  bank: 'ОТДЕЛЕНИЕ БАРНАУЛ БАНКА РОССИИ // УФК по Алтайскому краю, г. Барнаул. БИК 010173001. Единый казначейский счёт: 40102810045370000009. Казначейский счёт: 03214643000000011700.',
  recipient: 'УФК по Алтайскому краю (филиал АлтГУ в г. Бийске, л/счёт 20176Х39710), ИНН 2225004738, КПП 220402001'
};

/* ======================== УТИЛИТЫ ======================== */

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

function clone(o) { return JSON.parse(JSON.stringify(o)); }
function isObj(v) { return v && typeof v === 'object' && !Array.isArray(v); }

function mergeDeep(base, extra) {
  if (!isObj(extra)) return base;
  Object.keys(extra).forEach(k => {
    if (k === '__proto__' || k === 'constructor' || k === 'prototype') return;
    if (isObj(base[k]) && isObj(extra[k])) mergeDeep(base[k], extra[k]);
    else base[k] = extra[k];
  });
  return base;
}

function normalizeState(s) {
  ['study', 'prod'].forEach(k => {
    const p = s[k];
    if (!isObj(p)) return;
    if (!isObj(p.okLevels)) p.okLevels = {};
    if (!isObj(p.pkLevels)) p.pkLevels = {};
    if (!isObj(p.ts)) p.ts = {};
    const baseSafety = clone(DEFAULT_SAFETY);
    if (Array.isArray(p.safety) && p.safety.length) {
      p.safety = p.safety.slice(0, Math.max(3, p.safety.length)).map((row, idx) => ({
        type: isObj(row) && row.type !== undefined ? String(row.type) : (baseSafety[idx] ? baseSafety[idx].type : ''),
        date: isObj(row) && row.date !== undefined ? String(row.date) : '',
        who: isObj(row) && row.who !== undefined ? String(row.who) : ''
      }));
      while (p.safety.length < 3) p.safety.push(baseSafety[p.safety.length]);
    } else {
      p.safety = baseSafety;
    }
    if (Array.isArray(p.taskRows)) {
      p.taskRows = p.taskRows.map(row => ({
        text: isObj(row) && row.text !== undefined ? String(row.text) : '',
        mark: isObj(row) && row.mark !== undefined ? String(row.mark) : ''
      }));
    } else {
      const legacyTasks = getRawLines(p.tasks);
      const legacyMarks = getRawLines(p.taskMarks);
      const count = trimmedLineCount(legacyTasks, legacyMarks);
      p.taskRows = Array.from({ length: count }, (_, idx) => ({
        text: (legacyTasks[idx] || '').trim(),
        mark: (legacyMarks[idx] || '').trim()
      }));
    }
    delete p.tasks;
    delete p.taskMarks;
    while (p.taskRows.length && !String(p.taskRows[p.taskRows.length - 1].text || '').trim() && !String(p.taskRows[p.taskRows.length - 1].mark || '').trim()) {
      p.taskRows.pop();
    }
  });
  if (!isObj(s.module)) s.module = clone(DEFAULT.module);
  if (!isObj(s.contract)) s.contract = clone(DEFAULT.contract);
  return s;
}

function loadState() {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (!raw) return normalizeState(clone(DEFAULT));
    return normalizeState(mergeDeep(clone(DEFAULT), JSON.parse(raw)));
  } catch (e) {
    return normalizeState(clone(DEFAULT));
  }
}

let state = loadState();

function getPath(obj, path) {
  return path.split('.').reduce((o, k) => (o !== undefined && o !== null ? o[k] : undefined), obj);
}
function setPath(obj, path, value) {
  const keys = path.split('.');
  if (keys.some(k => k === '__proto__' || k === 'constructor' || k === 'prototype')) return;
  let cur = obj;
  keys.slice(0, -1).forEach(k => {
    if (cur[k] === undefined || cur[k] === null || typeof cur[k] !== 'object') cur[k] = {};
    cur = cur[k];
  });
  cur[keys[keys.length - 1]] = value;
}

function saveState() {
  try { localStorage.setItem(LS_KEY, JSON.stringify(state)); } catch (e) { /* предпросмотр без localStorage */ }
}

const ESC_MAP = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
function esc(v) { return String(v ?? '').replace(/[&<>"']/g, c => ESC_MAP[c]); }
function pad2(n) { return String(n).padStart(2, '0'); }

function iso(s) {
  if (!s || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return null;
  const [y, m, d] = s.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  if (dt.getFullYear() !== y || dt.getMonth() !== m - 1 || dt.getDate() !== d) return null;
  return dt;
}

function dShort(s) {
  const dt = iso(s);
  if (!dt) return '__.__.____';
  return dShortObj(dt);
}

function dShortBlank(s) {
  const dt = iso(s);
  if (!dt) return '';
  return dShortObj(dt);
}

function dShortObj(dt) {
  return `${pad2(dt.getDate())}.${pad2(dt.getMonth() + 1)}.${dt.getFullYear()}`;
}

function isoObj(dt) {
  return `${dt.getFullYear()}-${pad2(dt.getMonth() + 1)}-${pad2(dt.getDate())}`;
}

function dLong(s, genitiveYear = false) {
  const dt = iso(s);
  if (!dt) return '«___» ____________ 20__ г.';
  return `«${pad2(dt.getDate())}» ${MONTHS[dt.getMonth()]} ${dt.getFullYear()}${genitiveYear ? ' года' : ' г.'}`;
}

function plural(n, one, few, many) {
  n = Math.abs(Number(n)) || 0;
  if (!Number.isInteger(n)) return few;
  const n10 = n % 10, n100 = n % 100;
  if (n10 === 1 && n100 !== 11) return one;
  if (n10 >= 2 && n10 <= 4 && (n100 < 10 || n100 >= 20)) return few;
  return many;
}

function workdays(from, to) {
  const a = iso(from), b = iso(to);
  if (!a || !b || a > b) return [];
  const out = [];
  const d = new Date(a);
  while (d <= b) {
    const w = d.getDay();
    if (w !== 0 && w !== 6) out.push(new Date(d));
    d.setDate(d.getDate() + 1);
  }
  return out;
}

function splitLines(s) {
  return String(s || '').split(/\r?\n/).map(x => x.trim()).filter(Boolean);
}

function getRawLines(s) {
  return String(s || '').split(/\r?\n/);
}

function trimmedLineCount(...lineArrays) {
  let total = Math.max(0, ...lineArrays.map(arr => arr.length));
  while (total > 0 && lineArrays.every(arr => !(arr[total - 1] || '').trim())) total--;
  return total;
}

function hoursGenitive(n) {
  const num = Math.abs(Number(String(n ?? '').replace(',', '.')));
  if (!Number.isFinite(num)) return 'часов';
  return num === 1 ? 'часа' : 'часов';
}

function setIndexedLine(path, index, value, preserveGaps = false) {
  const raw = preserveGaps ? getRawLines(getPath(state, path)) : splitLines(getPath(state, path));
  while (raw.length <= index) raw.push('');
  raw[index] = value;
  if (preserveGaps) {
    while (raw.length && String(raw[raw.length - 1] || '').trim() === '') raw.pop();
    setPath(state, path, raw.join('\n'));
  } else {
    setPath(state, path, raw.filter(line => String(line || '').trim() !== '').join('\n'));
  }
}

function lowerFirst(s) {
  s = String(s || '').trim();
  return s ? s.charAt(0).toLowerCase() + s.slice(1) : s;
}

function pickTasks(tasks, n) {
  if (n <= 0) return [];
  if (!tasks.length) return Array(n).fill('');
  if (n === 1) return [tasks[0]];
  if (tasks.length <= n) {
    const out = [];
    for (let i = 0; i < n; i++) {
      out.push(tasks[Math.min(tasks.length - 1, Math.floor(i * tasks.length / n))]);
    }
    return out;
  }
  const out = [tasks[0]];
  for (let i = 1; i < n - 1; i++) {
    out.push(tasks[Math.round(i * (tasks.length - 1) / (n - 1))]);
  }
  out.push(tasks[tasks.length - 1]);
  return out;
}

function spreadHours(total, n) {
  if (!n) return [];
  const t = Number(total) || 0;
  if (!t) return Array(n).fill('');
  const base = Math.round((t / n) * 10) / 10;
  const arr = Array(n).fill(base);
  const last = Math.round((t - base * (n - 1)) * 10) / 10;
  arr[n - 1] = last;
  return arr;
}

function numRu(n) {
  return n === '' || n === null || n === undefined ? '' : String(n).replace('.', ',');
}

function chunk(arr, size) {
  const out = [];
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
  return out;
}

function practiceAcc(key) { return key === 'study' ? 'учебную' : 'производственную'; }
function practiceGen(key) { return key === 'study' ? 'учебной' : 'производственной'; }

function orgText(p) {
  return p.org || '____________________________________________________________';
}
function addressText(p) {
  return p.address || '____________________________________________________________';
}
function bankText(p) {
  return p.bank || '____________________________________________________________';
}
function directorRepHtml(p) {
  const postRaw = String(p.directorPost || '').trim();
  const fioRaw = String(p.director || '').trim();
  const postHtml = `<span${editAttrs('prod.directorPost', p.directorPost)}>${esc(postRaw ? lowerFirst(postRaw) : '______________')}</span>`;
  const fioHtml = `<span${editAttrs('prod.director', p.director)}>${esc(fioRaw || '____________________________')}</span>`;
  return `в лице ${postHtml} ${fioHtml}`;
}

function moduleSlug() {
  const code = String(state.module.code || '').trim();
  if (!code) return '';
  return code.toLowerCase().replace(/[^a-zа-яё0-9]+/gi, '').replace(/^пм/i, 'pm');
}

function updateBrand() {
  const code = String(state.module.code || '').trim();
  const numMatch = code.match(/\d+/);
  const logoNum = $('#brand-logo-num');
  if (logoNum) logoNum.textContent = numMatch ? numMatch[0] : '';
  const sub = $('#brand-sub');
  if (sub) {
    const parts = ['Конструктор бланков'];
    if (code) parts.push(code);
    parts.push('печать A4');
    sub.textContent = parts.join(' · ');
  }
  document.title = code ? `Документы практики (${code}) — конструктор` : 'Документы практики — конструктор';
}

/* ======================== ОБЩИЕ БЛОКИ БЛАНКОВ ======================== */

function docHead() {
  return `<div class="doc-head">
    <div>Министерство науки и высшего образования Российской Федерации</div>
    <div class="l2">филиал федерального государственного бюджетного образовательного учреждения</div>
    <div>высшего образования «Алтайский государственный университет» в г. Бийске</div>
  </div>`;
}

function editAttrs(path, raw = '', type = 'text', multiline = false, index = null, preserveGaps = false) {
  return ` data-edit="${esc(path)}" data-edit-raw="${esc(raw ?? '')}" data-edit-type="${esc(type)}"${multiline ? ' data-edit-multiline="true"' : ''}${index !== null && index !== undefined ? ` data-edit-index="${esc(index)}"` : ''}${preserveGaps ? ' data-edit-preserve-gaps="true"' : ''}`;
}

function editableSpan(path, value, raw = value, type = 'text', multiline = false, className = '') {
  const cls = className ? ` class="${className}"` : '';
  return `<span${cls}${editAttrs(path, raw, type, multiline)}>${esc(value)}</span>`;
}

function field(label, value, caption = '', path = '', raw = value, type = 'text') {
  const v = (value === undefined || value === null || value === '') ? '&nbsp;' : esc(value);
  const attrs = path ? editAttrs(path, raw, type) : '';
  return `<div class="field"><span class="flabel">${label}</span><span class="fwrap"><span class="fvalue"${attrs}>${v}</span>${caption ? `<span class="fcaption">${caption}</span>` : ''}</span></div>`;
}

function fieldHtml(label, html, caption = '', attrs = '', bare = true) {
  const valueClass = bare ? 'fvalue fvalue--bare' : 'fvalue';
  return `<div class="field"><span class="flabel">${label}</span><span class="fwrap"><span class="${valueClass}"${attrs}>${html || '&nbsp;'}</span>${caption ? `<span class="fcaption">${caption}</span>` : ''}</span></div>`;
}

function levelCells(defaultLevel, groupPath = '', idx = -1, rowLevels = {}) {
  const active = (rowLevels && Object.prototype.hasOwnProperty.call(rowLevels, idx)) ? rowLevels[idx] : defaultLevel;
  return ['низкий', 'средний', 'высокий'].map(l => {
    const attrs = groupPath
      ? ` data-level-group="${esc(groupPath)}" data-level-index="${esc(idx)}" data-level-value="${l}" title="Нажмите, чтобы отметить уровень «${l}»"`
      : '';
    return `<td class="lvl"${attrs}><span class="cbox">${l === active ? '<svg class="tick-svg" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12.5l5 5L20 6.5"/></svg>' : ''}</span>${l}</td>`;
  }).join('');
}

/* ======================== НАПРАВЛЕНИЕ ======================== */

function renderDirection(key) {
  const p = state[key];
  const title = key === 'study' ? 'НАПРАВЛЕНИЕ НА УЧЕБНУЮ ПРАКТИКУ' : 'НАПРАВЛЕНИЕ НА ПРОИЗВОДСТВЕННУЮ ПРАКТИКУ';
  const sub = key === 'prod' ? '(ПО ПРОФИЛЮ СПЕЦИАЛЬНОСТИ)' : '';
  const specRaw = String(state.student.specialty || '');
  const groupRaw = String(state.student.group || '');
  const specHtml = `<span${editAttrs('student.specialty', specRaw)}>${esc(specRaw || '____________________________________')}</span>, группа <span${editAttrs('student.group', groupRaw)}>${esc(groupRaw || '___________')}</span>`;
  const rangeHtml = `с <span${editAttrs(`${key}.from`, p.from, 'date')}>${dShort(p.from)}</span> по <span${editAttrs(`${key}.to`, p.to, 'date')}>${dShort(p.to)}</span>`;
  const hasSup = Boolean(String(p.supervisor || '').trim() || String(p.supervisorPost || '').trim());
  const supHtml = hasSup
    ? `${p.supervisorPost ? `<span${editAttrs(`${key}.supervisorPost`, p.supervisorPost)}>${esc(p.supervisorPost)}</span>` : ''}${p.supervisorPost && p.supervisor ? ', ' : ''}${p.supervisor ? `<span${editAttrs(`${key}.supervisor`, p.supervisor)}>${esc(p.supervisor)}</span>` : ''}`
    : '&nbsp;';
  const appointedHtml = hasSup
    ? `${p.supervisor ? `<span${editAttrs(`${key}.supervisor`, p.supervisor)}>${esc(p.supervisor)}</span>` : ''}${p.supervisor && p.supervisorPost ? ', ' : ''}${p.supervisorPost ? `<span${editAttrs(`${key}.supervisorPost`, p.supervisorPost)}>${esc(p.supervisorPost)}</span>` : ''}`
    : '&nbsp;';
  const emptySupAttrs = !hasSup ? editAttrs(`${key}.supervisor`, p.supervisor) : '';
  const dur = `<span class="finline"${editAttrs(`${key}.weeks`, p.weeks, 'number')}>${esc(p.weeks || '__')}</span> <span class="fcap-i">(недель)</span>&nbsp;&nbsp;<span class="finline"${editAttrs(`${key}.hours`, p.hours, 'number')}>${esc(p.hours || '__')}</span> <span class="fcap-i">(часов)</span>`;

  return `
  <section class="sheet dir-page">
    ${docHead()}
    <div class="doc-title">${title}</div>
    ${sub ? `<div class="doc-subtitle">${sub}</div>` : ''}
    <div class="form-block">
      ${field('Студент', state.student.fio, '(фамилия, имя, отчество)', 'student.fio', state.student.fio)}
      ${field('Курс', state.student.course, '', 'student.course', state.student.course)}
      ${fieldHtml('Специальность, № группы', specHtml, '', '', false)}
      ${field('Место прохождения практики', p.org, '', `${key}.org`, p.org)}
      ${field('Адрес', p.address, '', `${key}.address`, p.address)}
      ${fieldHtml('Продолжительность практики', dur)}
      ${fieldHtml('Сроки практики', rangeHtml, '', '', false)}
      ${fieldHtml('Руководитель практики', supHtml, '', emptySupAttrs, false)}
    </div>
    <div class="director-row">
      <span>/ Директор</span><span class="sig-line"></span><span class="fio-line">${esc(BRANCH.directorShort)}</span>
    </div>
    <div class="director-caps"><span></span><span>(подпись)</span><span>(Ф.И.О.)</span></div>
    <div class="mp-date"><span>М.П.</span><span class="date"${editAttrs(`${key}.issueDate`, p.issueDate, 'date')}>${dLong(p.issueDate)}</span></div>

    <div class="dates-title">ДАТЫ ПРОХОЖДЕНИЯ ПРАКТИКИ</div>
    ${field('Прибыл на место практики', dLong(p.from), '', `${key}.from`, p.from, 'date')}
    <div class="stamp-row">
      <span>Печать</span><span class="sig-line"></span><span class="fio-line"></span>
    </div>
    <div class="stamp-caps"><span></span><span>(подпись)</span><span>(Ф.И.О.)</span></div>
    ${fieldHtml('Назначен', appointedHtml, '(рабочее место, должность)', emptySupAttrs, false)}
    ${field('Приступил к работе', dLong(p.from), '', `${key}.from`, p.from, 'date')}
    ${field('Откомандирован в филиал АлтГУ в г. Бийске', dLong(p.to), '', `${key}.to`, p.to, 'date')}
    <div class="stamp-row">
      <span>Печать</span><span class="sig-line"></span><span class="fio-line"></span>
    </div>
    <div class="stamp-caps"><span></span><span>(подпись)</span><span>(Ф.И.О.)</span></div>
  </section>`;
}

/* ======================== АТТЕСТАЦИОННЫЙ ЛИСТ ======================== */

function renderAttestation(key) {
  const p = state[key];
  const female = state.student.gender === 'f';
  const modCode = String(state.module.code || '').trim();
  const modName = String(state.module.name || '').trim();

  const attWorkLines = getRawLines(p.attWorks);
  const attQualLines = getRawLines(p.attQuality);
  const attCount = Math.max(ATT_WORK_ROWS, attWorkLines.length, attQualLines.length);
  const rows = Array.from({ length: attCount }, (_, i) => {
    const wRaw = attWorkLines[i] || '';
    const wTrim = wRaw.trim();
    const qRaw = attQualLines[i] || '';
    const qTrim = qRaw.trim();
    const wDisplay = wTrim ? `${i + 1}. ${esc(wTrim)}` : '';
    return `<tr><td${editAttrs(`${key}.attWorks`, wTrim, 'text', false, i, true)}>${wDisplay}</td><td${editAttrs(`${key}.attQuality`, qTrim, 'text', false, i, true)}>${esc(qTrim)}</td></tr>`;
  }).join('');

  const okAll = OK.map((t, i) =>
    `<tr><td class="comp-name">${esc(t)}</td>${levelCells(p.level, `${key}.okLevels`, i, p.okLevels)}</tr>`
  );
  const okRows = okAll.slice(0, 5).join('');
  const okRowsCont = okAll.slice(5).join('');

  const pkRows = PK.map((t, i) =>
    `<tr><td class="comp-name">${esc(t)}</td>${levelCells(p.level, `${key}.pkLevels`, i, p.pkLevels)}</tr>`
  ).join('');

  const hoursDisp = p.hours !== '' && p.hours !== null && p.hours !== undefined ? esc(p.hours) : '___';
  const weeksDisp = p.weeks !== '' && p.weeks !== null && p.weeks !== undefined ? esc(p.weeks) : '__';
  const courseDisp = String(state.student.course || '').trim() || '__';
  const specDisp = String(state.student.specialty || '').trim() || '________________________________';
  const fioDisp = String(state.student.fio || '').trim();
  const weeksWord = p.weeks ? plural(p.weeks, 'неделя', 'недели', 'недель') : 'недель';
  const hoursWord = p.hours ? hoursGenitive(p.hours) : 'часов';

  return `
  <section class="sheet sheet--att">
    <div class="att-title">АТТЕСТАЦИОННЫЙ ЛИСТ ПО ПРАКТИКЕ</div>
    <div class="att-fio"${editAttrs('student.fio', state.student.fio)}>${fioDisp ? esc(fioDisp) : '&nbsp;'}</div>
    <div class="att-cap">(ФИО)</div>
    <p class="att-p flush">${female ? 'студентка' : 'студент'} <span${editAttrs('student.course', state.student.course)}>${esc(courseDisp)}</span> курса специальности СПО <span${editAttrs('student.specialty', state.student.specialty)}>${esc(specDisp)}</span></p>
    <p class="att-p">успешно ${female ? 'прошла' : 'прошел'} ${practiceAcc(key)} практику по профессиональному модулю: <span${editAttrs('module.code', state.module.code)}>${esc(modCode || 'ПМ.__')}</span> <span${editAttrs('module.name', state.module.name)}>${esc(modName || '____________________________________')}</span> в объеме <span${editAttrs(`${key}.hours`, p.hours, 'number')}>${hoursDisp}</span> ${hoursWord} (<span${editAttrs(`${key}.weeks`, p.weeks, 'number')}>${weeksDisp}</span> ${weeksWord}) с <span${editAttrs(`${key}.from`, p.from, 'date')}>${dLong(p.from)}</span> по <span${editAttrs(`${key}.to`, p.to, 'date')}>${dLong(p.to)}</span></p>
    <p class="att-p">в организации <span${editAttrs(`${key}.org`, p.org)}>${esc(orgText(p))}</span></p>
    <div class="att-cap left">(наименование)</div>
    <p class="att-p"><span${editAttrs(`${key}.address`, p.address)}>${esc(addressText(p))}</span></p>
    <div class="att-cap left">(юридический адрес)</div>
    <div class="tbl-title">Виды и качество выполнения работ</div>
    <table class="t att-works">
      <thead><tr><th>Виды и объем работ, выполненных студентом во время практики</th><th>Качество выполнения в соответствии с технологией и (или) требованиями организации, в которой проходила практика</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>
    <div class="tbl-title">В ходе практики освоены общие компетенции</div>
    <table class="t comp">
      <thead><tr><th class="comp-name">Компетенция</th><th class="lvl-h" colspan="3">Уровень усвоения компетенций</th></tr></thead>
      <tbody>${okRows}</tbody>
    </table>
  </section>

  <section class="sheet sheet--att">
    <table class="t comp comp-cont">
      <tbody>${okRowsCont}</tbody>
    </table>
    <div class="tbl-title">В ходе практики освоены профессиональные компетенции</div>
    <table class="t comp">
      <thead><tr><th class="comp-name">Компетенция</th><th class="lvl-h" colspan="3">Уровень усвоения компетенций</th></tr></thead>
      <tbody>${pkRows}</tbody>
    </table>
    <div class="att-result">
      <div class="res-label">Результат выполнения заданий в ходе практики</div>
      <div class="res-wrap"><div class="res-line"${editAttrs(`${key}.grade`, p.grade)}>${p.grade ? esc(p.grade) : '&nbsp;'}</div><div class="res-cap">(отлично, хорошо, удовлетворительно)</div></div>
    </div>
    <div class="att-sign-grid">
      <div>
        <div class="att-sign-label">Руководитель практики от образовательной организации</div>
        <div class="att-sign-line"><span class="att-sig-u"></span><span>/</span><span class="att-sig-fio"${editAttrs(`${key}.collegeSupervisor`, p.collegeSupervisor)}>${p.collegeSupervisor ? esc(p.collegeSupervisor) : '&nbsp;'}</span><span>/</span></div>
        <div class="att-sign-cap-row"><span class="cap-sig">(подпись)</span><span class="cap-fio">(Ф.И.О.)</span></div>
      </div>
      <div>
        <div class="att-sign-label">Руководитель практики от организации</div>
        <div class="att-sign-line"><span class="att-sig-u"></span><span>/</span><span class="att-sig-fio"${editAttrs(`${key}.supervisor`, p.supervisor)}>${p.supervisor ? esc(p.supervisor) : '&nbsp;'}</span><span>/</span></div>
        <div class="att-sign-cap-row"><span class="cap-sig">(подпись), М.П.</span><span class="cap-fio">(Ф.И.О.)</span></div>
      </div>
    </div>
    <div class="att-date">Дата <span${editAttrs(`${key}.to`, p.to, 'date')}>${dLong(p.to)}</span></div>
  </section>`;
}

/* ======================== ДОГОВОР ======================== */

function renderContract() {
  const p = state.prod;
  const num = state.contract.number ? esc(state.contract.number) : '____';
  const date = dLong(state.contract.date);
  const org = esc(orgText(p));
  const addr = esc(addressText(p));
  const bank = esc(bankText(p));
  const director = p.director ? esc(p.director) : '____________________________';
  const basis = p.basis ? esc(p.basis) : '____________________';
  const spec = String(state.student.specialty || '').trim() || '________________________________';

  return `
  <section class="sheet sheet--contract contract">
    <div class="contract-title">Д О Г О В О Р № <span${editAttrs('contract.number', state.contract.number)}>${num}</span></div>
    <div class="contract-sub">О ПРОВЕДЕНИИ ПРАКТИЧЕСКОЙ ПОДГОТОВКИ (ПРАКТИКИ)<br>ОБУЧАЮЩИХСЯ ФИЛИАЛА АЛТГУ В Г. БИЙСКЕ</div>
    <div class="contract-meta"><span>г. Бийск</span><span${editAttrs('contract.date', state.contract.date, 'date')}>${date}</span></div>

    <p>Филиал федерального государственного бюджетного образовательного учреждения высшего образования «Алтайский государственный университет» в г. Бийске (сокращенное наименование – филиал АлтГУ в г. Бийске), в лице ${esc(BRANCH.position)} ${esc(BRANCH.directorFullGen)}, действующего на основании ${esc(BRANCH.basis)}, именуемый в дальнейшем «Филиал», с одной стороны, и <span${editAttrs('prod.org', p.org)}>${org}</span>, ${directorRepHtml(p)}, действующего на основании <span${editAttrs('prod.basis', p.basis)}>${basis}</span>, именуемая в дальнейшем «Профильная организация», с другой стороны,</p>
    <p>в соответствии с Федеральным законом «Об образовании в Российской Федерации» от 29 декабря 2012 г. № 273-ФЗ, «Трудовым кодексом РФ» от 30 декабря 2001 г. № 197-ФЗ, Приказом Министерства науки и высшего образования Российской Федерации / Министерства просвещения Российской Федерации от 05.08.2020 г. № 885 / 390 «О практической подготовке обучающихся» заключили настоящий договор о нижеследующем:</p>

    <h2>1. Предмет договора</h2>
    <p class="clause">1.1. Предметом настоящего Договора является организация практической подготовки обучающихся (далее – практики).</p>
    <p class="clause">1.2. Профильная организация обязуется предоставить в соответствии с календарным учебным графиком на текущий учебный год и программой практики, предусмотренной программой подготовки специалистов среднего звена, разработанной на основе федерального государственного образовательного стандарта по специальности <span${editAttrs('student.specialty', state.student.specialty)}>${esc(spec)}</span>, места для прохождения производственной практики обучающихся Филиала для обеспечения непрерывности и последовательности овладения обучающимися профессиональными компетенциями в соответствии с требованиями к уровню подготовки обучающегося.</p>

    <h2>2. Обязанности профильной организации</h2>
    <p class="clause">2.1. Предоставить Филиалу в соответствии с прилагаемым календарным учебным графиком помещения и рабочие места для проведения практики обучающихся.</p>
    <p class="clause">2.2. Реализация компонентов образовательной программы осуществляется в помещениях Профильной организации по адресу: <span${editAttrs('prod.address', p.address)}>${addr}</span>.</p>
    <p class="clause">2.3. Обеспечить обучающимся безопасные условия для прохождения практики, отвечающие санитарным правилам и требованиям охраны труда на каждом рабочем месте. Проводить обязательные инструктажи обучающихся по ознакомлению с требованиями охраны труда, техники безопасности, пожарной безопасности и санитарно-эпидемиологических правил и гигиенических нормативов, а также правилами внутреннего трудового распорядка с оформлением установленной документации, в необходимых случаях проводить обучение безопасным методам работы.</p>
    <p class="clause">2.4. Расследовать и учитывать несчастные случаи, если они произойдут с обучающимися в период практики в организации, в соответствии с Положением о расследовании и учете несчастных случаев на производстве.</p>
    <p class="clause">2.5. Создать необходимые условия для выполнения обучающимися программы практики, предоставить оборудование и технические средства обучения в объеме, позволяющем выполнять определенные виды работ, связанные с будущей профессиональной деятельностью обучающихся.</p>
    <p class="clause">2.6. Назначить из числа квалифицированных работников организации ответственное лицо, соответствующее требованиям трудового законодательства Российской Федерации о допуске к педагогической деятельности, которое обеспечивает организацию практики. При смене ответственного лица в 3-дневный срок сообщить об этом Филиалу.</p>
    <p class="clause">2.7. О всех случаях нарушения обучающимися трудовой дисциплины и правил внутреннего распорядка организации сообщать в Филиал.</p>
    <p class="clause">2.8. По окончании практики дать характеристику на каждого обучающегося-практиканта с отражением качества подготовленного им отчета.</p>

    <h2>3. Обязанности филиала</h2>
    <p class="clause">3.1. Не позднее чем за 10 рабочих дней до начала представить в Профильную организацию поименные списки обучающихся, программу практики и график прохождения практики.</p>
    <p class="clause">3.2. Направить в организацию обучающихся в сроки, предусмотренные календарным учебным графиком.</p>
    <p class="clause">3.3. Назначить в качестве руководителей практики наиболее квалифицированных преподавателей.</p>
  </section>

  <section class="sheet sheet--contract contract">
    <p class="clause">3.4. Оказывать методическую помощь обучающимся при выполнении ими заданий, предусмотренных программой практики, а также при сборе материалов к выпускной квалификационной работе в ходе преддипломной практики.</p>
    <p class="clause">3.5. Осуществлять контроль за соблюдением сроков проведения практики и соответствием ее содержания требованиям, установленным основной профессиональной образовательной программой.</p>
    <p class="clause">3.6. Обеспечить соблюдение обучающимися трудовой дисциплины и правил внутреннего трудового распорядка, обязательных для работников данной Организации.</p>
    <p class="clause">3.7. Расследовать и учитывать несчастные случаи, если они произойдут с обучающимися в период прохождения практики.</p>
    <p class="clause">3.8. Оценивать результаты прохождения практики обучающимися.</p>

    <h2>4. Ответственность сторон за невыполнение договора</h2>
    <p class="clause">4.1. Стороны несут ответственность за невыполнение возложенных на них обязанностей по организации и проведению практики обучающихся в соответствии с Трудовым кодексом РФ, Положениями о практике обучающихся, осваивающих основные профессиональные образовательные программы высшего образования и среднего профессионального образования, и действующими Правилами по технике безопасности.</p>
    <p class="clause">4.2. Все споры, возникающие между сторонами по настоящему договору, разрешаются в установленном порядке.</p>

    <h2>5. Порядок исполнения договора</h2>
    <p class="clause">5.1. Договор составлен в двух экземплярах, имеющих равную юридическую силу, по одному экземпляру для каждой из сторон.</p>
    <p class="clause">5.2. Стороны вправе расторгнуть договор досрочно по их взаимному согласию, на что составляется дополнительное соглашение к настоящему договору.</p>
    <p class="clause">5.3. Настоящий договор действует с <span${editAttrs('contract.date', state.contract.date, 'date')}>${dLong(state.contract.date)}</span> по <span${editAttrs('prod.to', p.to, 'date')}>${dLong(p.to)}</span>.</p>

    <h2>6. Дополнительные условия</h2>
    <div class="contract-blank"></div>
    <div class="contract-blank"></div>
    <div class="contract-blank"></div>
    <h2 class="addr-title">7. ЮРИДИЧЕСКИЙ АДРЕС</h2>
    <table class="sign-table">
      <tr>
        <td>
          <div class="org-name">Филиал АлтГУ в г. Бийске</div>
          <div>Адрес: ${esc(BRANCH.address)}</div>
          <div>Тел./факс: ${esc(BRANCH.phone)}</div>
          <div class="small" style="margin-top:2mm">Банк получателя: ${esc(BRANCH.bank)}</div>
          <div class="small">Получатель: ${esc(BRANCH.recipient)}</div>
          <div class="sign-block">
            <div class="role">${esc(BRANCH.position.charAt(0).toUpperCase() + BRANCH.position.slice(1))}</div>
            <div class="line"><span class="ln"></span><span>/ ${esc(BRANCH.directorShort)} /</span></div>
            <div class="cap">(подпись)</div>
            <div class="mp">М.П.</div>
          </div>
        </td>
        <td>
          <div class="org-name"${editAttrs('prod.org', p.org)}>${org}</div>
          <div>Адрес: <span${editAttrs('prod.address', p.address)}>${addr}</span></div>
          <div class="small" style="margin-top:2mm">Банковские реквизиты: <span${editAttrs('prod.bank', p.bank, 'text', true)}>${bank}</span></div>
          <div class="sign-block">
            <div class="role">Руководитель</div>
            <div class="line"><span class="ln"></span><span>/ <span${editAttrs('prod.director', p.director)}>${director}</span> /</span></div>
            <div class="cap">(подпись) (Ф.И.О.)</div>
            <div class="mp">М.П.</div>
          </div>
        </td>
      </tr>
    </table>
  </section>`;
}

/* ======================== ДНЕВНИК ======================== */

function diaryTitleSheet(key) {
  const p = state[key];
  const course = state.student.course || '';
  const group = state.student.group || '';
  return `<section class="sheet diary-title-page">
    <div class="diary-ministry">МИНИСТЕРСТВО НАУКИ И ВЫСШЕГО ОБРАЗОВАНИЯ РФ<br>ФИЛИАЛ ФГБОУ ВО «АЛТАЙСКИЙ ГОСУДАРСТВЕННЫЙ УНИВЕРСИТЕТ» В Г. БИЙСКЕ</div>
    <div class="diary-center">
      <div class="diary-word">ДНЕВНИК</div>
      <div class="diary-pre">по <span class="dd">${esc(practiceGen(key))}</span> практике</div>
      <div class="diary-fio">${editableSpan('student.fio', state.student.fio, state.student.fio, 'text', false, 'dd dd-fio')}</div>
      <div class="diary-cap">(ФИО студента)</div>
      <div class="diary-line">студента ${editableSpan('student.course', course, course, 'text', false, 'dd dd-mid')} курса ${editableSpan('student.group', group, group, 'text', false, 'dd dd-mid')} группы</div>
      <div class="diary-spec">по специальности ${editableSpan('student.specialty', state.student.specialty, state.student.specialty, 'text', false, 'dd')}</div>
    </div>
    <div class="diary-bottom">
      <div>за ${FIXED_ACADEMIC_YEAR} учебный год</div>
      <div class="diary-report">Отчет представлен <span${editAttrs(`${key}.to`, p.to, 'date')}>${dShort(p.to)}</span> г.</div>
      <div class="diary-accept"><span>Принял</span><span class="diary-accept-u"><span class="diary-accept-line"></span><span class="diary-accept-cap">(подпись)</span></span></div>
    </div>
  </section>`;
}

function taskTextLineUnits(text, charsPerLine) {
  const parts = String(text || '').replace(/\r/g, '').split('\n');
  let total = 0;
  for (const part of parts) {
    const len = part.length;
    total += len ? Math.ceil(len / charsPerLine) : 1;
  }
  return Math.max(1, total);
}

function taskRowLineUnits(row) {
  const t = row ? String(row.text || '') : '';
  const m = row ? String(row.mark || '') : '';
  if (!t.trim() && !m.trim()) return 1;
  return Math.max(taskTextLineUnits(t, 56), taskTextLineUnits(m, 14));
}

function setTaskRowField(key, idx, field, value) {
  if (!state[key] || !Number.isInteger(idx) || idx < 0) return;
  if (!Array.isArray(state[key].taskRows)) state[key].taskRows = [];
  const rows = state[key].taskRows;
  while (rows.length <= idx) rows.push({ text: '', mark: '' });
  rows[idx][field] = String(value ?? '');
  while (rows.length && !String(rows[rows.length - 1].text || '').trim() && !String(rows[rows.length - 1].mark || '').trim()) {
    rows.pop();
  }
}

function diaryIntroSheets(key) {
  const p = state[key];
  const safetyRows = (Array.isArray(p.safety) && p.safety.length ? p.safety : DEFAULT_SAFETY).map((r, i) => {
    const typeRaw = String(r.type || '');
    const dateRaw = String(r.date || '');
    const whoRaw = String(r.who || '');
    const dateDisp = dShortBlank(dateRaw) || esc(dateRaw);
    return `<tr>` +
      `<td${editAttrs(`${key}.safety.${i}.type`, typeRaw)}>${esc(typeRaw)}</td>` +
      `<td${editAttrs(`${key}.safety.${i}.date`, dateRaw, 'date')}>${dateDisp}</td>` +
      `<td${editAttrs(`${key}.safety.${i}.who`, whoRaw)}>${esc(whoRaw)}</td>` +
      `<td></td>` +
      `</tr>`;
  }).join('');

  const stored = Array.isArray(p.taskRows) ? p.taskRows : [];
  let seqNum = 0;
  const indexedRows = stored.map((row, idx) => {
    const text = String((row && row.text) || '');
    const mark = String((row && row.mark) || '');
    const confirmed = Boolean(text.trim() || mark.trim());
    const num = confirmed ? ++seqNum : '';
    return { idx, num, text, mark, units: taskRowLineUnits({ text, mark }) };
  });

  const pages = [];
  let cursor = 0;
  let pageIndex = 0;
  while (pageIndex === 0 || cursor < indexedRows.length) {
    const capacity = pageIndex === 0 ? TASKS_PAGE1_LINES : TASKS_CONT_LINES;
    const pageRows = [];
    let usedUnits = 0;

    while (cursor < indexedRows.length) {
      const item = indexedRows[cursor];
      if (pageRows.length > 0 && usedUnits + item.units > capacity) break;
      pageRows.push(item);
      usedUnits += item.units;
      cursor++;
    }

    if (pageIndex === 0) {
      let nextIdx = pageRows.length ? pageRows[pageRows.length - 1].idx + 1 : 0;
      while (usedUnits < capacity) {
        pageRows.push({ idx: nextIdx++, num: '', text: '', mark: '', units: 1 });
        usedUnits += 1;
      }
    }

    const bodyHtml = pageRows.map(r => {
      const tipText = ' title="Можно в несколько строк: Enter — перенос, Ctrl+Enter или клик вне ячейки — сохранить"';
      return `<tr>` +
        `<td>${r.num}</td>` +
        `<td${editAttrs(`${key}.taskRows.${r.idx}.text`, r.text, 'text', true)}${tipText}>${esc(r.text)}</td>` +
        `<td${editAttrs(`${key}.taskRows.${r.idx}.mark`, r.mark, 'text', true)}${tipText}>${esc(r.mark)}</td>` +
        `</tr>`;
    }).join('');

    const instructionBlock = pageIndex === 0 ? `
      <div class="tbl-title" style="margin-top:0">ИНСТРУКТАЖ ПО ТЕХНИКЕ БЕЗОПАСНОСТИ</div>
      <table class="t tb">
        <thead><tr><th>Характер инструктажа</th><th>Дата</th><th>Кто проводил инструктаж</th><th>Подпись студента</th></tr></thead>
        <tbody>${safetyRows}</tbody>
      </table>` : '';
    const tasksTitle = pageIndex === 0
      ? '<div class="tbl-title" style="margin-top:9mm">СОДЕРЖАНИЕ ИНДИВИДУАЛЬНЫХ ЗАДАНИЙ</div>'
      : '<div class="tbl-title" style="margin-top:0">ПРОДОЛЖЕНИЕ ИНДИВИДУАЛЬНЫХ ЗАДАНИЙ</div>';

    pages.push(`<section class="sheet">
      ${instructionBlock}
      ${tasksTitle}
      <table class="t tasks">
        <thead><tr><th>№ п/п</th><th>Краткое содержание индивидуальных заданий</th><th>Отметка о выполнении</th></tr></thead>
        <tbody>${bodyHtml}</tbody>
      </table>
    </section>`);
    pageIndex++;
  }
  return pages;
}

function diaryTimesheetSheets(key) {
  const p = state[key];
  const days = workdays(p.from, p.to);
  const autoHours = spreadHours(p.hours, days.length);
  const autoRows = days.map((d, i) => ({ date: d, hours: autoHours[i] }));
  const tsMap = isObj(p.ts) ? p.ts : {};
  const manualIndices = Object.keys(tsMap).map(Number).filter(n => Number.isInteger(n) && n >= 0);
  const maxManualIdx = manualIndices.length ? Math.max(...manualIndices) : -1;

  const PER = TS_ROWS_PER_COL;
  const perPage = PER * 2;
  const rowCount = Math.max(autoRows.length, maxManualIdx + 1);
  const pageCount = Math.max(1, Math.ceil(rowCount / perPage));
  const out = [];

  function cellFor(idx) {
    const auto = autoRows[idx];
    const ov = isObj(tsMap[idx]) ? tsMap[idx] : {};
    const hasOvDate = Object.prototype.hasOwnProperty.call(ov, 'date');
    const hasOvHours = Object.prototype.hasOwnProperty.call(ov, 'hours');
    const dateRaw = hasOvDate ? String(ov.date ?? '') : (auto ? isoObj(auto.date) : '');
    const dateDisp = hasOvDate ? (dShortBlank(dateRaw) || esc(dateRaw)) : (auto ? dShortObj(auto.date) : '');
    const hoursRaw = hasOvHours ? String(ov.hours ?? '') : (auto && auto.hours !== '' ? String(auto.hours) : '');
    const hoursDisp = hoursRaw !== '' ? esc(numRu(hoursRaw)) : '';
    return { idx, dateRaw, dateDisp, hoursRaw, hoursDisp };
  }

  for (let pg = 0; pg < pageCount; pg++) {
    const base = pg * perPage;
    const body = Array.from({ length: PER }, (_, i) => {
      const L = cellFor(base + i * 2);
      const R = cellFor(base + i * 2 + 1);
      return `<tr>` +
        `<td${editAttrs(`${key}.ts.${L.idx}.date`, L.dateRaw, 'date')}>${L.dateDisp}</td>` +
        `<td${editAttrs(`${key}.ts.${L.idx}.hours`, L.hoursRaw, 'hours')}>${L.hoursDisp}</td>` +
        `<td></td>` +
        `<td${editAttrs(`${key}.ts.${R.idx}.date`, R.dateRaw, 'date')}>${R.dateDisp}</td>` +
        `<td${editAttrs(`${key}.ts.${R.idx}.hours`, R.hoursRaw, 'hours')}>${R.hoursDisp}</td>` +
        `<td></td>` +
        `</tr>`;
    }).join('');
    out.push(`<section class="sheet">
      <div class="tbl-title" style="margin-top:0">${pg === 0 ? 'ТАБЕЛЬ УЧЁТА ПРАКТИКИ СТУДЕНТА' : 'ПРОДОЛЖЕНИЕ ТАБЕЛЯ УЧЁТА ПРАКТИКИ'}</div>
      <table class="t timesheet2">
        <thead><tr><th>Дата</th><th>Кол-во отработанных часов</th><th>Подпись табельщика</th><th>Дата</th><th>Кол-во отработанных часов</th><th>Подпись табельщика</th></tr></thead>
        <tbody>${body}</tbody>
      </table>
    </section>`);
  }
  return out;
}

function diaryEntrySheets(key) {
  const p = state[key];
  const days = workdays(p.from, p.to);
  const rawWorks = getRawLines(p.works);
  const rawDates = getRawLines(p.entryDates);

  let rows;
  if (days.length) {
    const works = pickTasks(splitLines(p.works), days.length);
    rows = days.map((d, i) => ({
      dateHtml: dShortObj(d),
      task: works[i] || '',
      index: i,
      dateEditable: false
    }));
  } else {
    const filledCount = trimmedLineCount(rawWorks, rawDates);
    const totalRows = Math.max(ENTRIES_PER_PAGE, filledCount);
    rows = Array.from({ length: totalRows }, (_, i) => {
      const dr = (rawDates[i] || '').trim();
      const dd = dShortBlank(dr) || esc(dr);
      return {
        dateHtml: dd,
        dateRaw: dr,
        task: (rawWorks[i] || '').trim(),
        index: i,
        dateEditable: true
      };
    });
  }

  const parts = chunk(rows, ENTRIES_PER_PAGE);
  if (!parts.length) parts.push([]);

  return parts.map((part, idx) => {
    const body = part.map(r => {
      const dateTd = r.dateEditable
        ? `<td${editAttrs(`${key}.entryDates`, r.dateRaw, 'date', false, r.index, true)}>${r.dateHtml}</td>`
        : `<td>${r.dateHtml}</td>`;
      const workTd = `<td${editAttrs(`${key}.works`, r.task, 'text', false, r.index, true)}>${esc(r.task)}</td>`;
      return `<tr>${dateTd}${workTd}<td></td></tr>`;
    }).join('');
    return `<section class="sheet">
      <div class="tbl-title" style="margin-top:0">${idx === 0 ? 'ДНЕВНИК ПРОХОЖДЕНИЯ ПРАКТИКИ' : 'ПРОДОЛЖЕНИЕ ДНЕВНИКА ПРОХОЖДЕНИЯ ПРАКТИКИ'}</div>
      <table class="t diary-table">
        <thead><tr><th>Дата</th><th>Описание выполненных работ</th><th>Отметка руководителя практики от организации</th></tr></thead>
        <tbody>${body}</tbody>
      </table>
    </section>`;
  });
}

function renderDiary(key) {
  return [
    diaryTitleSheet(key),
    ...diaryIntroSheets(key),
    ...diaryTimesheetSheets(key),
    ...diaryEntrySheets(key)
  ].join('');
}

/* ======================== РЕЕСТР ДОКУМЕНТОВ ======================== */

const DOCS = {
  'study-napr': { label: 'Направление · учебная практика', render: () => renderDirection('study') },
  'study-att': { label: 'Аттестационный лист · учебная практика', render: () => renderAttestation('study') },
  'study-diary': { label: 'Дневник · учебная практика', render: () => renderDiary('study') },
  'prod-napr': { label: 'Направление · производственная практика', render: () => renderDirection('prod') },
  'prod-contract': { label: 'Договор о практической подготовке', render: () => renderContract() },
  'prod-att': { label: 'Аттестационный лист · производственная практика', render: () => renderAttestation('prod') },
  'prod-diary': { label: 'Дневник · производственная практика', render: () => renderDiary('prod') }
};

const ALL_DOCS = ['study-napr', 'study-att', 'study-diary', 'prod-napr', 'prod-contract', 'prod-att', 'prod-diary'];

/* ======================== ЛОГИКА ИНТЕРФЕЙСА ======================== */

let currentDoc = 'prod-napr';
let zoom = 0.75;
let fitZoom = true;
let renderTimer = null;
let resetArmed = false;
let printAllFlag = false;
let inlineEditEnabled = true;
let activeEditor = null;

function renderTaskList(key) {
  const container = $(`[data-tasks-list="${key}"]`);
  if (!container) return;
  const rows = Array.isArray(state[key].taskRows) ? state[key].taskRows : [];
  let seqNum = 0;
  container.innerHTML = rows.map((row, idx) => {
    const text = String((row && row.text) || '');
    const mark = String((row && row.mark) || '');
    const confirmed = Boolean(text.trim() || mark.trim());
    const badge = confirmed ? String(++seqNum) : '·';
    return `<div class="task-item" data-task-key="${key}" data-task-idx="${idx}">` +
      `<span class="task-item-num">${badge}</span>` +
      `<div class="task-item-fields">` +
      `<textarea rows="2" data-task-field="text" placeholder="Описание задания (можно в несколько строк)">${esc(text)}</textarea>` +
      `<input type="text" data-task-field="mark" value="${esc(mark)}" placeholder="Отметка (например, выполнено)" autocomplete="off">` +
      `</div>` +
      `<button class="task-item-del" type="button" data-del-task="${key}" data-del-idx="${idx}" title="Удалить задание" aria-label="Удалить задание">×</button>` +
      `</div>`;
  }).join('');
}

function updateTaskBadges(key) {
  const container = $(`[data-tasks-list="${key}"]`);
  if (!container) return;
  const rows = Array.isArray(state[key].taskRows) ? state[key].taskRows : [];
  let seqNum = 0;
  $$('.task-item', container).forEach(el => {
    const idx = Number(el.dataset.taskIdx);
    const row = rows[idx];
    const confirmed = row && (String(row.text || '').trim() || String(row.mark || '').trim());
    const badgeEl = $('.task-item-num', el);
    if (badgeEl) badgeEl.textContent = confirmed ? String(++seqNum) : '·';
  });
}

function syncForm(skipActive = false) {
  $$('[data-bind]').forEach(el => {
    if (skipActive && el === document.activeElement) return;
    const v = getPath(state, el.dataset.bind);
    if (el.type === 'checkbox') el.checked = !!v;
    else el.value = v ?? '';
  });
  ['study', 'prod'].forEach(key => {
    const container = $(`[data-tasks-list="${key}"]`);
    if (skipActive && container && container.contains(document.activeElement)) {
      updateTaskBadges(key);
      return;
    }
    renderTaskList(key);
  });
}

function initTaskLists() {
  document.addEventListener('click', e => {
    const addBtn = e.target.closest('[data-add-task]');
    if (addBtn) {
      const key = addBtn.dataset.addTask;
      if (!Array.isArray(state[key].taskRows)) state[key].taskRows = [];
      state[key].taskRows.push({ text: '', mark: '' });
      renderTaskList(key);
      const container = $(`[data-tasks-list="${key}"]`);
      const lastTa = container && container.querySelector('.task-item:last-child textarea');
      if (lastTa) lastTa.focus();
      return;
    }
    const delBtn = e.target.closest('[data-del-task]');
    if (delBtn) {
      const key = delBtn.dataset.delTask;
      const idx = Number(delBtn.dataset.delIdx);
      if (Array.isArray(state[key].taskRows) && idx >= 0 && idx < state[key].taskRows.length) {
        state[key].taskRows.splice(idx, 1);
        saveState();
        renderTaskList(key);
        render();
      }
    }
  });
  document.addEventListener('input', e => {
    const item = e.target.closest('.task-item');
    if (!item || !e.target.dataset.taskField) return;
    const key = item.dataset.taskKey;
    const idx = Number(item.dataset.taskIdx);
    const field = e.target.dataset.taskField;
    if (!Array.isArray(state[key].taskRows)) state[key].taskRows = [];
    while (state[key].taskRows.length <= idx) state[key].taskRows.push({ text: '', mark: '' });
    state[key].taskRows[idx][field] = e.target.value;
    saveState();
    updateTaskBadges(key);
    scheduleRender();
  });
}

function updateValidation() {
  const msgs = [];
  [['study', 'Учебная'], ['prod', 'Производственная']].forEach(([k, name]) => {
    const p = state[k];
    if (p.from && p.to) {
      if (p.from > p.to) msgs.push(`${name} практика: дата начала позже даты окончания.`);
      else if (!workdays(p.from, p.to).length) msgs.push(`${name} практика: в выбранном периоде нет рабочих дней.`);
    }
    const hrs = Number(String(p.hours ?? '').replace(',', '.'));
    if (p.hours !== '' && (!Number.isFinite(hrs) || hrs < 1)) {
      msgs.push(`${name} практика: укажите корректный объём часов (не менее 1).`);
    }
    const wks = Number(String(p.weeks ?? '').replace(',', '.'));
    if (p.weeks !== '' && (!Number.isFinite(wks) || wks < 1)) {
      msgs.push(`${name} практика: укажите корректное количество недель (не менее 1).`);
    }
  });
  const box = $('#validation');
  if (!box) return;
  box.hidden = !msgs.length;
  box.textContent = msgs.join(' ');
}

function applyInlineEditState() {
  const view = $('#doc-view');
  if (view) view.classList.toggle('inline-edit', inlineEditEnabled);
  const btn = $('#btn-inline-edit');
  if (btn) {
    btn.setAttribute('aria-pressed', String(inlineEditEnabled));
    btn.textContent = inlineEditEnabled ? 'Правка: вкл.' : 'Правка: выкл.';
    btn.title = inlineEditEnabled
      ? 'Нажмите на подсвеченное поле документа, чтобы изменить его'
      : 'Включите редактирование непосредственно в документе';
  }
}

function cleanupInlineEditor(el) {
  if (!el) return;
  el.removeAttribute('contenteditable');
  el.removeAttribute('data-editing');
  el.classList.remove('is-editing');
  if (activeEditor === el) activeEditor = null;
}

function normalizeInlineDate(value) {
  if (iso(value)) return value;
  const match = String(value).match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/);
  if (!match) return null;
  const normalized = `${match[3]}-${pad2(match[2])}-${pad2(match[1])}`;
  return iso(normalized) ? normalized : null;
}

function commitInlineEdit(el, shouldRender = true) {
  if (!el || el.dataset.editing !== 'true') return;
  const multiline = el.dataset.editMultiline === 'true';
  let value = String(el.innerText ?? el.textContent ?? '').replace(/\r/g, '').trim();
  if (!multiline) value = value.replace(/\n/g, ' ');
  const type = el.dataset.editType || 'text';

  if (type === 'date') {
    if (value) {
      const normalized = normalizeInlineDate(value);
      if (!normalized) {
        toast('Дата: используйте формат ГГГГ-ММ-ДД или ДД.ММ.ГГГГ.');
        cleanupInlineEditor(el);
        if (shouldRender) render();
        return;
      }
      value = normalized;
    }
  } else if (type === 'number') {
    if (value) {
      const numeric = Number(value.replace(',', '.'));
      if (!Number.isFinite(numeric) || numeric < 1) {
        toast('Введите число не меньше 1.');
        cleanupInlineEditor(el);
        if (shouldRender) render();
        return;
      }
      value = String(numeric);
    }
  } else if (type === 'hours') {
    if (value) {
      const numeric = Number(value.replace(',', '.'));
      if (!Number.isFinite(numeric) || numeric <= 0) {
        toast('Введите положительное число часов.');
        cleanupInlineEditor(el);
        if (shouldRender) render();
        return;
      }
      value = String(Math.round(numeric * 100) / 100);
    }
  }

  const editPath = el.dataset.edit;
  const taskMatch = editPath.match(/^(study|prod)\.taskRows\.(\d+)\.(text|mark)$/);
  const editIndex = el.dataset.editIndex;
  if (taskMatch) {
    setTaskRowField(taskMatch[1], Number(taskMatch[2]), taskMatch[3], value);
  } else if (editIndex !== undefined) {
    const preserveGaps = el.dataset.editPreserveGaps === 'true';
    setIndexedLine(editPath, Number(editIndex), value, preserveGaps);
  } else {
    setPath(state, editPath, value);
  }
  saveState();
  syncForm(true);
  updateBrand();
  updateValidation();
  cleanupInlineEditor(el);
  if (shouldRender) render();
}

function cancelInlineEdit(el) {
  cleanupInlineEditor(el);
  render();
}

function finishActiveEditor() {
  if (activeEditor) commitInlineEdit(activeEditor);
}

function startInlineEdit(el) {
  if (!inlineEditEnabled || !el || !el.dataset.edit) return;
  if (activeEditor === el) return;
  if (activeEditor) commitInlineEdit(activeEditor, false);
  activeEditor = el;
  el.dataset.editing = 'true';
  el.classList.add('is-editing');
  const multiline = el.dataset.editMultiline === 'true';
  el.setAttribute('contenteditable', multiline ? 'plaintext-only' : 'true');
  el.spellcheck = false;
  el.textContent = el.dataset.editRaw ?? el.textContent;
  el.focus();
  const selection = window.getSelection();
  if (selection) {
    const range = document.createRange();
    range.selectNodeContents(el);
    selection.removeAllRanges();
    selection.addRange(range);
  }
}

function initInlineEdit() {
  const view = $('#doc-view');
  const toggle = $('#btn-inline-edit');
  if (toggle) {
    toggle.addEventListener('click', () => {
      finishActiveEditor();
      inlineEditEnabled = !inlineEditEnabled;
      applyInlineEditState();
    });
  }
  if (!view) return;

  view.addEventListener('click', e => {
    const levelCell = e.target.closest('[data-level-group]');
    if (levelCell && inlineEditEnabled) {
      finishActiveEditor();
      e.preventDefault();
      const groupPath = levelCell.dataset.levelGroup;
      const idx = levelCell.dataset.levelIndex;
      const val = levelCell.dataset.levelValue;
      const practiceKey = groupPath.split('.')[0];
      const map = getPath(state, groupPath) || {};
      const current = Object.prototype.hasOwnProperty.call(map, idx) ? map[idx] : state[practiceKey].level;
      map[idx] = current === val ? '' : val;
      setPath(state, groupPath, map);
      saveState();
      render();
      return;
    }

    const el = e.target.closest('[data-edit]');
    if (!el || !inlineEditEnabled || activeEditor === el) return;
    e.preventDefault();
    startInlineEdit(el);
  });
  view.addEventListener('keydown', e => {
    const el = e.target.closest('[data-edit]');
    if (!el || el !== activeEditor) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      cancelInlineEdit(el);
    } else if (e.key === 'Enter' && (el.dataset.editMultiline !== 'true' || e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      commitInlineEdit(el);
    }
  });
  view.addEventListener('focusout', e => {
    const el = e.target.closest('[data-edit]');
    if (!el || el !== activeEditor) return;
    if (e.relatedTarget && el.contains(e.relatedTarget)) return;
    setTimeout(() => {
      if (activeEditor === el && !el.contains(document.activeElement)) commitInlineEdit(el);
    }, 0);
  });
  view.addEventListener('paste', e => {
    const el = e.target.closest('[data-edit]');
    if (!el || el !== activeEditor) return;
    e.preventDefault();
    const text = (e.clipboardData || window.clipboardData).getData('text/plain');
    document.execCommand('insertText', false, text);
  });
  applyInlineEditState();
}

function render() {
  const doc = DOCS[currentDoc];
  const view = $('#doc-view');
  if (activeEditor) cleanupInlineEditor(activeEditor);
  view.innerHTML = doc.render();
  applyInlineEditState();
  updateBrand();
  $('#doc-label').textContent = doc.label;
  const sheets = Array.from(view.querySelectorAll('.sheet'));
  const pages = sheets.length;
  let over = false;
  sheets.forEach(s => {
    const isOver = s.offsetHeight > 1125 || s.scrollHeight > s.offsetHeight + 2;
    s.classList.toggle('over', isOver);
    if (isOver) over = true;
  });
  $('#page-count').textContent = `${pages} ${plural(pages, 'страница', 'страницы', 'страниц')}${over ? ' · переполнение' : ''}`;
  updateValidation();
}

function scheduleRender() {
  clearTimeout(renderTimer);
  renderTimer = setTimeout(render, 120);
}

function setDoc(id, updateTabs = true) {
  if (!DOCS[id]) return;
  finishActiveEditor();
  currentDoc = id;
  if (updateTabs) {
    $$('.tab').forEach(b => b.classList.toggle('on', b.dataset.doc === id));
  }
  render();
}

function applyZoom() {
  const stage = $('#stage');
  const view = $('#doc-view');
  if (!stage || !view) return;
  if (fitZoom) {
    const w = stage.clientWidth - 44;
    const sheetW = 210 * 96 / 25.4;
    zoom = Math.min(1.3, Math.max(0.28, w / sheetW));
  }
  view.style.zoom = zoom;
  $('#zoom-label').textContent = `${Math.round(zoom * 100)}%`;
}

function toast(msg) {
  const box = $('#toast');
  if (!box) return;
  while (box.children.length >= MAX_TOASTS) box.removeChild(box.firstChild);
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = msg;
  box.appendChild(el);
  requestAnimationFrame(() => el.classList.add('show'));
  setTimeout(() => {
    el.classList.remove('show');
    setTimeout(() => el.remove(), 250);
  }, 4200);
}

function downloadFile(filename, content, type) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

function exportJSON() {
  finishActiveEditor();
  const payload = {
    format: 'practika-konstruktor',
    version: 2,
    exportedAt: new Date().toISOString(),
    state
  };
  const day = new Date().toISOString().slice(0, 10);
  const slug = moduleSlug();
  downloadFile(`practika${slug ? '-' + slug : ''}-backup-${day}.json`, JSON.stringify(payload, null, 2), 'application/json');
  toast('Резервная копия данных скачана в JSON.');
}

function exportHTML() {
  finishActiveEditor();
  const doc = DOCS[currentDoc];
  const styleEl = $('style');
  const css = styleEl ? styleEl.textContent : '';
  const slug = moduleSlug();
  const html = `<!doctype html>\n<html lang="ru">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n<title>${esc(doc.label)}</title>\n<style>${css}</style>\n</head>\n<body class="test-print">\n<div id="print-root">${doc.render()}</div>\n</body>\n</html>`;
  downloadFile(`practika${slug ? '-' + slug : ''}-${currentDoc}.html`, html, 'text/html;charset=utf-8');
  toast('HTML-файл текущего документа скачан.');
}

function importJSON(file) {
  if (!file) return;
  finishActiveEditor();
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const parsed = JSON.parse(String(reader.result));
      const incoming = parsed && isObj(parsed.state) ? parsed.state : parsed;
      if (!isObj(incoming) || !isObj(incoming.student) || !isObj(incoming.study) || !isObj(incoming.prod)) {
        throw new Error('invalid backup');
      }
      state = normalizeState(mergeDeep(clone(DEFAULT), incoming));
      saveState();
      syncForm();
      render();
      toast('Резервная копия загружена и применена.');
    } catch (e) {
      toast('Не удалось загрузить JSON: файл повреждён или имеет неправильный формат.');
    }
  };
  reader.onerror = () => toast('Не удалось прочитать JSON-файл.');
  reader.readAsText(file);
}

function initExport() {
  $('#btn-export-json').addEventListener('click', exportJSON);
  $('#btn-export-html').addEventListener('click', exportHTML);
  $('#btn-export-pdf').addEventListener('click', () => doPrint(false));
  $('#btn-export-pdf-all').addEventListener('click', () => doPrint(true));
  $('#import-json').addEventListener('change', e => {
    const file = e.target.files && e.target.files[0];
    importJSON(file);
    e.target.value = '';
  });
}

function buildPrint(ids) {
  $('#print-root').innerHTML = ids.map(id => DOCS[id].render()).join('');
}

function requestPrint() {
  if (window.practikaElectron && typeof window.practikaElectron.print === 'function') {
    const res = window.practikaElectron.print();
    if (res && typeof res.then === 'function') {
      res.then(result => {
        printAllFlag = false;
        if (result && result.success === false && result.reason && result.reason !== 'cancelled') {
          toast('Не удалось открыть печать. Скачайте файл и откройте его в браузере.');
        }
      }).catch(() => {
        printAllFlag = false;
        toast('Не удалось открыть печать. Скачайте файл и откройте его в браузере.');
      });
    }
    return;
  }
  window.print();
}

function doPrint(all) {
  finishActiveEditor();
  printAllFlag = !!all;
  buildPrint(printAllFlag ? ALL_DOCS : [currentDoc]);
  if (window.self !== window.top) {
    toast('Если диалог печати не открылся, скачайте файл и откройте его в браузере.');
  }
  setTimeout(() => {
    try { requestPrint(); } catch (e) { toast('Не удалось открыть печать. Скачайте файл и откройте его в браузере.'); }
  }, 80);
}

function initTabs() {
  $$('.tab').forEach(btn => btn.addEventListener('click', () => setDoc(btn.dataset.doc)));
}

function initForm() {
  const handler = e => {
    const el = e.target.closest('[data-bind]');
    if (!el) return;
    const path = el.dataset.bind;
    const value = el.type === 'checkbox' ? el.checked : el.value;
    setPath(state, path, value);
    if (path === 'study.level') {
      state.study.okLevels = {};
      state.study.pkLevels = {};
    } else if (path === 'prod.level') {
      state.prod.okLevels = {};
      state.prod.pkLevels = {};
    }
    saveState();
    updateBrand();
    scheduleRender();
  };
  document.addEventListener('input', handler);
  document.addEventListener('change', handler);
}

function initZoom() {
  $('#zoom-in').addEventListener('click', () => {
    fitZoom = false;
    zoom = Math.min(1.6, zoom + 0.1);
    applyZoom();
  });
  $('#zoom-out').addEventListener('click', () => {
    fitZoom = false;
    zoom = Math.max(0.3, zoom - 0.1);
    applyZoom();
  });
  $('#zoom-fit').addEventListener('click', () => {
    fitZoom = true;
    applyZoom();
  });
  window.addEventListener('resize', () => { if (fitZoom) applyZoom(); });
}

function initPrint() {
  $('#btn-print').addEventListener('click', () => doPrint(false));
  $('#btn-print-all').addEventListener('click', () => doPrint(true));
  if (window.practikaElectron && typeof window.practikaElectron.onTriggerPrint === 'function') {
    window.practikaElectron.onTriggerPrint(all => doPrint(all));
  }
  window.addEventListener('beforeprint', () => {
    buildPrint(printAllFlag ? ALL_DOCS : [currentDoc]);
  });
  window.addEventListener('afterprint', () => { printAllFlag = false; });
}

function initReset() {
  const btn = $('#btn-reset');
  btn.addEventListener('click', () => {
    finishActiveEditor();
    if (!resetArmed) {
      resetArmed = true;
      btn.textContent = 'Нажмите ещё раз, чтобы очистить';
      setTimeout(() => {
        resetArmed = false;
        btn.textContent = 'Очистить все поля';
      }, 3500);
      return;
    }
    state = normalizeState(clone(DEFAULT));
    saveState();
    syncForm();
    render();
    resetArmed = false;
    btn.textContent = 'Очистить все поля';
    toast('Все поля очищены.');
  });
}

function initPanel() {
  const panel = $('#panel');
  const backdrop = $('#backdrop');
  const open = () => { panel.classList.add('open'); backdrop.classList.add('show'); };
  const close = () => { panel.classList.remove('open'); backdrop.classList.remove('show'); };
  $('#btn-panel').addEventListener('click', open);
  $('#panel-close').addEventListener('click', close);
  backdrop.addEventListener('click', close);
}

function initParams() {
  const params = new URLSearchParams(location.search);
  const doc = params.get('doc');
  if (doc && DOCS[doc]) currentDoc = doc;
  const pr = params.get('print');
  if (pr === '1' || pr === 'all') {
    printAllFlag = pr === 'all';
    buildPrint(printAllFlag ? ALL_DOCS : [currentDoc]);
    document.body.classList.add('test-print');
  }
}

function initHelp() {
  const modal = $('#help-modal');
  if (!modal) return;
  const open = () => { modal.hidden = false; document.body.style.overflow = 'hidden'; };
  const close = () => { modal.hidden = true; document.body.style.overflow = ''; };
  $('#btn-help').addEventListener('click', open);
  $$('[data-close]', modal).forEach(el => el.addEventListener('click', close));
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !modal.hidden) close();
  });
}

function initUpdater() {
  const api = window.practikaElectron;
  const btn = $('#btn-update');
  const modal = $('#update-modal');
  if (!api || !api.isElectron || !btn || !modal || typeof api.checkForUpdates !== 'function') return;

  const titleEl = $('#update-title');
  const summaryEl = $('#update-summary');
  const notesEl = $('#update-notes');
  const progressWrap = $('#update-progress-wrap');
  const progressFill = $('#update-progress-fill');
  const progressText = $('#update-progress-text');
  const errorEl = $('#update-error');
  const installBtn = $('#btn-update-install');
  const githubBtn = $('#btn-update-github');

  let lastResult = null;
  let currentVersion = '';
  let downloading = false;

  btn.hidden = false;

  const openModal = () => { modal.hidden = false; document.body.style.overflow = 'hidden'; };
  const closeModal = () => {
    if (downloading) return;
    modal.hidden = true;
    document.body.style.overflow = '';
  };

  $$('[data-close]', modal).forEach(el => el.addEventListener('click', closeModal));
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !modal.hidden) closeModal();
  });

  function formatSize(bytes) {
    const mb = Number(bytes) / (1024 * 1024);
    return Number.isFinite(mb) && mb > 0 ? `${mb.toFixed(1).replace('.', ',')} МБ` : '';
  }

  function renderUpdateResult(res) {
    lastResult = res;
    progressWrap.hidden = true;
    progressFill.style.width = '0%';
    errorEl.hidden = true;
    notesEl.hidden = true;
    installBtn.hidden = true;
    installBtn.disabled = false;
    installBtn.textContent = 'Скачать и обновить';

    if (!res || res.status === 'error') {
      titleEl.textContent = 'Не удалось проверить обновления';
      summaryEl.textContent = `Текущая версия: v${(res && res.currentVersion) || '1.0.0'}. Проверьте подключение к интернету и попробуйте снова.`;
      if (res && res.error) {
        errorEl.textContent = `Причина: ${res.error}`;
        errorEl.hidden = false;
      }
      return;
    }

    if (res.status === 'no-releases') {
      titleEl.textContent = 'Обновления';
      summaryEl.textContent = `Текущая версия: v${res.currentVersion}. Опубликованных релизов на GitHub пока нет.`;
      return;
    }

    if (res.status === 'up-to-date') {
      btn.classList.remove('has-update');
      btn.textContent = `v${res.currentVersion}`;
      btn.title = 'Проверить обновления на GitHub';
      titleEl.textContent = 'У вас последняя версия';
      summaryEl.textContent = `Установлена актуальная версия v${res.currentVersion}. Обновлений не требуется.`;
      return;
    }

    if (res.status === 'update-available') {
      btn.classList.add('has-update');
      btn.textContent = `Обновить v${res.latestVersion}`;
      btn.title = `Доступна новая версия v${res.latestVersion}`;
      titleEl.textContent = `Доступна версия v${res.latestVersion}`;
      const sizeStr = res.asset && res.asset.size ? ` (${formatSize(res.asset.size)})` : '';
      const modeText = res.isPortable
        ? 'Portable-файл будет заменён автоматически и программа перезапустится. Ваши данные сохранятся.'
        : 'Будет скачан и запущен установщик новой версии.';
      summaryEl.textContent = res.asset
        ? `Текущая версия: v${res.currentVersion}. Новая версия: v${res.latestVersion}${sizeStr}. ${modeText}`
        : `Текущая версия: v${res.currentVersion}. Новая версия: v${res.latestVersion}. Откройте страницу релиза на GitHub, чтобы скачать EXE.`;
      if (res.notes && res.notes.trim()) {
        notesEl.textContent = res.notes.trim();
        notesEl.hidden = false;
      }
      if (res.asset && res.asset.url) {
        installBtn.hidden = false;
      }
    }
  }

  async function runCheck(silent = false) {
    if (!silent) {
      titleEl.textContent = 'Проверка обновлений…';
      summaryEl.textContent = 'Подключение к GitHub Releases…';
      notesEl.hidden = true;
      progressWrap.hidden = true;
      errorEl.hidden = true;
      installBtn.hidden = true;
      openModal();
    }
    try {
      const res = await api.checkForUpdates();
      if (silent) {
        lastResult = res;
        if (res && res.currentVersion) {
          btn.textContent = `v${res.currentVersion}`;
        }
        if (res && res.status === 'update-available') {
          btn.classList.add('has-update');
          btn.textContent = `Обновить v${res.latestVersion}`;
          btn.title = `Доступна новая версия v${res.latestVersion}`;
          toast(`Доступно обновление программы: v${res.latestVersion}. Нажмите «Обновить v${res.latestVersion}» вверху.`);
        }
        return;
      }
      renderUpdateResult(res);
    } catch (err) {
      if (!silent) {
        renderUpdateResult({ status: 'error', currentVersion: currentVersion || '1.0.0', error: String(err) });
      }
    }
  }

  btn.addEventListener('click', () => {
    if (lastResult && lastResult.status === 'update-available') {
      renderUpdateResult(lastResult);
      openModal();
      return;
    }
    runCheck(false);
  });

  githubBtn.addEventListener('click', () => {
    const url = lastResult && lastResult.releaseUrl ? lastResult.releaseUrl : '';
    api.openReleasePage(url);
  });

  installBtn.addEventListener('click', async () => {
    if (downloading || !lastResult || !lastResult.asset || !lastResult.asset.url) return;
    downloading = true;
    installBtn.disabled = true;
    installBtn.textContent = 'Загрузка…';
    errorEl.hidden = true;
    progressWrap.hidden = false;
    progressFill.style.width = '0%';
    progressText.textContent = 'Загрузка обновления…';

    const result = await api.downloadAndInstallUpdate(lastResult.asset.url);
    if (!result || !result.success) {
      downloading = false;
      installBtn.disabled = false;
      installBtn.textContent = 'Повторить загрузку';
      progressWrap.hidden = true;
      errorEl.textContent = (result && result.error) || 'Не удалось скачать обновление.';
      errorEl.hidden = false;
      return;
    }
    progressFill.style.width = '100%';
    progressText.textContent = result.mode === 'portable'
      ? 'Готово! Программа закроется, заменит EXE и запустится снова…'
      : 'Готово! Запуск установщика…';
  });

  if (typeof api.onUpdateProgress === 'function') {
    api.onUpdateProgress(p => {
      if (!p) return;
      if (p.percent >= 0) {
        progressFill.style.width = `${p.percent}%`;
        progressText.textContent = `Загрузка: ${p.percent}% (${formatSize(p.received)} из ${formatSize(p.total)})`;
      } else {
        progressText.textContent = `Загружено: ${formatSize(p.received)}`;
      }
    });
  }

  if (typeof api.onTriggerUpdateCheck === 'function') {
    api.onTriggerUpdateCheck(() => runCheck(false));
  }

  if (typeof api.getInfo === 'function') {
    api.getInfo().then(info => {
      if (info && info.version) {
        currentVersion = info.version;
        if (!btn.classList.contains('has-update')) {
          btn.textContent = `v${info.version}`;
        }
      }
    }).catch(() => {});
  }

  setTimeout(() => runCheck(true), 3000);
}

function init() {
  initTabs();
  initForm();
  initTaskLists();
  initZoom();
  initPrint();
  initReset();
  initPanel();
  initHelp();
  initUpdater();
  initExport();
  initInlineEdit();
  initParams();
  syncForm();
  $$('.tab').forEach(b => b.classList.toggle('on', b.dataset.doc === currentDoc));
  render();
  applyZoom();
}

init();

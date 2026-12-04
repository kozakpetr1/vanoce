'use strict';

/* =========================================================
   Dopis Ježíškovi – správa přání v localStorage
   ========================================================= */

const STORAGE_KEY = 'jeziskovaPrani';

const els = {
  form: document.getElementById('gift-form'),
  id: document.getElementById('gift-id'),
  forWhom: document.getElementById('gift-for'),
  name: document.getElementById('gift-name'),
  note: document.getElementById('gift-note'),
  submitBtn: document.getElementById('submit-btn'),
  cancelBtn: document.getElementById('cancel-btn'),
  formTitle: document.getElementById('form-title'),
  list: document.getElementById('gift-list'),
  empty: document.getElementById('empty'),
  count: document.getElementById('gift-count'),
  filterWrap: document.getElementById('filter-wrap'),
  filter: document.getElementById('filter'),
  toast: document.getElementById('toast'),
  countdown: document.getElementById('countdown'),
};

let gifts = [];

/* ---------- Úložiště ---------- */

const LIMITS = { forWhom: 60, name: 100, note: 300 };
const MAX_GIFTS = 500;
const ID_PATTERN = /^[A-Za-z0-9-]{1,64}$/;

/** Odstraní řídicí znaky (kromě nového řádku v poznámce) a ořízne délku. */
function cleanText(value, maxLength, allowNewlines = false) {
  if (typeof value !== 'string') return '';
  const pattern = allowNewlines
    ? /[\u0000-\u0009\u000B-\u001F\u007F‪-‮⁦-⁩]/g
    : /[\u0000-\u001F\u007F‪-‮⁦-⁩]/g;
  return value.replace(pattern, '').trim().slice(0, maxLength);
}

function clampPriority(value) {
  const n = Math.round(Number(value));
  return Number.isFinite(n) ? Math.min(3, Math.max(1, n)) : 2;
}

/** Z libovolného vstupu vytvoří bezpečný objekt dárku, nebo vrátí null. */
function sanitizeGift(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const gift = {
    id: typeof raw.id === 'string' && ID_PATTERN.test(raw.id) ? raw.id : createId(),
    forWhom: cleanText(raw.forWhom, LIMITS.forWhom),
    name: cleanText(raw.name, LIMITS.name),
    note: cleanText(raw.note, LIMITS.note, true),
    priority: clampPriority(raw.priority),
    createdAt: Number.isFinite(raw.createdAt) ? raw.createdAt : Date.now(),
  };
  if (Number.isFinite(raw.updatedAt)) gift.updatedAt = raw.updatedAt;
  return gift.forWhom && gift.name ? gift : null;
}

function loadGifts() {
  try {
    const data = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (!Array.isArray(data)) return [];
    const seen = new Set();
    return data
      .slice(0, MAX_GIFTS)
      .map(sanitizeGift)
      .filter(g => g && !seen.has(g.id) && seen.add(g.id));
  } catch {
    return [];
  }
}

/** Uloží seznam; při chybě (např. plné úložiště) vrátí false. */
function saveGifts(next) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    gifts = next;
    return true;
  } catch {
    showToast('Přání se nepodařilo uložit 😢');
    return false;
  }
}

function createId() {
  return (crypto.randomUUID && crypto.randomUUID()) ||
    Date.now().toString(36) + Math.random().toString(36).slice(2);
}

/* ---------- Pomocné funkce ---------- */

function plural(n, one, few, many) {
  if (n === 1) return one;
  if (n >= 2 && n <= 4) return few;
  return many;
}

let toastTimer;
function showToast(message) {
  els.toast.textContent = message;
  els.toast.classList.add('is-visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => els.toast.classList.remove('is-visible'), 2600);
}

const ICON_GIFT = `
<svg class="gift__icon" viewBox="0 0 40 40" aria-hidden="true">
  <rect x="5" y="16" width="30" height="20" rx="2" fill="#9b1b2a"/>
  <rect x="3" y="11" width="34" height="7" rx="2" fill="#b3263a"/>
  <rect x="17.5" y="11" width="5" height="25" fill="#d6a84a"/>
  <path d="M20 11 C14 2 7 6 11 10 C13 12 18 11 20 11 Z M20 11 C26 2 33 6 29 10 C27 12 22 11 20 11 Z"
        fill="none" stroke="#d6a84a" stroke-width="2.2" stroke-linejoin="round"/>
</svg>`;

const ICON_EDIT = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>`;
const ICON_DELETE = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6M14 11v6"/></svg>`;

/* ---------- Vykreslení ---------- */

function render() {
  renderFilter();

  const filterValue = els.filter.value;
  const visible = filterValue
    ? gifts.filter(g => g.forWhom === filterValue)
    : gifts;

  els.list.replaceChildren(...visible.map(renderGift));

  els.count.textContent = gifts.length;
  els.count.title = `${gifts.length} ${plural(gifts.length, 'přání', 'přání', 'přání')}`;
  els.empty.hidden = gifts.length > 0;
}

function renderFilter() {
  const people = [...new Set(gifts.map(g => g.forWhom))]
    .sort((a, b) => a.localeCompare(b, 'cs'));
  const current = els.filter.value;

  els.filter.replaceChildren(new Option('Všichni', ''), ...people.map(p => new Option(p, p)));
  els.filter.value = people.includes(current) ? current : '';
  els.filterWrap.hidden = people.length < 2;
}

function renderGift(gift) {
  const li = document.createElement('li');
  li.className = 'gift';
  li.dataset.id = gift.id;
  if (gift.id === els.id.value) li.classList.add('is-editing');

  const priority = clampPriority(gift.priority);
  const priorityText = `Přeji si ${['trochu', 'docela', 'moc a moc'][priority - 1]}`;

  // Šablona obsahuje jen statické značky – žádná uživatelská data.
  li.innerHTML = `
    ${ICON_GIFT}
    <div class="gift__body">
      <p class="gift__name"></p>
      <p class="gift__for">pro <strong></strong></p>
      <span class="gift__stars"><span class="on"></span><span class="off"></span></span>
      <p class="gift__note"></p>
    </div>
    <div class="gift__actions">
      <button type="button" class="icon-btn" data-action="edit">${ICON_EDIT}</button>
      <button type="button" class="icon-btn icon-btn--danger" data-action="delete">${ICON_DELETE}</button>
    </div>`;

  // Uživatelský text vkládáme výhradně přes textContent / setAttribute (ochrana proti XSS)
  li.querySelector('.gift__name').textContent = gift.name;
  li.querySelector('.gift__for strong').textContent = gift.forWhom;
  const starsEl = li.querySelector('.gift__stars');
  starsEl.title = priorityText;
  starsEl.setAttribute('aria-label', priorityText);
  starsEl.querySelector('.on').textContent = '★'.repeat(priority);
  starsEl.querySelector('.off').textContent = '★'.repeat(3 - priority);
  const noteEl = li.querySelector('.gift__note');
  if (gift.note) noteEl.textContent = gift.note;
  else noteEl.remove();
  li.querySelector('[data-action="edit"]').setAttribute('aria-label', `Upravit přání: ${gift.name}`);
  li.querySelector('[data-action="delete"]').setAttribute('aria-label', `Smazat přání: ${gift.name}`);

  return li;
}

/* ---------- Formulář ---------- */

function validate() {
  let valid = true;
  [
    [els.forWhom, 'Napište, pro koho je dárek.'],
    [els.name, 'Napište, co si přejete.'],
  ].forEach(([input, message]) => {
    const error = document.getElementById(`${input.id}-error`);
    const empty = !cleanText(input.value, Infinity);
    input.setAttribute('aria-invalid', empty);
    error.textContent = empty ? message : '';
    if (empty && valid) {
      input.focus();
      valid = false;
    }
  });
  return valid;
}

function clearErrors() {
  [els.forWhom, els.name].forEach(input => {
    input.removeAttribute('aria-invalid');
    document.getElementById(`${input.id}-error`).textContent = '';
  });
}

function resetForm() {
  els.form.reset();
  els.id.value = '';
  clearErrors();
  els.formTitle.textContent = 'Nové přání';
  els.submitBtn.textContent = 'Poslat Ježíškovi';
  els.cancelBtn.hidden = true;
}

els.form.addEventListener('submit', e => {
  e.preventDefault();
  if (!validate()) return;

  const editingId = els.id.value;
  const existing = editingId ? gifts.find(g => g.id === editingId) : null;

  const gift = sanitizeGift({
    id: existing ? existing.id : createId(),
    forWhom: els.forWhom.value,
    name: els.name.value,
    note: els.note.value,
    priority: els.form.elements.priority.value,
    createdAt: existing ? existing.createdAt : Date.now(),
    updatedAt: existing ? Date.now() : undefined,
  });
  if (!gift) {
    validate();
    return;
  }

  let next;
  let message;
  if (existing) {
    next = gifts.map(g => (g.id === existing.id ? gift : g));
    message = 'Přání bylo upraveno ✨';
  } else {
    if (gifts.length >= MAX_GIFTS) {
      showToast(`Ježíšek unese nanejvýš ${MAX_GIFTS} přání 🙂`);
      return;
    }
    next = [...gifts, gift];
    // Pokud upravované přání mezitím smazala jiná záložka, uloží se jako nové
    message = editingId ? 'Přání mezitím zmizelo – uloženo jako nové 🎁' : 'Ježíšek si přání poznamenal 🎁';
  }

  if (!saveGifts(next)) return;
  showToast(message);
  resetForm();
  render();
  if (!editingId) els.forWhom.focus();
});

els.cancelBtn.addEventListener('click', () => {
  resetForm();
  render();
});

[els.forWhom, els.name].forEach(input =>
  input.addEventListener('input', () => {
    if (input.value.trim()) {
      input.removeAttribute('aria-invalid');
      document.getElementById(`${input.id}-error`).textContent = '';
    }
  })
);

/* ---------- Úpravy a mazání ---------- */

function startEdit(id) {
  const gift = gifts.find(g => g.id === id);
  if (!gift) return;

  clearErrors();
  els.id.value = gift.id;
  els.forWhom.value = gift.forWhom;
  els.name.value = gift.name;
  els.note.value = gift.note || '';
  els.form.elements.priority.value = String(gift.priority);

  els.formTitle.textContent = 'Úprava přání';
  els.submitBtn.textContent = 'Uložit změny';
  els.cancelBtn.hidden = false;

  render();
  els.form.scrollIntoView({ behavior: 'smooth', block: 'start' });
  els.name.focus({ preventScroll: true });
}

function deleteGift(id, li) {
  const gift = gifts.find(g => g.id === id);
  if (!gift) return;
  const shortName = gift.name.length > 40 ? `${gift.name.slice(0, 40)}…` : gift.name;
  if (!confirm(`Opravdu smazat přání „${shortName}“?`)) return;

  if (!saveGifts(gifts.filter(g => g.id !== id))) return;
  if (els.id.value === id) resetForm();

  const done = () => {
    render();
    showToast('Přání bylo smazáno');
  };

  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (li && !reduced) {
    li.classList.add('is-removing');
    li.addEventListener('animationend', done, { once: true });
  } else {
    done();
  }
}

els.list.addEventListener('click', e => {
  const btn = e.target.closest('[data-action]');
  if (!btn) return;
  const li = btn.closest('.gift');
  if (btn.dataset.action === 'edit') startEdit(li.dataset.id);
  if (btn.dataset.action === 'delete') deleteGift(li.dataset.id, li);
});

els.filter.addEventListener('change', render);

// Synchronizace mezi záložkami
window.addEventListener('storage', e => {
  if (e.key === STORAGE_KEY) {
    gifts = loadGifts();
    render();
  }
});

/* ---------- Odpočet do Štědrého dne ---------- */

function updateCountdown() {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const month = now.getMonth();
  const day = now.getDate();

  if (month === 11 && day === 24) {
    els.countdown.textContent = 'Dnes je Štědrý den! Poslouchejte zvoneček 🔔';
    return;
  }
  if (month === 11 && (day === 25 || day === 26)) {
    els.countdown.textContent = 'Veselé Vánoce! 🎄';
    return;
  }

  let year = now.getFullYear();
  if (month === 11 && day > 24) year += 1;
  const christmasEve = new Date(year, 11, 24);
  const days = Math.round((christmasEve - today) / 86400000);

  els.countdown.textContent =
    `Do Štědrého dne ${plural(days, 'zbývá', 'zbývají', 'zbývá')} ${days} ${plural(days, 'den', 'dny', 'dní')}`;
}

/* ---------- Sníh ---------- */

/**
 * Sníh na canvasu. Každá vločka má hloubku z (0 = daleko, 1 = blízko),
 * podle které se řídí velikost, rychlost, průhlednost i vliv větru (paralaxa).
 * Vločky se kývají do stran, vítr se plynule mění a občas zafouká poryv.
 * Nejbližší vločky jsou větší a rozostřené, jako by byly mimo ohnisko.
 */
function letItSnow() {
  const canvas = document.getElementById('snow');
  const ctx = canvas && canvas.getContext('2d');
  if (!ctx) return;

  const motionQuery = matchMedia('(prefers-reduced-motion: reduce)');

  // Předkreslené „sprity“ vloček – kreslení obrázku je rychlejší než gradient pro každou vločku
  function makeSprite(stops) {
    const size = 64;
    const sprite = document.createElement('canvas');
    sprite.width = sprite.height = size;
    const g = sprite.getContext('2d');
    const grad = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    stops.forEach(([offset, alpha]) => grad.addColorStop(offset, `rgba(255, 255, 255, ${alpha})`));
    g.fillStyle = grad;
    g.fillRect(0, 0, size, size);
    return sprite;
  }
  const sharpSprite = makeSprite([[0, 1], [0.35, 0.95], [0.6, 0.35], [1, 0]]);
  const softSprite = makeSprite([[0, 0.55], [0.4, 0.3], [1, 0]]);

  let width = 0;
  let height = 0;
  let flakes = [];
  let running = false;
  let lastTime = 0;
  let rafId = 0;

  // vítr: plynulá složka + občasné poryvy
  let gust = 0;
  let gustTarget = 0;
  let nextGustAt = 0;

  function createFlake(anywhere, depth) {
    const bokeh = depth ? depth.bokeh : Math.random() < 0.025;
    const z = depth ? depth.z : bokeh ? 1 : Math.pow(Math.random(), 1.6) * 0.95;
    return {
      x: Math.random() * (width + 100) - 50,
      y: anywhere ? Math.random() * height : -20 - Math.random() * 40,
      z,
      bokeh,
      radius: bokeh ? 9 + Math.random() * 7 : 1.1 + z * 4.2,
      speed: bokeh ? 60 + Math.random() * 30 : 16 + z * 62 + Math.random() * 10, // px/s
      swayAmp: (4 + Math.random() * 14) * (0.4 + z),
      swayFreq: 0.3 + Math.random() * 0.9,
      phase: Math.random() * Math.PI * 2,
      alpha: bokeh ? 0.22 + Math.random() * 0.12 : 0.3 + z * 0.6,
    };
  }

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const target = Math.round(Math.min(280, Math.max(60, (width * height) / 6500)));
    while (flakes.length < target) flakes.push(createFlake(true));
    if (flakes.length > target) flakes.length = target;
    flakes.sort((a, b) => a.z - b.z); // vzdálené vločky kreslíme první
  }

  function windAt(t) {
    if (t > nextGustAt) {
      gustTarget = (Math.random() - 0.35) * 90;
      nextGustAt = t + 4 + Math.random() * 8;
    }
    gust += (gustTarget - gust) * 0.01;
    gustTarget *= 0.995;
    return 14 * Math.sin(t * 0.07) + 8 * Math.sin(t * 0.21 + 1.3) + gust;
  }

  function draw(t) {
    ctx.clearRect(0, 0, width, height);
    for (const f of flakes) {
      const x = f.x + Math.sin(t * f.swayFreq + f.phase) * f.swayAmp;
      const size = f.radius * 2;
      ctx.globalAlpha = f.alpha;
      ctx.drawImage(f.bokeh ? softSprite : sharpSprite, x - f.radius, f.y - f.radius, size, size);
    }
    ctx.globalAlpha = 1;
  }

  function update(dt, t) {
    const wind = windAt(t);
    for (let i = 0; i < flakes.length; i++) {
      const f = flakes[i];
      f.y += f.speed * dt;
      f.x += wind * (0.3 + f.z) * dt;

      if (f.y - f.radius > height) {
        flakes[i] = createFlake(false, f); // stejná hloubka → zachová pořadí kreslení
      } else if (f.x < -60) {
        f.x += width + 120;
      } else if (f.x > width + 60) {
        f.x -= width + 120;
      }
    }
  }

  function frame(now) {
    const t = now / 1000;
    const dt = Math.min(0.05, t - lastTime || 0.016);
    lastTime = t;
    update(dt, t);
    draw(t);
    rafId = requestAnimationFrame(frame);
  }

  function start() {
    if (running || motionQuery.matches || document.hidden) return;
    running = true;
    lastTime = performance.now() / 1000;
    rafId = requestAnimationFrame(frame);
  }

  function stop() {
    running = false;
    cancelAnimationFrame(rafId);
  }

  function refresh() {
    if (motionQuery.matches) {
      stop();
      draw(0); // statický sníh bez pohybu
    } else {
      start();
    }
  }

  let resizeTimer;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      resize();
      if (!running) draw(0);
    }, 150);
  });
  document.addEventListener('visibilitychange', () => (document.hidden ? stop() : refresh()));
  motionQuery.addEventListener('change', refresh);

  resize();
  refresh();
}

/* ---------- Start ---------- */

/* ---------- PWA: service worker pro offline režim a instalaci ---------- */

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js').catch(() => {
      // bez service workeru stránka funguje dál, jen ne offline
    });
  });
}

gifts = loadGifts();
updateCountdown();
letItSnow();
render();

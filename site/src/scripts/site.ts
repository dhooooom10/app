import { duration, stagger, distance, gsapEase, lenis as lenisCfg } from '../lib/motion';

const root = document.documentElement;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
const rtl = root.dir !== 'ltr';
const $ = <T extends Element = HTMLElement>(s: string, el: ParentNode = document) => el.querySelector<T>(s as any) as T | null;
const $$ = <T extends Element = HTMLElement>(s: string, el: ParentNode = document) => Array.from(el.querySelectorAll<T>(s as any)) as T[];
const nf = new Intl.NumberFormat('ar-SA-u-nu-latn');

let lenis: import('lenis').default | null = null;
const navOffset = () => -(($('.nav-bar')?.getBoundingClientRect().height ?? 64) + 24);

/* ───────── الوضع الفاتح/الداكن ───────── */
function initTheme() {
  $('[data-theme-toggle]')?.addEventListener('click', () => {
    const dark = root.dataset.theme ? root.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
    const next = dark ? 'light' : 'dark';
    const apply = () => {
      root.dataset.theme = next;
      try { localStorage.setItem('theme', next); } catch {}
    };
    const d = document as Document & { startViewTransition?: (cb: () => void) => unknown };
    if (!reduce && d.startViewTransition) d.startViewTransition(apply);
    else apply();
  });
}

/* ───────── شريط التنقل ───────── */
function initNav() {
  let last = scrollY;
  let ticking = false;
  const update = () => {
    const y = scrollY;
    root.classList.toggle('nav-compact', y > 40);
    const sheetOpen = $('[data-sheet]')?.classList.contains('is-open');
    if (!sheetOpen) root.classList.toggle('nav-hidden', y > 160 && y > last + 2);
    if (y < last - 2) root.classList.remove('nav-hidden');
    root.classList.toggle('show-top', y > innerHeight * 1.4);
    last = y;
    ticking = false;
  };
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
  update();
  // الوصول بلوحة المفاتيح يعيد الشريط
  $('[data-nav]')?.addEventListener('focusin', () => root.classList.remove('nav-hidden'));

  // المؤشر المنزلق للقسم الحالي
  const list = $('[data-nav-links]');
  const ind = $('[data-nav-ind]');
  const links = $$<HTMLAnchorElement>('[data-nav-link]');
  if (!list || !ind || !links.length) return;
  const moveTo = (a: HTMLElement | null) => {
    links.forEach((l) => l.classList.toggle('is-active', l === a));
    if (!a) { ind.classList.remove('is-on'); return; }
    const pad = 14;
    ind.style.setProperty('--x', `${a.offsetLeft + pad}px`);
    ind.style.setProperty('--w', String(Math.max(0, a.offsetWidth - pad * 2)));
    ind.classList.add('is-on');
  };
  const current = links.find((l) => l.getAttribute('aria-current') === 'page');
  if (current) moveTo(current);
  if (location.pathname !== '/') return;
  const sections = links.map((l) => document.getElementById(l.dataset.navLink!)).filter(Boolean) as HTMLElement[];
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (e.isIntersecting) moveTo(links.find((l) => l.dataset.navLink === e.target.id) ?? null);
      }
    },
    { rootMargin: '-45% 0px -50% 0px' },
  );
  sections.forEach((s) => io.observe(s));
  // أعلى الصفحة: لا قسم نشط
  new IntersectionObserver(([e]) => e.isIntersecting && moveTo(null), { rootMargin: '0px 0px -60% 0px' }).observe($('[data-hero]') ?? document.body);
  addEventListener('resize', () => moveTo(links.find((l) => l.classList.contains('is-active')) ?? null));
}

/* ───────── قائمة الجوال: لوح سفلي يُغلق بالسحب أو بالنقر خارجه ───────── */
function initSheet() {
  const sheet = $('[data-sheet]');
  const panel = $('[data-sheet-panel]');
  const openBtn = $<HTMLButtonElement>('[data-menu-open]');
  if (!sheet || !panel || !openBtn) return;
  const items = $$('[data-sheet-item]', sheet);

  const open = () => {
    sheet.hidden = false;
    items.forEach((it, i) => (it.style.transitionDelay = reduce ? '0ms' : `${Math.round((0.08 + i * stagger.base) * 1000)}ms`));
    void sheet.offsetHeight;
    sheet.classList.add('is-open');
    openBtn.setAttribute('aria-expanded', 'true');
    lenis?.stop();
    document.body.style.overflow = 'hidden';
    $('a', panel)?.focus({ preventScroll: true });
  };
  const close = (returnFocus = true) => {
    if (!sheet.classList.contains('is-open')) return;
    sheet.classList.remove('is-open');
    sheet.style.removeProperty('--drag');
    items.forEach((it) => (it.style.transitionDelay = '0ms'));
    openBtn.setAttribute('aria-expanded', 'false');
    lenis?.start();
    document.body.style.overflow = '';
    const done = () => { if (!sheet.classList.contains('is-open')) sheet.hidden = true; };
    if (reduce) done();
    else setTimeout(done, duration.exit * 1000 + 40);
    if (returnFocus) openBtn.focus({ preventScroll: true });
  };

  openBtn.addEventListener('click', () => (sheet.classList.contains('is-open') ? close() : open()));
  $$('[data-sheet-close]', sheet).forEach((el) => el.addEventListener('click', () => close()));
  $$('a', panel).forEach((a) => a.addEventListener('click', () => close(false)));
  sheet.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') close();
    if (e.key === 'Tab') {
      const f = $$<HTMLElement>('a, button', panel);
      const first = f[0], lastEl = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); lastEl.focus(); }
      else if (!e.shiftKey && document.activeElement === lastEl) { e.preventDefault(); first.focus(); }
    }
  });

  // السحب للأسفل للإغلاق
  let startY = 0, dy = 0, t0 = 0, dragging = false, pid = -1;
  panel.addEventListener('pointerdown', (e) => { startY = e.clientY; dy = 0; t0 = performance.now(); pid = e.pointerId; dragging = false; });
  panel.addEventListener('pointermove', (e) => {
    if (e.pointerId !== pid || !e.buttons && e.pointerType === 'mouse') return;
    const d = e.clientY - startY;
    if (!dragging && d > 6) { dragging = true; sheet.classList.add('is-dragging'); panel.setPointerCapture(e.pointerId); }
    if (dragging) { dy = Math.max(0, d); sheet.style.setProperty('--drag', `${dy}px`); }
  });
  const end = (e: PointerEvent) => {
    if (e.pointerId !== pid) return;
    pid = -1;
    if (!dragging) return;
    sheet.classList.remove('is-dragging');
    const v = dy / Math.max(1, performance.now() - t0);
    if (dy > 90 || v > 0.6) close();
    else sheet.style.setProperty('--drag', '0px');
    dragging = false;
  };
  panel.addEventListener('pointerup', end);
  panel.addEventListener('pointercancel', end);
  panel.addEventListener('click', (e) => { if (dy > 6) { e.preventDefault(); e.stopPropagation(); dy = 0; } }, true);
}

/* ───────── الروابط الداخلية بانسيابية ───────── */
function initAnchors() {
  document.addEventListener('click', (e) => {
    const a = (e.target as HTMLElement).closest?.('a[href*="#"]') as HTMLAnchorElement | null;
    if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    const url = new URL(a.href);
    if (url.origin !== location.origin || url.pathname !== location.pathname || !url.hash) return;
    const target = url.hash === '#main' ? document.body : document.getElementById(decodeURIComponent(url.hash.slice(1)));
    if (!target) return;
    e.preventDefault();
    history.pushState(null, '', url.hash === '#main' ? location.pathname : url.hash);
    const focusTarget = url.hash === '#main' ? $('#main') : target;
    const done = () => {
      if (focusTarget) {
        if (!focusTarget.hasAttribute('tabindex')) focusTarget.setAttribute('tabindex', '-1');
        focusTarget.focus({ preventScroll: true });
      }
    };
    if (lenis) lenis.scrollTo(url.hash === '#main' ? 0 : target, { offset: navOffset(), duration: lenisCfg.anchorDuration, onComplete: done });
    else {
      const y = url.hash === '#main' ? 0 : target.getBoundingClientRect().top + scrollY + navOffset();
      scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' });
      done();
    }
  });
}

/* ───────── زر الرجوع في دراسة الحالة: يعيد لنفس الموضع ───────── */
function initBack() {
  $$<HTMLAnchorElement>('[data-back]').forEach((a) =>
    a.addEventListener('click', (e) => {
      try {
        const ref = document.referrer ? new URL(document.referrer) : null;
        if (ref && ref.origin === location.origin && ref.pathname === '/' && history.length > 1) {
          e.preventDefault();
          history.back();
        }
      } catch {}
    }),
  );
}

/* ───────── نسخ البريد ───────── */
function initCopy() {
  $$<HTMLButtonElement>('[data-copy]').forEach((btn) => {
    let timer = 0;
    btn.addEventListener('click', async () => {
      const text = btn.dataset.copy!;
      let ok = false;
      try { await navigator.clipboard.writeText(text); ok = true; } catch {
        const range = document.createRange();
        const el = $('[data-email]');
        if (el) { range.selectNodeContents(el); getSelection()?.removeAllRanges(); getSelection()?.addRange(range); ok = document.execCommand?.('copy') ?? false; }
      }
      const status = btn.parentElement?.querySelector('[data-copy-status]');
      if (status) status.textContent = ok ? 'نُسخ البريد الإلكتروني.' : 'تعذّر النسخ، حدّد النص وانسخه يدوياً.';
      if (!ok) return;
      btn.classList.add('is-done');
      clearTimeout(timer);
      timer = window.setTimeout(() => btn.classList.remove('is-done'), 1800);
    });
  });
}

/* ───────── المهارات: الوقوف على مجال يضيء مهاراته ───────── */
function initSkills() {
  const box = $('[data-skills]');
  if (!box) return;
  const domains = $$<HTMLButtonElement>('[data-domain]', box);
  const skills = $$('[data-in]', box);
  let pinned: string | null = null;
  const show = (id: string | null) => {
    box.classList.toggle('has-active', id !== null);
    skills.forEach((s) => s.classList.toggle('is-lit', s.dataset.in === id));
    domains.forEach((d) => d.setAttribute('aria-pressed', String(d.dataset.domain === id)));
  };
  domains.forEach((d) => {
    if (finePointer) {
      d.addEventListener('pointerenter', () => show(d.dataset.domain!));
      d.addEventListener('pointerleave', () => show(pinned));
    }
    d.addEventListener('focus', () => show(d.dataset.domain!));
    d.addEventListener('blur', () => show(pinned));
    d.addEventListener('click', () => {
      pinned = pinned === d.dataset.domain ? null : d.dataset.domain!;
      show(pinned);
    });
  });
}

/* ───────── ميلان البطاقات (الحاسب فقط) ───────── */
function initTilt() {
  if (!finePointer || reduce) return;
  $$('[data-tilt]').forEach((el) => {
    const media = el.querySelector<HTMLElement>('.work-media');
    if (!media) return;
    el.addEventListener('pointermove', (e) => {
      const r = media.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width - 0.5;
      const py = (e.clientY - r.top) / r.height - 0.5;
      el.style.setProperty('--ry', `${(px * 6).toFixed(2)}deg`);
      el.style.setProperty('--rx', `${(-py * 5).toFixed(2)}deg`);
    });
    el.addEventListener('pointerleave', () => { el.style.setProperty('--ry', '0deg'); el.style.setProperty('--rx', '0deg'); });
  });
}

/* ───────── المقال: شريط التقدم والفهرس المتتبّع ───────── */
function initArticle() {
  const article = $('[data-article]');
  if (!article) return;
  const bar = $('[data-progress]');
  const links = $$<HTMLAnchorElement>('[data-toc-link]');
  const heads = links.map((l) => document.getElementById(l.dataset.tocLink!)).filter(Boolean) as HTMLElement[];
  let ticking = false;
  const update = () => {
    ticking = false;
    const r = article.getBoundingClientRect();
    const total = r.height - innerHeight * 0.6;
    const p = Math.min(1, Math.max(0, -r.top / Math.max(1, total)));
    if (bar) bar.style.transform = `scaleX(${p.toFixed(4)})`;
    let active: HTMLElement | null = null;
    for (const h of heads) if (h.getBoundingClientRect().top < innerHeight * 0.3) active = h;
    links.forEach((l) => {
      const on = !!active && l.dataset.tocLink === active.id;
      l.classList.toggle('is-active', on);
      if (on) l.setAttribute('aria-current', 'location');
      else l.removeAttribute('aria-current');
    });
  };
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
  addEventListener('resize', update);
  update();
}

/* ───────── نموذج التواصل ───────── */
function initForm() {
  const form = $<HTMLFormElement>('[data-contact-form]');
  if (!form) return;
  const status = $('[data-form-status]', form)!;
  const params = new URLSearchParams(location.search);
  if (params.get('contact') === 'sent') { status.textContent = 'وصلت رسالتك، شكراً لك.'; status.className = 'form-status ok'; }
  if (params.get('contact') === 'error') { status.textContent = 'تعذّر الإرسال. راسلني على البريد مباشرة.'; status.className = 'form-status err'; }
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = $<HTMLButtonElement>('button[type="submit"]', form)!;
    btn.disabled = true;
    status.className = 'form-status';
    status.textContent = 'جارٍ الإرسال…';
    try {
      const res = await fetch(form.action, { method: 'POST', body: new FormData(form), headers: { accept: 'application/json' } });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; message?: string };
      status.textContent = data.message || (res.ok ? 'وصلت رسالتك.' : 'تعذّر الإرسال.');
      status.className = `form-status ${res.ok && data.ok ? 'ok' : 'err'}`;
      if (res.ok && data.ok) form.reset();
    } catch {
      status.textContent = 'تعذّر الاتصال. تحقق من الإنترنت وأعد المحاولة.';
      status.className = 'form-status err';
    } finally {
      btn.disabled = false;
    }
  });
}

/* ───────── مسار الخبرات: يُبنى من مواضع المحطات ───────── */
function buildXpPath(): { len: number; path: SVGPathElement; track: HTMLElement; nodes: HTMLElement[] } | null {
  const track = $('[data-xp]');
  const svg = $<SVGSVGElement>('[data-xp-svg]');
  const path = $<SVGPathElement>('[data-xp-path]');
  const ghost = $<SVGPathElement>('[data-xp-ghost]');
  if (!track || !svg || !path || !ghost) return null;
  const nodes = $$('[data-xp-node]', track);
  const tr = track.getBoundingClientRect();
  const w = svg.getBoundingClientRect().width;
  const cx = w / 2;
  const h = tr.height;
  svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
  svg.setAttribute('height', String(h));
  const ys = nodes.map((n) => n.getBoundingClientRect().top - tr.top + n.offsetHeight / 2);
  if (!ys.length) return null;
  let d = `M ${cx} ${ys[0]}`;
  let prev = ys[0];
  const amp = Math.min(10, w / 3);
  [...ys.slice(1), h].forEach((y, i) => {
    const mid = (prev + y) / 2;
    const s = i % 2 ? -1 : 1;
    d += ` C ${cx + amp * s} ${prev + (mid - prev) * 0.9}, ${cx + amp * s} ${mid + (y - mid) * 0.1}, ${cx} ${y}`;
    prev = y;
  });
  path.setAttribute('d', d);
  ghost.setAttribute('d', d);
  const len = path.getTotalLength();
  path.style.strokeDasharray = `${len}`;
  return { len, path, track, nodes };
}

/* ───────── الحركة (GSAP + ScrollTrigger + Lenis) ───────── */
async function initMotion() {
  const xp = buildXpPath();

  if (reduce) {
    // تقليل الحركة: كل شيء مكتمل وظاهر، ولا تمرير ناعم
    if (xp) { xp.path.style.strokeDashoffset = '0'; $$('[data-xp-item]').forEach((i) => i.classList.add('is-reached')); }
    let raf = 0;
    new ResizeObserver(() => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => { const x = buildXpPath(); if (x) x.path.style.strokeDashoffset = '0'; }); }).observe(document.body);
    return;
  }

  const [{ gsap }, { ScrollTrigger }, { default: Lenis }] = await Promise.all([import('gsap'), import('gsap/ScrollTrigger'), import('lenis')]);
  gsap.registerPlugin(ScrollTrigger);
  gsap.defaults({ ease: gsapEase.out, duration: duration.enter });

  // Lenis: عجلة الفأرة فقط، واللمس يبقى أصلياً على الجوال
  lenis = new Lenis({ lerp: lenisCfg.lerp, wheelMultiplier: lenisCfg.wheelMultiplier, syncTouch: false, autoRaf: false });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis!.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);

  // الظهور المتسلسل: يبدأ من بداية السطر (اليمين في العربية) لأن ترتيب DOM يتبع القراءة
  const reveal = $$('[data-reveal]');
  const hiddenAtStart = reveal.filter((el) => el.getBoundingClientRect().top > innerHeight * 0.92);
  gsap.set(hiddenAtStart, { opacity: 0, y: distance.base });
  reveal.filter((el) => !hiddenAtStart.includes(el)).forEach((el) => el.classList.add('is-in'));
  root.classList.add('motion-ready');
  ScrollTrigger.batch(hiddenAtStart, {
    start: 'top 92%',
    once: true,
    onEnter: (batch) =>
      gsap.to(batch, {
        opacity: 1,
        y: 0,
        duration: duration.enter,
        stagger: stagger.base,
        overwrite: true,
        onComplete: () => batch.forEach((el) => { el.classList.add('is-in'); gsap.set(el, { clearProps: 'opacity,transform' }); }),
      }),
  });

  // الافتتاحية: مرة واحدة في الجلسة، أقل من ثانيتين
  if (root.classList.contains('intro')) {
    const tl = gsap.timeline({ defaults: { ease: gsapEase.out }, onComplete: () => { root.classList.remove('intro'); gsap.set('[data-intro], [data-intro-word]', { clearProps: 'all' }); } });
    const arch = $<SVGPathElement>('[data-arch]');
    if (arch) gsap.set(arch, { strokeDasharray: 1, strokeDashoffset: 1 });
    tl.fromTo('[data-intro-word]', { yPercent: 105, opacity: 1 }, { yPercent: 0, opacity: 1, duration: duration.feature, stagger: stagger.loose })
      .fromTo('[data-intro="photo"]', { opacity: 0, scale: 0.97 }, { opacity: 1, scale: 1, duration: duration.feature }, 0.1)
      .to(arch, { strokeDashoffset: 0, duration: duration.feature * 1.4, ease: 'power2.inOut' }, 0.15)
      .fromTo('[data-intro="meta"]', { opacity: 0, y: distance.small }, { opacity: 1, y: 0, duration: duration.enter }, 0.35)
      .fromTo('[data-intro="title"]', { opacity: 0, y: distance.base }, { opacity: 1, y: 0, duration: duration.enter }, 0.55)
      .fromTo('[data-intro="bio"]', { opacity: 0, y: distance.base }, { opacity: 1, y: 0, duration: duration.enter, stagger: stagger.base }, 0.75);
  }

  // العدّادات تصعد عند ظهورها
  $$('[data-count]').forEach((el) => {
    const to = Number(el.dataset.count) || 0;
    const o = { v: 0 };
    ScrollTrigger.create({
      trigger: el,
      start: 'top 90%',
      once: true,
      onEnter: () => gsap.to(o, { v: to, duration: duration.count, ease: 'power3.out', onUpdate: () => (el.textContent = nf.format(Math.round(o.v))) }),
    });
    if (el.getBoundingClientRect().top > innerHeight * 0.9) el.textContent = nf.format(0);
  });

  // مسار الخبرات: يُرسم مع التمرير، وكل محطة تتفتح عند وصول الخط
  if (xp) {
    let { len, path, track } = xp;
    gsap.set(path, { strokeDashoffset: len });
    ScrollTrigger.create({
      trigger: track,
      start: 'top 70%',
      end: 'bottom 70%',
      scrub: 0.6,
      onUpdate: (self) => gsap.set(path, { strokeDashoffset: len * (1 - self.progress) }),
      onRefresh: (self) => {
        const x = buildXpPath();
        if (x) { len = x.len; gsap.set(path, { strokeDashoffset: len * (1 - self.progress) }); }
      },
    });
    $$('[data-xp-item]').forEach((item) => {
      const card = item.querySelector('[data-xp-card]');
      const when = item.querySelector('.when');
      const node = item.querySelector('[data-xp-node]') as HTMLElement;
      const parts = [when, card].filter(Boolean);
      const below = item.getBoundingClientRect().top > innerHeight * 0.7;
      if (below) gsap.set(parts, { opacity: 0, x: distance.base * (rtl ? 1 : -1), y: distance.small });
      ScrollTrigger.create({
        trigger: node,
        start: 'center 70%',
        onEnter: () => {
          item.classList.add('is-reached');
          gsap.to(parts, { opacity: 1, x: 0, y: 0, duration: duration.feature, stagger: stagger.base, overwrite: true });
        },
        onLeaveBack: () => item.classList.remove('is-reached'),
      });
      if (!below) item.classList.add('is-reached');
    });
  }

  // إعادة الحساب بعد تحميل الخطوط والصور
  document.fonts?.ready.then(() => ScrollTrigger.refresh());
  addEventListener('load', () => ScrollTrigger.refresh());
}

function init404() {
  const el = $('[data-lost-path]');
  if (el) el.textContent = decodeURIComponent(location.pathname);
}

initTheme();
initNav();
initSheet();
initAnchors();
initBack();
initCopy();
initSkills();
initTilt();
initArticle();
initForm();
init404();
initMotion().catch(() => {
  // عند أي فشل: أظهر كل شيء
  root.classList.remove('motion-ready', 'intro');
});

import { Intro, TIMELINE } from './intro.js';

const qs = new URLSearchParams(location.search);
const REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const SKIP = qs.has('nointro') || REDUCED;

/* ---------------- page behaviour ---------------- */
const revealEls = document.querySelectorAll('.reveal');
if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
    });
  }, { rootMargin: '0px 0px -12% 0px', threshold: 0.08 });
  revealEls.forEach((el) => io.observe(el));
} else {
  revealEls.forEach((el) => el.classList.add('in'));
}

const progress = document.getElementById('progress');
const onScroll = () => {
  const h = document.documentElement;
  const max = h.scrollHeight - h.clientHeight;
  const p = max > 0 ? h.scrollTop / max : 0;
  if (progress) progress.style.width = (p * 100).toFixed(2) + '%';
};
window.addEventListener('scroll', onScroll, { passive: true });
onScroll();

/* ---------------- intro ---------------- */
const introEl = document.getElementById('intro');
const flashEl = document.getElementById('flash');
const wordsEl = document.getElementById('words');
const finalEl = document.getElementById('intro-final');
const hintEl = document.getElementById('intro-hint');
const brandEl = document.querySelector('.intro-brand');
const skipBtn = document.getElementById('skip');
const replayBtn = document.getElementById('replay');
const canvas = document.getElementById('stage');
const posterEl = document.getElementById('poster');

const WORDS = ['CLACK!', 'THUD!', 'ZAP!', 'SHIP!'];
const wordEls = new Map();
WORDS.forEach((w) => {
  const s = document.createElement('span');
  s.textContent = w;
  wordsEl.appendChild(s);
  wordEls.set(w, s);
});

let intro = null;
let ending = false;

function showPage(instant) {
  document.body.classList.remove('is-intro');
  document.body.classList.add('ready');
  if (instant) {
    introEl.style.transition = 'none';
    introEl.style.opacity = '0';
    introEl.hidden = true;
  } else {
    introEl.style.transition = 'opacity .9s ease';
    introEl.style.opacity = '0';
    setTimeout(() => { introEl.hidden = true; }, 950);
  }
  if (hintEl) hintEl.classList.remove('on');
  if (brandEl) brandEl.classList.remove('gone');
}

function endIntro() {
  if (ending) return;
  ending = true;
  showPage(false);
}

function wireFrame() {
  intro.onFrame = (t, flash, word, finalOn) => {
    if (flashEl) flashEl.style.opacity = Math.max(0, Math.min(1, flash)).toFixed(3);
    wordEls.forEach((el, key) => {
      if (word && word.text === key) {
        const k = word.k;
        el.style.opacity = k.toFixed(3);
        const sc = 0.82 + (1 - k) * 0.45;
        // portrait: the panel is a contained strip in the middle of the frame,
        // so the word sits in the black below it instead of over it
        const narrow = window.innerWidth / window.innerHeight < 0.9;
        el.style.left = (narrow ? 50 + ((word.x ?? 50) - 50) * 0.34 : (word.x ?? 50)) + '%';
        el.style.top = (narrow ? 72 : (word.y ?? 50)) + '%';
        el.style.transform = `translate(-50%,-50%) scale(${sc.toFixed(3)}) rotate(${((word.rot ?? -6) + (1 - k) * 4).toFixed(2)}deg)`;
      } else {
        el.style.opacity = '0';
      }
    });
    if (posterEl) posterEl.classList.toggle('gone', t > 0.6);
    if (finalEl) finalEl.classList.toggle('on', !!finalOn);
    if (hintEl && t > TIMELINE.walkStart + 1.2) hintEl.classList.add('on');
    if (brandEl) brandEl.classList.toggle('gone', t > TIMELINE.walkStart + 1.5);
  };
  intro.onEnd = endIntro;
}

async function boot() {
  introEl.classList.add('letterbox');

  if (SKIP) {
    showPage(true);
    return;
  }

  intro = new Intro(canvas);
  window.__intro = intro;
  try {
    await intro.load();
  } catch (err) {
    console.error(err);
    showPage(true);
    return;
  }
  wireFrame();

  window.addEventListener('resize', () => {
    intro.resize();
    intro.update();
  });

  window.addEventListener('pointermove', (e) => {
    intro.onPointer((e.clientX / window.innerWidth) * 2 - 1, (e.clientY / window.innerHeight) * 2 - 1);
  }, { passive: true });

  if (qs.has('t')) {
    intro.setTime(parseFloat(qs.get('t')) || 0);
    window.__intro = intro;
    return;
  }

  intro.setTime(0);
  intro.play();
  window.__intro = intro;
}

skipBtn.addEventListener('click', endIntro);
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && document.body.classList.contains('is-intro')) endIntro();
});

function replayIntro() {
  if (!intro) { location.href = location.pathname; return; }
  ending = false;
  introEl.hidden = false;
  introEl.style.transition = 'none';
  introEl.style.opacity = '1';
  document.body.classList.add('is-intro');
  document.body.classList.remove('ready');
  window.scrollTo({ top: 0, behavior: 'auto' });
  intro.setTime(0);
  intro.play();
}
if (replayBtn) replayBtn.addEventListener('click', replayIntro);

boot();

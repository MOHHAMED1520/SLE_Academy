/* ══════════════════════════════════════════════════════════════
   SLE Academy — Level Placement Mock Exam
   app.js · routing, exam engine, results, palette, theme
   ══════════════════════════════════════════════════════════════ */
"use strict";

/* ── Config ─────────────────────────────────────────────── */
const CFG = {
  EXAM_SIZE: 60,
  MINUTES: 60,
  TG: "iTx7llxb_15",
  PRICE: 75,
  LS_USER: "sle_user",
  LS_SEEN: "sle_seen_ids",
  LS_THEME: "sle_theme",
  LS_LANG: "sle_chat_lang"
};

const SECTIONS = {
  tenses:       { ar: "الأزمنة والأفعال",       en: "Tenses & Verbs",            icon: "⏱️" },
  conditional:  { ar: "الجمل الشرطية",           en: "Conditionals",              icon: "🔗" },
  agreement:    { ar: "المطابقة والأسماء",       en: "Agreement & Nouns",         icon: "🔢" },
  mixed_grammar:{ ar: "قواعد متفرقة",            en: "Mixed Grammar",             icon: "📚" },
  prepositions: { ar: "حروف الجر والروابط",      en: "Prepositions & Connectors", icon: "🧩" },
  error:        { ar: "اكتشف الخطأ",             en: "Find the Error",            icon: "🔍" },
  vocab:        { ar: "المفردات وأفضل كلمة",     en: "Vocabulary",               icon: "💬" },
  opposites:    { ar: "الأضداد",                 en: "Opposites",                icon: "↔️" },
  synonyms:     { ar: "المترادفات",              en: "Synonyms",                 icon: "🔁" },
  dialogue:     { ar: "المحادثات",               en: "Dialogue",                 icon: "🗣️" },
  reading:      { ar: "القراءة والاستيعاب",      en: "Reading",                  icon: "📖" }
};

/* ── Tiny helpers ───────────────────────────────────────── */
const $  = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const on = (el, ev, fn, opt) => el && el.addEventListener(ev, fn, opt);
const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const fmtTime = (s) => String(Math.floor(Math.max(0, s) / 60)).padStart(2, "0") + ":" + String(Math.max(0, s) % 60).padStart(2, "0");
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const BANK = (typeof QUESTION_BANK !== "undefined" && Array.isArray(QUESTION_BANK)) ? QUESTION_BANK : [];

/* ── Toast ──────────────────────────────────────────────── */
function toast(msg, icon = "✅", ms = 2600) {
  const host = $("#toasts");
  if (!host) return;
  const el = document.createElement("div");
  el.className = "toast";
  el.innerHTML = `<span class="ti">${esc(icon)}</span><span>${esc(msg)}</span>`;
  host.appendChild(el);
  setTimeout(() => { el.classList.add("out"); setTimeout(() => el.remove(), 260); }, ms);
}

/* ── Theme ──────────────────────────────────────────────── */
const themeApi = {
  get() { return document.documentElement.getAttribute("data-theme") || "light"; },
  set(t) {
    document.documentElement.setAttribute("data-theme", t);
    document.querySelector('meta[name="theme-color"]').setAttribute("content", t === "dark" ? "#050E1A" : "#061A2E");
    const ic = $("#theme-icon"); if (ic) ic.textContent = t === "dark" ? "☀️" : "🌙";
    try { localStorage.setItem(CFG.LS_THEME, t); } catch (e) {}
  },
  toggle() {
    const next = themeApi.get() === "dark" ? "light" : "dark";
    themeApi.set(next);
    toast(next === "dark" ? "تم تفعيل الوضع الليلي" : "تم تفعيل الوضع النهاري", next === "dark" ? "🌙" : "☀️", 1600);
  }
};
(function initTheme() {
  let saved = null;
  try { saved = localStorage.getItem(CFG.LS_THEME); } catch (e) {}
  if (!saved) saved = window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  themeApi.set(saved);
})();

/* ── View router ────────────────────────────────────────── */
const VIEWS = ["home", "register", "exam", "result"];
let currentView = "home";

function setView(name, opts = {}) {
  if (!VIEWS.includes(name)) return;
  currentView = name;
  document.body.setAttribute("data-view", name);
  VIEWS.forEach(v => {
    const el = $("#view-" + v);
    if (el) el.classList.toggle("active", v === name);
  });
  const nav = $("#site-nav"), foot = $("#site-footer");
  const hide = name === "exam";
  if (nav) nav.style.display = hide ? "none" : "";
  if (foot) foot.style.display = hide ? "none" : "";
  if (!opts.keepScroll) window.scrollTo({ top: 0, behavior: "instant" in window ? "instant" : "auto" });
  if (typeof window.SLE_ON_VIEW === "function") window.SLE_ON_VIEW(name);
}

/* ── Scroll to home section ─────────────────────────────── */
function gotoSection(id, behavior = "smooth") {
  if (currentView !== "home") setView("home");
  const el = document.getElementById(id);
  if (!el) return;
  const y = el.getBoundingClientRect().top + window.scrollY - 84;
  window.scrollTo({ top: y, behavior: reduceMotion ? "auto" : behavior });
}

/* ── Scroll reveal ──────────────────────────────────────── */
const revealIO = "IntersectionObserver" in window ? new IntersectionObserver((entries) => {
  entries.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add("in"); revealIO.unobserve(e.target); }
  });
}, { threshold: 0.12, rootMargin: "0px 0px -8% 0px" }) : null;

function observeReveals(root = document) {
  const nodes = $$("[data-reveal]:not(.in)", root);
  if (!revealIO) { nodes.forEach(n => n.classList.add("in")); return; }
  nodes.forEach((n, i) => {
    n.style.transitionDelay = Math.min(i * 55, 260) + "ms";
    revealIO.observe(n);
  });
}

/* ── Navbar behaviour ───────────────────────────────────── */
on(window, "scroll", () => {
  const nav = $("#site-nav");
  if (nav) nav.classList.toggle("scrolled", window.scrollY > 12);
  const links = $$("#nav-links a");
  if (currentView !== "home" || !links.length) return;
  const spots = ["features", "skills", "how", "faq"];
  let activeIdx = -1;
  spots.forEach((id, i) => {
    const el = document.getElementById(id);
    if (el && el.getBoundingClientRect().top <= 160) activeIdx = i;
  });
  links.forEach((a, i) => a.classList.toggle("active", i === activeIdx));
}, { passive: true });

/* ── Mobile drawer ──────────────────────────────────────── */
on($("#btn-burger"), "click", () => {
  const d = $("#nav-drawer"), b = $("#btn-burger");
  const open = !d.classList.contains("open");
  d.classList.toggle("open", open);
  b.setAttribute("aria-expanded", String(open));
  b.querySelector("span").textContent = open ? "✕" : "☰";
});
function closeDrawer() {
  const d = $("#nav-drawer"), b = $("#btn-burger");
  if (!d) return;
  d.classList.remove("open");
  if (b) { b.setAttribute("aria-expanded", "false"); b.querySelector("span").textContent = "☰"; }
}

/* ── Generic click delegation (nav / scroll / start) ────── */
document.addEventListener("click", (e) => {
  const navEl = e.target.closest("[data-nav]");
  if (navEl) { e.preventDefault(); closeDrawer(); setView(navEl.getAttribute("data-nav")); return; }

  const scrollEl = e.target.closest("[data-scroll]");
  if (scrollEl) { e.preventDefault(); closeDrawer(); gotoSection(scrollEl.getAttribute("data-scroll")); return; }

  const startEl = e.target.closest("[data-start]");
  if (startEl) { e.preventDefault(); closeDrawer(); goRegister(); return; }

  const openEl = e.target.closest("[data-assist-open]");
  if (openEl) { e.preventDefault(); if (window.SLEAssist) window.SLEAssist.open(); return; }

  if ($("#nav-drawer")?.classList.contains("open") && !e.target.closest("#nav-drawer") && !e.target.closest("#btn-burger")) closeDrawer();
});

/* ── Theme button ───────────────────────────────────────── */
on($("#btn-theme"), "click", () => themeApi.toggle());
on($("#btn-nav-start"), "click", () => goRegister());

/* ── Strip marquee ──────────────────────────────────────── */
(function buildStrip() {
  const track = $("#strip-track");
  if (!track) return;
  const bits = [
    ["⏱️", "60 دقيقة"], ["📝", "60 سؤالًا"], ["🎲", "أسئلة عشوائية"],
    ["📚", "11 قسمًا"], ["🇬🇧", "Grammar · Vocabulary · Reading"],
    ["⚡", "نتيجة فورية"], ["💡", "شرح عربي لكل سؤال"], ["🤖", "مساعد ذكي"],
    ["🔒", "خصوصية كاملة"], ["📱", "متوافق مع الجوال"], ["🎯", "محاكاة الاختبار الرسمي"]
  ];
  const html = bits.map(([i, t]) => `<span class="strip-item"><i>${i}</i>${esc(t)}</span>`).join("");
  track.innerHTML = html + html;
})();

/* ── Bank count ─────────────────────────────────────────── */
(function bankCount() {
  const n = BANK.length;
  if (!n) return;
  const label = n + "+";
  ["#hero-bank-count", "#stat-bank", "#stat-bank2"].forEach(sel => {
    const n = $(sel);
    if (n) { n.textContent = label; n.setAttribute("dir", "ltr"); }
  });
})();

/* ── Skills grid ────────────────────────────────────────── */
(function buildSkills() {
  const host = $("#skills-grid");
  if (!host) return;
  const counts = {};
  BANK.forEach(q => { counts[q.section] = (counts[q.section] || 0) + 1; });
  const order = ["tenses", "conditional", "agreement", "mixed_grammar", "prepositions",
                 "error", "vocab", "synonyms", "opposites", "dialogue", "reading"];
  host.innerHTML = order.filter(k => SECTIONS[k]).map(k => {
    const s = SECTIONS[k], c = counts[k] || 0;
    return `<div class="skill" data-reveal>
      <span class="sico">${s.icon}</span>
      <span class="stxt">
        <span class="sname">${esc(s.ar)}</span>
        <span class="sen">${esc(s.en)}</span>
      </span>
      <span class="scount">${c}</span>
    </div>`;
  }).join("");
})();

/* ── FAQ ────────────────────────────────────────────────── */
const FAQS = [
  {
    q: "هل الاختبار مجاني؟",
    a: "نعم، الاختبار مجاني بالكامل ولا يحتاج تسجيل دخول أو دفع. تدفع فقط إذا رغبت في الاشتراك بدورة التجهيز.",
    en: "Is the exam free? — Yes, completely free."
  },
  {
    q: "كم عدد الأسئلة وكم المدة؟",
    a: "60 سؤالًا تُختار عشوائيًا من بنك يضم أكثر من " + "570" + " سؤالًا، والمدة 60 دقيقة، وعند انتهاء الوقت يُسلَّم الاختبار تلقائيًا.",
    en: "60 questions in 60 minutes, auto-submitted when time runs out."
  },
  {
    q: "هل يمكنني الرجوع للسؤال السابق؟",
    a: "لا. يظهر سؤال واحد في كل شاشة، ولا يمكن الرجوع للخلف ولا الانتقال للسؤال التالي قبل اختيار إجابة — تمامًا كالاختبار الرسمي.",
    en: "No going back — one question per screen, same as the real exam."
  },
  {
    q: "هل تعرض الإجابات الصحيحة أثناء الاختبار؟",
    a: "لا. تُعرض الإجابات الصحيحة والمراجعة الكاملة فقط بعد إنهاء الاختبار أو انتهاء الوقت.",
    en: "Answers are revealed only after submission."
  },
  {
    q: "كيف تُحسب النتيجة والمستوى؟",
    a: "تُحسب النسبة المئوية من عدد الإجابات الصحيحة، ويُصنَّف مستواك: أقل من 50% مبتدئ، 50–69% متوسط، 70–84% جيد، و85% فأعلى ممتاز.",
    en: "Percentage of correct answers → level band (Beginner / Intermediate / Good / Excellent)."
  },
  {
    q: "هل الأسئلة تتكرر بين المحاولات؟",
    a: "الموقع يتتبع الأسئلة التي ظهرت لك سابقًا في نفس المتصفح ويحاول استبعادها، لتحصل على أكبر تنوع ممكن بين المحاولات.",
    en: "Previously seen questions are avoided when possible."
  },
  {
    q: "أين تُحفظ بياناتي؟",
    a: "بياناتك ونتائجك تُحفظ في متصفحك فقط (localStorage) ولا تُرسل لأي خادم. عند الضغط على زر التليجرام تُرسل النتيجة برسالة جاهزة إلى حساب الدورة.",
    en: "Stored locally in your browser only."
  },
  {
    q: "هل يمكنني الاختبار من الجوال؟",
    a: "نعم، الموقع متجاوب بالكامل ويعمل على الجوال والتابلت والحاسب، ويدعم اختصارات لوحة المفاتيح على الحاسب.",
    en: "Fully responsive — works on mobile, tablet and desktop."
  },
  {
    q: "ما هي دورة التجهيز وكم سعرها؟",
    a: "دورة مكثفة تجمع أحدث التجميعات وأكثر الأسئلة تكرارًا في الاختبار الرسمي مع الحلول والشروحات. السعر بعد الخصم 75 ريالًا لجميع المراحل، والاشتراك عبر تليجرام.",
    en: "Intensive prep course — 75 SAR after discount, subscribe via Telegram."
  },
  {
    q: "هل هذا الاختبار رسمي؟",
    a: "هذا نموذج محاكي تدريبي غير رسمي أُعدّ لأغراض التدريب فقط، وليس بديلًا عن الاختبار الرسمي داخل مقر الأكاديمية.",
    en: "This is an unofficial practice mock, not the official exam."
  }
];

(function buildFaq() {
  const host = $("#faq-list");
  if (!host) return;
  host.innerHTML = FAQS.map((f, i) => `
    <div class="faq-item" data-i="${i}">
      <button class="faq-q" type="button" aria-expanded="false" aria-controls="faq-a-${i}">
        <span>${esc(f.q)}</span><span class="plus" aria-hidden="true">+</span>
      </button>
      <div class="faq-a" id="faq-a-${i}">
        <div class="faq-a-inner">${esc(f.a)}<span class="en" dir="ltr">${esc(f.en)}</span></div>
      </div>
    </div>`).join("");

  host.addEventListener("click", (e) => {
    const btn = e.target.closest(".faq-q");
    if (!btn) return;
    const item = btn.closest(".faq-item");
    const panel = item.querySelector(".faq-a");
    const open = !item.classList.contains("open");
    $$(".faq-item", host).forEach(o => {
      o.classList.remove("open");
      o.querySelector(".faq-a").style.maxHeight = "";
      o.querySelector(".faq-q").setAttribute("aria-expanded", "false");
    });
    if (open) {
      item.classList.add("open");
      panel.style.maxHeight = panel.scrollHeight + "px";
      btn.setAttribute("aria-expanded", "true");
    }
  });
})();

/* ── Bento pointer glow ─────────────────────────────────── */
$$(".bcard").forEach(card => {
  on(card, "pointermove", (e) => {
    const r = card.getBoundingClientRect();
    card.style.setProperty("--mx", (e.clientX - r.left) + "px");
    card.style.setProperty("--my", (e.clientY - r.top) + "px");
  });
});

/* ══════════════════════════════════════════════════════════
   EXAM ENGINE
   ══════════════════════════════════════════════════════════ */
const exam = {
  qs: [], idx: 0, answers: [], startedAt: 0, timer: null, remaining: CFG.MINUTES * 60, user: {}, submitted: false
};
let lastResult = null;

function getSeen() { try { return JSON.parse(localStorage.getItem(CFG.LS_SEEN)) || []; } catch (e) { return []; } }
function markSeen(ids) {
  try {
    const s = new Set(getSeen());
    ids.forEach(i => s.add(i));
    localStorage.setItem(CFG.LS_SEEN, JSON.stringify(Array.from(s).slice(-2400)));
  } catch (e) {}
}
function getUser() { try { return JSON.parse(localStorage.getItem(CFG.LS_USER)) || {}; } catch (e) { return {}; } }

function buildExamSet() {
  const seen = new Set(getSeen());
  const fresh = BANK.filter(q => !seen.has(q.id));
  const pool = fresh.length >= CFG.EXAM_SIZE ? fresh : BANK.slice();
  return shuffle(pool).slice(0, Math.min(CFG.EXAM_SIZE, pool.length));
}

/* ── Register view ──────────────────────────────────────── */
function goRegister() {
  const u = getUser();
  if (u.name && $("#f-name")) {
    $("#f-name").value = u.name || "";
    $("#f-phone").value = u.phone || "";
    $("#f-email").value = u.email || "";
  }
  setView("register", { keepScroll: true });
  setTimeout(() => { const n = $("#f-name"); if (n && !n.value) n.focus({ preventScroll: true }); }, 260);
}

const validators = {
  name: v => (v.trim().length >= 3) || "الاسم الكامل مطلوب (3 أحرف على الأقل).",
  phone: v => /^(?:\+?966|00966|0)?5\d{8}$/.test(v.replace(/[\s\-()]/g, "")) || "أدخل رقم جوال سعودي صحيح (مثال: 05xxxxxxxx).",
  email: v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) || "أدخل بريدًا إلكترونيًا صحيحًا."
};

on($("#reg-form"), "submit", (e) => {
  e.preventDefault();
  const data = {
    name: $("#f-name").value.trim(),
    phone: $("#f-phone").value.trim(),
    email: $("#f-email").value.trim()
  };
  let ok = true, firstBad = null;
  Object.keys(validators).forEach(k => {
    const res = validators[k](data[k]);
    const fld = $("#fld-" + k), err = $(`[data-err="${k}"]`);
    if (res !== true) { ok = false; fld && fld.classList.add("invalid"); if (err) err.textContent = res; if (!firstBad) firstBad = $("#f-" + k); }
    else { fld && fld.classList.remove("invalid"); if (err) err.textContent = ""; }
  });
  if (!ok) { toast("راجع الحقول المطلوبة من فضلك", "⚠️"); firstBad && firstBad.focus(); return; }
  data.registeredAt = new Date().toISOString();
  try { localStorage.setItem(CFG.LS_USER, JSON.stringify(data)); } catch (e) {}
  startExam(data);
});

$$("#reg-form input").forEach(inp => on(inp, "input", () => {
  const fld = inp.closest(".field"); if (fld) fld.classList.remove("invalid");
  const err = fld && fld.querySelector(".err"); if (err) err.textContent = "";
}));

/* ── Start / render ─────────────────────────────────────── */
function startExam(user) {
  exam.user = user || getUser();
  exam.qs = buildExamSet();
  if (!exam.qs.length) { toast("تعذر تحميل بنك الأسئلة", "⚠️"); return; }
  exam.idx = 0;
  exam.answers = new Array(exam.qs.length).fill(null);
  exam.startedAt = Date.now();
  exam.remaining = CFG.MINUTES * 60;
  exam.submitted = false;

  $("#q-all").textContent = exam.qs.length;
  buildDots();
  setView("exam");
  renderQuestion(true);
  clearInterval(exam.timer);
  exam.timer = setInterval(tick, 1000);
  paintTimer();
}

function buildDots() {
  const host = $("#q-dots");
  if (!host) return;
  host.innerHTML = exam.qs.map(() => '<span class="dot"></span>').join("");
}

function paintDots() {
  const dots = $$("#q-dots .dot");
  dots.forEach((d, i) => {
    d.classList.toggle("done", exam.answers[i] != null);
    d.classList.toggle("now", i === exam.idx);
  });
}

function tick() {
  exam.remaining--;
  paintTimer();
  if (exam.remaining <= 0) { clearInterval(exam.timer); submitExam(true); }
}

function paintTimer() {
  const t = $("#timer-text"), pill = $("#timer-pill");
  if (t) t.textContent = fmtTime(exam.remaining);
  if (pill) pill.classList.toggle("warn", exam.remaining <= 300);
}

function renderQuestion(first) {
  const q = exam.qs[exam.idx];
  if (!q) return;
  const sec = SECTIONS[q.section] || { ar: q.section, en: q.section, icon: "📝" };

  $("#q-now").textContent = exam.idx + 1;
  $("#q-section").textContent = sec.icon + " " + sec.ar;
  $("#q-section-en").textContent = sec.en;
  const freq = $("#q-freq");
  if (freq) freq.hidden = !q.freq;

  const body = $("#q-text");
  body.textContent = q.q;

  const box = $("#q-options");
  box.innerHTML = "";
  const letters = Object.keys(q.options || {}).sort();
  letters.forEach((L, i) => {
    const txt = q.options[L];
    if (txt === undefined || txt === null || txt === "") return;
    const b = document.createElement("button");
    b.type = "button";
    b.className = "opt";
    b.setAttribute("role", "radio");
    b.setAttribute("aria-checked", String(exam.answers[exam.idx] === L));
    b.dataset.letter = L;
    b.innerHTML = `<span class="k">${L}</span><span class="txt"></span><span class="mark">✓</span>`;
    b.querySelector(".txt").textContent = txt;
    b.style.animation = reduceMotion ? "" : `msgIn .3s var(--ease-out) ${i * 45}ms both`;
    on(b, "click", () => selectOption(L));
    box.appendChild(b);
  });

  const answered = exam.answers[exam.idx] != null;
  const next = $("#btn-next");
  next.disabled = !answered;
  next.textContent = exam.idx === exam.qs.length - 1 ? "إنهاء الاختبار وإظهار النتيجة 🏁" : "السؤال التالي ⬅";

  $("#q-bar").style.width = (exam.idx / exam.qs.length * 100) + "%";
  $("#q-answered").textContent = exam.answers.filter(a => a != null).length + " مُجاب";
  paintDots();

  if (!first) {
    const card = $("#q-card");
    card.style.animation = "none";
    void card.offsetWidth;
    card.style.animation = reduceMotion ? "" : "qIn .4s var(--ease-out) both";
  }
}

function selectOption(L) {
  exam.answers[exam.idx] = L;
  $$("#q-options .opt").forEach(o => o.setAttribute("aria-checked", String(o.dataset.letter === L)));
  const next = $("#btn-next");
  next.disabled = false;
  next.textContent = exam.idx === exam.qs.length - 1 ? "إنهاء الاختبار وإظهار النتيجة 🏁" : "السؤال التالي ⬅";
  $("#q-answered").textContent = exam.answers.filter(a => a != null).length + " مُجاب";
  paintDots();
}

on($("#btn-next"), "click", () => advance());
function advance() {
  if (exam.answers[exam.idx] == null) { toast("اختر إجابة أولًا للانتقال", "👆", 1800); return; }
  if (exam.idx < exam.qs.length - 1) { exam.idx++; renderQuestion(false); window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" }); }
  else submitExam(false);
}

/* Keyboard shortcuts during exam */
document.addEventListener("keydown", (e) => {
  if (currentView !== "exam") return;
  if (e.target.matches("input, textarea")) return;
  if (e.key >= "1" && e.key <= "4") {
    const opts = $$("#q-options .opt");
    const target = opts[Number(e.key) - 1];
    if (target) { e.preventDefault(); selectOption(target.dataset.letter); }
  } else if (e.key === "a" || e.key === "A") { const o = $$("#q-options .opt")[0]; if (o) selectOption(o.dataset.letter); }
  else if (e.key === "b" || e.key === "B") { const o = $$("#q-options .opt")[1]; if (o) selectOption(o.dataset.letter); }
  else if (e.key === "c" || e.key === "C") { const o = $$("#q-options .opt")[2]; if (o) selectOption(o.dataset.letter); }
  else if (e.key === "d" || e.key === "D") { const o = $$("#q-options .opt")[3]; if (o) selectOption(o.dataset.letter); }
  else if (e.key === "Enter") { e.preventDefault(); advance(); }
});

/* ── Submit & result ────────────────────────────────────── */
function bandFor(pct) {
  if (pct < 50) return { cls: "v-low", ar: "مبتدئ — تحتاج تدريبًا مكثفًا", en: "Beginner" };
  if (pct < 70) return { cls: "v-mid", ar: "متوسط — على بعد خطوة من القبول", en: "Intermediate" };
  if (pct < 85) return { cls: "v-good", ar: "جيد — ثبّت مستواك قبل الاختبار", en: "Good" };
  return { cls: "v-high", ar: "ممتاز — أنت جاهز بثقة!", en: "Excellent" };
}

function submitExam(auto) {
  if (exam.submitted) return;
  exam.submitted = true;
  clearInterval(exam.timer);

  const elapsed = Math.min(CFG.MINUTES * 60, Math.round((Date.now() - exam.startedAt) / 1000));
  let correct = 0;
  exam.qs.forEach((q, i) => { if (exam.answers[i] === q.answer) correct++; });
  const total = exam.qs.length;
  const pct = Math.round((correct / total) * 100);
  const band = bandFor(pct);

  markSeen(exam.qs.map(q => q.id));
  const user = exam.user || getUser();
  lastResult = { pct, correct, wrong: total - correct, elapsed, auto, user, band, total };

  /* ring */
  const C = 339.29;
  const ring = $("#ring");
  if (ring) {
    ring.style.strokeDashoffset = C;
    requestAnimationFrame(() => { setTimeout(() => { ring.style.strokeDashoffset = String(C * (1 - pct / 100)); }, 120); });
  }
  $("#res-pct").textContent = pct + "%";

  const v = $("#res-verdict");
  v.className = "verdict " + band.cls;
  v.textContent = "المستوى: " + band.ar;

  const name = (user.name || "متقدمنا").split(" ")[0];
  $("#res-greeting").textContent = auto
    ? `انتهى الوقت يا ${name} — تم تسليم اختبارك تلقائيًا`
    : `أحسنت يا ${name}! أكملت الاختبار بالكامل`;
  $("#res-sub").textContent = auto
    ? "لم تُجب على جميع الأسئلة، لكن النتيجة محسوبة على كل الأسئلة — راجع المراجعة أدناه."
    : "نتيجتك محسوبة على جميع الأسئلة الستين. راجع كل سؤال بالأسفل لتعرف أخطاءك بالشرح.";

  $("#res-correct").textContent = correct;
  $("#res-wrong").textContent = total - correct;
  $("#res-time").textContent = fmtTime(elapsed);

  /* telegram */
  const msg = [
    "🎯 نتيجة اختبار تحديد المستوى — الأكاديمية السعودية اللوجستية",
    "👤 الاسم: " + (user.name || "—"),
    "📱 الجوال: " + (user.phone || "—"),
    "✉️ الإيميل: " + (user.email || "—"),
    "━━━━━━━━━━━━━",
    "✅ صحيحة: " + correct + "/" + total,
    "❌ خاطئة: " + (total - correct) + "/" + total,
    "📊 النسبة: " + pct + "%",
    "🏅 " + band.ar + " (" + band.en + ")",
    "⏱️ الوقت المستغرق: " + fmtTime(elapsed) + (auto ? " (تسليم تلقائي — انتهاء الوقت)" : ""),
    "━━━━━━━━━━━━━",
    "💎 أرغب في الاشتراك بدورة تجهيز اختبار الأكاديمية اللوجستية لتحسين مستواي (" + CFG.PRICE + " ريال بعد الخصم)."
  ].join("\n");
  $("#btn-telegram").href = "https://t.me/" + CFG.TG + "?text=" + encodeURIComponent(msg);

  reviewFilter = "all";
  $$("#review-seg button").forEach((b, i) => b.classList.toggle("on", i === 0));
  buildReview();
  setView("result");
  toast(auto ? "تم تسليم الاختبار تلقائيًا" : "تم حساب نتيجتك بنجاح", auto ? "⏱️" : "🎉", 2800);
}

/* ── Review ─────────────────────────────────────────────── */
let reviewFilter = "all";

function buildReview() {
  const host = $("#review-list");
  if (!host) return;
  const rows = [];
  exam.qs.forEach((q, i) => {
    const ans = exam.answers[i];
    const ok = ans === q.answer;
    if (reviewFilter === "correct" && !ok) return;
    if (reviewFilter === "wrong" && ok) return;
    const sec = SECTIONS[q.section] || { ar: q.section, en: q.section };
    const userTxt = ans ? (q.options[ans] || "—") : "لم تُجب";
    const expl = q.explanation ? `<div class="rv-expl"><span class="ar" dir="rtl">${esc(q.explanation)}</span></div>` : "";
    rows.push(`
      <div class="rv ${ok ? "ok" : "bad"}">
        <div class="rv-top">
          <span class="rv-idx">Q${i + 1}</span>
          <span class="rv-state">${ok ? "✅ صحيحة" : "❌ خاطئة"}</span>
          <span class="rv-idx" style="margin-inline-start:auto">${esc(sec.en)}</span>
        </div>
        <p class="rv-q" dir="ltr">${esc(q.q)}</p>
        <div class="rv-line"><span class="lb">إجابتك:</span><span class="val ${ok ? "good" : "bad"}" dir="ltr">${esc(userTxt)}</span></div>
        ${ok ? "" : `<div class="rv-line"><span class="lb">الصحيحة:</span><span class="val good" dir="ltr">${esc(q.options[q.answer] || "—")}</span></div>`}
        ${expl}
      </div>`);
  });
  host.innerHTML = rows.length ? rows.join("") : '<p class="empty-note">لا توجد أسئلة في هذا التصنيف.</p>';
}

on($("#review-seg"), "click", (e) => {
  const b = e.target.closest("button[data-f]");
  if (!b) return;
  $$("#review-seg button").forEach(x => x.classList.remove("on"));
  b.classList.add("on");
  reviewFilter = b.dataset.f;
  buildReview();
});

on($("#btn-retry"), "click", () => { setView("home"); setTimeout(() => startExam(exam.user), 60); });

/* ══════════════════════════════════════════════════════════
   COMMAND PALETTE
   ══════════════════════════════════════════════════════════ */
const PAL = {
  root: $("#palette"), input: $("#pal-input"), list: $("#pal-list"), idx: 0, items: []
};

function palCommands() {
  const cmds = [
    { icon: "🚀", label: "ابدأ الاختبار الآن", hint: "إجراء", run: () => goRegister(), keys: "start exam بدء اختبار" },
    { icon: "🏠", label: "الصفحة الرئيسية", hint: "تنقل", run: () => setView("home"), keys: "home main رئيسية" },
    { icon: "🎯", label: "المزايا", hint: "قسم", run: () => gotoSection("features"), keys: "features مزايا ميزات" },
    { icon: "📚", label: "أقسام الاختبار", hint: "قسم", run: () => gotoSection("skills"), keys: "skills sections اقسام مهارات" },
    { icon: "🪜", label: "كيف يعمل", hint: "قسم", run: () => gotoSection("how"), keys: "how steps خطوات كيف" },
    { icon: "❓", label: "الأسئلة الشائعة", hint: "قسم", run: () => gotoSection("faq"), keys: "faq أسئلة شائعة" },
    { icon: "🤖", label: "افتح المساعد الذكي", hint: "إجراء", run: () => window.SLEAssist && window.SLEAssist.open(), keys: "assistant bot مساعد شات" },
    { icon: themeApi.get() === "dark" ? "☀️" : "🌙", label: "تبديل الوضع الليلي / النهاري", hint: "إجراء", run: () => themeApi.toggle(), keys: "theme dark light وضع ليلي نهاري" },
    { icon: "📩", label: "التواصل عبر تليجرام", hint: "رابط", run: () => window.open("https://t.me/" + CFG.TG, "_blank", "noopener"), keys: "telegram تليجرام تواصل دعم" }
  ];
  FAQS.forEach((f, i) => {
    cmds.push({
      icon: "💬", label: f.q, hint: "سؤال شائع", keys: f.q + " " + f.en,
      run: () => { gotoSection("faq"); setTimeout(() => { const it = $$(".faq-item")[i]; if (it) { it.querySelector(".faq-q").click(); it.scrollIntoView({ block: "center", behavior: reduceMotion ? "auto" : "smooth" }); } }, 420); }
    });
  });
  return cmds;
}
const ALL_CMDS = palCommands();

function renderPal(q = "") {
  const query = q.trim().toLowerCase();
  const list = !query ? ALL_CMDS : ALL_CMDS.filter(c => (c.label + " " + c.keys).toLowerCase().includes(query));
  PAL.items = list;
  PAL.idx = 0;
  if (!list.length) { PAL.list.innerHTML = '<p class="pal-empty">لا نتائج مطابقة — جرّب كلمة أخرى.</p>'; return; }
  PAL.list.innerHTML = list.map((c, i) => `
    <button class="pal-item${i === 0 ? " on" : ""}" type="button" data-i="${i}">
      <span class="pi">${c.icon}</span><span>${esc(c.label)}</span><small>${esc(c.hint)}</small>
    </button>`).join("");
}

function palOpen() {
  PAL.root.classList.add("open");
  PAL.input.value = "";
  renderPal("");
  setTimeout(() => PAL.input.focus(), 40);
}
function palClose() { PAL.root.classList.remove("open"); }
function palRun(i) {
  const c = PAL.items[i];
  if (!c) return;
  palClose();
  setTimeout(() => c.run(), 40);
}

on($("#btn-palette"), "click", palOpen);
on(PAL.root, "click", (e) => { if (e.target === PAL.root) palClose(); });
on(PAL.input, "input", (e) => renderPal(e.target.value));
on(PAL.list, "click", (e) => {
  const b = e.target.closest(".pal-item");
  if (b) palRun(Number(b.dataset.i));
});
on(PAL.input, "keydown", (e) => {
  if (e.key === "Escape") { palClose(); return; }
  if (e.key === "ArrowDown" || e.key === "ArrowUp") {
    e.preventDefault();
    if (!PAL.items.length) return;
    PAL.idx = (PAL.idx + (e.key === "ArrowDown" ? 1 : -1) + PAL.items.length) % PAL.items.length;
    $$(".pal-item", PAL.list).forEach((n, i) => n.classList.toggle("on", i === PAL.idx));
    const active = $$(".pal-item", PAL.list)[PAL.idx];
    if (active) active.scrollIntoView({ block: "nearest" });
  }
  if (e.key === "Enter") { e.preventDefault(); palRun(PAL.idx); }
});

/* Global shortcuts */
document.addEventListener("keydown", (e) => {
  const tag = (e.target.tagName || "").toLowerCase();
  const typing = tag === "input" || tag === "textarea" || e.target.isContentEditable;

  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); PAL.root.classList.contains("open") ? palClose() : palOpen(); return; }
  if (e.key === "Escape") {
    if (PAL.root.classList.contains("open")) { palClose(); return; }
    if ($("#assist")?.classList.contains("open")) { window.SLEAssist && window.SLEAssist.close(); return; }
    closeDrawer();
  }
  if (typing) return;
  if (e.key === "/" && currentView !== "exam") { e.preventDefault(); palOpen(); }
});

/* ── Footer year ────────────────────────────────────────── */
(function () { const y = $("#year"); if (y) y.textContent = new Date().getFullYear(); })();

/* ── Public API for assistant & other modules ───────────── */
window.SLE = {
  CFG, SECTIONS, FAQS, BANK,
  get view() { return currentView; },
  setView, gotoSection, goRegister,
  startExam, getUser, getSeen, toast, themeApi, esc,
  get exam() { return exam; },
  get lastResult() { return lastResult; },
  openPalette: palOpen
};

/* ── Boot ───────────────────────────────────────────────── */
observeReveals();
window.addEventListener("load", () => observeReveals());

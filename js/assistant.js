/* ══════════════════════════════════════════════════════════════
   مساعد حلم الذكي — Floating Smart Assistant
   · Bilingual (AR / EN) intent engine
   · Site navigation + exam Q&A + study help
   · Renders LTR for English, RTL for Arabic
   ══════════════════════════════════════════════════════════════ */
(function () {
  "use strict";

  const S = window.SLE || {};
  const CFG = S.CFG || { TG: "iTx7llxb_15", PRICE: 75, EXAM_SIZE: 60, MINUTES: 60 };
  const esc = S.esc || ((s) => String(s == null ? "" : s));
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const el = {
    fab: document.getElementById("fab"),
    badge: document.getElementById("fab-badge"),
    icon: document.getElementById("fab-icon"),
    panel: document.getElementById("assist"),
    body: document.getElementById("as-body"),
    navlist: document.getElementById("as-navlist"),
    chips: document.getElementById("as-chips"),
    input: document.getElementById("as-input"),
    send: document.getElementById("as-send"),
    close: document.getElementById("assist-close"),
    status: document.getElementById("as-status")
  };
  if (!el.fab || !el.panel) return;

  /* ── Language detection ─────────────────────────────────── */
  const AR_RE = /[\u0600-\u06FF]/;
  const isEnglish = (t) => {
    const arabic = (t.match(/[\u0600-\u06FF]/g) || []).length;
    const latin = (t.match(/[A-Za-z]/g) || []).length;
    return latin > 0 && latin > arabic * 1.5;
  };
  const norm = (t) => String(t || "")
    .toLowerCase()
    .replace(/[\u064B-\u0652\u0670\u0640]/g, "")   // harakat + tatweel
    .replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").replace(/ؤ/g, "و").replace(/ئ/g, "ي")
    .replace(/[^\w\u0600-\u06FF\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  /* ── Navigation targets ─────────────────────────────────── */
  const NAV = [
    { id: "features", icon: "🎯", ar: "المزايا", sub: "لماذا هذا الاختبار؟", keys: "مزايا ميزات خصائص features advantage why" },
    { id: "skills", icon: "📚", ar: "أقسام الاختبار", sub: "11 قسمًا ومهارة", keys: "اقسام مهارات اقسام الاختبار sections skills grammar" },
    { id: "how", icon: "🪜", ar: "كيف يعمل", sub: "خطوات الاختبار", keys: "كيف يعمل خطوات طريقة steps how" },
    { id: "faq", icon: "❓", ar: "الأسئلة الشائعة", sub: "إجابات سريعة", keys: "اسئله شائعه اسئلة faq questions" }
  ];

  /* ── Knowledge base ─────────────────────────────────────── */
  const KB = [
    /* navigation intents */
    {
      id: "nav-features", icon: "🎯",
      keys: "مزايا ميزات خصائص features advantage benefits",
      ar: "قسم <b>المزايا</b> يوضّح كل ما يميّز الاختبار: المحاكاة الكاملة، النتيجة الفورية، الشرح العربي، والخصوصية.",
      en: "The Features section shows what makes this mock exam different.",
      actions: [{ label: "🎯 اذهب للمزايا", run: () => S.gotoSection && S.gotoSection("features") }]
    },
    {
      id: "nav-skills", icon: "📚",
      keys: "اقسام مهارات sections grammar tenses vocabulary reading اقسام الاختبار",
      ar: "الاختبار يغطي <b>11 قسمًا</b>: الأزمنة، الشرطية، المطابقة، القواعد المتفرقة، حروف الجر، اكتشف الخطأ، المفردات، المترادفات، الأضداد، المحادثات، والقراءة.",
      en: "11 skill sections: tenses, conditionals, agreement, mixed grammar, prepositions, error, vocabulary, synonyms, opposites, dialogue, reading.",
      actions: [{ label: "📚 أقسام الاختبار", run: () => S.gotoSection && S.gotoSection("skills") }]
    },
    {
      id: "nav-how", icon: "🪜",
      keys: "كيف يعمل خطوات طريقة steps how process",
      ar: "أربع خطوات: <b>تسجيل البيانات</b> ← <b>بدء الأسئلة</b> ← <b>الإجابة والمتابعة</b> ← <b>النتيجة والمراجعة</b>.",
      en: "Four steps: register → start → answer → see result.",
      actions: [{ label: "🪜 كيف يعمل", run: () => S.gotoSection && S.gotoSection("how") }]
    },
    {
      id: "nav-faq", icon: "❓",
      keys: "اسئله شائعه اسئلة faq common questions",
      ar: "قسم الأسئلة الشائعة فيه إجابات عن الرسوم، المدة، عدد الأسئلة، حفظ البيانات، والسعر.",
      en: "The FAQ answers pricing, duration, question count and privacy questions.",
      actions: [{ label: "❓ الأسئلة الشائعة", run: () => S.gotoSection && S.gotoSection("faq") }]
    },

    /* start exam */
    {
      id: "start", icon: "🚀",
      keys: "ابدأ بدء ابدأ start begin اختبار test exam امتحان",
      ar: "ممتاز! اضغط الزر وسننتقل بك إلى <b>صفحة التسجيل</b> — الاسم ورقم الجوال والإيميل، وبعدها يبدأ الاختبار مباشرة.",
      en: "Great — hit the button and we'll take you to registration, then the exam starts.",
      actions: [{ label: "🚀 ابدأ الاختبار", run: () => S.goRegister && S.goRegister() }],
      priority: 6
    },
    {
      id: "official", icon: "🏫",
      keys: "رسمي official اختبار الاكاديمية real official exam معتمد",
      ar: "هذا نموذج <b>محاكي تدريبي غير رسمي</b> أُعدّ للتدريب فقط، وليس الاختبار الرسمي داخل مقر الأكاديمية — لكنه يطابقه في عدد الأسئلة والمدة والأقسام.",
      en: "This is an unofficial practice mock, matching the real exam's format."
    },

    /* exam spec */
    {
      id: "count", icon: "📝",
      keys: "كم عدد الاسئله اسئلة عدد questions count how many",
      ar: "كل محاولة فيها <b>60 سؤالًا</b> تُختار عشوائيًا من بنك يضم أكثر من <b>570 سؤالًا</b>، ويحاول الموقع استبعاد الأسئلة التي رأيتها سابقًا.",
      en: "60 questions per attempt, drawn randomly from a 570+ question bank."
    },
    {
      id: "duration", icon: "⏱️",
      keys: "مدة وقت كم دقيقه دقيقه timer duration time minutes",
      ar: "مدة الاختبار <b>60 دقيقة</b>، والمؤقّت لا يتوقّف. عند وصول الوقت لصفر يُسلَّم الاختبار تلقائيًا. يتغيّر لون المؤقّت للأحمر في آخر 5 دقائق.",
      en: "60 minutes, non-stop. Auto-submits at zero; the timer turns red in the last 5 minutes."
    },
    {
      id: "back", icon: "↩️",
      keys: "رجوع السؤال السابق back return previous",
      ar: "لا يمكن الرجوع للسؤال السابق — سؤال واحد في كل شاشة، مثل الاختبار الرسمي تمامًا. لذلك اقرأ السؤال جيدًا قبل الانتقال.",
      en: "No going back — one question per screen, just like the real exam."
    },
    {
      id: "skip", icon: "⏭️",
      keys: "تخطي تجاوز بدون اجابه skip pass leave blank",
      ar: "لا يمكن الانتقال قبل اختيار إجابة، وزر «التالي» يبقى معطّلًا حتى تختار. لو انتهى الوقت بدون إجابة يُحسب السؤال خاطئًا.",
      en: "You must pick an answer before continuing; blanks count as wrong at timeout."
    },
    {
      id: "answers", icon: "🔒",
      keys: "الاجابه الصحيحه التصحيح answers correct reveal after",
      ar: "لن تظهر الإجابات الصحيحة أثناء الاختبار. بعد التسليم تُفتح <b>مراجعة كاملة</b> لكل سؤال: إجابتك، الإجابة الصحيحة، والشرح العربي إن وُجد.",
      en: "Correct answers appear only after submission, in the full review."
    },
    {
      id: "scoring", icon: "📊",
      keys: "نتيجه حساب الدرجه النسبه score result percentage level leveling",
      ar: "النتيجة = (الإجابات الصحيحة ÷ 60) × 100. والتقييم: <b>أقل من 50%</b> مبتدئ · <b>50–69%</b> متوسط · <b>70–84%</b> جيد · <b>85%+</b> ممتاز.",
      en: "Score = correct ÷ 60 × 100. Bands: <50% beginner, 50–69% intermediate, 70–84% good, 85%+ excellent."
    },
    {
      id: "retry", icon: "🔄",
      keys: "اعاده محاوله جديده retry again new attempt",
      ar: "تستطيع إعادة المحاولة بلا حدود، وكل محاولة تعطيك <b>أسئلة مختلفة</b> — زر «محاولة جديدة» في صفحة النتيجة.",
      en: "Unlimited retries — each attempt gives you different questions."
    },

    /* privacy */
    {
      id: "privacy", icon: "🔒",
      keys: "خصوصيه بياناتي حفظ privacy data save localstorage",
      ar: "بياناتك تُحفظ في <b>متصفحك فقط</b> (localStorage) ولا تُرسل لأي خادم. لا شيء يُرسل إلا لو ضغطت زر التليجرام بنفسك.",
      en: "Your data stays in your browser (localStorage). Nothing is sent unless you press the Telegram button."
    },
    {
      id: "login", icon: "🔑",
      keys: "تسجيل دخول حساب login account register signup password",
      ar: "لا يوجد تسجيل دخول ولا كلمة مرور — فقط ثلاث معلومات (الاسم، الجوال، الإيميل) قبل بدء الاختبار.",
      en: "No login or password — just name, mobile and email before starting."
    },
    {
      id: "devices", icon: "📱",
      keys: "جوال موبايل تابلت كمبيوتر phone mobile tablet device",
      ar: "الموقع يعمل على <b>الجوال والتابلت والحاسب</b>، ويدعم اختصارات: أرقام 1–4 للاختيار و Enter للانتقال.",
      en: "Works on phone, tablet and desktop. Shortcuts: 1–4 to answer, Enter to continue."
    },

    /* pricing */
    {
      id: "price", icon: "💎",
      keys: "سعر رسوم كم تكلفه course دوره دورة اشتراك price cost subscribe subscription",
      ar: "الاختبار <b>مجاني بالكامل</b>. دورة التجهيز (اختيارية) بـ <b>75 ريالًا</b> بعد الخصم لجميع المراحل، وتشمل أحدث التجميعات والحلول والشروحات.",
      en: "The exam is free. The optional prep course is 75 SAR after discount.",
      actions: [{ label: "📩 الاشتراك عبر تليجرام", run: () => window.open("https://t.me/" + CFG.TG, "_blank", "noopener") }]
    },
    {
      id: "course", icon: "🎓",
      keys: "دوره دورة تجهيز محتوي content course material",
      ar: "الدورة تجمع: تدريب شامل على كل الأقسام · أحدث التجميعات وأكثر الأسئلة تكرارًا · شرح طريقة الإجابة الصحيحة · محتوى جاهز فورًا بعد الاشتراك.",
      en: "Full practice across all sections, latest collections, answer explanations, instant access."
    },
    {
      id: "contact", icon: "📩",
      keys: "تواصل دعم تليجرام telegram support contact whatsapp واتساب",
      ar: "التواصل والاشتراك عبر تليجرام مباشرة — سيفتح لك المحادثة برسالة جاهزة عند إكمال الاختبار.",
      en: "Reach support and subscribe on Telegram.",
      actions: [{ label: "📩 افتح تليجرام", run: () => window.open("https://t.me/" + CFG.TG, "_blank", "noopener") }]
    },

    /* study help */
    {
      id: "tenses", icon: "⏱️",
      keys: "ازمنه tenses present past perfect verb الافعال",
      ar: "قاعدة سريعة: <b>since</b> + نقطة زمنية، و<b>for</b> + مدة. <b>by the time</b> + ماضٍ ⇒ ماضي تام (had + p.p)، و+ مضارع ⇒ مستقبل تام (will have + p.p).",
      en: "since + point in time · for + duration · by the time + past ⇒ had + p.p."
    },
    {
      id: "conditionals", icon: "🔗",
      keys: "شرطيه conditional if conditionals",
      ar: "الشرطية: <b>First</b> if + مضارع ⇒ will + مصدر · <b>Second</b> if + ماضٍ بسيط ⇒ would + مصدر · <b>Third</b> if + had + p.p ⇒ would have + p.p.",
      en: "1st: if + present ⇒ will. 2nd: if + past ⇒ would. 3rd: if + had + p.p ⇒ would have + p.p."
    },
    {
      id: "prepositions", icon: "🧩",
      keys: "حروف الجر prepositions in on at",
      ar: "اختصار مفيد: <b>in</b> للشهور والسنوات والمساحات · <b>on</b> للأيام والتواريخ والأسطح · <b>at</b> للساعات والنقاط المحددة.",
      en: "in = months/years/areas · on = days/dates/surfaces · at = times/exact points."
    },
    {
      id: "tips", icon: "💡",
      keys: "نصيحه نصائح مذاكره استعداد tip tips study prepare",
      ar: "خطة سريعة: ① ابدأ بقسم الأزمنة والشرطية (أكثر تكرارًا) ② حلّ محاولة كاملة كل يوم ③ راجع فقط الأسئلة الخاطئة ④ كرّر حتى تصل 85%+.",
      en: "Start with tenses and conditionals, do a full attempt daily, review only your mistakes, repeat to 85%+."
    },
    {
      id: "explain", icon: "🧠",
      keys: "اشرح شرح explain why لماذا معني meaning",
      ar: "اكتب كلمة القاعدة أو القسم مثل «أزمنة» أو «شرطية» وسأشرح لك القاعدة باختصار. وفي صفحة النتيجة يوجد شرح عربي لكل سؤال عند توفره.",
      en: "Type a grammar topic (tenses, conditionals, prepositions) and I'll explain it. The result page explains each question."
    },

    /* assistant meta */
    {
      id: "who", icon: "🤖",
      keys: "من انت who are you مساعد assistant bot",
      ar: "أنا <b>مساعد حلم الذكي</b> 🤖 — أساعدك في التنقل داخل الموقع وأجيب استفساراتك عن الاختبار والدورة. اسألني بالعربية أو English.",
      en: "I'm the Hulm smart assistant — I help you navigate this site and answer exam questions.",
      priority: 3
    },
    {
      id: "greet", icon: "👋",
      keys: "السلام عليكم مرحبا هلا اهلا hello hi hey salam",
      ar: "أهلًا وسهلًا بك 👋 أنا مساعدك في اختبار تحديد المستوى. أقدر أساعدك في التنقل، أو أشرح لك أي قسم في الاختبار — ابدأ بسؤالك.",
      en: "Welcome! I can help you navigate or explain any exam section.",
      priority: 2
    },
    {
      id: "thanks", icon: "🤍",
      keys: "شكرا مشكور thanks thank",
      ar: "على الرحب والسعة 🤍 بالتوفيق في اختبارك!",
      en: "You're welcome — good luck!"
    }
  ];

  /* live exam context answers */
  function examContext() {
    const ex = S.exam;
    if (!ex || !ex.qs || !ex.qs.length) return null;
    const q = ex.qs[ex.idx];
    if (!q) return null;
    const sec = (S.SECTIONS && S.SECTIONS[q.section]) || { ar: q.section, en: q.section };
    return {
      ar: `أنت الآن في <b>السؤال ${ex.idx + 1} من ${ex.qs.length}</b> — قسم <b>${esc(sec.ar)}</b> (${esc(sec.en)}).<br>نصيحة: اقرأ الجملة كاملة قبل الاختيار، وانتبه للكلمات الدالة مثل <b>since / for / by the time</b>.`,
      en: `You're on question ${ex.idx + 1} of ${ex.qs.length} — ${sec.en}.`,
      actions: [
        { label: "🔍 اقرأ نص السؤال", run: () => { const t = document.getElementById("q-text"); if (t) t.scrollIntoView({ block: "center", behavior: "smooth" }); } },
        { label: "💡 نصائح للحل", run: () => { if (window.SLEAssist) window.SLEAssist.send("نصائح مذاكرة واستعداد"); } }
      ]
    };
  }

  /* ── Matching engine ────────────────────────────────────── */
  function score(text, item) {
    const t = norm(text);
    if (!t) return 0;
    const keys = norm(item.keys || "");
    const words = t.split(" ").filter(w => w.length > 1);
    let s = 0;
    // exact key phrase hit
    keys.split(" ").forEach(k => { if (k.length > 2 && t.includes(k)) s += 3; });
    // word overlap
    words.forEach(w => { if (keys.includes(w) && w.length > 2) s += 2; });
    // whole-phrase bonus
    if (item.keys && norm(item.keys).includes(t) && t.length > 3) s += 4;
    // title bonus
    if (item.id && t.includes(norm(item.id))) s += 2;
    return s + (item.priority || 0) * 0.1;
  }

  function best(text) {
    let top = null, topScore = 0;
    KB.forEach(item => {
      const sc = score(text, item);
      if (sc > topScore) { topScore = sc; top = item; }
    });
    return topScore >= 3 ? top : null;
  }

  function findNav(text) {
    const t = norm(text);
    if (!/اذهب|انتقل|روح|خذني|افتح|go|open|navigate|take me|show/.test(t)) return null;
    let found = null, bestLen = 0;
    NAV.forEach(n => {
      norm(n.keys).split(" ").forEach(k => {
        if (k.length > 2 && t.includes(k) && k.length > bestLen) { found = n; bestLen = k.length; }
      });
    });
    return found;
  }

  /* ── Rendering ──────────────────────────────────────────── */
  function scrollBottom() {
    if (el.body) el.body.scrollTop = el.body.scrollHeight;
  }

  function addMsg(role, html, actions, english) {
    const wrap = document.createElement("div");
    wrap.className = "msg " + (role === "bot" ? "bot" : "me");
    if (role === "bot") {
      const av = document.createElement("span");
      av.className = "avatar";
      av.textContent = "🤖";
      wrap.appendChild(av);
    }
    const bubble = document.createElement("div");
    bubble.className = "bubble";
    bubble.innerHTML = html;
    if (english) bubble.setAttribute("dir", "ltr");
    wrap.appendChild(bubble);
    if (actions && actions.length) {
      const host = document.createElement("div");
      host.className = "msg-actions";
      actions.forEach(a => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "msg-btn";
        b.textContent = a.label;
        b.addEventListener("click", () => { try { a.run(); } catch (e) {} });
        host.appendChild(b);
      });
      bubble.appendChild(host);
    }
    el.body.appendChild(wrap);
    scrollBottom();
    return wrap;
  }

  let typingEl = null;
  function showTyping() {
    if (typingEl) return;
    typingEl = document.createElement("div");
    typingEl.className = "msg bot";
    typingEl.innerHTML = '<span class="avatar">🤖</span><div class="bubble"><div class="typing"><i></i><i></i><i></i></div></div>';
    el.body.appendChild(typingEl);
    scrollBottom();
  }
  function hideTyping() {
    if (typingEl) { typingEl.remove(); typingEl = null; }
  }

  function reply(html, actions, english) {
    showTyping();
    const delay = reduceMotion ? 120 : Math.min(320 + html.length * 1.6, 900);
    setTimeout(() => { hideTyping(); addMsg("bot", html, actions, english); }, delay);
  }

  /* ── Response composition ───────────────────────────────── */
  function respond(text) {
    const english = isEnglish(text);
    const n = norm(text);

    /* exam-in-progress questions */
    const examIntent = /هذا السؤال|السؤال الحالي|السوال الحالي|اي سؤال|اي سوال|وين وصلت|وين انا|رقم السؤال|which question|what question|where am i|hint|تلميح|ساعدني هنا|help me now/;
    if (S.view === "exam" && examIntent.test(n)) {
      const ctx = examContext();
      if (ctx) {
        if (english) { reply(esc(ctx.en), ctx.actions, true); return; }
        reply(ctx.ar, ctx.actions);
        return;
      }
    }

    /* navigation request */
    const nav = findNav(text);
    if (nav) {
      S.gotoSection && S.gotoSection(nav.id);
      reply(
        english
          ? `Taking you to <b>${esc(nav.ar)}</b>…`
          : `خذتك إلى قسم <b>${esc(nav.ar)}</b> — ${esc(nav.sub)} ✅
             <span class="en" dir="ltr">Taking you to ${esc(nav.id)}.</span>`,
        null, english
      );
      return;
    }

    /* knowledge match */
    const hit = best(text);
    if (hit) {
      if (english) {
        reply(esc(hit.en || "").replace(/\*\*(.+?)\*\*/g, "<b>$1</b>"), hit.actions, true);
      } else {
        const extra = hit.en ? `<span class="en" dir="ltr">${esc(hit.en)}</span>` : "";
        reply(hit.ar + extra, hit.actions);
      }
      return;
    }

    /* smart fallback */
    const fallbackAr = `لم أفهم سؤالك تمامًا 🤔 — لكن أقدر أساعدك في هذه الموضوعات:
      <ul>
        <li>عدد الأسئلة ومدة الاختبار</li>
        <li>طريقة حساب النتيجة والمستوى</li>
        <li>سعر دورة التجهيز والاشتراك</li>
        <li>التنقل بين أقسام الموقع</li>
      </ul>
      جرّب كتابة كلمة واحدة مثل: <b>المدة</b> · <b>السعر</b> · <b>النتيجة</b> · <b>التنقل</b>`;
    reply(fallbackAr, [
      { label: "⏱️ المدة", run: () => send("المدة") },
      { label: "📊 النتيجة", run: () => send("كيف تحسب النتيجة") },
      { label: "💎 السعر", run: () => send("السعر") },
      { label: "🚀 ابدأ", run: () => S.goRegister && S.goRegister() }
    ]);
  }

  /* ── Quick chips ────────────────────────────────────────── */
  const QUICK = [
    { t: "المدة وعدد الأسئلة", q: "كم عدد الاسئلة والمدة" },
    { t: "كيف تحسب النتيجة؟", q: "كيف تحسب النتيجة والمستوى" },
    { t: "سعر الدورة", q: "كم سعر دورة التجهيز" },
    { t: "أين بياناتي؟", q: "خصوصيه بياناتي" },
    { t: "نصائح للاستعداد", q: "نصائح مذاكرة واستعداد" },
    { t: "أقسام الاختبار", q: "اقسام الاختبار" }
  ];

  function buildChips() {
    el.chips.innerHTML = "";
    QUICK.forEach(c => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "chip";
      b.textContent = c.t;
      b.addEventListener("click", () => send(c.q));
      el.chips.appendChild(b);
    });
  }

  /* ── Nav tab ────────────────────────────────────────────── */
  function buildNavTab() {
    const items = [
      { icon: "🏠", t: "الصفحة الرئيسية", s: "Home", run: () => S.setView && S.setView("home") },
      { icon: "🚀", t: "ابدأ الاختبار", s: "Start the exam", run: () => S.goRegister && S.goRegister() },
      ...NAV.map(n => ({ icon: n.icon, t: n.ar, s: n.sub, run: () => S.gotoSection && S.gotoSection(n.id) })),
      { icon: "📩", t: "تليجرام — الدعم والاشتراك", s: "Telegram support", run: () => window.open("https://t.me/" + CFG.TG, "_blank", "noopener") }
    ];
    el.navlist.innerHTML = "";
    items.forEach(it => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "as-navitem";
      b.innerHTML = `<span class="ni">${it.icon}</span><span><span>${esc(it.t)}</span><small>${esc(it.s)}</small></span>`;
      b.addEventListener("click", () => {
        it.run();
        if (S.view !== "exam") close();
      });
      el.navlist.appendChild(b);
    });
  }

  /* ── Send message ───────────────────────────────────────── */
  function send(raw) {
    const text = String(raw || el.input.value || "").trim();
    if (!text) return;
    const english = isEnglish(text);
    addMsg("me", esc(text), null, english);
    el.input.value = "";
    autoGrow();
    respond(text);
  }

  function autoGrow() {
    el.input.style.height = "auto";
    el.input.style.height = Math.min(el.input.scrollHeight, 96) + "px";
  }

  /* ── Open / close ───────────────────────────────────────── */
  let opened = false;
  function open() {
    el.panel.classList.add("open");
    el.fab.classList.add("open");
    el.fab.setAttribute("aria-expanded", "true");
    if (el.icon) el.icon.textContent = "✕";
    if (el.badge) el.badge.style.display = "none";
    opened = true;
    if (!el.body.dataset.init) {
      el.body.dataset.init = "1";
      greet();
    }
    setTimeout(() => { if (window.innerWidth > 720) el.input.focus({ preventScroll: true }); }, 300);
    scrollBottom();
  }
  function close() {
    el.panel.classList.remove("open");
    el.fab.classList.remove("open");
    el.fab.setAttribute("aria-expanded", "false");
    if (el.icon) el.icon.textContent = "🤖";
    opened = false;
  }
  function toggle() { opened ? close() : open(); }

  function greet() {
    const u = S.getUser ? S.getUser() : {};
    const name = u.name ? String(u.name).split(" ")[0] : "";
    addMsg("bot",
      `${name ? `أهلًا ${esc(name)} 👋` : "أهلًا بك 👋"} أنا <b>مساعد حلم الذكي</b>.<br>
       أقدر أرشدك داخل الموقع، وأجيب استفساراتك عن الاختبار والدورة.<br>
       <span class="en" dir="ltr">Ask me in Arabic or English — I'll answer in the same language.</span>`,
      [
        { label: "🚀 ابدأ الاختبار", run: () => { close(); S.goRegister && S.goRegister(); } },
        { label: "🧭 تنقّل في الموقع", run: () => switchTab("nav") },
        { label: "💎 سعر الدورة", run: () => send("كم سعر الدورة") }
      ]
    );
  }

  /* ── Tabs ───────────────────────────────────────────────── */
  function switchTab(name) {
    document.querySelectorAll(".as-tab").forEach(t => {
      const on = t.dataset.tab === name;
      t.classList.toggle("on", on);
      t.setAttribute("aria-selected", String(on));
    });
    const chat = name === "chat";
    el.body.hidden = !chat;
    el.navlist.hidden = chat;
    el.chips.hidden = !chat;
    document.querySelector(".as-input-row").hidden = !chat;
    if (!chat) buildNavTab();
    else if (!el.chips.children.length) buildChips();
  }

  /* ── Events ─────────────────────────────────────────────── */
  el.fab.addEventListener("click", toggle);
  el.close.addEventListener("click", close);
  el.send.addEventListener("click", () => send());

  el.input.addEventListener("input", autoGrow);
  el.input.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); }
  });

  document.querySelectorAll(".as-tab").forEach(t => {
    t.addEventListener("click", () => switchTab(t.dataset.tab));
  });

  document.addEventListener("click", (e) => {
    if (!opened) return;
    if (e.target.closest("#assist") || e.target.closest("#fab") || e.target.closest("[data-assist-open]")) return;
    if (window.innerWidth <= 720) return; // mobile: keep open
    close();
  });

  /* gentle nudge after a while */
  setTimeout(() => {
    if (!opened && el.badge) {
      el.badge.textContent = "1";
      el.badge.style.display = "grid";
    }
  }, 14000);

  buildChips();

  /* public API */
  window.SLEAssist = { open, close, toggle, send, switchTab };
})();

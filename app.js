const $ = (s) => document.querySelector(s);
const textEl = $("#text"), speedEl = $("#speed"), speedVal = $("#speedVal");
const quantEl = $("#quant"), btn = $("#speak"), status = $("#status");
const player = $("#player"), dl = $("#download"), bar = $("#bar");

const worker = new Worker(new URL("./worker.js", import.meta.url), { type: "module" });
let nextId = 1, busy = false, lastUrl = null;

const STR = {
  en: {
    title: "AI Maid K2-3481 · Web Edition",
    subtitle: "<b>Japanese</b> text-to-speech with chibi-tts, running entirely in your browser. No text is sent to any server.",
    textLabel: "Japanese text", s1: "Introduction", s2: "Good morning", s3: "Excited", s4: "Under the weather",
    speed: "Speed", model: "Model", speak: "Speak ▶", download: "Download WAV",
    creditTitle: "Creator & model source",
    creditText: 'This voice model was created by <b dir="ltr">uezo</b> and published on Hugging Face. This page is only a web edition of that model; the weights load directly from the original repository.',
    creator: "Creator's profile", base: "Base model", reader: "text reading by", runtime: "Browser runtime", license: "License", rtLicense: "chibi-runtime license",
    ethics: "The K2-3481 voice is synthetic and does not imitate any real person. Please don't use it to impersonate or mislead anyone.",
    footer: "Requires a browser with WebAssembly SIMD (recent Chrome, Edge, Firefox or Safari). The first visit downloads about 10 MB, which the browser then keeps cached.",
    loading: "Loading the model…", downloading: (p) => `Downloading the model… ${p}%`, synth: "Generating speech…",
    ready: "Model ready. Type some Japanese and press Speak.", empty: "Please enter some Japanese text.",
    error: "Error: ", workerError: "The model failed to run: ", noSimd: "this browser may not support WebAssembly SIMD",
    done: (s, ms) => `Done: ${s} s of audio in ${ms} ms, entirely on your device.`,
  },
  fa: {
    title: "AI Maid K2-3481 · نسخه وب",
    subtitle: "تبدیل متن <b>ژاپنی</b> به گفتار با chibi-tts، کاملاً داخل مرورگر. هیچ متنی به سرور فرستاده نمی‌شود.",
    textLabel: "متن ژاپنی", s1: "معرفی", s2: "صبح بخیر", s3: "خوشحال", s4: "سرماخورده",
    speed: "سرعت", model: "مدل", speak: "بخوان ▶", download: "دانلود فایل WAV",
    creditTitle: "سازنده و منبع مدل",
    creditText: 'این مدل صدا را <b dir="ltr">uezo</b> ساخته و در Hugging Face منتشر کرده است. این صفحه فقط نسخه‌ی وبِ همان مدل است و وزن‌ها مستقیم از مخزن اصلی بارگذاری می‌شوند.',
    creator: "صفحه‌ی سازنده", base: "مدل پایه", reader: "خواندن متن با", runtime: "موتور اجرا در مرورگر", license: "مجوز", rtLicense: "مجوز chibi-runtime",
    ethics: "صدای K2-3481 مصنوعی است و از صدای هیچ شخص واقعی تقلید نمی‌کند. لطفاً از آن برای جعل هویت یا فریب دیگران استفاده نکنید.",
    footer: "مرورگر باید از WebAssembly SIMD پشتیبانی کند (Chrome، Edge، Firefox و Safari جدید). بار اول حدود ۱۰ مگابایت دانلود می‌شود و بعد در حافظه‌ی مرورگر می‌ماند.",
    loading: "در حال بارگذاری مدل…", downloading: (p) => `در حال دانلود مدل… ${p}٪`, synth: "در حال ساخت صدا…",
    ready: "مدل آماده است. متن ژاپنی را بنویس و «بخوان» را بزن.", empty: "یک متن ژاپنی بنویس.",
    error: "خطا: ", workerError: "خطا در اجرای مدل: ", noSimd: "احتمالاً مرورگر از WebAssembly SIMD پشتیبانی نمی‌کند",
    done: (s, ms) => `آماده شد: ${s} ثانیه صدا در ${ms} میلی‌ثانیه، کاملاً روی دستگاه خودت.`,
  },
};
let lang = new URLSearchParams(location.search).get("lang") || localStorage.getItem("lang") || "en";
if (!STR[lang]) lang = "en";
const t = (k, ...a) => { const v = STR[lang][k]; return typeof v === "function" ? v(...a) : v; };
let lastStatus = ["loading", [], ""];
function applyLang(l) {
  lang = STR[l] ? l : "en";
  localStorage.setItem("lang", lang);
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === "fa" ? "rtl" : "ltr";
  document.title = t("title");
  document.querySelectorAll("[data-i18n]").forEach((e) => { e.textContent = t(e.dataset.i18n); });
  document.querySelectorAll("[data-i18n-html]").forEach((e) => { e.innerHTML = t(e.dataset.i18nHtml); });
  document.querySelectorAll("[data-i18n-aria]").forEach((e) => e.setAttribute("aria-label", t(e.dataset.i18nAria)));
  document.querySelectorAll("[data-lang]").forEach((b) => b.classList.toggle("on", b.dataset.lang === lang));
  setStatus(...lastStatus);
}

function setStatus(key, args = [], kind = "", extra = "") {
  lastStatus = [key, args, kind, extra];
  status.textContent = t(key, ...args) + extra; status.className = "status " + kind;
}

function wav(samples, rate) {
  const buf = new ArrayBuffer(44 + samples.length * 2), v = new DataView(buf);
  const w = (o, s) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  w(0, "RIFF"); v.setUint32(4, 36 + samples.length * 2, true); w(8, "WAVE"); w(12, "fmt ");
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true);
  v.setUint16(34, 16, true); w(36, "data"); v.setUint32(40, samples.length * 2, true);
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    v.setInt16(44 + i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }
  return new Blob([buf], { type: "audio/wav" });
}

worker.onmessage = ({ data }) => {
  if (data.type === "progress") {
    bar.style.width = Math.round(data.value * 100) + "%";
    setStatus("downloading", [Math.round(data.value * 100)]);
    return;
  }
  if (data.type === "ready") { bar.style.width = "100%"; setStatus(busy ? "synth" : "ready", [], busy ? "" : "ok"); return; }
  busy = false; btn.disabled = false;
  if (data.type === "error") { setStatus("error", [], "err", data.message); return; }
  if (data.type === "audio") {
    const blob = wav(data.audio, data.sampleRate);
    if (lastUrl) URL.revokeObjectURL(lastUrl);
    lastUrl = URL.createObjectURL(blob);
    player.src = lastUrl; player.hidden = false; player.play().catch(() => {});
    dl.href = lastUrl; dl.hidden = false;
    const secs = (data.audio.length / data.sampleRate).toFixed(1);
    setStatus("done", [secs, Math.round(data.ms)], "ok");
  }
};
worker.onerror = (e) => { busy = false; btn.disabled = false; setStatus("workerError", [], "err", e.message || t("noSimd")); };

btn.addEventListener("click", () => {
  const text = textEl.value.trim();
  if (!text) { setStatus("empty", [], "err"); return; }
  busy = true; btn.disabled = true; bar.style.width = "0%";
  setStatus("loading");
  worker.postMessage({ id: nextId++, type: "speak", text, speed: Number(speedEl.value), quant: quantEl.value });
});

speedEl.addEventListener("input", () => { speedVal.textContent = Number(speedEl.value).toFixed(2); });
document.querySelectorAll("[data-sample]").forEach((b) =>
  b.addEventListener("click", () => { textEl.value = b.dataset.sample; textEl.focus(); }));

// Warm up the default model in the background.
worker.postMessage({ id: 0, type: "load", quant: "int4" });

document.querySelectorAll("[data-lang]").forEach((b) => b.addEventListener("click", () => applyLang(b.dataset.lang)));
applyLang(lang);

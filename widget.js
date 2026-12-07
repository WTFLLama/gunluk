// Pati Günlüğü — Scriptable widget
// Karşı tarafın bugünkü halkaları ve ruh hali.
// Kurulum: bu scripti Scriptable'da bir kez çalıştır, uygulamadan kopyaladığın widget anahtarını yapıştır.

const SB = "https://aplzlpnbvvolummahdwr.supabase.co";
const KEY = "sb_publishable_Oe3F6y5qEBnab8D4m60syA_of2YPHrZ";
const APP = "https://wtfllama.github.io/gunluk/";
const KC = "pati_gunlugu_token";
// Widget'a basınca ana ekrandaki uygulamayı açan Kestirme'nin adı. Boş bırakılırsa tarayıcıda açar.
const SHORTCUT = "Pati Aç";

const C = {
  bg: Color.dynamic(new Color("#f4ecdf"), new Color("#211a15")),
  ink: Color.dynamic(new Color("#4b3a2d"), new Color("#f3e6d4")),
  soft: Color.dynamic(new Color("#8c7562"), new Color("#bba58f")),
  rings: ["#e2674f", "#dc9a2e", "#5f9e92"],
};

// ---- anahtar ----
async function askToken() {
  const a = new Alert();
  a.title = "Pati Günlüğü";
  a.message = "Uygulamadaki \"Widget anahtarını kopyala\" düğmesiyle kopyaladığın anahtarı yapıştır.";
  a.addTextField("Widget anahtarı", Pasteboard.paste() || "");
  a.addAction("Kaydet");
  a.addCancelAction("Vazgeç");
  if (await a.presentAlert() === -1) return null;
  const t = a.textFieldValue(0).trim();
  if (t.length < 20) return null;
  Keychain.set(KC, t);
  return t;
}
let token = Keychain.contains(KC) ? Keychain.get(KC) : null;
if (config.runsInApp && (!token || args.queryParameters.reset)) token = await askToken();

// ---- veri ----
let st = null, err = null;
if (token) {
  try {
    const r = new Request(`${SB}/rest/v1/rpc/widget_state`);
    r.method = "POST";
    r.headers = { apikey: KEY, "Content-Type": "application/json" };
    r.body = JSON.stringify({ p_token: token });
    st = await r.loadJSON();
    if (!st || !st.other) { err = "Anahtar geçersiz"; st = null; }
  } catch (e) { err = "Bağlantı yok"; }
} else err = "Scriptable'da bir kez çalıştır";

// ---- halkalar (uygulamayla aynı hesap) ----
function rings(a) {
  if (!a) return [0, 0, 0];
  const lv = (v, o) => [.5, .3, .1][o.indexOf(v)] ?? 0;
  const m = (a.ex === "Evet" ? .5 : 0) + lv(a.steps, ["10.000+", "5–10 bin", "5 binden az"]);
  const n = (a.ff === "Hayır" ? .25 : 0) + (a.sweet === "Hayır" ? .25 : 0) + (a.veg === "Evet" ? .25 : 0) + (a.meals >= 2 && a.meals <= 4 ? .25 : .1);
  const r = lv(a.water, ["3 litreden fazla", "1–3 litre", "1 litreden az"]) + lv(a.sleep, ["7 saatten fazla", "5–7 saat", "5 saatten az"]);
  return [m, n, r].map((x) => Math.min(1, x));
}
function drawRings(v) {
  const S = 240, sw = 28, gap = 34, ctx = new DrawContext();
  ctx.size = new Size(S, S); ctx.opaque = false; ctx.respectScreenScale = true;
  const arc = (r, p, col, w) => {
    const steps = Math.max(2, Math.ceil(120 * p)), path = new Path();
    for (let i = 0; i <= steps; i++) {
      const t = -Math.PI / 2 + 2 * Math.PI * p * (i / steps);
      const pt = new Point(S / 2 + r * Math.cos(t), S / 2 + r * Math.sin(t));
      i === 0 ? path.move(pt) : path.addLine(pt);
    }
    ctx.addPath(path); ctx.setStrokeColor(col); ctx.setLineWidth(w); ctx.strokePath();
  };
  const cap = (r, ang, col, w) => {
    ctx.setFillColor(col);
    ctx.fillEllipse(new Rect(S / 2 + r * Math.cos(ang) - w / 2, S / 2 + r * Math.sin(ang) - w / 2, w, w));
  };
  v.forEach((p, i) => {
    const r = S / 2 - sw / 2 - 2 - i * gap;
    arc(r, 1, new Color(C.rings[i], 0.18), sw);
    if (p > 0) {
      const col = new Color(C.rings[i]);
      arc(r, p, col, sw);
      cap(r, -Math.PI / 2, col, sw);
      cap(r, -Math.PI / 2 + 2 * Math.PI * p, col, sw);
    }
  });
  return ctx.getImage();
}

// ---- widget ----
const w = new ListWidget();
w.backgroundColor = C.bg;
w.setPadding(12, 14, 12, 14);
w.url = SHORTCUT ? `shortcuts://run-shortcut?name=${encodeURIComponent(SHORTCUT)}` : (token ? `${APP}#k=${token}` : APP);
w.refreshAfterDate = new Date(Date.now() + 15 * 60 * 1000);

const a = st ? st.a : null;
const top = w.addStack(); top.centerAlignContent();
const nm = top.addText(st ? st.other : "Pati Günlüğü");
nm.font = Font.boldRoundedSystemFont(st ? 17 : 14); nm.textColor = C.ink; nm.lineLimit = 1; nm.minimumScaleFactor = 0.7;
top.addSpacer();
const em = top.addText(a && a.mood ? a.mood : "😴"); em.font = Font.systemFont(24);

w.addSpacer(2);
const mid = w.addStack(); mid.addSpacer();
const img = mid.addImage(drawRings(rings(a))); img.imageSize = new Size(84, 84);
mid.addSpacer();
w.addSpacer(4);

const bt = w.addStack(); bt.addSpacer();
const msg = err ? err : a ? "Bugün doldurdu" : "Henüz doldurmadı";
const tx = bt.addText(msg); tx.font = Font.semiboldRoundedSystemFont(11); tx.textColor = C.soft; tx.lineLimit = 1; tx.minimumScaleFactor = 0.7;
bt.addSpacer();

if (config.runsInWidget) Script.setWidget(w);
else await w.presentSmall();
Script.complete();

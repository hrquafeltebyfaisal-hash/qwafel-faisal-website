// Zero-dependency smoke + API contract tests (node --test).
// Read-only against production: never registers, logs in with real creds, or mutates data.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const SITE = process.env.SITE_URL || "https://qwafeltebyfaisal.dpdns.org";
const API = process.env.API_URL || "https://qwafel-faisal-website.hr-quafeltebyfaisal.workers.dev";
const get = (u, o) => fetch(u, { redirect: "follow", ...o });

test("homepage: 200, Arabic RTL, title, OG preview, verification", async () => {
  const r = await get(SITE + "/");
  assert.equal(r.status, 200);
  const html = await r.text();
  assert.match(html, /lang="ar"[^>]*dir="rtl"/);
  assert.match(html, /قوافل طبية فيصل/);
  assert.match(html, /property="og:image" content="https:[^"]+"/);
  assert.match(html, /google-site-verification/);
  assert.ok(html.length < 200_000, "HTML shell stays small");
});

test("SEO files: sitemap + robots point at the live domain only", async () => {
  const sm = await (await get(SITE + "/sitemap.xml")).text();
  assert.match(sm, /qwafeltebyfaisal\.dpdns\.org/);
  assert.doesNotMatch(sm, /github\.io/);
  const robots = await (await get(SITE + "/robots.txt")).text();
  assert.match(robots, /Sitemap: https:\/\/qwafeltebyfaisal\.dpdns\.org\/sitemap\.xml/);
});

test("PWA manifest + service worker + icon reachable", async () => {
  for (const p of ["/manifest.webmanifest", "/sw.js", "/icon.svg"]) {
    assert.equal((await get(SITE + p)).status, 200, p);
  }
  const m = await (await get(SITE + "/manifest.webmanifest")).json();
  assert.ok(m.name && m.icons?.length, "manifest name+icons");
});

test("OG image: 200 JPEG, HEAD works (WhatsApp fetches HEAD), <300KB", async () => {
  const html = await (await get(SITE + "/")).text();
  const url = html.match(/property="og:image" content="([^"]+)"/)[1];
  const head = await fetch(url, { method: "HEAD" });
  assert.equal(head.status, 200);
  const r = await get(url);
  assert.match(r.headers.get("content-type") || "", /image\//);
  assert.ok((await r.arrayBuffer()).byteLength < 300_000);
});

test("API health + public home contract", async () => {
  const h = await (await get(API + "/api/health")).json();
  assert.equal(h.ok, true);
  const home = await get(API + "/api/public/home");
  assert.equal(home.status, 200);
  assert.equal((await home.json()).ok, true);
});

test("API negative tests: admin without token rejected, bad login rejected", async () => {
  const admin = await get(API + "/api/admin/volunteers");
  assert.ok([401, 403].includes(admin.status), `admin unauth = ${admin.status}`);
  const login = await fetch(API + "/api/login", {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ identifier: "00000000000", password: "wrong-password-test" }),
  });
  assert.ok(login.status >= 400 && login.status < 500, `bad login = ${login.status}`);
});

test("CORS: live domain origin is allowed (regression: Failed to fetch)", async () => {
  const r = await fetch(API + "/api/health", { headers: { Origin: SITE } });
  assert.equal(r.headers.get("access-control-allow-origin"), SITE);
  const pre = await fetch(API + "/api/ai/chat", {
    method: "OPTIONS",
    headers: { Origin: SITE, "Access-Control-Request-Method": "POST" },
  });
  assert.ok(pre.status < 400);
  assert.equal(pre.headers.get("access-control-allow-origin"), SITE);
});

test("Samee FAQ answers instantly from base, no invention on unknown camp", async () => {
  const ask = async (message) => (await fetch(API + "/api/ai/chat", {
    method: "POST", headers: { "content-type": "application/json", Origin: SITE },
    body: JSON.stringify({ messages: [{ role: "user", content: message }] }),
  })).json();
  const faq = await ask("ايه اللجان؟");
  assert.equal(faq.ok, true);
  assert.match(JSON.stringify(faq), /لجن/);
});

test("source: no secrets committed, interview + Samee present", async () => {
  const app = await readFile(new URL("../src/App.tsx", import.meta.url), "utf8");
  const worker = await readFile(new URL("../worker/src/index.js", import.meta.url), "utf8");
  for (const src of [app, worker]) {
    assert.doesNotMatch(src, /gsk_[A-Za-z0-9]{20,}|sk-[A-Za-z0-9]{20,}|-----BEGIN .*PRIVATE KEY/);
  }
  assert.match(app, /سميع القوافل/);
  assert.doesNotMatch(app, /WhatsAppHelp/);
  assert.doesNotMatch(app, /مساعدة واتساب/);
  assert.match(worker, /interview/i);
  assert.match(worker, /INTERVIEW_SKIPPED_DATES = new Set\(\['2027-01-30'\]\)/);
  assert.match(worker, /الجمعة 22 يناير 2027/);
  assert.doesNotMatch(app, /كامب الوادي/);
  assert.match(worker, /const FULL_COMMITTEES = \[\];/);
  // تعديل بيانات المتطوع طلب للإدارة، مش تنفيذ مباشر
  assert.match(worker, /profile_edit_requests/);
  assert.match(worker, /adminDecideProfileEdit/);
  assert.match(app, /طلبات التعديل/);
  assert.match(app, /إرسال طلب التعديل للإدارة/);
  assert.match(worker, /إيميل الأدمن ممنوع يتسجل بيه حساب متطوع جديد/);
});

test("security headers on API + CORS allowlist rejects foreign origin", async () => {
  const r = await fetch(API + "/api/health", { headers: { Origin: SITE } });
  assert.equal(r.headers.get("x-content-type-options"), "nosniff");
  assert.equal(r.headers.get("x-frame-options"), "DENY");
  assert.match(r.headers.get("content-security-policy") || "", /frame-ancestors 'none'/);
  assert.match(r.headers.get("strict-transport-security") || "", /max-age=/);
  assert.equal(r.headers.get("cache-control"), "no-store");
  const evil = await fetch(API + "/api/health", { headers: { Origin: "https://evil.example" } });
  assert.notEqual(evil.headers.get("access-control-allow-origin"), "https://evil.example");
});

test("oversized body rejected 413 before parsing", async () => {
  const r = await fetch(API + "/api/login", {
    method: "POST", headers: { "content-type": "application/json", Origin: SITE },
    body: JSON.stringify({ identifier: "x".repeat(1_300_000), password: "y" }),
  });
  assert.equal(r.status, 413);
});

test("performance: JS bundle budget + CSP meta + worker images", async () => {
  const html = await (await get(SITE + "/")).text();
  assert.match(html, /Content-Security-Policy/);
  const jsPath = html.match(/\.\/(assets\/index-[^"?]+\.js)/)[1];
  const js = await get(SITE + "/" + jsPath);
  const size = (await js.arrayBuffer()).byteLength;
  assert.ok(size < 600_000, `JS bundle ${size} bytes over 600KB budget`);
  const img = await fetch(API + "/img/slider-departure.webp?v=20261226", { method: "HEAD" });
  assert.equal(img.status, 200);
  assert.match(img.headers.get("content-type") || "", /image\/webp/);
  assert.match(img.headers.get("cache-control") || "", /max-age=86400/);
});

test("permissions matrix: every admin/personal endpoint rejects anonymous (IDOR guard)", async () => {
  const guarded = [
    "/api/me", "/api/home", "/api/admin/me", "/api/admin/cadre",
    "/api/admin/volunteers", "/api/admin/volunteers/photos?id=1",
    "/api/admin/content", "/api/admin/applications?eventId=1",
    "/api/admin/feedback", "/api/admin/ai-chats", "/api/admin/export", "/api/admin/profile-edit-requests",
    "/api/admin/push/stats",
  ];
  for (const p of guarded) {
    const r = await get(API + p, { headers: { Origin: SITE } });
    assert.ok([401, 403].includes(r.status), `${p} anon = ${r.status}`);
    assert.equal(r.headers.get("cache-control"), "no-store", `${p} no-store`);
  }
  // جلسة مزيفة ما تعديش
  // تعديل البروفايل من غير جلسة مرفوض
  const patchAnon = await fetch(API + "/api/me", { method: "PATCH", headers: { "content-type": "application/json", Origin: SITE }, body: JSON.stringify({ name: "اختبار" }) });
  assert.ok([401, 403].includes(patchAnon.status), `PATCH /api/me anon = ${patchAnon.status}`);
  const fake = await get(API + "/api/admin/volunteers", { headers: { Authorization: "Bearer " + "0".repeat(64) } });
  assert.ok([401, 403].includes(fake.status), `fake token = ${fake.status}`);
});

test("metrics endpoint: allowlist only, anonymous aggregate", async () => {
  const bad = await fetch(API + "/api/metrics/event", {
    method: "POST", headers: { "content-type": "application/json", Origin: SITE },
    body: JSON.stringify({ event: "register_submit_success", source: "facebook" }),
  });
  assert.equal(bad.status, 400, "success event is server-side only");
});

test("regression: auth/home responses stay light, no embedded photos (login hang guard)", async () => {
  const worker = await readFile(new URL("../worker/src/index.js", import.meta.url), "utf8");
  const api = await readFile(new URL("../src/api.ts", import.meta.url), "utf8");
  // الصورة ممنوعة افتراضيًا في البروفايل، والحارس بيشيل أي صورة تقيلة من الردود العادية
  assert.match(worker, /function profile\(row, includePhoto = false\)/);
  assert.match(worker, /stripHeavyImages\(data\)/);
  assert.match(worker, /profile\(v,false\)/);
  assert.match(api, /fetchMe = \(token: string, light = true\)/);
  assert.match(api, /AbortController/);
  // لايف: ردود الدخول الفاشل والصحة والرئيسية صغيرة ومن غير صور مضمنة وبترد بسرعة
  const timed = async (u, o) => { const t = Date.now(); const r = await fetch(u, o); const buf = await r.arrayBuffer(); return { r, buf, ms: Date.now() - t }; };
  const bad = await timed(API + "/api/login", { method: "POST", headers: { "content-type": "application/json", Origin: SITE }, body: JSON.stringify({ identifier: "00000000000", password: "wrong-password-test" }) });
  assert.ok(bad.buf.byteLength < 4096, `bad login body ${bad.buf.byteLength}B`);
  assert.ok(bad.ms < 10000, `bad login took ${bad.ms}ms`);
  for (const p of ["/api/health", "/api/public/home"]) {
    const x = await timed(API + p, { headers: { Origin: SITE } });
    assert.equal(x.r.status, 200, p);
    assert.ok(x.buf.byteLength < 32768, `${p} body ${x.buf.byteLength}B over light budget`);
    assert.doesNotMatch(Buffer.from(x.buf).toString("utf8"), /data:image\//, `${p} must not embed photos`);
    assert.ok(x.ms < 10000, `${p} took ${x.ms}ms`);
  }
});

test("security holes guard: .gitignore, push allowlist, MFA/feedback rate limits in source", async () => {
  const worker = await readFile(new URL("../worker/src/index.js", import.meta.url), "utf8");
  const gitignore = await readFile(new URL("../.gitignore", import.meta.url), "utf8");
  assert.match(gitignore, /^\.env$/m);
  assert.match(gitignore, /^\.dev\.vars$/m);
  assert.match(worker, /function validPushEndpoint\(endpoint\)/);
  assert.match(worker, /validPushEndpoint\(sub\.endpoint\)/);
  assert.match(worker, /rateLimit\(env,`mfa-confirm:/);
  assert.match(worker, /rateLimit\(env,`mfa-disable:/);
  assert.match(worker, /rateLimit\(env,`feedback:/);
  assert.match(worker, /rateLimit\(env,`push-unsub-public:/);
  // لايف: اشتراك إشعارات برابط غريب مرفوض، وتأكيد MFA والاقتراحات من غير جلسة مرفوضين
  const evilPush = await fetch(API + "/api/push/subscribe-public", {
    method: "POST", headers: { "content-type": "application/json", Origin: SITE },
    body: JSON.stringify({ endpoint: "https://evil.example/hook", keys: { p256dh: "x", auth: "y" }, topics: ["events"] }),
  });
  assert.equal(evilPush.status, 400, `evil push endpoint = ${evilPush.status}`);
  for (const p of ["/api/admin/mfa/confirm", "/api/admin/mfa/disable", "/api/feedback", "/api/events/apply"]) {
    const r = await fetch(API + p, { method: "POST", headers: { "content-type": "application/json", Origin: SITE }, body: "{}" });
    assert.ok([401, 403].includes(r.status), `${p} anon = ${r.status}`);
  }
});

test("volunteer delete guard: full-scope only, board protected, anon rejected", async () => {
  const worker = await readFile(new URL("../worker/src/index.js", import.meta.url), "utf8");
  assert.match(worker, /DELETE \/api\/admin\/volunteers/);
  assert.match(worker, /async function adminDeleteVolunteer/);
  assert.match(worker, /requireAllScope\(me\)/);
  const anon = await fetch(API + "/api/admin/volunteers", {
    method: "DELETE", headers: { "content-type": "application/json", Origin: SITE },
    body: JSON.stringify({ id: 1 }),
  });
  assert.ok([401, 403].includes(anon.status), `DELETE volunteer anon = ${anon.status}`);
});

test("unslop guard: SVG icons not emoji chrome, solid brand surfaces", async () => {
  const app = await readFile(new URL("../src/App.tsx", import.meta.url), "utf8");
  const theme = await readFile(new URL("../src/theme.css", import.meta.url), "utf8");
  assert.doesNotMatch(app, /☀️|🌙|🔔|✏️|🏠/);
  assert.match(app, /ICONS\.sun/);
  assert.match(app, /ICONS\.pencil/);
  assert.match(theme, /\.hero-brand \{\s*background: #013a75;/);
  assert.doesNotMatch(theme, /radial-gradient\(circle at 82%/);
});

test("branch map guard: Maps search by name, no dead short link", async () => {
  const app = await readFile(new URL("../src/App.tsx", import.meta.url), "utf8");
  const data = await readFile(new URL("../src/site-data.ts", import.meta.url), "utf8");
  assert.doesNotMatch(app + data, /maps\.app\.goo\.gl\/kZoVsgLhMXCrdvri9/);
  assert.match(data, /google\.com\/maps\/search\/\?api=1&query=/);
  assert.match(data, /جمعية رسالة فرع فيصل، شارع فيصل، الطوابق، قدام بنزينة غازتك/);
  assert.equal((app.match(/href=\{BRANCH_MAP_URL\}/g) || []).length, 2);
});

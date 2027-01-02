import { OG_IMAGE_B64 } from './og-image.js';
import { PWA_ICONS } from './icons.js';
import { SITE_IMAGES, BRANCH_LOGO_B64 } from './images.js';
const COMMITTEES = ['استكشاف وتغذية','الدعاية','العيادات','مكافحة العدوى (الانفكشن)','دكاترة','تنظيم','المعمل','الصيدلية','التوعية والفحص المبدئي','الميديا','حفلة الأطفال (كيدزينيا)','الورشة','الأسنان','الموارد البشرية (HR)','أخرى'];
const FULL_COMMITTEES = []; // كل اللجان مفتوحة للتسجيل (اتفتحت اللي كانت مكتملة)
// الأنواع اللي تظهر للزائر برا البوابة بس: كامبات وقوافل وحفلات (نشاط) وكورسات (تدريب)
const PUBLIC_EVENT_KINDS = ['camp','convoy','activity','training'];
// كامب الوادي اتشال من الموقع بقرار الإدارة: الفعالية مخفية من كل الواجهات والتقديم عليها مقفول، وبياناتها محفوظة في قاعدة البيانات.
const isRemovedWadiCamp = (e) => !!e && e.kind === 'camp' && e.date === '2027-01-28' && String(e.title || '').includes('وادي');
const LEGACY_COMMITTEES = {'الدعايا':'الدعاية','الانفكشن':'مكافحة العدوى (الانفكشن)','التوعية والسكريننج':'التوعية والفحص المبدئي','HR':'الموارد البشرية (HR)'};
const canonicalCommittee = (c) => LEGACY_COMMITTEES[c] || c;
const SESSION_MS = 30 * 24 * 60 * 60 * 1000;

export default {
  async scheduled(event, env, ctx) {
    ctx.waitUntil((async()=>{await ensureSchema(env);await queueDueCertificates(env);await processEmailOutbox(env);})());
  },
  async fetch(request, env, ctx) {
    const origin = request.headers.get('Origin') || '';
    if (request.method === 'OPTIONS') return new Response(null, { headers: cors(env, origin) });
    if ((request.method === 'GET' || request.method === 'HEAD') && PWA_ICONS[new URL(request.url).pathname]) {
      const bin = atob(PWA_ICONS[new URL(request.url).pathname]); const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      return new Response(request.method === 'HEAD' ? null : bytes, { headers: { 'Content-Type': new URL(request.url).pathname.endsWith('.jpg') ? 'image/jpeg' : 'image/png', 'Content-Length': String(bytes.length), 'Cache-Control': 'public, max-age=86400', 'Access-Control-Allow-Origin': '*', ...securityHeaders() } });
    }
    if ((request.method === 'GET' || request.method === 'HEAD') && ['/og.jpg','/og-preview.jpg','/og-whatsapp.jpg','/og-logo.jpg'].includes(new URL(request.url).pathname)) {
      const bin = atob(OG_IMAGE_B64); const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      return new Response(request.method === 'HEAD' ? null : bytes, { headers: { 'Content-Type': 'image/jpeg', 'Content-Length': String(bytes.length), 'Cache-Control': 'public, max-age=86400', 'Access-Control-Allow-Origin': '*', ...securityHeaders() } });
    }
    if ((request.method === 'GET' || request.method === 'HEAD') && new URL(request.url).pathname === '/logo.png') {
      const bin = atob(BRANCH_LOGO_B64); const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      return new Response(request.method === 'HEAD' ? null : bytes, { headers: {
        'Content-Type': 'image/png', 'Content-Length': String(bytes.length),
        'Cache-Control': 'public, max-age=86400, stale-while-revalidate=604800',
        'Access-Control-Allow-Origin': '*', ...securityHeaders() } });
    }
    const imgMatch = (request.method === 'GET' || request.method === 'HEAD')
      ? new URL(request.url).pathname.match(/^\/img\/([a-z0-9-]+)\.webp$/) : null;
    if (imgMatch && SITE_IMAGES[imgMatch[1]]) {
      const bin = atob(SITE_IMAGES[imgMatch[1]]); const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      return new Response(request.method === 'HEAD' ? null : bytes, { headers: {
        'Content-Type': 'image/webp', 'Content-Length': String(bytes.length),
        'Cache-Control': 'public, max-age=86400, stale-while-revalidate=604800',
        'Access-Control-Allow-Origin': '*', ...securityHeaders() } });
    }
    try {
      const csrf = csrfCheck(request, env, origin);
      if (csrf) return csrf;
      const url = new URL(request.url);
      const route = `${request.method} ${url.pathname}`;
      let data;
      if (route === 'GET /api/health' || route === 'HEAD /api/health') data = { service: 'qwafel-faisal-api' };
      else if (route === 'POST /api/register') data = await register(request, env);
      else if (route === 'POST /api/metrics/event') data = await metricEvent(request, env);
      else if (route === 'POST /api/login') data = await login(request, env, 'volunteer');
      else if (route === 'GET /api/me') data = await me(request, env, url);
      else if (route === 'GET /api/my-committee/volunteers') data = await myCommitteeVolunteers(request, env, url);
      else if (route === 'PATCH /api/me') data = await updateMe(request, env);
      else if (route === 'POST /api/admin/bootstrap') data = await bootstrapAdmin(request, env);
      else if (route === 'POST /api/admin/login') data = await login(request, env, 'admin');
      else if (route === 'GET /api/admin/me') data = await adminMe(request, env);
      else if (route === 'POST /api/admin/mfa/setup') data = await adminMfaSetup(request, env);
      else if (route === 'POST /api/admin/mfa/confirm') data = await adminMfaConfirm(request, env);
      else if (route === 'POST /api/admin/mfa/disable') data = await adminMfaDisable(request, env);
      else if (route === 'GET /api/admin/cadre') data = await adminCadre(request, env);
      else if (route === 'POST /api/admin/cadre') data = await adminSaveCadre(request, env);
      else if (route === 'PATCH /api/admin/cadre') data = await adminSaveCadre(request, env);
      else if (route === 'DELETE /api/admin/cadre') data = await adminDeleteCadre(request, env);
      else if (route === 'GET /api/admin/volunteers') data = await adminVolunteers(request, env, url);
      else if (route === 'GET /api/admin/volunteers/photos') data = await adminVolunteerPhotos(request, env, url);
      else if (route === 'PATCH /api/admin/volunteers/status') data = await adminSetStatus(request, env);
      else if (route === 'DELETE /api/admin/volunteers') data = await adminDeleteVolunteer(request, env);
      else if (route === 'PATCH /api/admin/volunteers/interview') data = await adminSetInterview(request, env);
      else if (route === 'PATCH /api/admin/volunteers/role') data = await adminSetVolunteerRole(request, env);
      else if (route === 'PATCH /api/admin/volunteers/rating') data = await adminSetRating(request, env);
      else if (route === 'PATCH /api/admin/volunteers/note') data = await adminSetNote(request, env);

      else if (route === 'GET /api/public/home') data = await publicHome(env);
      else if (route === 'GET /api/public/latest-event') data = await latestEvent(env);
      else if (route === 'GET /api/push/public-key') data = await pushPublicKey(env);
      else if (route === 'POST /api/push/subscribe') data = await pushSubscribe(request, env);
      else if (route === 'POST /api/push/unsubscribe') data = await pushUnsubscribe(request, env);
      else if (route === 'POST /api/push/subscribe-public') data = await pushSubscribePublic(request, env);
      else if (route === 'POST /api/push/unsubscribe-public') data = await pushUnsubscribePublic(request, env);
      else if (route === 'POST /api/ai/chat') data = await aiChat(request, env);
      else if (route === 'GET /api/home') data = await volunteerHome(request, env);
      else if (route === 'POST /api/events/apply') data = await applyEvent(request, env);
      else if (route === 'POST /api/events/cancel') data = await cancelEvent(request, env);
      else if (route === 'POST /api/polls/vote') data = await votePoll(request, env);
      else if (route === 'POST /api/announcements/read') data = await readAnnouncement(request, env);
      else if (route === 'POST /api/feedback') data = await sendFeedback(request, env);
      else if (route === 'GET /api/admin/content') data = await adminContent(request, env);
      else if (route === 'POST /api/admin/events') data = await adminSaveEvent(request, env, ctx);
      else if (route === 'PATCH /api/admin/events') data = await adminSaveEvent(request, env, ctx);
      else if (route === 'DELETE /api/admin/events') data = await adminDelete(request, env, 'events');
      else if (route === 'POST /api/admin/announcements') data = await adminSaveAnnouncement(request, env);
      else if (route === 'DELETE /api/admin/announcements') data = await adminDelete(request, env, 'announcements');
      else if (route === 'POST /api/admin/polls') data = await adminCreatePoll(request, env);
      else if (route === 'PATCH /api/admin/polls/status') data = await adminPollStatus(request, env);
      else if (route === 'DELETE /api/admin/polls') data = await adminDelete(request, env, 'polls');
      else if (route === 'GET /api/admin/applications') data = await adminApplications(request, env, url);
      else if (route === 'PATCH /api/admin/applications/status') data = await adminApplicationStatus(request, env, ctx);
      else if (route === 'PATCH /api/admin/applications/attendance') data = await adminApplicationAttendance(request, env, ctx);
      else if (route === 'PATCH /api/admin/applications/event-role') data = await adminApplicationEventRole(request, env);
      else if (route === 'POST /api/admin/email/process') data = await adminProcessEmail(request, env);
      else if (route === 'GET /api/admin/push/stats') data = await adminPushStats(request, env);
      else if (route === 'POST /api/admin/push/send') data = await adminPushSend(request, env);
      else if (route === 'PATCH /api/admin/volunteers/penalty-reset') data = await adminResetPenalty(request, env);
      else if (route === 'POST /api/admin/volunteers/reset-password') data = await adminResetPassword(request, env);
      else if (route === 'GET /api/admin/feedback') data = await adminFeedback(request, env);
      else if (route === 'GET /api/admin/profile-edit-requests') data = await adminProfileEditRequests(request, env);
      else if (route === 'PATCH /api/admin/profile-edit-requests') data = await adminDecideProfileEdit(request, env);
      else if (route === 'GET /api/admin/ai-chats') data = await adminAiChats(request, env);
      else if (route === 'GET /api/admin/export') data = await adminExport(request, env);
      else if (route === 'POST /api/logout') data = await logout(request, env);
      else if (route === 'POST /api/session/cookie') data = await sessionCookieExchange(request, env);
      else if (route === 'POST /api/session/switch') data = await switchSession(request, env);
      else return json(env, origin, { ok: false, error: 'غير موجود.' }, 404);
      // حارس حجم: أي صورة base64 تقيلة ممنوعة في الردود العادية (دخول/تسجيل/رئيسية/قوائم)،
      // الصور بطلبها المخصص بس. كده حتى لو كود مستقبلي رجّع صورة بالغلط، الرد يفضل خفيف.
      const photoRoute = route === 'GET /api/admin/volunteers/photos' || (route === 'GET /api/me' && url.searchParams.get('photo') === '1');
      if (!photoRoute) data = stripHeavyImages(data);
      const publicCache = route.startsWith('GET /api/public/') || route === 'GET /api/push/public-key';
      const extraHeaders = data && data.__headers ? data.__headers : {};
      if (data && data.__headers) delete data.__headers;
      return json(env, origin, { ok: true, data }, 200, publicCache ? 'public, max-age=60' : 'no-store', extraHeaders);
    } catch (err) {
      if (!err.status) { console.error('unhandled', err && err.message); return json(env, origin, { ok: false, error: 'حصلت مشكلة، جرّب تاني.' }, 500); }
      return json(env, origin, { ok: false, error: err.message || 'حصلت مشكلة.' }, err.status);
    }
  }
};

const ALLOWED_ORIGINS = new Set([
  'https://qwafeltebyfaisal.dpdns.org',
  'https://www.qwafeltebyfaisal.dpdns.org',
  'https://hrquafeltebyfaisal-hash.github.io',
]);
function isAllowedOrigin(env, origin) {
  const extra = String(env.ALLOWED_ORIGINS || '').split(',').map((x) => x.trim()).filter(Boolean);
  const local = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin || '');
  return ALLOWED_ORIGINS.has(origin) || extra.includes(origin) || local;
}
function cors(env, origin) {
  const allowed = isAllowedOrigin(env, origin);
  return {
    'Access-Control-Allow-Origin': allowed ? origin : 'https://qwafeltebyfaisal.dpdns.org',
    'Access-Control-Allow-Methods': 'GET,POST,PATCH,DELETE,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type,Authorization',
    'Access-Control-Allow-Credentials': 'true',
    'Access-Control-Max-Age': '86400',
    'Vary': 'Origin'
  };
}
// حماية CSRF (قرار أسامة 2/1/2027): الكوكي SameSite=None عشان الـAPI على
// دومين تاني، فأي طلب بيغيّر حالة لازم يثبت إنه جاي من الموقع نفسه:
// 1) Origin موجود ولازم يكون من قائمة الموقع، وإلا 403 قبل أي تنفيذ.
// 2) Content-Type لازم application/json، فالطلب البسيط text/plain من موقع
//    غريب (اللي بيعدي من غير preflight) بيترفض.
// من غير Origin: مسموح بس لو مفيش كوكي جلسة (دخول/تسجيل/عميل API بتوكن
// Bearer في هيدر مخصص، وده مش قابل لـCSRF). كوكي من غير Origin = رفض.
function csrfCheck(request, env, origin) {
  if (!['POST', 'PATCH', 'PUT', 'DELETE'].includes(request.method)) return null;
  if (!new URL(request.url).pathname.startsWith('/api/')) return null;
  const deny = () => json(env, origin, { ok: false, error: 'طلب مرفوض لأسباب أمنية.' }, 403);
  if (origin) { if (!isAllowedOrigin(env, origin)) return deny(); }
  else if (/(?:^|;\s*)qwafel_session=/.test(request.headers.get('Cookie') || '')) return deny();
  const ct = (request.headers.get('Content-Type') || '').split(';')[0].trim().toLowerCase();
  if (ct !== 'application/json') return deny();
  return null;
}
function securityHeaders() {
  return {
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'no-referrer',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
    'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
    'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
    'Cross-Origin-Resource-Policy': 'cross-origin',
  };
}
function json(env, origin, body, status = 200, cache = 'no-store', extraHeaders = {}) {
  return new Response(JSON.stringify(body), { status, headers: {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': cache,
    ...securityHeaders(), ...cors(env, origin), ...extraHeaders } });
}
function stripHeavyImages(value, depth = 0) {
  if (depth > 6 || value === null || typeof value !== 'object') return value;
  if (Array.isArray(value)) { for (let i = 0; i < value.length; i++) value[i] = stripHeavyImages(value[i], depth + 1); return value; }
  for (const k of Object.keys(value)) {
    const v = value[k];
    if (typeof v === 'string' && v.length > 10000 && v.startsWith('data:image/')) {
      console.warn('stripHeavyImages: removed heavy image from field', k, v.length);
      value[k] = null;
    } else if (v && typeof v === 'object') value[k] = stripHeavyImages(v, depth + 1);
  }
  return value;
}
async function body(request) {
  const len = Number(request.headers.get('Content-Length') || 0);
  if (len > 1200000) throw httpError('البيانات كبيرة زيادة.', 413);
  const text = await request.text().catch(() => '');
  if (text.length > 1200000) throw httpError('البيانات كبيرة زيادة.', 413);
  try { return JSON.parse(text); } catch { throw httpError('بيانات غير صحيحة.'); }
}
const clientIp = (request) => request.headers.get('CF-Connecting-IP') || 'unknown';
// اشتراكات الإشعارات: روابط خدمات Push الرسمية للمتصفحات بس،
// عشان السيرفر ما يبعتش طلبات لعناوين غريبة حد يزرعها في اشتراك مزيف.
const PUSH_HOSTS = new Set(['fcm.googleapis.com','updates.push.services.mozilla.com','web.push.apple.com']);
function validPushEndpoint(endpoint) {
  let u; try { u = new URL(endpoint); } catch { return false; }
  if (u.protocol !== 'https:' || u.username || u.password) return false;
  return PUSH_HOSTS.has(u.hostname) || u.hostname.endsWith('.notify.windows.com') || u.hostname.endsWith('.push.apple.com');
}
const COMMON_PASSWORD = /^(123456|12345678|123456789|password|qwerty|111111|000000|abcdef|iloveyou|admin123)$/i;
function httpError(message, status = 400) { const e = new Error(message); e.status = status; return e; }
const clean = (v, max = 200) => String(v ?? '').trim().slice(0, max);
function normalizePhone(v) {
  let d = String(v || '').replace(/\D/g, '');
  if (d.startsWith('0020')) d = d.slice(4);
  else if (d.startsWith('20') && d.length === 12) d = d.slice(2);
  if (d.length === 10 && d.startsWith('1')) d = '0' + d;
  return d;
}

async function register(request, env) {
  await rateLimit(env, `register:${clientIp(request)}`, 8);
  const b = await body(request);
  const name = clean(b.name, 120), phone = normalizePhone(b.phone), email = clean(b.email, 160).toLowerCase();
  const password = String(b.password || ''), committee = canonicalCommittee(clean(b.committee, 80));
  const emergencyPhone = normalizePhone(b.emergencyPhone);
  if (name.length < 3) throw httpError('اكتب الاسم بالكامل.');
  if (!/^01\d{9}$/.test(phone)) throw httpError('رقم الموبايل مش صحيح.');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw httpError('الإيميل مش صحيح.');
  // إيميل الأدمن ممنوع يتسجل بيه حساب متطوع جديد (قفل ثغرة تبديل الجلسة بالإيميل).
  const adminEmail = await env.DB.prepare('SELECT id FROM admins WHERE lower(email)=? LIMIT 1').bind(email).first().catch(() => null);
  if (adminEmail) throw httpError('الإيميل ده مش متاح للتسجيل. لو إنت من البورد ومحتاج حساب متطوع، كلّم الإدارة.');
  if (password.length < 6 || password.length > 128) throw httpError('الباسورد لازم يكون 6 حروف أو أرقام على الأقل.');
  if (/^(123456|12345678|password|qwerty|111111|000000|abcdef|iloveyou|admin123)$/i.test(password)) throw httpError('الباسورد ده سهل زيادة، اختار واحد أصعب.');
  if (!COMMITTEES.includes(committee)) throw httpError('اختار لجنة صحيحة.');
  if (FULL_COMMITTEES.includes(committee)) throw httpError(`لجنة ${committee} مكتملة حاليًا والتسجيل فيها مقفول. اختار لجنة تانية.`);
  const governorate = clean(b.governorate, 80);
  if (!['القاهرة', 'الجيزة'].includes(governorate)) throw httpError('التسجيل لسكان القاهرة والجيزة بس.');
  const birthDate = clean(b.birthDate, 20);
  const todayCairo = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo' }).format(new Date());
  const bdCheck = /^\d{4}-\d{2}-\d{2}$/.test(birthDate) ? new Date(`${birthDate}T00:00:00Z`) : null;
  const birthYear = Number(birthDate.slice(0, 4)), currentYear = Number(todayCairo.slice(0, 4));
  if (!bdCheck || isNaN(bdCheck.getTime()) || bdCheck.toISOString().slice(0, 10) !== birthDate
      || birthDate > todayCairo || birthYear < currentYear - 89)
    throw httpError('تاريخ الميلاد مش صحيح، راجع اليوم والشهر والسنة.');
  if (!clean(b.emergencyName, 120) || !/^01\d{9}$/.test(emergencyPhone)) throw httpError('اكتب اسم ورقم قريب للطوارئ.');
  const idPhoto=validPhoto(b.idPhoto,'صورة البطاقة'), personalPhoto=validPhoto(b.personalPhoto,'الصورة الشخصية');
  const isReturning = b.isReturningVolunteer===true || b.isReturningVolunteer==='yes' || b.isReturningVolunteer==='true' || b.isReturningVolunteer===1;
  // الجديد لازم يحضر انترفيو آخر سبت من الشهر قبل أي تقديم.
  // القديم اللي حضر قبل كده بيطلب تخطي، والتخطي ما بيتمش غير باعتماد الأدمن.
  const interviewStatus = isReturning ? 'skip_pending' : 'required';
  await rateLimit(env, `register-id:${await sha256(phone + '|' + email)}`, 5);
  const hash = await hashPassword(password);
  try {
    const result = await env.DB.prepare(`INSERT INTO volunteers
      (name,birth_date,phone,email,password_hash,nationality,governorate,address,college,committee,experience,tshirt,wants_to_learn,heard_from,emergency_name,emergency_relation,emergency_phone,availability,has_health_issue,health_issue_details,travel_issue,travel_issue_details,goals,id_photo,personal_photo,is_returning_volunteer,interview_status)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`)
      .bind(name, birthDate, phone, email, hash, clean(b.nationality,80)||'مصرية', governorate, clean(b.address), clean(b.college,160), committee, clean(b.experience,500), clean(b.tshirt,20), clean(b.wantsToLearn,500), clean(b.heardFrom), clean(b.emergencyName,120), clean(b.emergencyRelation,80), emergencyPhone, clean(b.availability,300), b.hasHealthIssue?1:0, clean(b.healthIssueDetails,500), clean(b.travelIssue,30)||'none', clean(b.travelIssueDetails,500), clean(b.goals,1000), idPhoto, personalPhoto, isReturning?1:0, interviewStatus).run();
    const row = await env.DB.prepare('SELECT * FROM volunteers WHERE id=?').bind(result.meta.last_row_id).first();
    await bumpMetric(env, 'register_submit_success', metricSource(b.source)).catch(() => {});
    const token = await createSession(env, 'volunteer', row.id);
    return { token, profile: profile(row, false), __headers: { 'Set-Cookie': sessionCookie(token) } };
  } catch (e) {
    if (String(e.message).includes('UNIQUE')) throw httpError('الرقم أو الإيميل مسجل قبل كده. جرّب تسجيل الدخول أو كلّم الإدارة.');
    throw e;
  }
}

async function login(request, env, type) {
  const b = await body(request);
  const identifier = clean(b.identifier || b.email, 160), password = String(b.password || '');
  if (!identifier || !password) throw httpError('بيانات الدخول مش صحيحة.', 401);
  await rateLimit(env, `${type}:${identifier.toLowerCase()}`);
  await rateLimit(env, `${type}-ip:${clientIp(request)}`, 30);
  let row;
  if (type === 'admin') {
    row = await env.DB.prepare('SELECT * FROM admins WHERE lower(email)=?').bind(identifier.toLowerCase()).first();
  } else {
    row = await env.DB.prepare('SELECT * FROM volunteers WHERE phone=? OR lower(email)=? OR lower(name)=?')
      .bind(normalizePhone(identifier), identifier.toLowerCase(), identifier.toLowerCase()).first();
  }
  const ok = row ? await verifyPassword(password, row.password_hash)
    : await verifyPassword(password, 'pbkdf2$100000$AAAAAAAAAAAAAAAAAAAAAA==$AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=');
  if (!row || !ok) throw httpError('بيانات الدخول مش صحيحة.', 401);
  // الصفحة الإدارية لقادة الفرع (ليدر ونائب) وبورد HR بس (قرار أسامة 2/1/2027).
  if (type === 'admin' && !adminScope(row).all)
    throw httpError('الصفحة الإدارية لقادة الفرع وبورد HR بس.', 403);
  if (type === 'admin' && row.mfa_enabled) {
    const code = clean(b.mfaCode, 32).replace(/[\s-]/g,'');
    if (!code) throw httpError('اكتب كود التحقق من تطبيق المصادقة.', 401);
    await rateLimit(env, `mfa:${row.id}`, 10);
    if (!(await verifyTotp(row.mfa_secret, code)) && !(await consumeRecoveryCode(env, row, code)))
      throw httpError('كود التحقق مش صحيح.', 401);
  }
  const token = await createSession(env, type, row.id);
  return type === 'admin'
    ? { token, admin: adminProfile(row), __headers: { 'Set-Cookie': sessionCookie(token) } }
    : { token, profile: profile(await withPenaltyInfo(env,row), false), __headers: { 'Set-Cookie': sessionCookie(token) } };
}

async function me(request, env, url) {
  const session = await requireSession(request, env, 'volunteer');
  const row = await env.DB.prepare('SELECT * FROM volunteers WHERE id=?').bind(session.subject_id).first();
  if (!row) throw httpError('الجلسة انتهت.', 401);
  const wantPhoto = url && url.searchParams.get('photo') === '1';
  return { profile: profile(await withPenaltyInfo(env,row), wantPhoto) };
}

// بورد أي لجنة غير HR وقادة الفرع يشوف متطوعين لجنته بس، من جوه بوابته
// كمتطوع ومن غير صفحة إدارية تانية (قرار أسامة 2/1/2027). الصفحة الإدارية
// نفسها تفضل لقادة الفرع وبورد HR بس. عرض بس بالمعلومات اللي قائد اللجنة
// ممكن يحتاجها عن متطوعينه (قرار أسامة 2/1/2027): اسم ورقم وحالة وانترفيو
// وسن ومحافظة وكلية وإتاحة وخبرة ومقاس تيشيرت ومشاركات وغياب وحظر وتاريخ
// تسجيل ورتبة بورد لو بورد. من غير بيانات حساسة: بطاقة/صحة/عنوان/طوارئ/
// إيميل/تاريخ ميلاد كامل/تقييم/ملاحظة إدارية، ومن غير أي إجراء إداري من هنا.
// اللجنة بتتحدد من سجل البورد بنفس الإيميل في السيرفر، مش من طلب العميل،
// فمفيش طريقة يطلب لجنة غير لجنته.
async function myCommitteeVolunteers(request, env, url) {
  const session = await requireSession(request, env, 'volunteer');
  const meRow = await env.DB.prepare('SELECT id,email,status FROM volunteers WHERE id=?').bind(session.subject_id).first();
  if (!meRow) throw httpError('الجلسة انتهت.', 401);
  if (meRow.status !== 'approved') throw httpError('الحساب ده مش معتمد.', 403);
  const admin = await env.DB.prepare('SELECT role,committee FROM admins WHERE lower(email)=lower(?) LIMIT 1').bind(meRow.email).first();
  const committee = admin ? canonicalCommittee(admin.committee) : null;
  if (!admin || (admin.role || 'board') !== 'board' || !committee || committee === HR_COMMITTEE || !COMMITTEES.includes(committee))
    throw httpError('دي لبورد اللجان بس.', 403);
  const legacy = Object.keys(LEGACY_COMMITTEES).find(k => LEGACY_COMMITTEES[k] === committee);
  const q = `%${clean(url.searchParams.get('q'), 80)}%`;
  const sql = `SELECT id,name,phone,committee,status,interview_status,birth_date,governorate,college,availability,experience,tshirt,absence_count,ban_events_remaining,created_at,
    (SELECT COUNT(*) FROM applications a WHERE a.volunteer_id=volunteers.id AND a.status='approved' AND COALESCE(a.attendance,'')<>'absent') participation_count,
    (SELECT board_rank FROM admins WHERE lower(admins.email)=lower(volunteers.email) AND admins.role='board' LIMIT 1) board_rank
    FROM volunteers
    WHERE committee IN (${legacy ? '?,?' : '?'}) AND (name LIKE ? OR phone LIKE ?)
    ORDER BY name ASC LIMIT 1000`;
  const binds = legacy ? [committee, legacy, q, q] : [committee, q, q];
  const { results } = await env.DB.prepare(sql).bind(...binds).all();
  const today = new Date(new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo' }).format(new Date()) + 'T00:00:00Z');
  const ageOf = (bd) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(bd || '')) return null;
    const b = new Date(`${bd}T00:00:00Z`);
    if (isNaN(b.getTime()) || b > today) return null;
    let age = today.getUTCFullYear() - b.getUTCFullYear();
    if (today.getUTCMonth() < b.getUTCMonth() || (today.getUTCMonth() === b.getUTCMonth() && today.getUTCDate() < b.getUTCDate())) age--;
    return age >= 0 && age < 100 ? age : null;
  };
  return { committee, volunteers: results.map(v => ({
    id: v.id, name: v.name, phone: v.phone, committee: canonicalCommittee(v.committee),
    status: v.status, interviewStatus: v.interview_status || 'exempt',
    age: ageOf(v.birth_date), governorate: v.governorate || null, college: v.college || null,
    availability: v.availability || null, experience: v.experience || null, tshirt: v.tshirt || null,
    participationCount: v.participation_count || 0, absenceCount: v.absence_count || 0,
    banEventsRemaining: v.ban_events_remaining || 0,
    createdAt: v.created_at ? String(v.created_at).slice(0, 10) : null,
    boardRank: v.board_rank || null,
  })) };
}


// تعديل المتطوع لبياناته من بروفايله: بياناته هو بس (من الجلسة)،
// وحالة الحساب والانترفيو والعقوبات والتقييم مش قابلة للتعديل من هنا.
async function updateMe(request, env) {
  const session = await requireSession(request, env, 'volunteer');
  await rateLimit(env, `update-me:${session.subject_id}`, 30);
  const row = await env.DB.prepare('SELECT * FROM volunteers WHERE id=?').bind(session.subject_id).first();
  if (!row) throw httpError('الجلسة انتهت.', 401);
  const b = await body(request);
  const has = (k) => Object.prototype.hasOwnProperty.call(b, k);
  const name = has('name') ? clean(b.name, 120) : row.name;
  const phone = has('phone') ? normalizePhone(b.phone) : row.phone;
  // الإيميل ما بيتعدلش نهائيًا (قرار أسامة 2/1/2027): أي محاولة تغييره
  // بتترفض كلها، عشان ما يبقاش باب لانتحال حساب أدمن بتبديل الجلسة.
  const email = row.email;
  if (has('email') && clean(b.email, 160).toLowerCase() !== String(row.email || '').toLowerCase())
    throw httpError('الإيميل ما بيتعدلش.');
  const committee = has('committee') ? canonicalCommittee(clean(b.committee, 80)) : canonicalCommittee(row.committee);
  const governorate = has('governorate') ? clean(b.governorate, 80) : row.governorate;
  const birthDate = has('birthDate') ? clean(b.birthDate, 20) : row.birth_date;
  const emergencyPhone = has('emergencyPhone') ? normalizePhone(b.emergencyPhone) : row.emergency_phone;
  const emergencyName = has('emergencyName') ? clean(b.emergencyName, 120) : row.emergency_name;
  if (name.length < 3) throw httpError('اكتب الاسم بالكامل.');
  if (!/^01\d{9}$/.test(phone)) throw httpError('رقم الموبايل مش صحيح.');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw httpError('الإيميل مش صحيح.');
  if (!COMMITTEES.includes(committee)) throw httpError('اختار لجنة صحيحة.');
  if (committee !== canonicalCommittee(row.committee) && FULL_COMMITTEES.includes(committee))
    throw httpError(`لجنة ${committee} مكتملة حاليًا. اختار لجنة تانية.`);
  if (!['القاهرة', 'الجيزة'].includes(governorate)) throw httpError('التسجيل لسكان القاهرة والجيزة بس.');
  const todayCairo = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo' }).format(new Date());
  const bdCheck = /^\d{4}-\d{2}-\d{2}$/.test(birthDate || '') ? new Date(`${birthDate}T00:00:00Z`) : null;
  if (!bdCheck || isNaN(bdCheck.getTime()) || bdCheck.toISOString().slice(0, 10) !== birthDate
      || birthDate > todayCairo || Number(birthDate.slice(0, 4)) < Number(todayCairo.slice(0, 4)) - 89)
    throw httpError('تاريخ الميلاد مش صحيح، راجع اليوم والشهر والسنة.');
  if (!emergencyName || !/^01\d{9}$/.test(emergencyPhone || '')) throw httpError('اكتب اسم ورقم قريب للطوارئ.');
  const travelIssue = has('travelIssue') ? (clean(b.travelIssue, 30) || 'none') : (row.travel_issue || 'none');
  if (!['none', 'camps_only', 'all'].includes(travelIssue)) throw httpError('اختيار مشكلة السفر مش صحيح.');
  const idPhoto = b.idPhoto ? validPhoto(b.idPhoto, 'صورة البطاقة') : row.id_photo;
  const personalPhoto = b.personalPhoto ? validPhoto(b.personalPhoto, 'الصورة الشخصية') : row.personal_photo;
  // تغيير الباسورد لبورد HR بس (قرار أسامة 2/1/2027): المتطوع نفسه ما يغيّرش باسورده من هنا.
  if (b.newPassword || b.currentPassword)
    throw httpError('تغيير الباسورد من بورد HR بس. كلّم واتساب الفرع.', 403);
  const pick = (k, col, max) => has(k) ? clean(b[k], max) : row[col];
  // التعديل ما بيتنفذش مباشرة: بيتبعت طلب للإدارة، والبيانات الحالية تفضل
  // زي ما هي لحد ما الإدارة توافق. الإيميل والباسورد ما بيتعدلوش من هنا أصلًا.
  const next = {
    name, birth_date: birthDate, phone,
    nationality: pick('nationality','nationality',80) || 'مصرية', governorate,
    address: pick('address','address',200), college: pick('college','college',160), committee,
    experience: pick('experience','experience',500), tshirt: pick('tshirt','tshirt',20),
    wants_to_learn: pick('wantsToLearn','wants_to_learn',500), heard_from: pick('heardFrom','heard_from',200),
    emergency_name: emergencyName, emergency_relation: pick('emergencyRelation','emergency_relation',80),
    emergency_phone: emergencyPhone, availability: pick('availability','availability',300),
    has_health_issue: has('hasHealthIssue') ? (b.hasHealthIssue === true || b.hasHealthIssue === 'yes' || b.hasHealthIssue === 1 ? 1 : 0) : row.has_health_issue,
    health_issue_details: pick('healthIssueDetails','health_issue_details',500), travel_issue: travelIssue,
    travel_issue_details: pick('travelIssueDetails','travel_issue_details',500), goals: pick('goals','goals',1000),
    id_photo: idPhoto, personal_photo: personalPhoto,
  };
  const changes = {};
  for (const [col, val] of Object.entries(next)) {
    const cur = col === 'committee' ? canonicalCommittee(row.committee) : row[col];
    if (String(val ?? '') !== String(cur ?? '')) changes[col] = val;
  }
  if (!Object.keys(changes).length) {
    const updated = await env.DB.prepare('SELECT * FROM volunteers WHERE id=?').bind(row.id).first();
    return { profile: profile(await withPenaltyInfo(env, updated), false), editRequest: null,
      message: 'مفيش تعديلات جديدة.' };
  }
  await ensureProfileEditTable(env);
  // طلب واحد معلّق لكل متطوع: الطلب الجديد بيبدّل القديم.
  await env.DB.prepare("DELETE FROM profile_edit_requests WHERE volunteer_id=? AND status='pending'").bind(row.id).run();
  await env.DB.prepare('INSERT INTO profile_edit_requests(volunteer_id,changes) VALUES(?,?)')
    .bind(row.id, JSON.stringify(changes)).run();
  const updated = await env.DB.prepare('SELECT * FROM volunteers WHERE id=?').bind(row.id).first();
  return { profile: profile(await withPenaltyInfo(env, updated), false),
    editRequest: { status: 'pending', fields: Object.keys(changes) },
    message: 'طلب تعديل بياناتك اتبعت للإدارة، والبيانات الحالية هتفضل زي ما هي لحد ما الإدارة توافق.' };
}

async function ensureProfileEditTable(env){
  await env.DB.prepare(`CREATE TABLE IF NOT EXISTS profile_edit_requests(id INTEGER PRIMARY KEY AUTOINCREMENT,volunteer_id INTEGER NOT NULL,changes TEXT NOT NULL,status TEXT NOT NULL DEFAULT 'pending',created_at TEXT NOT NULL DEFAULT(datetime('now')),decided_at TEXT,decided_by INTEGER)`).run();
}
const EDITABLE_COLUMNS = ['name','birth_date','phone','nationality','governorate','address','college','committee','experience','tshirt','wants_to_learn','heard_from','emergency_name','emergency_relation','emergency_phone','availability','has_health_issue','health_issue_details','travel_issue','travel_issue_details','goals','id_photo','personal_photo'];
async function adminProfileEditRequests(request, env){
  const me = await requireAdmin(request, env); const scope = adminScope(me);
  await ensureProfileEditTable(env);
  const rows = (await env.DB.prepare(`SELECT r.id,r.volunteer_id,r.changes,r.created_at,
      v.name volunteer_name,v.phone volunteer_phone,v.email volunteer_email,v.committee volunteer_committee
    FROM profile_edit_requests r JOIN volunteers v ON v.id=r.volunteer_id
    WHERE r.status='pending' ORDER BY r.id ASC LIMIT 200`).all()).results;
  const visible = scope.all ? rows : rows.filter(r => canonicalCommittee(r.volunteer_committee) === scope.committee);
  return { requests: visible.map(r => {
    let changes = {}; try { changes = JSON.parse(r.changes || '{}'); } catch {}
    // الصور ما بتتبعتش في القائمة (تقيلة)؛ بيبان بس إنها اتغيّرت.
    const safe = {};
    for (const [k, v] of Object.entries(changes)) {
      if (k === 'email') continue; // الإيميل ما بيتعدلش؛ أي طلب قديم فيه تغيير إيميل بيتم تجاهله
      safe[k] = (k === 'id_photo' || k === 'personal_photo') ? 'صورة جديدة' : v;
    }
    return { id: r.id, volunteerId: r.volunteer_id, volunteerName: r.volunteer_name,
      volunteerPhone: r.volunteer_phone, volunteerEmail: r.volunteer_email,
      volunteerCommittee: canonicalCommittee(r.volunteer_committee),
      changes: safe, createdAt: r.created_at };
  }) };
}
async function adminDecideProfileEdit(request, env){
  const me = await requireAdmin(request, env); const scope = adminScope(me);
  await ensureProfileEditTable(env);
  const b = await body(request);
  const action = b.action === 'approve' ? 'approve' : b.action === 'reject' ? 'reject' : '';
  if (!action) throw httpError('طلب مش صحيح.');
  const req = await env.DB.prepare(`SELECT r.*,v.committee volunteer_committee,v.email volunteer_email
    FROM profile_edit_requests r JOIN volunteers v ON v.id=r.volunteer_id WHERE r.id=?`)
    .bind(Number(b.id)).first();
  if (!req) throw httpError('طلب التعديل مش موجود.', 404);
  if (!scope.all && canonicalCommittee(req.volunteer_committee) !== scope.committee)
    throw httpError('الطلب ده مش للجنتك.', 403);
  assertNotSelf(me, req.volunteer_email);
  if (req.status !== 'pending') throw httpError('الطلب ده اتقرر فيه قبل كده.', 409);
  if (action === 'approve') {
    let changes = {}; try { changes = JSON.parse(req.changes || '{}'); } catch {}
    const cols = EDITABLE_COLUMNS.filter(c => Object.prototype.hasOwnProperty.call(changes, c));
    if (cols.length) {
      try {
        await env.DB.prepare(`UPDATE volunteers SET ${cols.map(c => `${c}=?`).join(',')} WHERE id=?`)
          .bind(...cols.map(c => changes[c]), req.volunteer_id).run();
      } catch (e) {
        if (String(e.message).includes('UNIQUE'))
          throw httpError('الرقم المطلوب مسجل لحساب تاني، فالطلب ما اتنفذش.');
        throw e;
      }
    }
  }
  await env.DB.prepare("UPDATE profile_edit_requests SET status=?,decided_at=datetime('now'),decided_by=? WHERE id=?")
    .bind(action === 'approve' ? 'approved' : 'rejected', me.id, req.id).run();
  return { decided: true, status: action === 'approve' ? 'approved' : 'rejected' };
}

async function bootstrapAdmin(request, env) {
  const b = await body(request);
  await rateLimit(env, `bootstrap:${clientIp(request)}`, 5);
  if (!env.ADMIN_BOOTSTRAP_TOKEN || !timingSafeEqual(String(b.token || ''), env.ADMIN_BOOTSTRAP_TOKEN)) throw httpError('غير مصرح.', 403);
  const count = await env.DB.prepare('SELECT COUNT(*) AS c FROM admins').first();
  if (count.c > 0) throw httpError('الأدمن اتعمل قبل كده.', 409);
  const name = clean(b.name,120), email = clean(b.email,160).toLowerCase(), password = String(b.password || '');
  if (name.length < 3 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 10) {
    throw httpError('اكتب اسم وإيميل صحيح وباسورد 10 حروف على الأقل.');
  }
  await env.DB.prepare("INSERT INTO admins(name,email,password_hash,role) VALUES(?,?,?,'board')")
    .bind(name, email, await hashPassword(password)).run();
  return { created: true };
}

function validPhoto(v,label){
 const s=String(v||'');
 if(!s) throw httpError(`ارفع ${label}.`);
 const m=s.match(/^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/);
 if(!m || s.length>380000) throw httpError(`${label} كبيرة أو صيغتها مش صحيحة. جرّب صورة أصغر.`);
 let bytes; try{ bytes=unb64(m[1]); }catch{ throw httpError(`${label} صيغتها مش صحيحة. جرّب صورة تانية.`); }
 // تحقق من بصمة JPEG الفعلية لا النوع المعلن، وشيل بيانات EXIF/التعليقات قبل الحفظ.
 if(bytes.length<4 || bytes[0]!==0xff || bytes[1]!==0xd8 || bytes[bytes.length-2]!==0xff || bytes[bytes.length-1]!==0xd9)
   throw httpError(`${label} صيغتها مش صحيحة. جرّب صورة تانية.`);
 const out=[0xff,0xd8]; let i=2, dims=null;
 while(i+3<bytes.length){
   if(bytes[i]!==0xff) throw httpError(`${label} صيغتها مش صحيحة. جرّب صورة تانية.`);
   const marker=bytes[i+1];
   if(marker===0xda){ for(let j=i;j<bytes.length;j++) out.push(bytes[j]); i=bytes.length; break; } // SOS: باقي الصورة كما هو
   const len=(bytes[i+2]<<8)|bytes[i+3];
   if(len<2 || i+2+len>bytes.length) throw httpError(`${label} صيغتها مش صحيحة. جرّب صورة تانية.`);
   if(marker>=0xc0 && marker<=0xcf && marker!==0xc4 && marker!==0xc8 && marker!==0xcc && len>=7)
     dims={h:(bytes[i+5]<<8)|bytes[i+6], w:(bytes[i+7]<<8)|bytes[i+8]};
   const isMetadata=(marker>=0xe1 && marker<=0xef) || marker===0xfe; // APP1..APP15 (EXIF/XMP) + COM
   if(!isMetadata) for(let j=i;j<i+2+len;j++) out.push(bytes[j]);
   i+=2+len;
 }
 if(!dims || dims.w<50 || dims.h<50 || dims.w>4000 || dims.h>4000)
   throw httpError(`${label} أبعادها مش مناسبة. جرّب صورة أوضح وأصغر.`);
 return 'data:image/jpeg;base64,'+b64(new Uint8Array(out));
}
// عدّادات مجهّلة مجمّعة بس: حدث + مصدر عام + يوم، من غير أي بيانات شخصية أو IP.
const METRIC_EVENTS=new Set(['register_open','register_step_1','register_step_2','register_step_3','register_submit_success']);
const metricSource=(v)=>['facebook','whatsapp','instagram','direct','other'].includes(String(v||''))?String(v):'direct';
async function bumpMetric(env,event,source){
 await env.DB.prepare(`CREATE TABLE IF NOT EXISTS metric_counters(day TEXT NOT NULL,event TEXT NOT NULL,source TEXT NOT NULL,count INTEGER NOT NULL DEFAULT 0,PRIMARY KEY(day,event,source))`).run();
 await env.DB.prepare(`INSERT INTO metric_counters(day,event,source,count) VALUES(date('now'),?,?,1) ON CONFLICT(day,event,source) DO UPDATE SET count=count+1`).bind(event,source).run();
}
async function metricEvent(request,env){
 await rateLimit(env,`metric:${clientIp(request)}`,60);
 const b=await body(request);
 const event=clean(b.event,40);
 if(!METRIC_EVENTS.has(event) || event==='register_submit_success') throw httpError('حدث غير صحيح.');
 await bumpMetric(env,event,metricSource(b.source));
 return { counted:true };
}
async function adminVolunteerPhotos(request, env, url) {
  await requireVolunteerScope(request, env, url.searchParams.get('id'));
  const row=await env.DB.prepare('SELECT id_photo,personal_photo FROM volunteers WHERE id=?').bind(Number(url.searchParams.get('id'))).first();
  return {idPhoto:row.id_photo||null,personalPhoto:row.personal_photo||null};
}
async function adminVolunteers(request, env, url) {
  const me = await requireAdmin(request, env);
  const scope = adminScope(me);
  // أدمن المشروع (قائد الإيفنت/ليدر القافلة): اسم ولجنة ورقم بس (قرار أسامة
  // 2/1/2027). حتى لو طلع بره لجنته، مفيش إيميل ولا عنوان ولا صحة ولا طوارئ
  // ولا تقييم ولا ملاحظات. الصفحة الإدارية نفسها لقادة الفرع وبورد HR بس،
  // فده تقليل بيانات في السيرفر نفسه كمان، مش إخفاء من الواجهة.
  if ((me.role || 'board') === 'project') {
    const q = `%${clean(url.searchParams.get('q'), 80)}%`;
    let sql = 'SELECT id,name,committee,phone FROM volunteers WHERE (name LIKE ? OR phone LIKE ? OR committee LIKE ?)';
    const binds = [q, q, q];
    if (scope.committee && COMMITTEES.includes(scope.committee)) {
      const legacy = Object.keys(LEGACY_COMMITTEES).find(k => LEGACY_COMMITTEES[k] === scope.committee);
      sql += legacy ? ' AND committee IN (?,?)' : ' AND committee=?';
      binds.push(scope.committee); if (legacy) binds.push(legacy);
    }
    sql += ' ORDER BY created_at DESC LIMIT 1000';
    const { results } = await env.DB.prepare(sql).bind(...binds).all();
    return { volunteers: results.map(v => ({ id: v.id, name: v.name, committee: canonicalCommittee(v.committee), phone: v.phone })), committeeCounts: {} };
  }
  const status = url.searchParams.get('status') || '';
  const committee = scope.all ? canonicalCommittee(url.searchParams.get('committee') || '') : scope.committee;
  const q = `%${clean(url.searchParams.get('q'), 80)}%`;
  let sql = `SELECT id,name,birth_date,phone,email,nationality,governorate,address,college,committee,experience,tshirt,wants_to_learn,heard_from,emergency_name,emergency_relation,emergency_phone,availability,has_health_issue,health_issue_details,travel_issue,travel_issue_details,goals,status,rating,admin_note,absence_count,ban_events_remaining,ban_after_date,ban_after_event_id,suspended_reason,is_returning_volunteer,interview_status,created_at,(SELECT COUNT(*) FROM applications a WHERE a.volunteer_id=volunteers.id AND a.status='approved' AND COALESCE(a.attendance,'')<>'absent') participation_count,(SELECT role FROM admins WHERE lower(admins.email)=lower(volunteers.email) LIMIT 1) admin_role,(SELECT board_rank FROM admins WHERE lower(admins.email)=lower(volunteers.email) LIMIT 1) admin_board_rank,(SELECT committee FROM admins WHERE lower(admins.email)=lower(volunteers.email) LIMIT 1) admin_committee
             FROM volunteers WHERE (name LIKE ? OR phone LIKE ? OR email LIKE ? OR committee LIKE ?)`;
  const binds = [q,q,q,q];
  if (['pending','approved','rejected','suspended'].includes(status)) { sql += ' AND status=?'; binds.push(status); }
  if (COMMITTEES.includes(committee)) { const legacy = Object.keys(LEGACY_COMMITTEES).find(k => LEGACY_COMMITTEES[k] === committee); sql += legacy ? ' AND committee IN (?,?)' : ' AND committee=?'; binds.push(committee); if (legacy) binds.push(legacy); }
  sql += ' ORDER BY created_at DESC LIMIT 1000';
  const { results } = await env.DB.prepare(sql).bind(...binds).all();
  await Promise.all(results.map(async (r) => {
    if (r.ban_events_remaining > 0 && r.ban_after_date) { const x = await withPenaltyInfo(env, r); Object.assign(r, x); }
    r.rankLabel = r.admin_role ? rankLabelFor({ role: r.admin_role, committee: r.admin_committee, board_rank: r.admin_board_rank }) : 'متطوع';
    r.isBoard = !!r.admin_role; r.bannedEvents = r.bannedEvents || []; r.penaltyLabel = penaltyLabel(r);
  }));
  const counts = scope.all ? (await env.DB.prepare('SELECT committee,COUNT(*) c FROM volunteers GROUP BY committee').all()).results : (await env.DB.prepare('SELECT committee,COUNT(*) c FROM volunteers WHERE committee=? GROUP BY committee').bind(scope.committee).all()).results;
  const committeeCounts = {}; for (const r of counts) committeeCounts[canonicalCommittee(r.committee)] = (committeeCounts[canonicalCommittee(r.committee)] || 0) + r.c;
  return { volunteers: results.map(v => ({ ...v, committee: canonicalCommittee(v.committee) })), committeeCounts };
}

async function adminSetVolunteerRole(request, env) {
  const me = await requireBoard(request, env); requireAllScope(me);
  const b = await body(request);
  const v = await env.DB.prepare('SELECT * FROM volunteers WHERE id=?').bind(Number(b.id)).first();
  if (!v) throw httpError('المتطوع مش موجود.', 404);
  const email = String(v.email || '').toLowerCase();
  assertNotSelf(me, email);
  const existing = await env.DB.prepare('SELECT * FROM admins WHERE lower(email)=?').bind(email).first();
  const makeBoard = b.board === true || b.role === 'board' || b.role === 'project';
  if (!makeBoard) {
    if (!existing) return { adminRole: null };
    if (existing.id === me.id) throw httpError('مش هتقدر تشيل البورد من نفسك وانت داخل بيه.');
    await assertAdminLockoutGuard(env, existing, null);
    await env.DB.prepare("DELETE FROM sessions WHERE subject_type='admin' AND subject_id=?").bind(existing.id).run();
    await env.DB.prepare('DELETE FROM admins WHERE id=?').bind(existing.id).run();
    return { adminRole: null };
  }
  // الترقية للبورد للمتطوع المعتمد بس: الموقوف/المرفوض/اللي لسه قيد المراجعة
  // ما يترقاش، والترقية ما تعتمدوش من ورا الانترفيو أو الإيقاف.
  if (v.status !== 'approved')
    throw httpError(v.status === 'suspended' ? 'المتطوع ده موقوف، ما ينفعش يترقى للبورد وهو موقوف. فك إيقافه واعتمده الأول.' : 'المتطوع ده مش معتمد، ما ينفعش يترقى للبورد قبل اعتماده.', 403);
  const rank = b.rank === 'deputy' ? 'deputy' : 'leader';
  const committeeInput = canonicalCommittee(clean(b.committee, 80));
  // لجنة مكتوبة وغلط ما تتحولش لليدر فرع شامل بالغلط: ارفضها.
  if (committeeInput && (!COMMITTEES.includes(committeeInput) || committeeInput === 'أخرى'))
    throw httpError('اللجنة دي مش صحيحة، اختار لجنة من القائمة أو سيبها فاضية لقائد فرع.');
  const committee = committeeInput || null;
  if (existing && existing.id === me.id && committee && committee !== HR_COMMITTEE)
    throw httpError('مش هتقدر تنزّل صلاحيتك وانت داخل بيها.');
  if (existing) await assertAdminLockoutGuard(env, existing, { role: 'board', committee });
  if (existing) {
    try { await env.DB.prepare('UPDATE admins SET name=?,role=?,committee=?,board_rank=? WHERE id=?').bind(v.name, 'board', committee, rank, existing.id).run(); }
    catch (e) { if (!String(e.message).includes('board_rank')) throw e;
      await env.DB.prepare('UPDATE admins SET name=?,role=?,committee=? WHERE id=?').bind(v.name, 'board', committee, existing.id).run(); }
  } else {
    try { await env.DB.prepare('INSERT INTO admins(name,email,password_hash,role,committee,board_rank) VALUES(?,?,?,?,?,?)').bind(v.name, email, v.password_hash, 'board', committee, rank).run(); }
    catch (e) { if (!String(e.message).includes('board_rank')) throw e;
      await env.DB.prepare('INSERT INTO admins(name,email,password_hash,role,committee) VALUES(?,?,?,?,?)').bind(v.name, email, v.password_hash, 'board', committee).run(); }
  }
  // تغيير دور/لجنة البورد يلغي جلسات إدارته القديمة (إلا جلستك لو بتعدّل نفسك).
  if (existing) await revokeSessions(env, 'admin', existing.id, existing.id === me.id ? bearer(request) : '');
  return { adminRole: 'board', rank, committee };
}

async function adminSetStatus(request, env) {
  const b = await body(request);
  if (!['pending','approved','rejected','suspended'].includes(b.status)) throw httpError('حالة غير صحيحة.');
  const { me, v } = await requireVolunteerScope(request, env, b.id);
  assertNotSelf(me, v.email);
  if (b.status==='approved' && v.interview_status==='required')
    throw httpError(`المتطوع الجديد لازم يسجل في انترفيو آخر سبت من الشهر ويحضره قبل الاعتماد. الانترفيو الجاي ${nextInterviewDate()}. لو حضر فعلًا سجّل حضوره من فعالية الانترفيو أو من زرار «حضر الانترفيو» في ملفه.`);
  // اعتماد الأدمن لمتطوع قديم طلب التخطي = اعتماد تخطي الانترفيو.
  const interviewStatus = (b.status==='approved' && v.interview_status==='skip_pending') ? 'skip_approved' : v.interview_status;
  await env.DB.prepare("UPDATE volunteers SET status=?,interview_status=?,updated_at=datetime('now') WHERE id=?")
    .bind(b.status, interviewStatus, Number(b.id)).run();
  // إيقاف أو رفض الحساب يلغي جلساته فورًا، ولو بورد يلغي جلسات إدارته كمان.
  if (b.status === 'suspended' || b.status === 'rejected') {
    await revokeSessions(env, 'volunteer', Number(b.id));
    await env.DB.prepare("DELETE FROM sessions WHERE subject_type='admin' AND subject_id IN (SELECT id FROM admins WHERE lower(email)=lower(?))").bind(v.email).run().catch(()=>{});
  }
  return { updated: true, interviewStatus };
}

// حذف متطوع نهائيًا (حسابات التجارب/المكررة): بورد HR وليدر الفرع ونوابه بس،
// وممنوع حذف حساب بورد. بيتمسح معاه تقديماته وجلساته وكل بياناته المرتبطة.
async function deleteVolunteerRows(env, id) {
  for (const t of ['email_outbox','applications','feedback','poll_votes','announcement_reads','push_subscriptions'])
    await env.DB.prepare(`DELETE FROM ${t} WHERE volunteer_id=?`).bind(id).run();
  await env.DB.prepare("DELETE FROM sessions WHERE subject_type='volunteer' AND subject_id=?").bind(id).run();
  await env.DB.prepare('DELETE FROM volunteers WHERE id=?').bind(id).run();
}
async function adminDeleteVolunteer(request, env) {
  const me = await requireBoard(request, env); requireAllScope(me);
  const b = await body(request); const id = Number(b.id);
  const v = await env.DB.prepare('SELECT id,name,email FROM volunteers WHERE id=?').bind(id).first();
  if (!v) throw httpError('المتطوع مش موجود.', 404);
  const board = await env.DB.prepare('SELECT id FROM admins WHERE lower(email)=lower(?)').bind(v.email).first();
  if (board) throw httpError('ده حساب بورد، شيله من البورد الأول قبل الحذف.');
  await deleteVolunteerRows(env, id);
  return { deleted: true, id };
}

async function adminSetInterview(request, env) {
  const b = await body(request);
  const { me, v } = await requireVolunteerScope(request, env, b.id);
  assertNotSelf(me, v.email);
  if (b.action==='skip_approve') {
    await env.DB.prepare("UPDATE volunteers SET interview_status='skip_approved',status='approved',updated_at=datetime('now') WHERE id=?").bind(v.id).run();
    return { updated:true, interviewStatus:'skip_approved', status:'approved' };
  }
  if (b.action==='attended') {
    await env.DB.prepare("UPDATE volunteers SET interview_status='attended',status=CASE WHEN status='suspended' THEN status ELSE 'approved' END,updated_at=datetime('now') WHERE id=?").bind(v.id).run();
    return { updated:true, interviewStatus:'attended' };
  }
  if (b.action==='required') {
    await env.DB.prepare("UPDATE volunteers SET interview_status='required',status=CASE WHEN status='approved' THEN 'pending' ELSE status END,updated_at=datetime('now') WHERE id=?").bind(v.id).run();
    return { updated:true, interviewStatus:'required' };
  }
  throw httpError('إجراء انترفيو غير صحيح.');
}

// آخر سبت من الشهر (بتوقيت القاهرة) — ميعاد انترفيو المتطوعين الجدد الثابت.
function lastSaturdayOfMonth(year, monthIndex) {
  const d = new Date(Date.UTC(year, monthIndex + 1, 0));
  while (d.getUTCDay() !== 6) d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
}
// استثناء مرة واحدة بطلب الإدارة: انترفيو 26 ديسمبر 2026 اتنقل لـ22 يناير 2027،
// وهو استثناء مقصود بقرار الإدارة. انترفيو 30 يناير 2027 ملغي بقرار الإدارة،
// فلا يظهر ولا يُنشأ تلقائيًا.
const INTERVIEW_DATE_OVERRIDES = { '2026-12-26': '2027-01-22' };
const INTERVIEW_SKIPPED_DATES = new Set(['2027-01-30']);
const INTERVIEW_EXCEPTION_DESCRIPTION = 'الانترفيو الجمعة 22 يناير 2027 من 1 لـ5 مساءً في فرع فيصل. انترفيو المتطوعين الجدد بيكون آخر سبت من كل شهر، لكن انترفيو الجمعة 22 يناير 2027 استثناء مقصود بقرار الإدارة. مفيش انترفيو يوم السبت 30 يناير 2027 بقرار الإدارة. المتطوع الجديد لازم يسجل في الانترفيو ويحضره قبل ما يقدر يقدم على أي قافلة أو كامب أو إيفنت، وبعد الحضور حسابه بيتعتمد.';
function nextInterviewDate(from = cairoToday()) {
  const [y, m] = from.split('-').map(Number);
  const dates = [];
  for (let i = 0; i < 4; i++) {
    const d = lastSaturdayOfMonth(y, m - 1 + i);
    const date = INTERVIEW_DATE_OVERRIDES[d] || d;
    if (!INTERVIEW_SKIPPED_DATES.has(date)) dates.push(date);
  }
  dates.sort();
  return dates.find(d => d >= from) || dates[dates.length - 1];
}
function interviewCleared(v) {
  return ['attended','skip_approved','exempt'].includes(v?.interview_status || 'exempt');
}
async function ensureInterviewEvents(env) {
  // نقل انترفيو 26 ديسمبر 2026 لـ22 يناير 2027 مرة واحدة، من غير ما نرجع نخلقه.
  const moved = await env.DB.prepare("SELECT id FROM events WHERE kind='interview' AND date='2026-12-26'").first();
  if (moved) {
    const target = await env.DB.prepare("SELECT id FROM events WHERE kind='interview' AND date='2027-01-22'").first();
    if (!target) {
      await env.DB.prepare("UPDATE events SET date='2027-01-22',end_date='2027-01-22' WHERE id=?").bind(moved.id).run();
    } else {
      await env.DB.prepare('UPDATE OR IGNORE applications SET event_id=? WHERE event_id=?').bind(target.id, moved.id).run();
      await env.DB.prepare('DELETE FROM applications WHERE event_id=?').bind(moved.id).run();
      await env.DB.prepare('DELETE FROM events WHERE id=?').bind(moved.id).run();
    }
  }
  // حسم الإدارة: شيل انترفيو 30 يناير 2027 نهائيًا، ووضّح استثناء 22 يناير.
  const cancelled = await env.DB.prepare("SELECT id FROM events WHERE kind='interview' AND date='2027-01-30'").all();
  for (const event of cancelled.results) {
    await env.DB.prepare('DELETE FROM applications WHERE event_id=?').bind(event.id).run();
    await env.DB.prepare('DELETE FROM events WHERE id=?').bind(event.id).run();
  }
  await env.DB.prepare("UPDATE events SET time='1:00–5:00 مساءً',description=? WHERE kind='interview' AND date='2027-01-22'")
    .bind(INTERVIEW_EXCEPTION_DESCRIPTION).run();
  const today = cairoToday();
  const [y, m] = today.split('-').map(Number);
  for (let i = 0; i < 3; i++) {
    const date = lastSaturdayOfMonth(y, m - 1 + i);
    if (date < today || INTERVIEW_DATE_OVERRIDES[date] || INTERVIEW_SKIPPED_DATES.has(date)) continue;
    const exists = await env.DB.prepare("SELECT id FROM events WHERE kind='interview' AND date=?").bind(date).first();
    if (!exists) {
      await env.DB.prepare('INSERT INTO events(title,kind,date,end_date,time,location,description,capacity) VALUES(?,?,?,?,?,?,?,?)')
        .bind('انترفيو المتطوعين الجدد', 'interview', date, date, null, 'فرع فيصل — شارع فيصل، الطوابق، قدام بنزينة غازتك',
          'انترفيو المتطوعين الجدد بيكون آخر سبت من كل شهر. المتطوع الجديد لازم يسجل في الانترفيو ويحضره قبل ما يقدر يقدم على أي قافلة أو كامب أو إيفنت، وبعد الحضور حسابه بيتعتمد.', null).run();
    }
  }
}

async function adminSetRating(request, env) {
  const b = await body(request);
  const { me, v } = await requireVolunteerScope(request, env, b.id);
  assertNotSelf(me, v.email);
  const rating = b.rating === null || b.rating === '' ? null : Number(b.rating);
  if (rating !== null && (!Number.isFinite(rating) || rating < 1 || rating > 5 || Math.round(rating * 2) !== rating * 2)) {
    throw httpError('التقييم لازم يكون من 1 لـ5.');
  }
  const result = await env.DB.prepare("UPDATE volunteers SET rating=?,updated_at=datetime('now') WHERE id=?")
    .bind(rating, Number(b.id)).run();
  if (!result.meta.changes) throw httpError('المتطوع مش موجود.', 404);
  return { updated: true, rating };
}

async function adminSetNote(request, env) {
  const b = await body(request);
  const { me, v } = await requireVolunteerScope(request, env, b.id);
  assertNotSelf(me, v.email);
  const note = clean(b.note, 2000) || null;
  const result = await env.DB.prepare("UPDATE volunteers SET admin_note=?,updated_at=datetime('now') WHERE id=?")
    .bind(note, Number(b.id)).run();
  if (!result.meta.changes) throw httpError('المتطوع مش موجود.', 404);
  return { updated: true, note };
}


const HR_COMMITTEE='الموارد البشرية (HR)';
function adminProfile(row){const scope=adminScope(row);return {id:row.id,name:row.name,email:row.email,role:row.role||'board',roleLabel:scope.all?(scope.committee?'بورد HR':'ليدر الفرع / نائب'):((row.board_rank==='deputy'?'نائب ':'ليدر ')+(scope.committee||'')),committee:canonicalCommittee(row.committee)||null,scopeAll:scope.all,boardRank:row.board_rank||null,mfaEnabled:!!row.mfa_enabled};}
async function requireAdmin(request,env){
 const session=await requireSession(request,env,'admin');
 const row=await env.DB.prepare('SELECT * FROM admins WHERE id=?').bind(session.subject_id).first();
 if(!row) throw httpError('الجلسة انتهت، سجّل دخول تاني.',401);
 // الصفحة الإدارية لقادة الفرع (ليدر ونائب) وبورد HR بس: بورد اللجان وقادة
 // المشاريع ما ليهمش دخول إدارة أصلًا، وجلساتهم القديمة تتلغي.
 if(!adminScope(row).all){
   await env.DB.prepare("DELETE FROM sessions WHERE subject_type='admin' AND subject_id=?").bind(row.id).run().catch(()=>{});
   throw httpError('الصفحة الإدارية لقادة الفرع وبورد HR بس.',403);
 }
 return row;
}
async function requireBoard(request,env){
 const row=await requireAdmin(request,env);
 if((row.role||'board')!=='board') throw httpError('دي صلاحية مسؤول البورد بس.',403);
 return row;
}
// صلاحيات القادة: بورد HR وليدر الفرع ونوابه يشوفوا كل حاجة.
// بورد أي لجنة تانية مسؤول عن لجنته بس. البورد من غير لجنة = ليدر فرع/نائب.
// مسؤول المشروع (قائد الإيفنت) مسؤول عن لجنته بس زي بورد اللجنة.
function adminScope(row){
 const role=row.role||'board'; const committee=canonicalCommittee(row.committee)||null;
 if(role==='board'&&(!committee||committee===HR_COMMITTEE)) return {all:true,committee};
 return {all:false,committee};
}
async function requireVolunteerScope(request,env,id){
 const me=await requireAdmin(request,env); const scope=adminScope(me);
 const v=await env.DB.prepare('SELECT * FROM volunteers WHERE id=?').bind(Number(id)).first();
 if(!v) throw httpError('المتطوع مش موجود.',404);
 if(!scope.all&&canonicalCommittee(v.committee)!==scope.committee) throw httpError('المتطوع ده مش في لجنتك.',403);
 return {me,scope,v};
}
async function requireApplicationScope(request,env,id){
 const me=await requireAdmin(request,env); const scope=adminScope(me);
 const app=await env.DB.prepare('SELECT a.*,v.committee volunteer_committee,v.email volunteer_email FROM applications a JOIN volunteers v ON v.id=a.volunteer_id WHERE a.id=?').bind(Number(id)).first();
 if(!app) throw httpError('طلب التقديم مش موجود.',404);
 if(!scope.all&&canonicalCommittee(app.volunteer_committee)!==scope.committee) throw httpError('الطلب ده مش للجنتك.',403);
 return {me,scope,app};
}
// تعيين وإقالة الكادر والبورد لقادة الفرع (ليدر ونائب) وبورد HR بس (قرار أسامة 2/1/2027).
function requireAllScope(me){const scope=adminScope(me);if(!scope.all)throw httpError('دي صلاحية بورد HR وليدر الفرع ونوابه بس.',403);return scope;}
// منع الإجراءات الذاتية (قرار أسامة 2/1/2027 «حلها»): الإداري ما ينفذش إجراء
// إداري على حسابه هو (اعتماد/فك إيقاف/تخطي انترفيو/تصفير عقوبات/تقييم/حضور/
// اعتماد تقديمه أو طلب تعديله) — لازم إداري تاني يعمله.
function assertNotSelf(me,email){
 if(email&&String(email).toLowerCase()===String(me.email||'').toLowerCase())
  throw httpError('ما تقدرش تنفذ الإجراء ده على حسابك بنفسك، لازم إداري تاني يعمله.',403);
}
// تغيير أي باسورد لبورد HR بس (قرار أسامة 2/1/2027) — مش ليدر الفرع ولا بورد أي لجنة تانية.
function isHrBoard(me){return (me.role||'board')==='board'&&canonicalCommittee(me.committee)===HR_COMMITTEE;}
function requireHrBoard(me){if(!isHrBoard(me))throw httpError('تغيير الباسورد من بورد HR بس.',403);}

// حماية قفل آخر أدمن (2/1/2027): الصفحة الإدارية لقادة الفرع وبورد HR بس،
// فالعدّ على أصحاب الصلاحية الشاملة دول، مش كل البورد (بورد اللجان مالوش
// دخول إدارة أصلًا). ولازم يفضل بورد HR واحد على الأقل لأن تغيير الباسوردات
// لبورد HR بس. أي حذف/شيل/تنزيل/نقل يصفّر أيٍّ منهما بيترفض قبل التنفيذ.
async function assertAdminLockoutGuard(env, target, next) {
  const wasFull = adminScope(target).all, wasHr = isHrBoard(target);
  const nextCommittee = next ? (canonicalCommittee(next.committee) || null) : null;
  const nextFull = !!next && (next.role || 'board') === 'board' && (!nextCommittee || nextCommittee === HR_COMMITTEE);
  const nextHr = !!next && (next.role || 'board') === 'board' && nextCommittee === HR_COMMITTEE;
  if ((!wasFull || nextFull) && (!wasHr || nextHr)) return;
  const rows = (await env.DB.prepare('SELECT role,committee FROM admins').all()).results;
  if (wasFull && !nextFull && rows.filter(r => adminScope(r).all).length <= 1)
    throw httpError('ده آخر أدمن ليه دخول الصفحة الإدارية (قادة الفرع وبورد HR)، مش هينفع يتشال أو يتنزّل قبل ما تعيّن واحد غيره.');
  if (wasHr && !nextHr && rows.filter(r => isHrBoard(r)).length <= 1)
    throw httpError('ده آخر بورد HR، وتغيير الباسوردات من بورد HR بس، فمش هينفع يتشال أو يتنقل قبل ما تعيّن بورد HR غيره.');
}

// ---- تحقق بخطوتين للأدمن (TOTP) ----
const B32='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
function base32Encode(bytes){let bits=0,val=0,out='';for(const b of bytes){val=(val<<8)|b;bits+=8;while(bits>=5){out+=B32[(val>>>(bits-5))&31];bits-=5;}}if(bits>0)out+=B32[(val<<(5-bits))&31];return out;}
function base32Decode(str){let bits=0,val=0;const out=[];for(const c of String(str).toUpperCase().replace(/[^A-Z2-7]/g,'')){val=(val<<5)|B32.indexOf(c);bits+=5;if(bits>=8){out.push((val>>>(bits-8))&255);bits-=8;}}return new Uint8Array(out);}
async function totpCode(secret,counter){
 const key=await crypto.subtle.importKey('raw',base32Decode(secret),{name:'HMAC',hash:'SHA-1'},false,['sign']);
 const msg=new ArrayBuffer(8);new DataView(msg).setUint32(4,counter);
 const sig=new Uint8Array(await crypto.subtle.sign('HMAC',key,msg));
 const off=sig[19]&15;const num=((sig[off]&127)<<24)|(sig[off+1]<<16)|(sig[off+2]<<8)|sig[off+3];
 return String(num%1000000).padStart(6,'0');
}
async function verifyTotp(secret,code){
 if(!secret||!/^\d{6}$/.test(code))return false;
 const counter=Math.floor(Date.now()/30000);
 for(const d of [-1,0,1]) if(timingSafeEqual(await totpCode(secret,counter+d),code))return true;
 return false;
}
async function consumeRecoveryCode(env,row,code){
 let hashes=[];try{hashes=JSON.parse(row.mfa_recovery_hashes||'[]');}catch{}
 const h=await sha256(code.toUpperCase());
 const i=hashes.indexOf(h);if(i<0)return false;
 hashes.splice(i,1);
 await env.DB.prepare('UPDATE admins SET mfa_recovery_hashes=? WHERE id=?').bind(JSON.stringify(hashes),row.id).run();
 return true;
}
async function adminMfaSetup(request,env){
 const me=await requireAdmin(request,env);
 await rateLimit(env,`mfa-setup:${me.id}`,10);
 // إعداد MFA بباسورد الأدمن الحالي (قرار أسامة 2/1/2027): جلسة مسروقة لوحدها
 // ما تقدرش تفعّل MFA المهاجم وتقفل صاحب الحساب.
 const b=await body(request);
 if(!(await verifyPassword(String(b.password||''),me.password_hash)))throw httpError('اكتب باسوردك الحالي عشان تفعّل التحقق بخطوتين.',401);
 if(me.mfa_enabled)throw httpError('التحقق بخطوتين مفعّل أصلًا.');
 const secret=base32Encode(crypto.getRandomValues(new Uint8Array(20)));
 await env.DB.prepare('UPDATE admins SET mfa_pending_secret=? WHERE id=?').bind(secret,me.id).run();
 const label=encodeURIComponent(`قوافل فيصل:${me.email}`);
 return {secret,otpauth:`otpauth://totp/${label}?secret=${secret}&issuer=${encodeURIComponent('قوافل طبية فيصل')}&digits=6&period=30`};
}
async function adminMfaConfirm(request,env){
 const me=await requireAdmin(request,env);
 await rateLimit(env,`mfa-confirm:${me.id}`,10);
 const b=await body(request);
 const code=clean(b.code,16).replace(/\s/g,'');
 if(!(await verifyPassword(String(b.password||''),me.password_hash)))throw httpError('اكتب باسوردك الحالي عشان تأكد تفعيل التحقق بخطوتين.',401);
 if(!me.mfa_pending_secret)throw httpError('ابدأ التفعيل الأول.');
 if(!(await verifyTotp(me.mfa_pending_secret,code)))throw httpError('الكود مش صحيح، جرّب الكود الحالي من التطبيق.');
 const recovery=[];const hashes=[];
 for(let i=0;i<8;i++){const c=base32Encode(crypto.getRandomValues(new Uint8Array(5)));recovery.push(c);hashes.push(await sha256(c));}
 await env.DB.prepare('UPDATE admins SET mfa_secret=?,mfa_pending_secret=NULL,mfa_enabled=1,mfa_recovery_hashes=? WHERE id=?')
  .bind(me.mfa_pending_secret,JSON.stringify(hashes),me.id).run();
 // تفعيل MFA يلغي جلسات الأدمن التانية، الجلسة الحالية بس اللي تكمل.
 await revokeSessions(env,'admin',me.id,bearer(request));
 return {enabled:true,recoveryCodes:recovery};
}
async function adminMfaDisable(request,env){
 const me=await requireAdmin(request,env);
 await rateLimit(env,`mfa-disable:${me.id}`,10);
 const b=await body(request);
 if(!me.mfa_enabled)return {enabled:false};
 if(!(await verifyPassword(String(b.password||''),me.password_hash)))throw httpError('الباسورد مش صحيح.',401);
 const code=clean(b.code,32).replace(/[\s-]/g,'');
 if(!(await verifyTotp(me.mfa_secret,code))&&!(await consumeRecoveryCode(env,me,code)))throw httpError('كود التحقق مش صحيح.',401);
 await env.DB.prepare('UPDATE admins SET mfa_secret=NULL,mfa_pending_secret=NULL,mfa_enabled=0,mfa_recovery_hashes=NULL WHERE id=?').bind(me.id).run();
 await revokeSessions(env,'admin',me.id,bearer(request));
 return {enabled:false};
}
async function adminMe(request,env){const row=await requireAdmin(request,env);const v=await env.DB.prepare('SELECT id FROM volunteers WHERE lower(email)=lower(?) LIMIT 1').bind(row.email).first();return {admin:{...adminProfile(row),hasVolunteer:!!v}};}
async function adminCadre(request,env){
 requireAllScope(await requireBoard(request,env));
 const rows=(await env.DB.prepare('SELECT id,name,email,role,committee,created_at FROM admins ORDER BY CASE role WHEN \'board\' THEN 0 ELSE 1 END,name').all()).results;
 return {cadre:rows.map(adminProfile)};
}
async function adminSaveCadre(request,env){
 const me=await requireBoard(request,env); requireAllScope(me); const b=await body(request);
 if(b.password) requireHrBoard(me); // تعيين/تغيير باسورد الكادر لبورد HR بس
 const name=clean(b.name,120),email=clean(b.email,160).toLowerCase(),role=b.role==='project'?'project':'board';
 const committeeInput=canonicalCommittee(clean(b.committee,80));
 if(committeeInput&&!COMMITTEES.includes(committeeInput)) throw httpError('اللجنة دي مش صحيحة، اختار لجنة من القائمة أو سيبها فاضية لقائد فرع.');
 const committee=committeeInput||null;
 if(name.length<3||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw httpError('اكتب اسم وإيميل صحيح للكادر.');
 // إنشاء كادر بإيميل متطوع موقوف/غير معتمد = ترقية من باب تاني، ممنوعة.
 // وفي التعديل: نقل الكادر لإيميل متطوع غير معتمد ممنوع برضه.
 const linkedVolunteer=await env.DB.prepare('SELECT status FROM volunteers WHERE lower(email)=lower(?) LIMIT 1').bind(email).first();
 if(linkedVolunteer&&linkedVolunteer.status!=='approved'&&(!b.id||email!==String((await env.DB.prepare('SELECT email FROM admins WHERE id=?').bind(Number(b.id)).first())?.email||'').toLowerCase()))
   throw httpError(linkedVolunteer.status==='suspended'?'الإيميل ده لمتطوع موقوف، ما ينفعش يتعمل كادر وهو موقوف.':'الإيميل ده لمتطوع مش معتمد، ما ينفعش يتعمل كادر قبل اعتماده.',403);
 try{
  if(b.id){
   const target=await env.DB.prepare('SELECT * FROM admins WHERE id=?').bind(Number(b.id)).first();
   if(!target) throw httpError('الكادر مش موجود.',404);
   if(target.id===me.id&&adminScope(target).all&&!(role==='board'&&(!committee||committee===HR_COMMITTEE)))
     throw httpError('مش هتقدر تنزّل صلاحيتك وانت داخل بيها.');
   if(target.id===me.id&&(email!==String(target.email||'').toLowerCase()||role!==(target.role||'board')||committee!==(canonicalCommittee(target.committee)||null)))
     throw httpError('ما تقدرش تغيّر دورك أو لجنتك أو إيميلك بنفسك، لازم إداري تاني يعمله.',403);
   await assertAdminLockoutGuard(env,target,{role,committee});
   if(String(b.password||'').length>=10 && !COMMON_PASSWORD.test(String(b.password))){
     const hash=await hashPassword(String(b.password));
     await env.DB.prepare('UPDATE admins SET name=?,email=?,role=?,committee=?,password_hash=? WHERE id=?').bind(name,email,role,committee,hash,Number(b.id)).run();
     // نفس الشخص بحساب متطوع: نفس الباسورد، وجلساته القديمة تتلغي.
     await env.DB.prepare('UPDATE volunteers SET password_hash=? WHERE lower(email)=lower(?)').bind(hash,email).run();
     await env.DB.prepare("DELETE FROM sessions WHERE subject_type='admin' AND subject_id=?").bind(Number(b.id)).run();
     await env.DB.prepare("DELETE FROM sessions WHERE subject_type='volunteer' AND subject_id IN (SELECT id FROM volunteers WHERE lower(email)=lower(?))").bind(email).run();
   }
   else if(b.password) throw httpError('باسورد الكادر لازم يكون 10 حروف أو أرقام على الأقل ومش باسورد مشهور.');
   else {
     await env.DB.prepare('UPDATE admins SET name=?,email=?,role=?,committee=? WHERE id=?').bind(name,email,role,committee,Number(b.id)).run();
     // تعديل دور/لجنة/إيميل الكادر يلغي جلسات إدارته القديمة (إلا جلستك لو نفسك).
     if (email !== String(target.email||'').toLowerCase() || role !== (target.role||'board') || committee !== (canonicalCommittee(target.committee)||null))
       await revokeSessions(env,'admin',Number(b.id),Number(b.id)===me.id?bearer(request):'');
   }
  }else{
   if(String(b.password||'').length<10 || COMMON_PASSWORD.test(String(b.password))) throw httpError('باسورد الكادر لازم يكون 10 حروف أو أرقام على الأقل ومش باسورد مشهور.');
   await env.DB.prepare('INSERT INTO admins(name,email,password_hash,role,committee) VALUES(?,?,?,?,?)').bind(name,email,await hashPassword(String(b.password)),role,committee).run();
  }
 }catch(e){ if(String(e.message).includes('UNIQUE')) throw httpError('الإيميل مستخدم قبل كده.'); throw e; }
 return {saved:true};
}
async function adminDeleteCadre(request,env){
 const me=await requireBoard(request,env); requireAllScope(me); const b=await body(request); const id=Number(b.id);
 if(id===me.id) throw httpError('مش هتقدر تحذف حسابك وانت داخل بيه.');
 const target=await env.DB.prepare('SELECT * FROM admins WHERE id=?').bind(id).first();
 if(!target) throw httpError('الكادر مش موجود.',404);
 await assertAdminLockoutGuard(env,target,null);
 await env.DB.prepare("DELETE FROM sessions WHERE subject_type='admin' AND subject_id=?").bind(id).run();
 await env.DB.prepare('DELETE FROM admins WHERE id=?').bind(id).run();
 return {deleted:true};
}

async function logout(request, env) {
  const token = bearer(request);
  if (token) await env.DB.prepare('DELETE FROM sessions WHERE token_hash=?').bind(await sha256(token)).run();
  return { loggedOut: true, __headers: { 'Set-Cookie': clearSessionCookie } };
}
async function sessionCookieExchange(request, env) {
  const token = bearer(request);
  if (!token) throw httpError('سجّل دخول الأول.', 401);
  const row = await env.DB.prepare('SELECT * FROM sessions WHERE token_hash=? AND expires_at>?')
    .bind(await sha256(token), Date.now()).first();
  if (!row) throw httpError('الجلسة انتهت، سجّل دخول تاني.', 401);
  return { ok: true, type: row.subject_type, __headers: { 'Set-Cookie': sessionCookie(token) } };
}
// تبديل نفس الشخص بين صفحته كمتطوع وصفحته كبورد من غير إعادة دخول:
// الجلسة الحالية تثبت هويته، والحساب التاني لازم يكون بنفس الإيميل.
async function switchSession(request, env) {
  const b = await body(request);
  const to = b.to === 'admin' ? 'admin' : b.to === 'volunteer' ? 'volunteer' : '';
  if (!to) throw httpError('طلب مش صحيح.', 400);
  const token = bearer(request);
  if (!token) throw httpError('سجّل دخول الأول.', 401);
  const session = await env.DB.prepare('SELECT * FROM sessions WHERE token_hash=? AND expires_at>?')
    .bind(await sha256(token), Date.now()).first();
  if (!session) throw httpError('الجلسة انتهت، سجّل دخول تاني.', 401);
  if (session.subject_type === to) throw httpError('إنت أصلًا في الصفحة دي.', 400);
  await rateLimit(env, `switch:${session.subject_type}:${session.subject_id}`, 30);
  const fromTable = session.subject_type === 'admin' ? 'admins' : 'volunteers';
  const me = await env.DB.prepare(`SELECT * FROM ${fromTable} WHERE id=?`).bind(session.subject_id).first();
  if (!me) throw httpError('الجلسة انتهت، سجّل دخول تاني.', 401);
  if (to === 'admin') {
    if (me.status !== 'approved') throw httpError('الحساب ده مش بورد.', 403);
    const admin = await env.DB.prepare('SELECT * FROM admins WHERE lower(email)=lower(?) LIMIT 1').bind(me.email).first();
    if (!admin) throw httpError('الحساب ده مش بورد.', 403);
    if (!adminScope(admin).all) throw httpError('الصفحة الإدارية لقادة الفرع وبورد HR بس.', 403);
    if (admin.mfa_enabled) throw httpError('حساب البورد مفعّل التحقق بخطوتين، سجّل دخول لوحة الإدارة بكود التحقق.', 403);
    const t = await createSession(env, 'admin', admin.id);
    await env.DB.prepare('DELETE FROM sessions WHERE token_hash=?').bind(await sha256(token)).run().catch(()=>{});
    return { token: t, admin: { ...adminProfile(admin), hasVolunteer: true }, __headers: { 'Set-Cookie': sessionCookie(t) } };
  }
  const vol = await env.DB.prepare('SELECT * FROM volunteers WHERE lower(email)=lower(?) LIMIT 1').bind(me.email).first();
  if (!vol) throw httpError('مفيش حساب متطوع بنفس الإيميل.', 404);
  const t = await createSession(env, 'volunteer', vol.id);
  await env.DB.prepare('DELETE FROM sessions WHERE token_hash=?').bind(await sha256(token)).run().catch(()=>{});
  return { token: t, profile: profile(await withPenaltyInfo(env, vol), false), __headers: { 'Set-Cookie': sessionCookie(t) } };
}

// وقاية من تعليق الدخول/التسجيل: الصورة ما ترجعش في أي رد افتراضيًا، بطلب صريح بس.
function profile(row, includePhoto = false) {
  return {
    name: row.name, phone: row.phone, email: row.email, committee: canonicalCommittee(row.committee),
    birthDate: row.birth_date, nationality: row.nationality, governorate: row.governorate,
    address: row.address, college: row.college, experience: row.experience, tshirt: row.tshirt,
    wantsToLearn: row.wants_to_learn, heardFrom: row.heard_from, availability: row.availability,
    hasHealthIssue: !!row.has_health_issue, healthIssueDetails: row.health_issue_details,
    travelIssue: row.travel_issue, travelIssueDetails: row.travel_issue_details, goals: row.goals,
    emergencyName: row.emergency_name, emergencyRelation: row.emergency_relation,
    emergencyPhone: row.emergency_phone, createdAt: row.created_at,
    personalPhoto: includePhoto ? (row.personal_photo || null) : null,
    absenceCount: row.absence_count || 0,
    banEventsRemaining: row.ban_events_remaining || 0,
    bannedEvents: row.bannedEvents || [],
    penaltyLabel: penaltyLabel(row),
    isReturningVolunteer: !!row.is_returning_volunteer,
    interviewStatus: row.interview_status || 'exempt',
    interviewRequired: !interviewCleared(row),
    nextInterviewDate: nextInterviewDate(),
    rankLabel: row.rankLabel || 'متطوع', isBoard: !!row.isBoard,
    isCommitteeBoard: !!row.isCommitteeBoard, boardCommittee: row.boardCommittee || null,
    status: row.status,
    statusLabel: row.status === 'approved' ? 'مقبول' : row.status === 'suspended' ? 'موقوف' : row.status === 'rejected' ? 'مرفوض' : 'قيد المراجعة'
  };
}

function cairoToday(){return new Intl.DateTimeFormat('en-CA',{timeZone:'Africa/Cairo',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());}
function penaltyLabel(row){
 if(row.status==='suspended') return 'الحساب موقوف بسبب تكرار الغياب';
 if((row.ban_events_remaining||0)>0) return `محظور من التقديم في ${row.ban_events_remaining===1?'فعالية واحدة جاية':'فعاليتين جايين'} بسبب الغياب`;
 return '';
}
async function bannedEventRows(env,row){
 if(!row || !(row.ban_events_remaining>0) || !row.ban_after_date) return [];
 const rows=(await env.DB.prepare(`SELECT id,title,date,end_date FROM events WHERE id<>? AND (date>? OR date=?) ORDER BY date ASC,id ASC LIMIT 2`)
  .bind(row.ban_after_event_id||0,row.ban_after_date,row.ban_after_date).all()).results;
 const today=cairoToday();
 return rows.filter(e=>(e.end_date||e.date)>=today);
}
function rankLabelFor(admin){
 if(!admin) return 'متطوع';
 const deputy=admin.board_rank==='deputy';
 const committee=canonicalCommittee(admin.committee)||null;
 if((admin.role||'board')!=='board') return committee?`بورد لجنة ${committee}`:'بورد';
 if(!committee) return deputy?'نائب الفرع':'ليدر الفرع';
 if(committee===HR_COMMITTEE) return deputy?'نائب HR':'ليدر HR';
 return `${deputy?'نائب':'ليدر'} لجنة ${committee}`;
}
async function withPenaltyInfo(env,row){
 if(!row) return row;
 const refreshed=await refreshBan(env,row);
 refreshed.bannedEvents=await bannedEventRows(env,refreshed);
 refreshed.penaltyLabel=penaltyLabel(refreshed);
 // رتبة المتطوع نفسه بس، من سجل الإدارة بنفس الإيميل، من غير كشف بيانات حد تاني
 let admin=null;
 try{admin=await env.DB.prepare('SELECT role,committee,board_rank FROM admins WHERE lower(email)=lower(?) LIMIT 1').bind(refreshed.email).first();}
 catch{try{admin=await env.DB.prepare('SELECT role,committee FROM admins WHERE lower(email)=lower(?) LIMIT 1').bind(refreshed.email).first();}catch{admin=null;}}
 refreshed.rankLabel=rankLabelFor(admin); refreshed.isBoard=!!admin&&adminScope(admin).all; // زر لوحة الإدارة لقادة الفرع وبورد HR بس
 // بورد لجنة (غير HR وقادة الفرع): يشوف متطوعين لجنته جوه بوابته، من غير صفحة إدارية.
 const boardCommittee=admin?canonicalCommittee(admin.committee)||null:null;
 refreshed.isCommitteeBoard=!!admin&&(admin.role||'board')==='board'&&!!boardCommittee&&boardCommittee!==HR_COMMITTEE&&COMMITTEES.includes(boardCommittee);
 refreshed.boardCommittee=refreshed.isCommitteeBoard?boardCommittee:null;
 return refreshed;
}
async function refreshBan(env,row){
 if(!row || !(row.ban_events_remaining>0) || !row.ban_after_date) return row;
 const today=cairoToday();
 const next=(await env.DB.prepare(`SELECT id,title,date,end_date FROM events WHERE id<>? AND (date>? OR date=?) ORDER BY date ASC,id ASC LIMIT 2`)
  .bind(row.ban_after_event_id||0,row.ban_after_date,row.ban_after_date).all()).results;
 const remaining=next.filter(e=>(e.end_date||e.date)>=today).length;
 // If fewer than two later events exist yet, the ban still covers the
 // upcoming event(s) plus the next one to be created.
 const effective=next.length<2 ? Math.max(remaining,2-next.length) : remaining;
 if(effective!==row.ban_events_remaining){
   await env.DB.prepare('UPDATE volunteers SET ban_events_remaining=? WHERE id=?').bind(effective,row.id).run();
   row={...row,ban_events_remaining:effective};
 }
 return row;
}
async function recomputePenalty(env,volunteerId){
 const v=await env.DB.prepare('SELECT * FROM volunteers WHERE id=?').bind(volunteerId).first();
 if(!v) return null;
 const absences=(await env.DB.prepare(`SELECT a.id,a.event_id,e.title,e.date,e.end_date FROM applications a JOIN events e ON e.id=a.event_id WHERE a.volunteer_id=? AND a.status='approved' AND a.attendance='absent' AND a.penalty_applied=1 AND e.kind<>'interview' ORDER BY e.date ASC,e.id ASC,a.id ASC`).bind(volunteerId).all()).results;
 let status=v.status,reason=v.suspended_reason||null,ban=0,afterDate=null,afterEvent=null;
 if(absences.length>=2){
   status='suspended';reason='absence';
 }else{
   if(status==='suspended'&&reason==='absence'){status='approved';reason=null;}
   if(absences.length===1){
     const a=absences[0];afterDate=a.end_date||a.date;afterEvent=a.event_id;
     const next=(await env.DB.prepare(`SELECT id,date,end_date FROM events WHERE id<>? AND (date>? OR date=?) ORDER BY date ASC,id ASC LIMIT 2`).bind(afterEvent,afterDate,afterDate).all()).results;
     const today=cairoToday();
     const notEnded=next.filter(e=>(e.end_date||e.date)>=today).length;
     ban=next.length<2?Math.max(notEnded,2-next.length):notEnded;
   }
 }
 await env.DB.prepare(`UPDATE volunteers SET absence_count=?,ban_events_remaining=?,ban_after_date=?,ban_after_event_id=?,status=?,suspended_reason=?,updated_at=datetime('now') WHERE id=?`)
  .bind(absences.length,ban,afterDate,afterEvent,status,reason,volunteerId).run();
 return withPenaltyInfo(env,await env.DB.prepare('SELECT * FROM volunteers WHERE id=?').bind(volunteerId).first());
}

async function createSession(env, type, id) {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  const token = [...bytes].map(b => b.toString(16).padStart(2,'0')).join('');
  await env.DB.prepare('INSERT INTO sessions(token_hash,subject_type,subject_id,expires_at,created_at) VALUES(?,?,?,?,?)')
    .bind(await sha256(token), type, id, Date.now() + SESSION_MS, Date.now()).run();
  return token;
}
function bearer(request) {
  const h = request.headers.get('Authorization') || '';
  if (h.startsWith('Bearer ') && h.slice(7)) return h.slice(7);
  const cookie = request.headers.get('Cookie') || '';
  const m = cookie.match(/(?:^|;\s*)qwafel_session=([^;]+)/);
  return m ? decodeURIComponent(m[1]) : '';
}
const sessionCookie = (token) => `qwafel_session=${encodeURIComponent(token)}; HttpOnly; Secure; SameSite=None; Partitioned; Path=/; Max-Age=${SESSION_MS / 1000}`;
const clearSessionCookie = 'qwafel_session=; HttpOnly; Secure; SameSite=None; Partitioned; Path=/; Max-Age=0';
// إلغاء الجلسات (قرار أسامة 2/1/2027): تغيير باسورد/MFA/دور أو إيقاف حساب
// يلغي الجلسات القديمة، فتوكن مسروق ما يعيشش 30 يوم بعد التغيير.
async function revokeSessions(env,type,id,keepToken=''){
  if(keepToken) await env.DB.prepare('DELETE FROM sessions WHERE subject_type=? AND subject_id=? AND token_hash<>?').bind(type,id,await sha256(keepToken)).run().catch(()=>{});
  else await env.DB.prepare('DELETE FROM sessions WHERE subject_type=? AND subject_id=?').bind(type,id).run().catch(()=>{});
}
async function requireSession(request, env, type) {
  const token = bearer(request);
  if (!token) throw httpError('سجّل دخول الأول.', 401);
  const row = await env.DB.prepare('SELECT * FROM sessions WHERE token_hash=? AND subject_type=? AND expires_at>?')
    .bind(await sha256(token), type, Date.now()).first();
  if (!row) throw httpError('الجلسة انتهت، سجّل دخول تاني.', 401);
  return row;
}
async function rateLimit(env, key, limit = 12) {
  const now = Date.now(), windowMs = 10 * 60 * 1000;
  const row = await env.DB.prepare('SELECT * FROM login_attempts WHERE key=?').bind(key).first();
  if (!row || now - row.window_start > windowMs) {
    await env.DB.prepare('INSERT OR REPLACE INTO login_attempts(key,count,window_start) VALUES(?,1,?)').bind(key, now).run();
  } else {
    if (row.count >= limit) throw httpError('محاولات كتير، استنى 10 دقايق وجرّب تاني.', 429);
    await env.DB.prepare('UPDATE login_attempts SET count=count+1 WHERE key=?').bind(key).run();
  }
}

async function hashPassword(password) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const hash = await pbkdf2(password, salt, 100000);
  return `pbkdf2$100000$${b64(salt)}$${b64(hash)}`;
}
async function verifyPassword(password, stored) {
  const parts = String(stored || '').split('$');
  if (parts.length !== 4 || parts[0] !== 'pbkdf2') return false;
  const hash = await pbkdf2(password, unb64(parts[2]), Number(parts[1]));
  return timingSafeEqual(b64(hash), parts[3]);
}
async function pbkdf2(password, salt, iterations) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name:'PBKDF2', salt, iterations, hash:'SHA-256' }, key, 256);
  return new Uint8Array(bits);
}
async function sha256(text) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map(b => b.toString(16).padStart(2,'0')).join('');
}
const b64 = bytes => { let out=''; for (let i=0;i<bytes.length;i+=8192) out += String.fromCharCode(...bytes.subarray(i,i+8192)); return btoa(out); };
const unb64 = text => Uint8Array.from(atob(text), c => c.charCodeAt(0));
function timingSafeEqual(a,b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i=0;i<a.length;i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

let schemaReady=false;
async function ensureSchema(env){
 if(schemaReady) return;
 const stmts=[
 `CREATE TABLE IF NOT EXISTS events(id INTEGER PRIMARY KEY AUTOINCREMENT,title TEXT NOT NULL,kind TEXT NOT NULL,date TEXT NOT NULL,end_date TEXT,time TEXT,location TEXT,description TEXT,capacity INTEGER,created_at TEXT NOT NULL DEFAULT(datetime('now')))`,
 `CREATE TABLE IF NOT EXISTS applications(id INTEGER PRIMARY KEY AUTOINCREMENT,event_id INTEGER NOT NULL,volunteer_id INTEGER NOT NULL,status TEXT NOT NULL DEFAULT 'pending',created_at TEXT NOT NULL DEFAULT(datetime('now')),UNIQUE(event_id,volunteer_id))`,
 `CREATE TABLE IF NOT EXISTS announcements(id INTEGER PRIMARY KEY AUTOINCREMENT,title TEXT NOT NULL,body TEXT NOT NULL,audience TEXT NOT NULL DEFAULT 'all',created_at TEXT NOT NULL DEFAULT(datetime('now')))`,
 `CREATE TABLE IF NOT EXISTS announcement_reads(announcement_id INTEGER NOT NULL,volunteer_id INTEGER NOT NULL,PRIMARY KEY(announcement_id,volunteer_id))`,
 `CREATE TABLE IF NOT EXISTS polls(id INTEGER PRIMARY KEY AUTOINCREMENT,question TEXT NOT NULL,status TEXT NOT NULL DEFAULT 'open',created_at TEXT NOT NULL DEFAULT(datetime('now')))`,
 `CREATE TABLE IF NOT EXISTS poll_options(id INTEGER PRIMARY KEY AUTOINCREMENT,poll_id INTEGER NOT NULL,label TEXT NOT NULL)`,
 `CREATE TABLE IF NOT EXISTS poll_votes(poll_id INTEGER NOT NULL,option_id INTEGER NOT NULL,volunteer_id INTEGER NOT NULL,PRIMARY KEY(poll_id,volunteer_id))`,
 `CREATE TABLE IF NOT EXISTS feedback(id INTEGER PRIMARY KEY AUTOINCREMENT,volunteer_id INTEGER NOT NULL,kind TEXT NOT NULL DEFAULT 'suggestion',message TEXT NOT NULL,created_at TEXT NOT NULL DEFAULT(datetime('now')))`,
 `CREATE TABLE IF NOT EXISTS push_keys(id INTEGER PRIMARY KEY CHECK(id=1),public_key TEXT NOT NULL,private_jwk TEXT NOT NULL,created_at TEXT NOT NULL DEFAULT(datetime('now')))`,
 `CREATE TABLE IF NOT EXISTS email_outbox(id INTEGER PRIMARY KEY AUTOINCREMENT,kind TEXT NOT NULL,application_id INTEGER NOT NULL,volunteer_id INTEGER NOT NULL,event_id INTEGER NOT NULL,to_email TEXT NOT NULL,subject TEXT NOT NULL,html TEXT NOT NULL,status TEXT NOT NULL DEFAULT 'queued',attempts INTEGER NOT NULL DEFAULT 0,last_error TEXT,sent_at TEXT,created_at TEXT NOT NULL DEFAULT(datetime('now')),updated_at TEXT NOT NULL DEFAULT(datetime('now')),UNIQUE(kind,application_id))`,
 `CREATE TABLE IF NOT EXISTS ai_usage(day TEXT NOT NULL,key TEXT NOT NULL,count INTEGER NOT NULL DEFAULT 0,PRIMARY KEY(day,key))`,
 `CREATE TABLE IF NOT EXISTS ai_chats(id INTEGER PRIMARY KEY AUTOINCREMENT,question TEXT NOT NULL,reply TEXT NOT NULL,source TEXT NOT NULL,created_at TEXT NOT NULL DEFAULT(datetime('now')))`,
 `CREATE TABLE IF NOT EXISTS push_subscriptions(id INTEGER PRIMARY KEY AUTOINCREMENT,volunteer_id INTEGER NOT NULL,endpoint TEXT NOT NULL UNIQUE,p256dh TEXT NOT NULL,auth TEXT NOT NULL,created_at TEXT NOT NULL DEFAULT(datetime('now')),updated_at TEXT NOT NULL DEFAULT(datetime('now')))`,
 `CREATE TABLE IF NOT EXISTS push_subscriptions_public(id INTEGER PRIMARY KEY AUTOINCREMENT,endpoint TEXT NOT NULL UNIQUE,p256dh TEXT NOT NULL,auth TEXT NOT NULL,topics TEXT NOT NULL DEFAULT 'stories,donations,events',created_at TEXT NOT NULL DEFAULT(datetime('now')),updated_at TEXT NOT NULL DEFAULT(datetime('now')))` ,
 `CREATE TABLE IF NOT EXISTS profile_edit_requests(id INTEGER PRIMARY KEY AUTOINCREMENT,volunteer_id INTEGER NOT NULL,changes TEXT NOT NULL,status TEXT NOT NULL DEFAULT 'pending',created_at TEXT NOT NULL DEFAULT(datetime('now')),decided_at TEXT,decided_by INTEGER)`
 ];
 for(const q of stmts) await env.DB.prepare(q).run();
 const cols=(await env.DB.prepare(`PRAGMA table_info(volunteers)`).all()).results.map(r=>r.name);
 for(const [n,t] of [['availability','TEXT'],['has_health_issue','INTEGER DEFAULT 0'],['health_issue_details','TEXT'],['travel_issue','TEXT'],['travel_issue_details','TEXT'],['goals','TEXT'],['id_photo','TEXT'],['personal_photo','TEXT'],['rating','REAL'],['admin_note','TEXT'],['absence_count','INTEGER NOT NULL DEFAULT 0'],['ban_events_remaining','INTEGER NOT NULL DEFAULT 0'],['ban_after_date','TEXT'],['ban_after_event_id','INTEGER'],['suspended_reason','TEXT'],['is_returning_volunteer','INTEGER NOT NULL DEFAULT 0'],['interview_status',"TEXT NOT NULL DEFAULT 'exempt'"]])
   if(!cols.includes(n)) await env.DB.prepare(`ALTER TABLE volunteers ADD COLUMN ${n} ${t}`).run();
 if(!cols.includes('interview_status')){
   // اللي كانوا معتمدين قبل النظام ده متطوعين قدام ومش هيتطلب منهم انترفيو،
   // واللي لسه قيد المراجعة جدد ولازم يحضروا انترفيو آخر سبت.
   await env.DB.prepare(`UPDATE volunteers SET interview_status='required' WHERE status='pending'`).run();
 }
 const acols=(await env.DB.prepare(`PRAGMA table_info(admins)`).all()).results.map(r=>r.name);
 if(!acols.includes('role')) await env.DB.prepare(`ALTER TABLE admins ADD COLUMN role TEXT NOT NULL DEFAULT 'board'`).run();
 if(!acols.includes('committee')) await env.DB.prepare(`ALTER TABLE admins ADD COLUMN committee TEXT`).run();
 for(const [n,t] of [['mfa_secret','TEXT'],['mfa_pending_secret','TEXT'],['mfa_enabled','INTEGER NOT NULL DEFAULT 0'],['mfa_recovery_hashes','TEXT'],['board_rank','TEXT']])
   if(!acols.includes(n)) await env.DB.prepare(`ALTER TABLE admins ADD COLUMN ${n} ${t}`).run();
 await env.DB.prepare(`UPDATE admins SET role='board' WHERE role IS NULL OR role=''`).run();
 const appcols=(await env.DB.prepare(`PRAGMA table_info(applications)`).all()).results.map(r=>r.name);
 for(const [n,t] of [['attendance','TEXT'],['attendance_at','TEXT'],['penalty_applied','INTEGER NOT NULL DEFAULT 0'],['event_role','TEXT'],['event_committee','TEXT']])
   if(!appcols.includes(n)) await env.DB.prepare(`ALTER TABLE applications ADD COLUMN ${n} ${t}`).run();
 const ecols=(await env.DB.prepare(`PRAGMA table_info(events)`).all()).results.map(r=>r.name);
 if(!ecols.includes('end_date')) await env.DB.prepare(`ALTER TABLE events ADD COLUMN end_date TEXT`).run();
 await env.DB.prepare(`UPDATE events SET end_date=date WHERE end_date IS NULL OR end_date=''`).run();
 for (const [oldName, newName] of Object.entries(LEGACY_COMMITTEES)) {
   await env.DB.prepare('UPDATE volunteers SET committee=? WHERE committee=?').bind(newName, oldName).run();
   await env.DB.prepare('UPDATE admins SET committee=? WHERE committee=?').bind(newName, oldName).run().catch(() => {});
   await env.DB.prepare('UPDATE announcements SET audience=? WHERE audience=?').bind(newName, oldName).run().catch(() => {});
 }
 await ensureInterviewEvents(env);
 schemaReady=true;
}
async function eventRows(env, volunteerId=null, includeCounts=false){
 const {results}=await env.DB.prepare(`SELECT e.*,
  (SELECT COUNT(*) FROM applications a WHERE a.event_id=e.id AND a.status='pending') pendingCount,
  (SELECT COUNT(*) FROM applications a WHERE a.event_id=e.id AND a.status='approved') approvedCount,
  (SELECT status FROM applications a WHERE a.event_id=e.id AND a.volunteer_id=?) myStatus,
  (SELECT attendance FROM applications a WHERE a.event_id=e.id AND a.volunteer_id=?) myAttendance
  FROM events e ORDER BY e.date ASC,e.id DESC`).bind(volunteerId||0,volunteerId||0).all();
 const visible = results.filter(e => !isRemovedWadiCamp(e));
 for (const e of visible) {
   if (!includeCounts) { delete e.capacity; delete e.pendingCount; delete e.approvedCount; }
   if (e.kind === 'interview' && e.date === '2027-01-22') {
     e.time = '1:00–5:00 مساءً';
     e.description = INTERVIEW_EXCEPTION_DESCRIPTION;
   }
 }
 return visible;
}

const b64url=bytes=>btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const b64urlText=text=>b64url(new TextEncoder().encode(text));
async function vapidKeys(env){
 let row=await env.DB.prepare('SELECT * FROM push_keys WHERE id=1').first();
 if(row) return row;
 const pair=await crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},true,['sign','verify']);
 const publicKey=b64url(await crypto.subtle.exportKey('raw',pair.publicKey));
 const privateJwk=JSON.stringify(await crypto.subtle.exportKey('jwk',pair.privateKey));
 await env.DB.prepare('INSERT OR IGNORE INTO push_keys(id,public_key,private_jwk) VALUES(1,?,?)').bind(publicKey,privateJwk).run();
 row=await env.DB.prepare('SELECT * FROM push_keys WHERE id=1').first();
 return row;
}
async function pushPublicKey(env){const k=await vapidKeys(env);return {publicKey:k.public_key};}
async function latestEvent(env){
 const e=await env.DB.prepare(`SELECT id,title,kind,date,end_date,time,location FROM events WHERE kind IN (${PUBLIC_EVENT_KINDS.map(()=>'?').join(',')}) AND NOT (kind='camp' AND date='2027-01-28' AND title LIKE '%وادي%') ORDER BY id DESC LIMIT 1`).bind(...PUBLIC_EVENT_KINDS).first();
 return {event:e||null};
}
async function pushSubscribe(request,env){
 const v=await approvedVolunteer(request,env);
 await rateLimit(env,`push-sub:${v.id}`,30);
 const b=await body(request);
 const endpoint=clean(b.endpoint,2000),p256dh=clean(b.keys?.p256dh,500),auth=clean(b.keys?.auth,500);
 if(!validPushEndpoint(endpoint)||!p256dh||!auth) throw httpError('اشتراك الإشعارات مش صحيح.');
 await env.DB.prepare(`INSERT INTO push_subscriptions(volunteer_id,endpoint,p256dh,auth) VALUES(?,?,?,?)
  ON CONFLICT(endpoint) DO UPDATE SET volunteer_id=excluded.volunteer_id,p256dh=excluded.p256dh,auth=excluded.auth,updated_at=datetime('now')`)
  .bind(v.id,endpoint,p256dh,auth).run();
 return {subscribed:true};
}
async function pushUnsubscribe(request,env){
 const v=await approvedVolunteer(request,env);
 await rateLimit(env,`push-unsub:${v.id}`,30);
 const b=await body(request);
 await env.DB.prepare('DELETE FROM push_subscriptions WHERE volunteer_id=? AND endpoint=?').bind(v.id,clean(b.endpoint,2000)).run();
 return {unsubscribed:true};
}
// اشتراك زائر مجهول في الإشعارات (حكايات/تبرعات/فعاليات) من غير حساب ولا بيانات شخصية
async function ensurePublicPushTable(env){
 await env.DB.prepare(`CREATE TABLE IF NOT EXISTS push_subscriptions_public(id INTEGER PRIMARY KEY AUTOINCREMENT,endpoint TEXT NOT NULL UNIQUE,p256dh TEXT NOT NULL,auth TEXT NOT NULL,topics TEXT NOT NULL DEFAULT 'stories,donations,events',created_at TEXT NOT NULL DEFAULT(datetime('now')),updated_at TEXT NOT NULL DEFAULT(datetime('now')))`).run();
}
async function pushSubscribePublic(request,env){
 await rateLimit(env,`push-public:${clientIp(request)}`,20);
 const b=await body(request);
 const endpoint=clean(b.endpoint,2000),p256dh=clean(b.keys?.p256dh,500),auth=clean(b.keys?.auth,500);
 if(!validPushEndpoint(endpoint)||!p256dh||!auth) throw httpError('اشتراك الإشعارات مش صحيح.');
 const topics=(Array.isArray(b.topics)?b.topics:[]).filter(t=>['stories','donations','events'].includes(t));
 await ensurePublicPushTable(env);
 await env.DB.prepare(`INSERT INTO push_subscriptions_public(endpoint,p256dh,auth,topics) VALUES(?,?,?,?)
  ON CONFLICT(endpoint) DO UPDATE SET p256dh=excluded.p256dh,auth=excluded.auth,topics=excluded.topics,updated_at=datetime('now')`)
  .bind(endpoint,p256dh,auth,(topics.length?topics:['stories','donations','events']).join(',')).run();
 return {subscribed:true};
}
async function pushUnsubscribePublic(request,env){
 await rateLimit(env,`push-unsub-public:${clientIp(request)}`,20);
 const b=await body(request);
 await ensurePublicPushTable(env);
 await env.DB.prepare('DELETE FROM push_subscriptions_public WHERE endpoint=?').bind(clean(b.endpoint,2000)).run();
 return {unsubscribed:true};
}
async function vapidJwt(env,endpoint){
 const keys=await vapidKeys(env);
 const aud=new URL(endpoint).origin;
 const unsigned=`${b64urlText(JSON.stringify({typ:'JWT',alg:'ES256'}))}.${b64urlText(JSON.stringify({aud,exp:Math.floor(Date.now()/1000)+12*60*60,sub:'mailto:hr.quafeltebyfaisal@gmail.com'}))}`;
 const key=await crypto.subtle.importKey('jwk',JSON.parse(keys.private_jwk),{name:'ECDSA',namedCurve:'P-256'},false,['sign']);
 const sig=await crypto.subtle.sign({name:'ECDSA',hash:'SHA-256'},key,new TextEncoder().encode(unsigned));
 return {jwt:`${unsigned}.${b64url(sig)}`,publicKey:keys.public_key};
}
const b64urlDecode=str=>{const b=String(str).replace(/-/g,'+').replace(/_/g,'/');const pad=b.length%4?'='.repeat(4-b.length%4):'';const bin=atob(b+pad);const out=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)out[i]=bin.charCodeAt(i);return out;};
async function hmacSha256(keyBytes,dataBytes){
 const key=await crypto.subtle.importKey('raw',keyBytes,{name:'HMAC',hash:'SHA-256'},false,['sign']);
 return new Uint8Array(await crypto.subtle.sign('HMAC',key,dataBytes));
}
const concatBytes=(...parts)=>{const out=new Uint8Array(parts.reduce((n,p)=>n+p.length,0));let o=0;for(const p of parts){out.set(p,o);o+=p.length;}return out;};
// تشفير payload الإشعار حسب RFC 8291 (aes128gcm) عشان العنوان والنص يوصلوا زي ما الأدمن كتبهم
async function encryptPushPayload(sub,payloadText){
 const receiverPub=b64urlDecode(sub.p256dh), auth=b64urlDecode(sub.auth);
 const senderPair=await crypto.subtle.generateKey({name:'ECDH',namedCurve:'P-256'},true,['deriveBits']);
 const senderPub=new Uint8Array(await crypto.subtle.exportKey('raw',senderPair.publicKey));
 const receiverKey=await crypto.subtle.importKey('raw',receiverPub,{name:'ECDH',namedCurve:'P-256'},false,[]);
 const shared=new Uint8Array(await crypto.subtle.deriveBits({name:'ECDH',public:receiverKey},senderPair.privateKey,256));
 const enc=new TextEncoder();
 const prk=await hmacSha256(auth,shared);
 const ikm=(await hmacSha256(prk,concatBytes(enc.encode('WebPush: info\0'),receiverPub,senderPub,new Uint8Array([1])))).slice(0,32);
 const salt=crypto.getRandomValues(new Uint8Array(16));
 const prk2=await hmacSha256(salt,ikm);
 const cek=(await hmacSha256(prk2,concatBytes(enc.encode('Content-Encoding: aes128gcm\0'),new Uint8Array([1])))).slice(0,16);
 const nonce=(await hmacSha256(prk2,concatBytes(enc.encode('Content-Encoding: nonce\0'),new Uint8Array([1])))).slice(0,12);
 const aesKey=await crypto.subtle.importKey('raw',cek,{name:'AES-GCM'},false,['encrypt']);
 const plain=concatBytes(enc.encode(payloadText),new Uint8Array([2]));
 const cipher=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv:nonce},aesKey,plain));
 const header=new Uint8Array(21+senderPub.length);
 header.set(salt,0); new DataView(header.buffer).setUint32(16,4096); header[20]=senderPub.length; header.set(senderPub,21);
 return concatBytes(header,cipher);
}
async function sendPushToSubs(env,subs,table,payload=null){
 let sent=0,failed=0,removed=0;
 for(const sub of subs){
   if(!validPushEndpoint(sub.endpoint)){await env.DB.prepare(`DELETE FROM ${table} WHERE id=?`).bind(sub.id).run().catch(()=>{});removed++;continue;}
   try{
     const {jwt,publicKey}=await vapidJwt(env,sub.endpoint);
     const headers={TTL:'86400',Urgency:'high',Authorization:`vapid t=${jwt}, k=${publicKey}`};
     let bodyBytes;
     if(payload){bodyBytes=await encryptPushPayload(sub,JSON.stringify(payload));headers['Content-Encoding']='aes128gcm';headers['Content-Type']='application/octet-stream';}
     const res=await fetch(sub.endpoint,{method:'POST',headers,body:bodyBytes});
     if(res.status===404||res.status===410){await env.DB.prepare(`DELETE FROM ${table} WHERE id=?`).bind(sub.id).run();removed++;}
     else if(res.ok||res.status===201) sent++;
     else failed++;
   }catch{failed++;}
 }
 return payload?{sent,failed,removed}:sent;
}
const PUSH_TOPICS={stories:'حكايات القوافل',donations:'حملات التبرع',events:'الفعاليات'};
async function pushAudience(env,topic){
 const volunteers=(await env.DB.prepare(`SELECT ps.*,'push_subscriptions' AS _table FROM push_subscriptions ps JOIN volunteers v ON v.id=ps.volunteer_id WHERE v.status IN ('approved','pending')`).all()).results;
 let visitors=[];
 try{await ensurePublicPushTable(env);
  visitors=(await env.DB.prepare(`SELECT *,'push_subscriptions_public' AS _table FROM push_subscriptions_public WHERE (','||topics||',') LIKE ?`).bind(`%,${topic},%`).all()).results;
 }catch{}
 const seen=new Set();const subs=[];
 for(const sub of [...volunteers,...visitors]){if(seen.has(sub.endpoint))continue;seen.add(sub.endpoint);subs.push(sub);}
 return {subs,volunteers:volunteers.length,visitors:visitors.length};
}
async function adminPushStats(request,env){
 const me=await requireBoard(request,env);requireAllScope(me);
 const topics={};
 for(const topic of Object.keys(PUSH_TOPICS)){const a=await pushAudience(env,topic);topics[topic]={total:a.subs.length,volunteers:a.volunteers,visitors:a.visitors};}
 return {topics};
}
async function adminPushSend(request,env){
 const me=await requireBoard(request,env);requireAllScope(me);
 const b=await body(request);
 const topic=clean(b.topic,20);
 if(!PUSH_TOPICS[topic]) throw httpError('اختار موضوع الإشعار: حكايات أو تبرعات أو فعاليات.');
 const title=clean(b.title,80),text=clean(b.body,240);
 if(title.length<3) throw httpError('اكتب عنوان الإشعار.');
 if(text.length<3) throw httpError('اكتب نص الإشعار.');
 let url=clean(b.url,500);
 if(url&&!/^https:\/\//.test(url)&&!url.startsWith('#')&&!url.startsWith('./')) throw httpError('اللينك لازم يبدأ بـ https:// أو يكون قسم في الموقع زي #stories.');
 if(!url) url=topic==='stories'?'#stories':topic==='donations'?'#athar':'./';
 const audience=await pushAudience(env,topic);
 if(b.dryRun===true) return {dryRun:true,topic,audience:audience.subs.length,volunteers:audience.volunteers,visitors:audience.visitors};
 await env.DB.prepare(`CREATE TABLE IF NOT EXISTS push_broadcasts(id INTEGER PRIMARY KEY AUTOINCREMENT,topic TEXT NOT NULL,title TEXT NOT NULL,body TEXT NOT NULL,url TEXT,sent INTEGER NOT NULL DEFAULT 0,failed INTEGER NOT NULL DEFAULT 0,removed INTEGER NOT NULL DEFAULT 0,created_by INTEGER,created_at TEXT NOT NULL DEFAULT(datetime('now')))`).run();
 const recent=await env.DB.prepare(`SELECT id FROM push_broadcasts WHERE topic=? AND title=? AND body=? AND created_at>datetime('now','-2 minutes')`).bind(topic,title,text).first();
 if(recent) throw httpError('الإشعار ده اتبعت من شوية، استنى دقيقتين لو عايز تبعته تاني.');
 const payload={title,body:text,url,tag:`qwafel-${topic}-${Date.now()}`};
 let sent=0,failed=0,removed=0;
 for(const table of ['push_subscriptions','push_subscriptions_public']){
   const subs=audience.subs.filter(s=>s._table===table);
   if(!subs.length) continue;
   const r=await sendPushToSubs(env,subs,table,payload);
   sent+=r.sent;failed+=r.failed;removed+=r.removed;
 }
 await env.DB.prepare('INSERT INTO push_broadcasts(topic,title,body,url,sent,failed,removed,created_by) VALUES(?,?,?,?,?,?,?,?)')
  .bind(topic,title,text,url,sent,failed,removed,me.id).run();
 return {topic,audience:audience.subs.length,sent,failed,removed};
}
async function sendPushToVolunteers(env){
 const subs=(await env.DB.prepare(`SELECT ps.* FROM push_subscriptions ps JOIN volunteers v ON v.id=ps.volunteer_id WHERE v.status IN ('approved','pending')`).all()).results;
 let sent=await sendPushToSubs(env,subs,'push_subscriptions');
 // زوار مشتركين في موضوع الفعاليات يوصلهم نفس إشعار الفعالية الجديدة
 try{
   await ensurePublicPushTable(env);
   const pub=(await env.DB.prepare(`SELECT * FROM push_subscriptions_public WHERE topics LIKE '%events%'`).all()).results;
   sent+=await sendPushToSubs(env,pub,'push_subscriptions_public');
 }catch{}
 return sent;
}

// ---- سميع القوافل: قاعدة أسئلة شائعة من محتوى الموقع نفسه ----
// إجابات فورية من غير نموذج ذكاء اصطناعي، فمش بتستهلك حد اليوم.
// اللي بره القاعدة يروح Azure AI (لو أسراره متفعّلة في الـ Worker) وبعده Groq
// وبعده Cloudflare Workers AI كاحتياطي. مفيش معلومة هنا بره الموقع.
const FAQ_CONTACT = 'واتساب الفرع 01125437834، إيميل الموارد البشرية: hr.quafeltebyfaisal@gmail.com، وصفحة فيسبوك: facebook.com/QwafTbytRsaltFysl، وإنستجرام: instagram.com/qawafel_tebyah_fa';
const FAQ_COMMITTEES = [
  ['استكشاف وتغذية', ['استكشاف', 'تغذيه', 'تغذية'], 'الاستكشاف عيون القوافل: بيخلص إجراءات وتصاريح وموافقات القافلة، وبيحدد مدى استحقاقية القرية والأمراض المنتشرة فيها، وبيوفر متطلبات اللجان من حيث المكان. والتغذية بتتفق مع الجمعية المستضيفة ضمن بروتوكول التعاون لتوفير وجبات المتطوعين في نهاية القافلة، وبتشتري «البريك» للمتطوعين والدكاترة'],
  ['الدعاية', ['دعايه', 'دعايا', 'دعاية'], 'بتعمل إيفينت القافلة والدعاية أرض أو أون لاين، وبتدير البيدج، وبتنسق بين اللجان في مواعيد نشر البوستات'],
  ['العيادات', ['عيادات'], 'بتجهز المكان كمستشفى فور الوصول حسب التخصصات المتاحة، وهي حلقة الوصل مع لجنة الدكاترة لتوفير أدواتهم خلال اليوم'],
  ['مكافحة العدوى (الانفكشن)', ['انفكشن', 'مكافحه العدوي', 'مكافحة العدوى'], 'بتعقم العيادات والمكان في بداية القافلة، وبتوفر أكياس بلاستيك أو سيفتي بوكس، وبتجمع الأدوات والمخلفات الملوثة في نهاية القافلة وتبعتها للمحرقة، وهي حاليًا جزء من لجنة التنظيم'],
  ['دكاترة', ['دكاتره', 'دكاترة', 'اطباء', 'أطباء'], 'قبل القافلة بتعمل دعاية للدكاترة وبتتصل بيهم تبلغهم بمواعيد القوافل والكامبات، ويوم القافلة بتستقبلهم وتدخلهم العيادات وتتابع احتياجاتهم'],
  ['تنظيم', ['تنظيم'], 'أربعة أدوار بتكمل بعض يوم القافلة: الاستقبال بيقطع الروشتات للمرضى حسب التخصص، والتنظيم الداخلي بيرشد المرضى لأماكن العيادات المختلفة، ومرافقة المسنين بتساعد كبار السن في قطع الروشتة ودخول العيادة وصرف الأدوية، وتنظيم العيادات بياخد الروشتات ويكتب الأسماء وينادي عليهم بشكل مرتب'],
  ['المعمل', ['معمل', 'تحاليل'], 'بيعمل التحاليل المختلفة للمساعدة في التشخيص، وأجزاؤه أربعة: سحب، بارا، كيمياء، سيرولوجي'],
  ['الصيدلية', ['صيدليه', 'صيدلية'], 'بتصرف الروشتات وبتخرج الأدوية البديلة عند عدم توفر دواء معين، وبتعمل جرد دوري وبتستبعد الأدوية منتهية الصلاحية قبل القافلة'],
  ['التوعية والفحص المبدئي', ['توعيه', 'توعية', 'سكريننج', 'فحص مبدئي'], 'بتقدم التوعية الطبية حول الأمراض المنتشرة وطرق الوقاية منها: توعية المساجد بعد صلاتي الجمعة والعصر بالإذن من الإمام، وتوعية الأطفال بالتعاون مع كيدزينيا، والتوعية الجماعية داخل محيط القافلة، والتوعية الفردية بطرق الأبواب بدليل من أهل القرية، وتوعية الكوادر بجمع الفئة المثقفة بالقرية وشرح التفاصيل الطبية ومجموعة واتساب للمتابعة'],
  ['الميديا', ['ميديا', 'تصوير'], 'بتعمل التغطية الإعلامية للقافلة أو الإيفينت، وبتصمم الجرافيك والمونتاج والفيديوهات'],
  ['حفلة الأطفال (كيدزينيا)', ['كيدزينيا', 'حفله الاطفال', 'حفلة الأطفال'], 'بتبعد ضوضاء الأطفال عن العيادات لبيئة هادئة للكشف، وبتوعي الأطفال وبتلعب معاهم وبترسم على الوجوه وبتعمل مسرحيات'],
  ['الورشة', ['ورشه', 'ورشة'], 'بتعمل رسائل السعادة وبتوزعها خلال القافلة، وبتصنع الفريم'],
  ['الأسنان', ['اسنان', 'أسنان'], 'بتعمل تنظيف وجراحة وخلع وحشوات'],
  ['الموارد البشرية (HR)', ['موارد بشريه', 'hr', 'اتش ار'], 'بترفع همم المتطوعين، وبتقيمهم دوريًا، وبتلاحظ مدى التزام سلوكياتهم بالمسار المحدد'],
];
function normalizeAr(s) {
  return String(s || '').toLowerCase()
    .replace(/[ً-ٰٟ]/g, '')
    .replace(/[إأآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي')
    .replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
    .replace(/[؟?!.,،؛:«»"']/g, ' ')
    .replace(/\s+/g, ' ').trim();
}
// كل مدخل: [كلمات/عبارات مفتاحية بعد التطبيع، الإجابة أو دالة بتاخد الفعاليات الجاية]
const FAQ = [
  [['اقدر اتطوع في ايه', 'أقدر أتطوع في إيه', 'اتطوع في ايه', 'أتطوع في إيه', 'مجالات التطوع', 'اماكن التطوع', 'أماكن التطوع', 'اتطوع فين معاكم', 'أتطوع فين معاكم'], () => `تقدر تتطوع في أي لجنة من الـ14 لجنة، وكلها مفتوحة للتسجيل دلوقتي: ${FAQ_COMMITTEES.map(c => c[0]).join('، ')}. اسألني عن أي لجنة وأقولك بتعمل إيه، ولما تختار سجّل من بوابة المتطوعين (التسجيل لسكان القاهرة والجيزة)، وبعدها احضر الانترفيو الجاي الجمعة 22 يناير 2027 من 1 لـ5 مساءً في فرع فيصل، وبعد اعتماد حسابك تقدر تقدم على القوافل.`],
  [['سماعه طبيه وجهاز ضغط بتوعي', 'سماعة طبية وجهاز ضغط بتوعي', 'اجيب سماعتي الطبيه يوم القافله', 'أجيب سماعتي الطبية يوم القافلة', 'ادواتي الطبيه يوم القافله', 'أدواتي الطبية يوم القافلة', 'جهاز ضغط بتاعي يوم القافله', 'جهاز ضغط بتاعي يوم القافلة', 'استخدم ادوات الفرع بس', 'أستخدم أدوات الفرع بس', 'اجيب ادواتي معايا القافله', 'أجيب أدواتي معايا القافلة'], 'إحضار أدواتك الطبية الشخصية زي السماعة الطبية وجهاز الضغط يوم القافلة والشغل بيها، أو الالتزام بأدوات الفرع بس، مش معلن في الموقع، فما تعتمدش إنه مسموح أو ممنوع من عندي وما تجيبش أدواتك من نفسك. المعلن إن لجنة العيادات بتجهز المكان كمستشفى حسب التخصصات المتاحة، وهي حلقة الوصل مع لجنة الدكاترة لتوفير أدواتهم خلال اليوم. اسأل ليدر لجنتك أو واتساب الفرع 01125437834 قبل القافلة وقولهم الأدوات اللي معاك، وهم يقولولك تجيبها ولا لأ.'],
  [['عندي ضعف سمع وبستخدم لغه الاشاره', 'عندي ضعف سمع وبستخدم لغة الإشارة', 'ضعف سمع ينفع اتطوع', 'ضعف سمع ينفع أتطوع', 'بستخدم لغه الاشاره ينفع اتطوع', 'بستخدم لغة الإشارة ينفع أتطوع', 'لازم اكون بسمع كويس عشان اتطوع', 'لازم أكون بسمع كويس عشان أتطوع', 'انا اصم ينفع اتطوع', 'أنا أصم ينفع أتطوع', 'ضعيف السمع ينفع اتطوع', 'ضعيف السمع ينفع أتطوع'], 'التطوع مع ضعف السمع أو استخدام لغة الإشارة، وشرط إنك تكون بتسمع كويس للتعامل مع الحالات، مش معلن في الموقع، فما تعتمدش إنك مقبول أو مرفوض عشان كده من عندي، ومفيش لجنة معينة مضمونة ليك من عندي. المعلن عمومًا: التسجيل لسكان القاهرة والجيزة من بوابة المتطوعين وفيه خانة إجبارية عن المشاكل الصحية تكتب فيها حالتك، وحضور الانترفيو الجاي الجمعة 22 يناير 2027 من 1 لـ5 مساءً في فرع فيصل، واعتماد الإدارة بعد الانترفيو. كلّم واتساب الفرع 01125437834 قبل ما تسجل واشرح وضعك، وهم يقولولك تسجل إزاي وإيه اللجنة المناسبة.'],
  [['فوبيا من الدم','عندي فوبيا من الدم','بخاف اشوف دم','بخاف أشوف دم','هضطر اشوف دم','هضطر أشوف دم','لجنه بعيده عن العيادات','لجنة بعيدة عن العيادات'], 'التطوع مع فوبيا الدم أو ضمان لجنة بعيدة عن العيادات والمعمل والأسنان وعدم رؤية دم يوم القافلة مش معلن في الموقع، فما تعتمدش إن فيه لجنة مضمونة من غير دم من عندي. المعلن إن التسجيل لسكان القاهرة والجيزة من بوابة المتطوعين وفيه خانة إجبارية عن المشاكل الصحية تكتب فيها حالتك، وكل اللجان الـ14 مفتوحة للتسجيل، وحضور الانترفيو الجاي الجمعة 22 يناير 2027 من 1 لـ5 مساءً في فرع فيصل واعتماد الإدارة بعد الانترفيو. كلّم واتساب الفرع 01125437834 قبل ما تسجل واشرح وضعك، وهم يقولولك اللجنة المناسبة.'],
  [['حد من اهلي يوصلني','حد من أهلي يوصلني','يوصلني لفرع فيصل الصبح','يوصلني للفرع ويمشي','مش بعرف اركب مواصلات لوحدي','مش بعرف أركب مواصلات لوحدي','اهلي يوصلوني يوم القافله','أهلي يوصلوني يوم القافلة'], 'إن حد من أهلك يوصّلك لفرع فيصل الصبح يوم القافلة ويمشي على طول مش معلن في الموقع، فما تعتمدش إنه ممنوع أو مسموح من عندي. المعلن إن التجمع 7:30 الصبح في فرع فيصل والتحرك 9:00 والرجوع 9:00 بالليل، واصطحاب مرافق يوم القافلة مش معلن. اسأل ليدر لجنتك أو واتساب الفرع 01125437834 قبل القافلة عشان تتأكد من ترتيب الوصول.'],
  [['انا حامل ينفع اطلع قافله', 'أنا حامل ينفع أطلع قافلة', 'حامل ينفع اتطوع', 'حامل ينفع أتطوع', 'الحمل بيمنع التطوع', 'شغل خفيف وانا حامل', 'شغل خفيف وأنا حامل', 'حامل واطلع قافله', 'حامل وأطلع قافلة', 'التطوع وانا حامل', 'التطوع وأنا حامل'], 'التطوع أو طلوع قافلة أثناء الحمل، أو توفير شغل خفيف مضمون للحامل يوم القافلة، مش معلن في الموقع، فما تعتمديش إنه مسموح أو ممنوع من عندي، وأنا مش بقدم نصيحة طبية عن حالتك. المعلن إن في التسجيل خانات إجبارية عن المشاكل الصحية ومشاكل السفر تكتبي فيها حالتك، وإن يوم القافلة التجمع 7:30 الصبح في فرع فيصل والتحرك 9:00 والرجوع 9:00 بالليل. كلّمي واتساب الفرع 01125437834 قبل ما تقدمي على أي قافلة واشرحي حالتك، وهم يقولولك ينفع تطلعي وإيه الشغل المناسب.'],
  [['مش بعرف اقرا واكتب', 'مش بعرف أقرأ وأكتب', 'لازم اكون متعلم عشان اتطوع', 'لازم أكون متعلم عشان أتطوع', 'مش متعلم ينفع اتطوع', 'مش متعلم ينفع أتطوع', 'شرط التعليم للتطوع', 'لازم شهاده عشان اتطوع', 'لازم شهادة عشان أتطوع'], 'شرط التعليم أو القراءة والكتابة للتطوع مش معلن في الموقع، فما تعتمدش إنك مقبول أو مرفوض عشان كده من عندي، ومفيش لجنة معينة مضمونة ليك من عندي. المعلن عمومًا: التسجيل لسكان القاهرة والجيزة من بوابة المتطوعين، وحضور الانترفيو الجاي الجمعة 22 يناير 2027 من 1 لـ5 مساءً في فرع فيصل، واعتماد الإدارة بعد الانترفيو. كلّم واتساب الفرع 01125437834 قبل ما تسجل واشرح وضعك، وهم يقولولك تسجل إزاي وإيه اللجنة المناسبة.'],
  [['انسولين','أنسولين','تلاجه يوم القافله','تلاجة يوم القافلة','احط الدواء في تلاجه','أحط الدواء في تلاجة','حافظه للانسولين','حافظة للأنسولين','دوايا الشخصي يوم القافله','دوائي الشخصي يوم القافلة','علاجي الشخصي يوم القافله','علاجي الشخصي يوم القافلة'], 'وجود تلاجة أو مكان لحفظ الأنسولين أو دواك الشخصي يوم القافلة مش معلن في الموقع، فما تعتمدش إنك هتلاقي مكان حفظ هناك، وأنا مش بقدم نصيحة طبية عن جرعتك أو طريقة حفظ دواك. المعلن إن في التسجيل خانة إجبارية عن المشاكل الصحية تكتب فيها حالتك، وإن يوم القافلة التجمع 7:30 الصبح في فرع فيصل والتحرك 9:00 والرجوع 9:00 بالليل. كلّم ليدر لجنتك أو واتساب الفرع 01125437834 قبل القافلة واشرح احتياجك لحفظ الدواء، وهم يقولولك الترتيب المتاح. ولو تعبت فجأة بلّغ ليدر لجنتك فورًا، والطوارئ للإسعاف 123.'],
  [['القافلة اتأخرت في الرجوع ووصلنا الفرع بعد 9', 'القافله اتاخرت في الرجوع ووصلنا الفرع بعد 9', 'الفرع بيبلغ اهلي بالتأخير', 'الفرع بيبلغ أهلي بالتأخير', 'بيبلغوا اهلي لو اتأخرنا في الرجوع', 'بيبلغوا أهلي لو اتأخرنا في الرجوع', 'اتأخرنا في رجوع القافلة اهلي', 'اتأخرنا في رجوع القافله اهلي'], 'إبلاغ الفرع لأهلك لو القافلة اتأخرت في الرجوع مش معلن في الموقع، فما تعتمدش إن الفرع هيكلمهم ولا إنه مش هيكلمهم. المعلن إن العودة 9:00 بالليل، وإن بيانات قريب الطوارئ من خانات التسجيل الإجبارية. لو حصل تأخير بلّغ أهلك بنفسك وكلّم ليدر لجنتك أو واتساب الفرع 01125437834.'],
  [['اختار اقعد جنب صاحبتي في باص القافلة', 'أختار أقعد جنب صاحبتي في باص القافلة', 'اقعد جنب صاحبتي في الباص', 'أقعد جنب صاحبتي في الباص', 'اماكن القعدة بتتوزع علينا في الباص', 'أماكن القعدة بتتوزع علينا في الباص', 'قعدة الباص يوم القافلة', 'قعده الباص يوم القافله', 'اختار مكاني في باص القافلة', 'أختار مكاني في باص القافلة'], 'اختيار مكان قعدتك في باص القافلة أو توزيع الأماكن على المتطوعين مش معلن في الموقع، فما تعتمدش إنك هتقعد جنب صاحبتك ولا إن فيه توزيع ثابت من عندي. المعلن إن لايحة الفرع بتمنع الاختلاط وبتطلب الالتزام بالآداب العامة. اسأل ليدر لجنتك أو واتساب الفرع 01125437834 قبل القافلة عن ترتيب قعدة الباص.'],
  [['تست تست', 'test test'], 'أنا سميع القوافل وشغال 👂🧠 اسألني عن التطوع واللجان والقوافل والفرع، زي «إيه اللجان؟» أو «إزاي أسجل؟».'],
  [['مكان في الفرع اغير فيه هدومي', 'مكان في الفرع أغير فيه هدومي', 'اغير فيه هدومي', 'أغير فيه هدومي', 'اغير هدومي في الفرع', 'أغير هدومي في الفرع', 'مكان اغير فيه هدومي', 'مكان أغير فيه هدومي', 'اغير ملابسي يوم القافله', 'أغير ملابسي يوم القافلة', 'مكان لتغيير الهدوم', 'مكان لتغيير الملابس', 'البس التيشيرت في الفرع', 'ألبس التيشيرت في الفرع'], 'وجود مكان في الفرع تغير فيه هدومك وتلبس التيشيرت قبل التحرك يوم القافلة مش معلن في الموقع، فما تعتمدش إن فيه مكان تغيير مجهز ولا إنه مش موجود من عندي. المعلن إن اللايحة بتطلب الالتزام باللبس والتيشيرت والفيست، والتجمع 7:30 الصبح في فرع فيصل والتحرك 9:00. اسأل ليدر لجنتك أو واتساب الفرع 01125437834 قبل القافلة عن ترتيب تغيير الهدوم.'],
  [['الفرع بيوزع مياه شرب', 'الفرع بيوزع ميه', 'مياه شرب على المتطوعين', 'ميه شرب للمتطوعين', 'اجيب ازازة ميه', 'أجيب ازازة ميه', 'اجيب زجاجة مياه', 'أجيب زجاجة مياه', 'مياه للمتطوعين يوم القافلة', 'ميه للمتطوعين يوم القافلة'], 'توزيع مياه شرب على المتطوعين يوم القافلة أو إحضارك ازازة ميه معاك مش معلن في الموقع، فما تعتمدش إن الفرع هيوزع ميه ولا إنه مش هيوزع من عندي. المعلن إن لجنة الاستكشاف والتغذية بترتب وجبات نهاية القافلة وبتشتري البريك للمتطوعين والدكاترة، والتجمع 7:30 الصبح في فرع فيصل والتحرك 9:00 والعودة 9:00 بالليل. اسأل ليدر لجنتك أو واتساب الفرع 01125437834 قبل القافلة عن مياه الشرب.'],
  [['حمام في القرية يوم القافلة', 'فيه حمام يوم القافلة', 'مكان للوضوء', 'مكان الوضوء', 'اتوضى فين يوم القافلة', 'أتوضى فين يوم القافلة', 'حمام للمتطوعين', 'دورة مياه يوم القافلة'], 'وجود حمام أو مكان للوضوء للمتطوعين في القرية يوم القافلة مش معلن في الموقع، فما تعتمدش إن فيه مكان مجهز ولا إنه مش موجود من عندي. المعلن التجمع 7:30 الصبح في فرع فيصل والتحرك 9:00 والعودة 9:00 بالليل. اسأل ليدر لجنتك أو واتساب الفرع 01125437834 قبل القافلة عن الحمام ومكان الوضوء.'],
  [['اتصابت وانا متطوع', 'اتصابت وأنا متطوع', 'لو اتصابت يوم القافله', 'لو اتصابت يوم القافلة', 'تأمين للمتطوعين', 'تامين للمتطوعين', 'علاج على حساب الفرع', 'علاج علي حساب الفرع', 'تعبت وانا متطوع يوم القافله', 'تعبت وأنا متطوع يوم القافلة', 'اصابة متطوع في القافله', 'إصابة متطوع في القافلة'], 'تأمين أو علاج على حساب الفرع لو اتصابت أو تعبت وإنت متطوع يوم القافلة مش معلن في الموقع، فما تعتمدش إنه موجود أو مش موجود من عندي. المعلن إن الكشف والتحاليل والعلاج مجانًا للمستفيدين يوم القافلة، وإن خانات المشاكل الصحية والسفر في التسجيل تكتب فيها حالتك. لو حصلت إصابة أو تعب يومها بلّغ ليدر لجنتك فورًا، ولو حالة طارئة كلّم الإسعاف 123. واسأل واتساب الفرع 01125437834 قبل القافلة عن أي ترتيب تأمين أو علاج للمتطوعين.'],
  [['اسيب شنطتي في الباص', 'أسيب شنطتي في الباص', 'شنطتي الشخصية في الباص', 'شنطتي الشخصيه في الباص', 'مكان امانات يوم القافله', 'مكان أمانات يوم القافلة', 'فيه امانات في القافله', 'فيه أمانات في القافلة', 'احط شنطتي فين يوم القافله', 'أحط شنطتي فين يوم القافلة'], 'مكان أمانات لشنطتك الشخصية يوم القافلة، أو إنك تسيبها في الباص طول اليوم، مش معلن في الموقع، فما تعتمدش إن فيه مكان آمن مضمون لشنطتك ولا إن الباص هيفضل مقفول عليها. المعلن إن التجمع 7:30 الصبح في فرع فيصل والتحرك 9:00 والرجوع 9:00 بالليل. اسأل ليدر لجنتك أو واتساب الفرع 01125437834 قبل القافلة عن ترتيب الشنط والأمانات.'],
  [['شنطة ظهر كبيرة','شنطه ظهر كبيره','اجيب شنطة ظهر','أجيب شنطة ظهر','مكان مخصص للشنط','مكان للشنط في الأتوبيس','مكان للشنط في الاتوبيس','مكان للشنط في الباص','شنطتي هتفضل معايا','شنطه كبيره يوم القافله','شنطة كبيرة يوم القافلة'], 'إحضار شنطة ظهر كبيرة معاك يوم القافلة، ووجود مكان مخصص للشنط في الأتوبيس أو إنها هتفضل معاك، مش معلن في الموقع، فما تعتمدش إن فيه مكان مخصص مضمون ولا إن الشنطة ممنوعة من عندي. المعلن إن التجمع 7:30 الصبح في فرع فيصل والتحرك 9:00 والرجوع 9:00 بالليل، ومكان أمانات لشنطتك الشخصية أو تركها في الباص طول اليوم مش معلن. اسأل ليدر لجنتك أو واتساب الفرع 01125437834 قبل القافلة عن حجم الشنطة ومكانها.'],
  [['مش راضي يسجل', 'مش راضي يسجلني', 'التسجيل مش شغال', 'مش عارف اسجل', 'مش عارف أسجل', 'بيطلعلي خطا في التسجيل', 'بيطلعلي خطأ في التسجيل', 'رفض التسجيل', 'زر التسجيل مش شغال', 'مش بيقبل التسجيل'], 'راجع رسالة الخطأ اللي بتظهرلك، هي بتقول السبب. أكتر أسباب: خانة إجبارية ناقصة (اللي عليها *، ومنها صورة البطاقة والصورة الشخصية وبيانات قريب الطوارئ)، أو المحافظة مش القاهرة أو الجيزة، أو رقم الموبايل أو الإيميل مش صحيح، أو الباسورد أقل من 6 أو سهل زيادة، أو تاريخ الميلاد غلط، أو الرقم أو الإيميل مسجل قبل كده وساعتها جرّب تسجيل الدخول بدل إنشاء حساب. كل اللجان الـ14 مفتوحة للتسجيل دلوقتي. لو لسه واقف، ابعت لواتساب الفرع 01125437834 سكرين شوت لرسالة الخطأ (من غير الباسورد) وهم يساعدوك.'],
  [['اسجل برقم اخويا', 'أسجل برقم أخويا', 'رقم اخويا مؤقتا', 'رقم أخويا مؤقتًا', 'اسجل برقم حد تاني', 'أسجل برقم حد تاني', 'رقم مش بتاعي', 'خط مش باسمي', 'اسجل برقم والدي', 'أسجل برقم والدي', 'اسجل برقم صاحبتي', 'أسجل برقم صاحبتي', 'لحد ما اجيب خط باسمي', 'لحد ما أجيب خط باسمي'], 'التسجيل برقم حد تاني مؤقتًا لحد ما تجيب خط باسمك مش معلن في الموقع، فما تعتمدش إنه مسموح أو ممنوع من عندي وما تسجلش برقم غيرك من نفسك. المعلن إن الموبايل خانة إجبارية في التسجيل، والدخول لحسابك بيكون برقم التليفون أو الاسم بالكامل أو الإيميل مع الباسورد. كلّم واتساب الفرع 01125437834 قبل التسجيل واشرح وضعك، وهم يقولولك تسجل إزاي.'],
  [['اشحن موبايلي يوم القافله', 'أشحن موبايلي يوم القافلة', 'مكان اشحن فيه موبايلي', 'مكان أشحن فيه موبايلي', 'شحن الموبايل يوم القافله', 'شحن الموبايل يوم القافلة', 'اجيب باور بانك', 'أجيب باور بانك', 'باور بانك يوم القافله', 'باور بانك يوم القافلة'], 'وجود مكان تشحن فيه موبايلك يوم القافلة، أو إنك تجيب باور بانك معاك، مش معلن في الموقع، فما تعتمدش إن فيه شحن متاح هناك ولا إنه ممنوع تجيب باور بانك. المعلن إن التجمع 7:30 الصبح في فرع فيصل والتحرك 9:00 والرجوع 9:00 بالليل. اسأل ليدر لجنتك أو واتساب الفرع 01125437834 قبل القافلة.'],
  [['سخونيه جامده', 'سخونية جامدة', 'حرارته عاليه', 'حرارته عالية', 'ابني تعبان دلوقتي', 'استني القافله الجايه ولا', 'أستنى القافلة الجاية ولا', 'تعبان دلوقتي استني القافله', 'عنده سخونيه دلوقتي'], 'ما تستناش القافلة الجاية لو الحالة تعبانة دلوقتي. أنا مش بقدم تشخيص أو علاج، ولو دي حالة طارئة أو الحالة بتسوء كلّم الإسعاف 123 فورًا أو روح أقرب مستشفى أو دكتور. القوافل كشفها وتحاليلها وعلاجها مجانًا يوم القافلة بس، وهي مش بديل عن الرعاية الطبية العاجلة.'],
  [['اختار تخصص العياده', 'أختار تخصص العيادة', 'اختار العياده اللي هشتغل فيها', 'أختار العيادة اللي هشتغل فيها', 'التوزيع علي العيادات', 'التوزيع على العيادات', 'اشتغل في عياده معينه', 'أشتغل في عيادة معينة', 'تخصص العياده اللي هشتغل'], 'اختيارك تخصص أو عيادة معينة تشتغل فيها يوم القافلة، أو طريقة توزيع المتطوعين على العيادات، مش معلنة في الموقع، فما تعتمدش إنك هتختار بنفسك ولا إن التوزيع من الإدارة من عندي. المعلن إن لجنة العيادات بتجهز المكان حسب التخصصات المتاحة، وهي حلقة الوصل مع لجنة الدكاترة. اسأل ليدر لجنتك أو واتساب الفرع 01125437834 قبل القافلة عن رغبتك.'],
  [['اتبرع بادويه من صيدليتي', 'أتبرع بأدوية من صيدليتي', 'تبرع بادويه', 'تبرع بأدوية', 'اتبرع بادويه', 'أتبرع بأدوية', 'ادويه من صيدليتي', 'أدوية من صيدليتي', 'اجيب الادويه الفرع ولا يوم القافله', 'أجيب الأدوية الفرع ولا يوم القافلة'], 'التبرع العيني بأدوية من صيدلية أو شركة، وطريقة تسليمه للفرع أو يوم القافلة، مش معلن في الموقع، فما تجيبش الأدوية يوم القافلة من نفسك. المعلن إن لجنة الصيدلية بتعمل جرد دوري وبتستبعد الأدوية منتهية الصلاحية قبل القافلة. كلّم واتساب الفرع 01125437834 قبل ما تجيب حاجة وقولهم أنواع الأدوية وكمياتها وتواريخ صلاحيتها، وهم يقولولك يقبلوها وتتسلم إزاي وفين. وده غير التبرع النقدي، ومفيش حملة تبرع معلنة على الموقع دلوقتي ومفيش أرقام تحويل معلنة في الموقع.'],
  [['اسيب فيه ابني', 'أسيب فيه ابني', 'اسيب ابني الصغير وقت الانترفيو', 'أسيب ابني الصغير وقت الانترفيو', 'مكان اسيب فيه ابني', 'مكان أسيب فيه ابني', 'حضانه وقت الانترفيو', 'حضانة وقت الانترفيو', 'اجيب ابني معايا الانترفيو', 'أجيب ابني معايا الانترفيو', 'اسيب بنتي وقت الانترفيو', 'أسيب بنتي وقت الانترفيو', 'اجيب ابني الصغير معايا يقعد', 'أجيب ابني الصغير معايا يقعد', 'ابني الصغير معايا يقعد جنبي', 'يقعد جنبي وانا بعمل الانترفيو', 'يقعد جنبي وأنا بعمل الانترفيو', 'اجيب بنتي الصغيره معايا يقعد', 'أجيب بنتي الصغيرة معايا يقعد', 'بنتي الصغيره معايا تقعد جنبي', 'طفلي معايا وقت الانترفيو', 'ابني معايا وانا بعمل الانترفيو'], 'وجود مكان أو حضانة في الفرع تسيب فيه ابنك الصغير وقت الانترفيو، أو إنك تجيبه معاك، مش معلن في الموقع، فما تعتمدش إن فيه حد هيقعد بيه. المعلن إن الانترفيو الجاي الجمعة 22 يناير 2027 من 1 لـ5 مساءً في فرع فيصل. كلّم واتساب الفرع 01125437834 قبل الانترفيو واسألهم عن إحضار طفل أو ترتيب بديل.'],
  [['عايزه تكشف في القافله', 'عايزة تكشف في القافلة', 'امي عايزه تكشف', 'أمي عايزة تكشف', 'تكشف في القافله الجايه', 'تكشف في القافلة الجاية', 'اجيبها معايا يوم القافله', 'أجيبها معايا يوم القافلة', 'لازم تسجل قبلها عشان تكشف', 'المستفيد يسجل ازاي', 'تسجيل المستفيدين للكشف', 'عايز اكشف في القافله', 'عايز أكشف في القافلة'], 'الكشف في القوافل مجاني للمستفيدين، لكن طريقة تسجيل المستفيد قبل القافلة أو إنه ييجي يومها على طول مش معلنة في الموقع، فما تعتمدش إنها هتكشف لو جبتها من غير تأكيد، خصوصًا إن القوافل بتروح قرى بره الفرع. كلّم واتساب الفرع 01125437834 قبل القافلة وقولهم مكان سكنها وحالتها، وهم يقولولك أقرب قافلة ليها وطريقة الكشف.'],
  [['اعدي علي الفرع قبل ما اسجل', 'أعدي على الفرع قبل ما أسجل', 'ازور الفرع قبل التسجيل', 'أزور الفرع قبل التسجيل', 'الفرع بيفتح امتي', 'الفرع بيفتح إمتى', 'مواعيد فتح الفرع', 'ساعات عمل الفرع', 'اتعرف علي اللجان قبل ما اسجل', 'أتعرف على اللجان قبل ما أسجل', 'اروح الفرع اسال قبل ما اسجل'], 'زيارة الفرع قبل التسجيل للتعرف على اللجان ومواعيد فتح الفرع مش معلنة في الموقع، فما تعتمدش إنك هتلاقي حد يستقبلك في أي وقت. المعلن إن التسجيل لسكان القاهرة والجيزة من الموقع، وحضور الانترفيو الجاي الجمعة 22 يناير 2027 من 1 لـ5 مساءً في فرع فيصل، واعتماد الإدارة بعد الانترفيو. لو عايز تعرف اللجان اسأل سميع «إيه اللجان؟»، ولو عايز تزور الفرع كلّم واتساب الفرع 01125437834 الأول واتفق على ميعاد.'],
  [['افاده من الفرع للجامعه', 'إفادة من الفرع للجامعة', 'افاده تثبت اني متطوع', 'إفادة تثبت إني متطوع', 'خطاب افاده', 'خطاب إفادة', 'افاده قبل ما اكمل ست شهور', 'إفادة قبل ما أكمل ست شهور', 'ورقه تثبت اني متطوع', 'ورقة تثبت إني متطوع'], 'إصدار إفادة أو ورقة من الفرع للجامعة أو جهة شغل تثبت إنك متطوع، خصوصًا قبل ما تكمل 6 شهور، مش معلن في الموقع، فما تعتمدش إنها هتطلع أو مش هتطلع من عندي. المعلن إن الشهادة المعتمدة عربي وإنجليزي بعد 6 شهور متواصل بحد أدنى مشاركتين شهريًا. لو محتاج إفادة قبل كده كلّم واتساب الفرع 01125437834 وقولهم الجهة اللي طالباها وسببها.'],
  [['ابقي ليدر لجنه', 'أبقى ليدر لجنة', 'عايز ابقي ليدر', 'عايز أبقى ليدر', 'ازاي ابقي ليدر', 'إزاي أبقى ليدر', 'ليدر لجنه اقدم ازاي', 'ليدر لجنة أقدم إزاي', 'ابقي مسئول لجنه', 'أبقى مسئول لجنة'], 'طريقة التقديم أو الاختيار لليدر لجنة مش معلنة في الموقع، فما تعتمدش إن فيه تقديم مفتوح أو شروط معينة من عندي. المعلن إن التسلسل الإداري في اللايحة: ليدر اللجنة ثم إتش آر ثم نائب الفرع. لو إنت متطوع حالي وعايز تتولى قيادة لجنتك، كلّم واتساب الفرع 01125437834 أو إتش آر واسألهم عن الطريق المعتمد.'],
  [['اجتماع تعريفي قبل الانترفيو', 'اجتماع تعريفي قبل الإنترفيو', 'لقاء تعريفي قبل الانترفيو', 'يوم تعريفي قبل الانترفيو', 'اتعرف علي اللجان قبل الانترفيو', 'أتعرف على اللجان قبل الانترفيو'], 'اجتماع أو يوم تعريفي قبل الانترفيو للتعرف على اللجان مش معلن في الموقع، فما تعتمدش إنه موجود أو مش موجود من عندي. المعلن إن الانترفيو الجاي الجمعة 22 يناير 2027 من 1 لـ5 مساءً في فرع فيصل، ومفيش انترفيو السبت 30 يناير، وبعد حضوره حسابك بيتعتمد. لو عايز تعرف اللجان قبلها اسأل سميع «إيه اللجان؟» أو كلّم واتساب الفرع 01125437834.'],
  [['طوارئ', 'اسعاف', 'حاله خطيره', 'حالة خطيرة'], 'لو دي حالة طارئة كلّم الإسعاف 123 فورًا. أنا بجاوب على أسئلة القوافل والتطوع والفرع بس، مش أسئلة طبية.'],
  [['نسيت التيشيرت والفيست', 'نسيت التيشيرت', 'نسيت التي شيرت', 'نسيت الفيست', 'اطلع من غير التيشيرت', 'أطلع من غير التيشيرت', 'من غير التيشيرت والفيست', 'هرجع لو نسيت التيشيرت'], 'اللايحة بتطلب الالتزام باللبس والتيشيرت والفيست يوم القافلة. لو نسيتهم، هل هتطلع من غيرهم أو ترجع تجيبهم أو فيه بديل في الفرع؟ ده مش معلن في الموقع، فما تعتمدش إنك هتطلع من غيرهم ولا إنك هترجع. كلّم ليدر لجنتك أو واتساب الفرع 01125437834 فورًا قبل ميعاد التجمع 7:30 الصبح وقولهم إنك نسيتهم.'],
  [['اسمي ينزل في كشف المتبرعين', 'كشف المتبرعين', 'نشر اسم المتبرع', 'اسم المتبرع علي الصفحه', 'اسم المتبرع على الصفحة', 'التبرع بيبقي سري', 'التبرع بيبقى سري', 'التبرع سري', 'ينزل اسمي بعد التبرع', 'اسمي يتنشر بعد التبرع'], 'نشر أسماء المتبرعين على الصفحة أو كشف متبرعين، أو إن التبرع يبقى سري ومجهول، مش معلن في الموقع، فما تعتمدش إن اسمك هيتنشر ولا إنه هيتخفي. مفيش حملة تبرع معلنة على الموقع دلوقتي، ومفيش أرقام تحويل معلنة في الموقع. كلّم واتساب الفرع 01125437834 قبل ما تتبرع وقولهم عايز اسمك يظهر ولا التبرع يبقى من غير اسم.'],
  [['لسه في ثانوي', 'لسا في ثانوي', 'في ثانوي وعندي', 'طالب ثانوي ينفع اتطوع', 'طالب ثانوي ينفع أتطوع', 'لازم اكون في الجامعه', 'لازم أكون في الجامعة', 'ينفع اتطوع وانا في المدرسه', 'ينفع أتطوع وأنا في المدرسة', 'حد ادني للسن', 'حد أدنى للسن'], 'الحد الأدنى لسن التطوع أو قبول طلبة ثانوي مش معلن في الموقع، فما تعتمدش إنك مقبول أو مرفوض عشان سنك أو إن لازم تكون في الجامعة من عندي. المعلن عمومًا: التسجيل لسكان القاهرة والجيزة، وصورة البطاقة والصورة الشخصية من الخانات الإجبارية، وحضور الانترفيو الجاي الجمعة 22 يناير 2027 من 1 لـ5 مساءً في فرع فيصل، واعتماد الإدارة بعد الانترفيو. كلّم واتساب الفرع 01125437834 قبل ما تسجل وقولهم سنك ومرحلتك الدراسية.'],
  [['اتقبلت في قافله وحصل ظرف', 'اتقبلت في قافلة وحصل ظرف', 'حصل ظرف ومقدرتش اروح', 'حصل ظرف ومقدرتش أروح', 'ابلغ مين وامتي عشان ما اتحظرش', 'أبلغ مين وإمتى عشان ما أتحظرش', 'مش هقدر اروح بعد ما اتقبلت', 'مش هقدر أروح بعد ما اتقبلت'], 'لو اتقبلت وحصل ظرف ومش هتقدر تروح، الغي تقديمك بنفسك من حسابك في بوابة المتطوعين بزر «إلغاء التقديم» جنب الفعالية قبل ما تبدأ، وبلّغ واتساب الفرع 01125437834 في نفس الوقت. المهم ما تغيبش من غير إلغاء: اللي يتقبل وما يجيش من غير ما يلغي بيتحظر فعاليتين، ولو الغياب اتكرر حسابه بيتوقف تلقائيًا.'],
  [['اصل البطاقه يوم الانترفيو', 'أصل البطاقة يوم الانترفيو', 'اجيب اصل البطاقه', 'أجيب أصل البطاقة', 'صوره البطاقه كفايه', 'صورة البطاقة كفاية', 'اصل البطاقه معايا', 'أصل البطاقة معايا', 'اجيب البطاقه الاصليه', 'أجيب البطاقة الأصلية'], 'إحضار أصل البطاقة يوم الانترفيو مش معلن في الموقع، فما تعتمدش إن الصورة كفاية أو إن الأصل مطلوب من عندي. المعلن إن صورة البطاقة من الخانات الإجبارية في التسجيل، والانترفيو الجاي الجمعة 22 يناير 2027 من 1 لـ5 مساءً في فرع فيصل. كلّم واتساب الفرع 01125437834 قبل الانترفيو واسألهم تجيب الأصل ولا لا.'],
  [['متطوع في جمعيه تانيه', 'متطوع في جمعية تانية', 'جمعيه خيريه تانيه', 'جمعية خيرية تانية', 'اتطوع في مكانين', 'أتطوع في مكانين', 'لازم اسيب الجمعيه', 'لازم أسيب الجمعية', 'متطوع في مكان تاني', 'اتطوع معاكم وانا في جمعيه'], 'التطوع معانا وانت متطوع في جمعية تانية في نفس الوقت مش معلن بقاعدة في الموقع، فما تعتمدش إنه مسموح أو إن لازم تسيب الجمعية التانية من عندي. المعلن عمومًا: التسجيل لسكان القاهرة والجيزة، وحضور الانترفيو الجاي الجمعة 22 يناير 2027 من 1 لـ5 مساءً في فرع فيصل، واعتماد الإدارة بعد الانترفيو، وبعدها التقديم بس على الفعاليات اللي تناسب وقتك وإلغاء التقديم بزر «إلغاء التقديم» لو حصل تعارض، لأن الغياب من غير إلغاء بيحظر فعاليتين. كلّم واتساب الفرع 01125437834 واشرح وضعك قبل ما تسجل.'],
  [['بدل انتقال', 'بدل الانتقال', 'مواصلاتي للفرع', 'مواصلاتي على حسابي', 'مصاريف المواصلات', 'فلوس المواصلات', 'بدل مواصلات'], 'بدل انتقال أو تعويض مواصلات للمتطوعين مش معلن في الموقع، فما تعتمدش إنه موجود أو مش موجود من عندي. المعلن إن التجمع 7:30 الصبح في فرع فيصل والتحرك 9:00 والرجوع 9:00 بالليل. اسأل واتساب الفرع 01125437834 قبل ما تعتمد على أي بدل.'],
  [['مش مصري بس مقيم', 'مش مصري ومقيم', 'غير مصري مقيم', 'أجنبي مقيم', 'اجنبي مقيم', 'مش مصري ينفع اتطوع', 'مش مصري ينفع أتطوع', 'جنسيتي مش مصرية', 'جنسيتي مش مصريه'], 'شرط الجنسية للتطوع مش معلن في الموقع، فما تعتمدش إن غير المصري مقبول أو مرفوض من عندي. المعلن إن التسجيل لسكان القاهرة والجيزة بس، وصورة البطاقة من الخانات الإجبارية في التسجيل. كلّم واتساب الفرع 01125437834 قبل ما تسجل وقولهم جنسيتك وإقامتك وإثبات الهوية اللي معاك.'],
  [['اجيب اكل من البيت', 'أجيب أكل من البيت', 'اكل من البيت يوم القافله', 'أكل من البيت يوم القافلة', 'اشارك الاكل مع زمايلي', 'أشارك الأكل مع زمايلي', 'اجيب اكل معايا القافله'], 'إحضار أكل شخصي من البيت ومشاركته مع الزملاء يوم القافلة مش معلن في الموقع، فما تعتمدش إنه مسموح ولا ممنوع. المعلن إن لجنة الاستكشاف والتغذية بترتب وجبات نهاية القافلة وبتشتري البريك للمتطوعين والدكاترة. اسأل ليدر لجنتك أو واتساب الفرع 01125437834 قبل القافلة.'],
  [['اتبرع بالدولار', 'أتبرع بالدولار', 'اتبرع من بره مصر', 'أتبرع من بره مصر', 'تبرع من خارج مصر', 'عايش بره مصر وعايز اتبرع', 'عايش برا مصر وعايز أتبرع', 'تبرع بالدولار', 'بالدولار من بره', 'عايش بره مصر', 'عايش برا مصر', 'من بره مصر اقدر اتبرع', 'اتبرع من الخارج'], 'التبرع من خارج مصر أو بالدولار أو بعملة تانية مش معلن في الموقع، فما تعتمدش على طريقة تحويل معينة. حملة «أثر نرى» تمت الحمد لله، ومفيش حملة تبرع معلنة على الموقع دلوقتي، ومفيش أرقام تحويل معلنة في الموقع. كلّم واتساب الفرع 01125437834 قبل ما تتبرع وحدد الحملة واسألهم عن الطريقة المتاحة من بلدك.'],
  [['وانا في الجيش', 'وأنا في الجيش', 'في الجيش وبنزل اجازات', 'في الجيش وبنزل إجازات', 'اتطوع وانا في الجيش', 'أتطوع وأنا في الجيش', 'الخدمه العسكريه والتطوع', 'الخدمة العسكرية والتطوع'], 'التطوع أثناء الخدمة العسكرية مش معلن بقاعدة خاصة في الموقع، فما تعتمدش إنه مسموح أو ممنوع من عندي. المعلن عمومًا: التسجيل لسكان القاهرة والجيزة، وحضور الانترفيو الجاي الجمعة 22 يناير 2027 من 1 لـ5 مساءً في فرع فيصل، واعتماد الإدارة بعد الانترفيو، وبعدها التقديم بس على الفعاليات اللي تناسب وقتك وإلغاء التقديم بزر «إلغاء التقديم» لو حصل تعارض، لأن الغياب من غير إلغاء بيحظر فعاليتين. كلّم واتساب الفرع 01125437834 واشرح مواعيد إجازاتك قبل ما تعتمد على التسجيل.'],
  [['انت مين', 'إنت مين', 'مين سميع', 'مين انت', 'عرف نفسك'], 'أنا سميع القوافل 👂🧠 مساعد فرع فيصل. اسألني عن التطوع واللجان والقوافل والتبرع.'],
  [['عدد اللجان', 'كام لجنه', 'كام لجنة', 'ايه اللجان', 'إيه اللجان', 'اللجان ايه', 'اسماء اللجان', 'أسماء اللجان'], () => `عندنا 14 لجنة: ${FAQ_COMMITTEES.map(c => c[0]).join('، ')}. اسألني عن أي واحدة وأقولك بتعمل إيه.`],
  [['ازاي اسجل', 'إزاي أسجل', 'ازاي اتطوع', 'إزاي أتطوع', 'عايز اتطوع', 'عايز أتطوع', 'انضم ازاي', 'التسجيل ازاي', 'تسجيل متطوع', 'باب التطوع', 'متي يفتح التسجيل', 'متى يفتح التسجيل', 'يفتح التسجيل امتي', 'التسجيل مفتوح'], 'سجّل من بوابة المتطوعين في الموقع، التسجيل 4 خطوات: بياناتك الشخصية، اللجنة والتفاصيل، الطوارئ والتأكيد، ولايحة الفرع اللي لازم تقراها وتأكد على كل بند فيها قبل ما تسجل. بعدها لازم تسجل في الانترفيو الجاي وتحضره: الجمعة 22 يناير 2027 من 1 لـ5 مساءً في فرع فيصل، وبعد الحضور حسابك بيتعتمد وتقدر تقدم على القوافل والفعاليات. قبل الانترفيو مش هتقدر تقدم على أي قافلة أو كامب. لو كنت متطوع قديم وحضرت معانا قبل كده، علّم على كده وانت بتسجل واطلب تخطي الانترفيو، والتخطي بيتم باعتماد الأدمن.'],
  [['بعد التسجيل', 'بعد ما اسجل', 'الاعتماد', 'امتي اتقبل', 'إمتى أتقبل', 'قيد المراجعه', 'قيد المراجعة', 'المقابله', 'المقابلة', 'مقابلات', 'انترفيو', 'الانترفيو', 'متطوع قديم', 'تخطي الانترفيو'], 'طلبك بيبقى قيد المراجعة عند الإدارة. الانترفيو عادة آخر سبت من كل شهر، بس المرة الجاية استثناء: الجمعة 22 يناير 2027 من 1 لـ5 مساءً في فرع فيصل، ومفيش انترفيو السبت 30 يناير بقرار الإدارة. سجّل في الانترفيو من بوابة المتطوعين واحضره، وبعدها حسابك بيتعتمد وتقدر تقدم على القوافل. المتطوع القديم يقدر يطلب تخطي الانترفيو، والتخطي باعتماد الأدمن بس. مفيش ميعاد محدد معلن للرد، فلو عايز تتابع كلّم واتساب الفرع 01125437834.'],
  [['محافظه', 'محافظة', 'المحافظات', 'من بره القاهره', 'من بره الجيزه', 'ساكن في', 'انا من'], 'التسجيل من الموقع لسكان القاهرة والجيزة بس، ودول الاختيارين اللي في خانة المحافظة. لو إنت من محافظة تانية، كلّم الفرع واتساب 01125437834 واسألهم.'],
  [['الخانات الاجباريه', 'الخانات الإجبارية', 'خانات اجباريه', 'ايه المطلوب', 'إيه المطلوب', 'المطلوب للتسجيل', 'اوراق', 'أوراق', 'صوره البطاقه', 'صورة البطاقة', 'الصوره الشخصيه', 'الصورة الشخصية', 'كارنيه'], 'الخانات اللي عليها * إجبارية: الاسم بالكامل، تاريخ الميلاد، رقم الموبايل، الإيميل، المحافظة (القاهرة أو الجيزة)، اللجنة، إنت متاح إمتى، عندك مشكلة صحية الإدارة لازم تعرفها ولا لأ، عندك مشكلة في السفر ولا لأ، اسم ورقم قريب للطوارئ، صورة البطاقة، الصورة الشخصية، والباسورد وتأكيده (6 حروف أو أرقام على الأقل). مفيش رفع كارنيه كلية.'],
  [['نسيت الباسورد', 'نسيت كلمه السر', 'نسيت كلمة السر', 'مش عارف ادخل', 'الدخول ازاي', 'ادخل ازاي', 'تسجيل الدخول'], 'ادخل من بوابة المتطوعين برقم تليفونك أو اسمك بالكامل أو إيميلك، مع الباسورد اللي عملته وقت التسجيل. نسيت الباسورد؟ كلّمنا واتساب 01125437834، وما تبعتش باسوردك لحد.'],
  [['الفرع فين', 'عنوان الفرع', 'العنوان', 'مكان الفرع', 'اروح الفرع', 'الخريطه', 'الخريطة'], 'فرعنا في شارع فيصل، الطوابق، قدام بنزينة غازتك. بنتجمع فيه صباح يوم القافلة ونرجع له بالليل، والخريطة موجودة في قسم «الفرع» في الموقع.'],
  [['اوصل للفرع ازاي', 'أوصل للفرع إزاي', 'اوصل لفرع فيصل', 'أوصل لفرع فيصل', 'بالمترو', 'اقرب محطه مترو', 'أقرب محطة مترو', 'محطه مترو', 'محطة مترو', 'اروح ازاي', 'أروح إزاي', 'المواصلات للفرع'], 'فرعنا في شارع فيصل، الطوابق، قدام بنزينة غازتك، والخريطة موجودة في قسم «الفرع» في الموقع. أقرب محطة مترو أو خط مواصلات معين مش معلن في الموقع، فافتح الخريطة واختار الطريق المناسب ليك، ولو محتاج تأكيد كلّم واتساب الفرع 01125437834 قبل ما تتحرك.'],
  [['صورتي ظهرت', 'صورتي في صور', 'احذف صورتي', 'أحذف صورتي', 'حذف صورتي', 'طلب حذف صوره', 'طلب حذف صورة', 'اشيل صورتي', 'أشيل صورتي', 'صور منشوره', 'صور منشورة'], 'طلب حذف صورة منشورة ليك على صفحة الفرع وميعاد تنفيذ الحذف مش معلنين في الموقع، فما أقدرش أوعدك إنها هتتحذف أو إمتى. ابعت لينك الصورة أو البوست لواتساب الفرع 01125437834 واطلب حذفها، وإدارة الفرع هي اللي هترد عليك.'],
  [['البس كاب', 'ألبس كاب', 'كاب او طرحه', 'كاب أو طرحة', 'طرحه بلون', 'طرحة بلون', 'لون مختلف عن زي', 'لون الطرحه', 'لون الطرحة', 'لون الكاب'], 'اللايحة بتطلب الالتزام باللبس والتيشيرت والفيست يوم القافلة، لكن لون الكاب أو الطرحة أو لبسهم بلون مختلف عن زي القافلة مش معلن في الموقع. اسأل ليدر لجنتك أو واتساب الفرع 01125437834 قبل القافلة عشان تتأكد.'],
  [['مواعيد القافله', 'مواعيد القافلة', 'التجمع الساعه', 'التجمع الساعة', 'التحرك الساعه', 'بنرجع امتي', 'بنرجع إمتى', 'موعد التجمع', 'ميعاد التجمع', 'التجمع والعوده', 'التجمع والعودة'], 'بنتجمع 7:30 الصبح في الفرع، بنتحرك 9:00، وبنرجع 9:00 بالليل. ميعاد كل فعالية بيبقى مكتوب في صفحتها كمان.'],
  [['اقرب قافله', 'أقرب قافلة', 'القافله الجايه', 'القافلة الجاية', 'الفعاليات الجايه', 'الفعاليات الجاية', 'ايه الجاي', 'إيه الجاي', 'قوافل جايه', 'قوافل جاية', 'الميعاد الجاي'], (events) => events.length ? `دي الفعاليات الجاية:\n${events.map(e => `- ${e.title} (${{convoy:'قافلة طبية',camp:'كامب',training:'تدريب',activity:'نشاط',meeting:'اجتماع',interview:'مقابلة'}[e.kind]||e.kind}) ${e.date}${e.end_date && e.end_date !== e.date ? ` لحد ${e.end_date}` : ''}${e.time ? `، ${e.time}` : ''}${e.location ? `، في ${e.location}` : ''}`).join('\n')}\nقدم عليها من بوابة المتطوعين بعد اعتماد حسابك.` : 'مفيش فعاليات معلنة دلوقتي. أول ما تتحدد قافلة جديدة هتنزل في قسم الفعاليات في الموقع.'],
  [['كامب الوادي', 'الوادي الجديد', 'طب والكامب', 'الكامب مش ب 10 الف', 'الكامب مش بعشره', 'هدف الكامب', 'تبرع الكامب'], 'كامب الوادي مش معلن على الموقع دلوقتي، ومفيش حملة تبرع ليه شغالة على الموقع. تابع قسم الفعاليات في الموقع، ولو عايز تتبرع عمومًا كلّم واتساب الفرع 01125437834.'],
  [['اكمل التلات ايام', 'أكمل التلات أيام', 'يوم واحد بس في الكامب', 'يوم واحد في كامب الوادي', 'اجي يوم واحد وامشي', 'أجي يوم واحد وأمشي', 'احضر يوم واحد من الكامب', 'أحضر يوم واحد من الكامب', 'جزء من ايام الكامب', 'جزء من أيام الكامب', 'امشي بدري من الكامب', 'أمشي بدري من الكامب', 'لازم اكمل ايام الكامب كلها', 'لازم أكمل أيام الكامب كلها', 'يوم واحد بس من ايام كامب الوادي', 'يوم واحد بس من أيام كامب الوادي', 'احضر يوم واحد بس من ايام', 'أحضر يوم واحد بس من أيام', 'لازم التلاته في الكامب', 'لازم التلاتة في الكامب', 'ايام كامب الوادي التلاته', 'أيام كامب الوادي التلاتة'], 'حضور يوم واحد بس من الكامب أو المشي بدري قبل ما يخلص مش معلن في الموقع، فما تعتمدش إنه متاح ولا إنه ممنوع. كلّم واتساب الفرع 01125437834 قبل ما تقدم وقولهم اليوم اللي تقدر تحضره، وهم يقولولك ينفع ولا لازم أيام الكامب كلها.'],
  [['هنبات فين', 'نبات فين', 'النوم في الكامب', 'مكان النوم', 'نوم الكامب', 'الاكل في الكامب', 'الأكل في الكامب', 'اكل الكامب'], 'ترتيبات النوم والأكل في الكامب مش معلنة عندي، فما تعتمدش على مكان نوم أو وجبات معينة من غير تأكيد. اسأل واتساب الفرع 01125437834 قبل الكامب عن مكان المبيت والأكل وإيه اللي تجيبه معاك.'],
  [['اثر نري', 'أثر نرى', 'حمله الرمد', 'حملة الرمد', 'فاضل كام علي الرمد', 'فاضل كام على الرمد', 'باقي كام علي الرمد'], 'حملة «أثر نرى» للعيون اتقفلت وتمت الحمد لله، فمفيش تبرع ليها دلوقتي، ومفيش حملة تبرع معلنة على الموقع حاليًا. عايز تتبرع عمومًا؟ دوس زر «تبرع» في الموقع أو كلّم واتساب الفرع 01125437834.'],
  [['اتقبلت ولا لا', 'اتقبلت ولا لأ', 'انا اتقبلت', 'أنا اتقبلت', 'حاله طلبي', 'حالة طلبي', 'هعرف منين اني اتقبلت', 'اعرف منين اني اتقبلت', 'هعرف ازاي اني اتقبلت', 'اعرف ازاي اتقبلت', 'عرفت منين القبول'], 'مش عندي معلومة عن حالة قبولك، ومقدرش أأكدها من هنا. حالة حسابك بتبان في بوابة المتطوعين: بعد التسجيل بيبقى «قيد المراجعة»، والاعتماد للمتطوع الجديد بعد حضور الانترفيو (الجمعة 22 يناير 2027 من 1 لـ5 مساءً في فرع فيصل)، مش قبل الانترفيو. ما تعتمدش على إيميل هيوصلك، وتابع حسابك في البوابة، ولو عايز تتأكد كلّم فريق الفرع واتساب 01125437834.'],
  [['اتبرع ازاي', 'أتبرع إزاي', 'التبرع', 'عايز اتبرع', 'تبرعات'], 'دوس زر «تبرع» في الموقع، أو كلّم واتساب الفرع 01125437834 وحدد وجهة تبرعك. مفيش حملة تبرع معلنة على الموقع دلوقتي، ومفيش أرقام تحويل معلنة في الموقع، فما تبعتش فلوس لأي رقم تاني.'],
  [['ارعي قافله', 'أرعى قافلة', 'رعايه قافله', 'رعاية قافلة', 'راعي'], 'كلّم واتساب الفرع 01125437834 وقولهم عايز ترعى قافلة، أو ابعت لإيميل الموارد البشرية hr.quafeltebyfaisal@gmail.com.'],
  [['تواصل', 'اكلمكم ازاي', 'أكلمكم إزاي', 'رقم التليفون', 'رقم الواتساب', 'واتساب الفرع', 'الخط الساخن', 'ايميل', 'إيميل', 'فيسبوك', 'صفحتكم', 'انستجرام', 'إنستجرام', 'انستا'], `كلّمنا: ${FAQ_CONTACT}. الخط الساخن لجمعية رسالة 19450.`],
  [['بتعملوا ايه', 'بتعملوا إيه', 'القافله بتعمل', 'القافلة بتعمل', 'الخدمات', 'الكشف بكام', 'بفلوس', 'مجاني', 'مجانا', 'مجانًا'], 'القافلة مستشفى متنقلة بتروح القرية ليوم واحد: كشف في تخصصات مختلفة منها الأسنان والأطفال والباطنة، تحاليل في نفس اليوم، وعلاج بيتصرف بعد الكشف. كله مجانًا.'],
  [['الفرق بين الكامب والقافله', 'الفرق بين الكامب والقافلة', 'كامب ولا قافله', 'كامب ولا قافلة', 'يعني ايه كامب', 'يعني إيه كامب'], 'القافلة يوم واحد وبتروح المحافظات القريبة، والكامب تلات أيام للأماكن البعيدة. الاتنين بيطلعوا من فرع فيصل، والتقديم من بوابة المتطوعين بعد اعتماد حسابك.'],
  [['الغياب', 'غبت', 'الحظر', 'محظور', 'الحساب اتوقف', 'اتوقفت'], 'لو اتقبلت في فعالية وما جيتش، هتتحظر فعاليتين، ولو الغياب اتكرر حسابك هيتوقف تلقائيًا. عندك ظرف؟ كلّم الإدارة قبلها على واتساب الفرع 01125437834.'],
  [['الغي تسجيلي', 'ألغي تسجيلي', 'الغاء التسجيل', 'إلغاء التسجيل', 'الغي التقديم', 'إلغاء التقديم', 'الغي تقديمي', 'مش هقدر اجي', 'مش هقدر أجي', 'اعتذر عن القافله', 'أعتذر عن القافلة', 'جالي ظرف'], 'أيوه، تقدر تلغي تقديمك من حسابك في بوابة المتطوعين بزر «إلغاء التقديم» جنب الفعالية، واعمل كده قبل يوم الفعالية؛ بعد ما الفعالية تبدأ أو يتسجل حضورك أو غيابك الإلغاء ما بيبقاش متاح والسجل ما بيتمسحش. المهم ما تغيبش من غير إلغاء: لو اتقبلت وما جيتش من غير ما تلغي، هتتحظر فعاليتين، ولو الغياب اتكرر حسابك هيتوقف تلقائيًا.'],
  [['اقدم في فعاليه', 'أقدم في فعالية', 'التقديم في القافله', 'التقديم في القافلة', 'اسجل في القافله', 'أسجل في القافلة'], 'لازم حسابك يتعتمد الأول، والجديد اعتماده بعد حضور الانترفيو. بعد الاعتماد ادخل بوابة المتطوعين واختار الفعالية وسجّل نفسك.'],
  [['الخصوصيه', 'الخصوصية', 'بياناتي', 'احذف بياناتي', 'امسح بياناتي', 'مين بيشوف'], 'بياناتك بتستخدم لتشغيل بوابة المتطوعين وتنظيم القوافل بس، وبيشوفها إدارة الفرع والكادر المسؤول. صورة البطاقة والصورة الشخصية مش بتظهر لمتطوعين تانيين، والباسورد بيتحفظ مشفر. عايز تصحح أو تحذف بياناتك؟ كلّم الموارد البشرية على hr.quafeltebyfaisal@gmail.com.'],
  [['المسوده', 'المسودة', 'قفلت الصفحه', 'قفلت الصفحة'], 'مسودتك بتتحفظ على جهازك بس، من غير الباسورد والصور، وبتتمسح بعد التسجيل أو بعد 7 أيام. لو قفلت ورجعت هتلاقيها مستنياك.'],
  [['الاشعارات', 'الإشعارات', 'تنبيهات'], 'الإشعارات اختيارية وتقدر تقفلها أي وقت، وبيوصلك بيها تنبيه القوافل الجديدة واعتماد حسابك. على آيفون ضيف الموقع للشاشة الرئيسية الأول.'],
  [['اسماء القوافل', 'أسماء القوافل', 'قوافل قبل كده', 'كامبات قبل كده', 'اسماء الكامبات', 'أسماء الكامبات', 'ايفنتات', 'إيفنتات'], 'دي أمثلة مؤكدة عندي، مش قائمة كاملة: قوافل «محطة أمل»، «نسيج»، «كالغيث»، «أبطال الحكاية / قصة صمود»، منيل هاني، وكفر الزيات «السطر الأخير». كامبات: «ميني كامب القادة 100 ميل»، «كامب العيلة»، ومرسى مطروح «المرسى». وحملات: «أكتوبر الوردي»، «أثر نرى»، وتارجت «كالبنيان».'],
  [['اخر قافله', 'آخر قافلة', 'كفر الزيات', 'السطر الاخير', 'السطر الأخير'], 'آخر قافلة كانت «السطر الأخير» في كفر الزيات، الجمعة 25 ديسمبر 2026، في المعهد الأزهري بنين بمنشأة سليمان، وهي آخر قوافل السنة.'],
  [['كامب العيله', 'كامب العيلة', 'مرسي مطروح', 'مرسى مطروح'], 'كامب «العيلة» كان في مرسى مطروح 27–28 نوفمبر. صوره على صفحة فيسبوك: facebook.com/QwafTbytRsaltFysl'],
  [['الفيست والتيشيرت', 'التيشيرت يوم القافله', 'التيشيرت يوم القافلة', 'بشتري التيشيرت', 'الاكل والشرب', 'الأكل والشرب', 'الاكل عليا', 'الأكل عليّا', 'التيشيرت', 'تي شيرت', 'تيشيرت النشاط'], 'اللايحة بتطلب الالتزام باللبس والتيشيرت والفيست، وفي التسجيل هتلاقي خانة «معاك تي شيرت النشاط؟» اختار أيوه أو لأ. شراء أو استلام التيشيرت والفيست مش معلن في الموقع، فاسأل الفرع واتساب 01125437834. والأكل: لجنة الاستكشاف والتغذية بتتفق على وجبات المتطوعين في نهاية القافلة وبتشتري «البريك» للمتطوعين والدكاترة.'],
  [['تدريب قبل', 'فيه تدريب', 'اول قافله', 'أول قافلة', 'بنزل علي طول', 'بنزل على طول', 'ورشه الكامب', 'ورشة الكامب'], 'المعلن قبل أول قافلة: تسجّل من الموقع، تحضر الانترفيو، حسابك يتعتمد، وبعدها تقدّم على القافلة وتلتزم بميعاد التجمع وتعليمات ليدر لجنتك. مفيش تدريب منفصل معلن في الموقع قبل القافلة، لكن الكامب ليه شروط: حضور ورشة الكامب إجباري، وميتنج قبل الكامب بليلة أو ليلتين، وانترفيو لجان. لو لجنتك ليها تدريب خاص الإدارة هتبلغك، أو اسأل واتساب الفرع 01125437834.'],
  [['مشكله سفر', 'مشكلة سفر', 'مشكله صحيه', 'مشكلة صحية', 'عندي مشكله', 'عندي مشكلة'], 'في التسجيل فيه خانات إجبارية عن المشاكل الصحية ومشاكل السفر للقوافل والكامبات. اكتبها بصراحة عشان الإدارة تراعيها.'],
  [['شرط السن', 'سني', 'عندي كام سنه', 'كلية معينه', 'كلية معينة', 'لازم اكون طالب', 'لازم أكون طالب', 'حد اقصى للسن', 'حد أقصى للسن', 'متقاعد', 'سن كبير', 'كبير في السن', 'فوق الخمسين', 'عندي 55 سنه', 'عندي 55 سنة'], 'مفيش شرط سن أو حد أقصى للسن أو كلية معينة معلن في الموقع، وخانة الكلية والفرقة اختيارية. الشرط المعلن: تكون من سكان القاهرة أو الجيزة، تسجل من الموقع وتحضر الانترفيو الجمعة 22 يناير 2027 من 1 لـ5 مساءً في فرع فيصل، واعتماد الإدارة بعد الانترفيو. لو عندك مشكلة صحية أو مشكلة سفر اكتبها في خاناتها في التسجيل.'],
  [['شكرا', 'شكرًا', 'تسلم'], 'العفو 🌿 لو عندك سؤال تاني عن التطوع أو القوافل اسألني.'],
  [['سلام', 'اهلا', 'أهلا', 'ازيك', 'إزيك'], 'أهلًا بيك 🌿 أنا سميع، اسألني عن التطوع واللجان والقوافل والتبرع.'],
  [['معتمدة من وزارة التضامن', 'معتمده من وزاره التضامن', 'جهة اعتماد الشهادة', 'جهه اعتماد الشهاده', 'مين بيعتمد الشهادة', 'اعتماد الشهادة منين', 'الشهادة من الفرع بس', 'شهادة معتمدة منين'], 'المعلن إن الشهادة معتمدة عربي وإنجليزي بعد 6 شهور متواصل بحد أدنى مشاركتين شهريًا. جهة الاعتماد نفسها، سواء وزارة التضامن أو الفرع أو غيرهم، مش معلنة في الموقع، فما تعتمدش على جهة معينة واسأل واتساب الفرع 01125437834 قبل ما تبني عليها حاجة.'],
  [['شهاده', 'شهادة', 'شهاده التطوع', 'شهادة التطوع'], 'الشهادة معتمدة عربي وإنجليزي بعد 6 شهور متواصل، بحد أدنى مشاركتين شهريًا.'],
  [['خطاب توصيه', 'خطاب توصية', 'السي في', 'سيره ذاتيه', 'سيرة ذاتية', 'خبره في السي', 'خبرة في السي'], 'المعلن هو الشهادة المعتمدة عربي وإنجليزي بعد 6 شهور متواصل بحد أدنى مشاركتين شهريًا. خطاب التوصية أو احتساب التطوع خبرة في السيرة الذاتية مش معلن في الموقع، فاسأل الفرع واتساب 01125437834 قبل ما تعتمد عليه.'],
  [['رمضان بس', 'في رمضان بس', 'موسم واحد', 'فتره معينه بس', 'فترة معينة بس', 'بشتغل شيفتات', 'متاح الجمعة بس', 'متاح الجمعه بس', 'قوافل الجمعة فقط', 'قوافل الجمعه فقط', 'يوم الجمعة بس', 'يوم الجمعه بس', 'الجمعة فقط'], 'ينفع. سجّل كمتطوع واحضر الانترفيو، وبعد اعتماد حسابك إنت بتقدم على الفعاليات اللي تناسب وقتك بس (زي قوافل الجمعة)، ومفيش التزام شهري ثابت معلن. بس اللي تتقبل فيه لازم تحضره أو تلغي تقديمك قبلها بزر «إلغاء التقديم»، لأن الغياب من غير إلغاء بيحظرك فعاليتين وتكرار الغياب بيوقف الحساب. وخد بالك إن الشهادة شرطها 6 شهور متواصل بمشاركتين على الأقل كل شهر.'],
  [['لايحه', 'لايحة', 'قوانين الفرع', 'تعليمات الفرع', 'قواعد الفرع'], 'لايحة الفرع 13 بند بتظهرلك في آخر خطوة من التسجيل، ولازم تقرا كل بند وتأكد عليه قبل ما تسجل، وبتظهر تاني قبل التقديم على أي إيفنت مع شروط الإيفنت نفسه. أهمها: الالتزام باللبس والتيشيرت، اللي يسجل في قافلة وما يطلعهاش بدون عذر يتحظر قافلتين، التدخين ممنوع، التعاون مع كل اللجان والرفق بالمستفيدين وعدم تصويرهم بوشهم، والاختلاط ممنوع واللبس يكون مناسب.'],
  [['اوقف التطوع فتره', 'أوقف التطوع فترة', 'اوقف التطوع', 'أوقف التطوع', 'وقف التطوع', 'اسيب التطوع فتره', 'أسيب التطوع فترة', 'ارجع بعد الامتحانات', 'أرجع بعد الامتحانات', 'اوقف فتره وارجع', 'أوقف فترة وأرجع'], 'مفيش التزام شهري ثابت معلن، فتقدر ما تقدّمش على فعاليات وقت امتحاناتك وترجع تقدّم بعدها من حسابك. لو كنت مقبول في فعالية ومش هتقدر تحضرها الغي تقديمك قبلها بزر «إلغاء التقديم» عشان ما تتحظرش فعاليتين. خد بالك إن الشهادة شرطها 6 شهور متواصل بمشاركتين على الأقل كل شهر، فالوقف بيأثر على استمرارية الشهادة. التجميد الرسمي للحساب مش معلن، فلو الوقفة طويلة كلّم واتساب الفرع 01125437834.'],
  [['وقتي ضيق في الدراسة', 'وقتي ضيق', 'يأثر على مذاكرتي', 'ياثر على مذاكرتي', 'من غير ما يأثر على مذاكرتي', 'ابدأ التطوع ازاي', 'أبدأ التطوع إزاي', 'ابدا التطوع ازاي', 'طالب ووقتي ضيق'], 'ابدأ بالتسجيل من الموقع لو إنت من سكان القاهرة أو الجيزة، وبعدين احضر الانترفيو الجاي الجمعة 22 يناير 2027 من 1 لـ5 مساءً في فرع فيصل، وحسابك بيبقى قيد المراجعة لحد اعتماد الإدارة بعد الانترفيو. بعد الاعتماد قدّم بس على الفعاليات اللي تناسب وقت دراستك، فمفيش التزام شهري ثابت معلن، ولو اتقبلت في فعالية وبقى عندك تعارض الغي تقديمك قبلها بزر «إلغاء التقديم» عشان الغياب من غير إلغاء بيحظرك فعاليتين. خد بالك إن الشهادة بس شرطها 6 شهور متواصل بمشاركتين على الأقل كل شهر.'],
  [['امتحانات', 'مشغول', 'مش فاضي', 'ابدا بعد', 'أبدأ بعد', 'اجل التطوع', 'أجل التطوع', 'اجل التسجيل', 'أجل التسجيل'], 'مفيش مشكلة، سجّل دلوقتي واحضر الانترفيو الجاي، وبعد الاعتماد قدّم على القوافل اللي تناسب وقتك. الانترفيو عادة آخر سبت من كل شهر، والجاي استثناء الجمعة 22 يناير 2027 من 1 لـ5 مساءً في فرع فيصل.'],
  [['صاحبي', 'صاحبتي', 'اجيب حد', 'أجيب حد', 'ييجي معايا', 'تيجي معايا'], 'كل متطوع لازم يسجل بنفسه من الموقع ويحضر الانترفيو ويتعتمد حسابه قبل ما يقدم على أي قافلة. ابعتله لينك الموقع يسجل، وتقدروا تقدموا على نفس القافلة بعد الاعتماد.'],
  [['اغير اللجنه', 'أغير اللجنة', 'تغيير اللجنه', 'تغيير اللجنة', 'انقل لجنه', 'أنقل لجنة', 'بدل اللجنه', 'أبدل اللجنة', 'اغير لجنه', 'اغير لجنتي', 'أغير لجنتي', 'لجنتي مكتمله', 'لجنتي مكتملة', 'اللجنه مكتمله', 'اللجنة مكتملة', 'اختار لجنه تانيه', 'اختار لجنة تانية', 'لجنه تانيه قبل الانترفيو', 'لجنة تانية قبل الانترفيو', 'اعدي اللجنه بنفسي', 'أعدل اللجنة بنفسي', 'اعدل اللجنه من ملفي', 'أعدل اللجنة من ملفي', 'اخترت لجنه غلط', 'اخترت لجنة غلط', 'لجنه غلط بالغلط', 'لجنة غلط بالغلط', 'اغير اللجنه من ملفي', 'أغير اللجنة من ملفي'], 'تقدر تطلب تغيير لجنتك من حسابك: ادخل بوابة المتطوعين، تبويب «ملفي»، دوس «تعديل بياناتي»، اختار اللجنة الجديدة ودوس إرسال الطلب، والتغيير بيتنفذ بعد موافقة الإدارة. كل اللجان الـ14 مفتوحة دلوقتي ومفيش لجان مكتملة. وما تعملش حساب تاني.'],
  [['موافقة ولي الامر', 'موافقة ولي الأمر', 'موافقه ولي الامر', 'اهلي قلقانين', 'أهلي قلقانين', 'اهلي رافضين التطوع', 'أهلي رافضين التطوع', 'موافقة اهلي', 'موافقة أهلي', 'لازم اهلي يوافقوا', 'لازم أهلي يوافقوا'], 'موافقة ولي الأمر أو الأهل للتطوع مش معلنة في الموقع، وكمان الحد الأدنى للسن مش معلن، فما تعتمدش إن الموافقة مطلوبة أو مش مطلوبة من عندي. المعلن إن التسجيل لسكان القاهرة والجيزة من الموقع، وحضور الانترفيو الجاي الجمعة 22 يناير 2027 من 1 لـ5 مساءً في فرع فيصل، واعتماد الإدارة بعد الانترفيو. لو أهلك قلقانين كلّم واتساب الفرع 01125437834 قبل التسجيل واشرح سنك وظروفك.'],
  [['اللجان المكتمله', 'اللجان المكتملة', 'لجنه مكتمله', 'لجنة مكتملة', 'لجان مكتمله', 'لجان مكتملة', 'قائمه انتظار', 'قائمة انتظار', 'قايمه انتظار', 'قائمة الانتظار', 'قائمه الانتظار'], 'مفيش لجان مكتملة دلوقتي، وكل اللجان الـ14 مفتوحة للتسجيل في الموقع، منها العيادات والدكاترة والموارد البشرية (HR). اختار لجنتك وانت بتسجل من بوابة المتطوعين.'],
  [['اخد الدواء من صيدليه القافله', 'آخد الدواء من صيدلية القافلة', 'اخد الدوا من صيدليه القافله', 'دواء من غير ما اكشف', 'الدواء من غير كشف', 'الدوا من غير كشف', 'روشته من دكتور بره', 'روشتة من دكتور بره', 'صرف روشته خارجيه', 'صرف روشتة خارجية', 'اصرف دواء بروشته خارجيه', 'أصرف دواء بروشتة خارجية', 'دواء بروشته خارجيه', 'دواء بروشتة خارجية', 'بروشته خارجيه من غير كشف', 'بروشتة خارجية من غير كشف', 'روشته خارجيه من غير كشف', 'روشتة خارجية من غير كشف'], 'صرف دواء من صيدلية القافلة بروشتة دكتور من بره ومن غير كشف عندنا مش معلن في الموقع، فما تعتمدش إنك هتاخد الدواء لو جيت بالروشتة بس. المعلن إن الكشف والتحاليل والعلاج في القافلة مجانًا، ولجنة الصيدلية بتصرف الروشتات وبتدور على بدائل وبتعمل جرد. كلّم واتساب الفرع 01125437834 قبل القافلة وقولهم معاك روشتة خارجية، وهما يقولولك الصح. ولو الحالة طارئة كلّم الإسعاف 123 على طول.'],
  [['امشي بدري من القريه', 'أمشي بدري من القرية', 'بدري من القريه قبل نهايه القافله', 'بدري من القرية قبل نهاية القافلة', 'امشي بدري قبل نهايه القافله', 'أمشي بدري قبل نهاية القافلة', 'امشي من القريه بدري', 'أمشي من القرية بدري', 'امشي بدري من القافله', 'أمشي بدري من القافلة', 'اسيب القافله بدري', 'أسيب القافلة بدري', 'ارجع بدري من القافله', 'أرجع بدري من القافلة', 'امتحان تاني يوم القافله', 'امتحان تاني يوم القافلة'], 'المشي بدري من القرية قبل ما القافلة تخلص، حتى لو على حسابك عشان امتحان تاني يوم، مش معلن في الموقع، فما تعتمدش إنه مسموح ولا إنه ممنوع من عندي. المعلن إن يوم القافلة التجمع 7:30 الصبح في الفرع والتحرك 9:00 والرجوع 9:00 بالليل، والتسلسل الإداري ليدر اللجنة ثم إتش آر ثم نائب الفرع. كلّم ليدر لجنتك أو واتساب الفرع 01125437834 قبل ما تقدم وقولهم ظرفك، وهم يقولولك ينفع ولا لأ.'],
  [['اشتراك شهري', 'ادفع اشتراك', 'أدفع اشتراك', 'رسوم تطوع', 'رسوم التسجيل كمتطوع', 'فلوس اشتراك الفرع'], 'دفع اشتراك شهري أو رسوم عشان تتطوع في الفرع مش معلن في الموقع، فما تعتمدش إنه مطلوب ولا إنه مش مطلوب من عندي. المعلن إن التسجيل لسكان القاهرة والجيزة من الموقع، وحضور الانترفيو الجاي الجمعة 22 يناير 2027 من 1 لـ5 مساءً في فرع فيصل، واعتماد الإدارة بعد الانترفيو. كلّم واتساب الفرع 01125437834 واسألهم عن أي اشتراك أو رسوم قبل ما تدفع حاجة لحد.'],
  [['شنط مدرسيه', 'شنط مدرسية', 'ادوات مدرسيه', 'أدوات مدرسية', 'اتبرع بشنط', 'أتبرع بشنط', 'مستلزمات مدرسيه', 'مستلزمات مدرسية'], 'التبرع بشنط أو أدوات ومستلزمات مدرسية لأطفال القرية وتوزيعها يوم القافلة مش معلن في الموقع، فما تجيبش الحاجة للفرع أو القافلة من نفسك. كلّم واتساب الفرع 01125437834 الأول وقولهم نوع الحاجة وكميتها، وهما يقولولك يقدر الفرع يستفيد بيها ولا لأ وطريقة التسليم. مفيش أرقام تحويل معلنة في الموقع.'],
  [['بياخد وقت قد ايه', 'وقت قد ايه في الشهر', 'كام ساعه', 'كام ساعة', 'التزام شهري', 'لازم احضر كام', 'لازم أحضر كام', 'مشاركتين في الشهر'], 'مفيش عدد ساعات ثابت شهريًا معلن للتطوع، إنت بتقدم على الفعاليات اللي تناسب وقتك بعد اعتماد حسابك. يوم القافلة من التجمع 7:30 الصبح في الفرع لحد الرجوع 9:00 بالليل، والكامب تلات أيام. المشاركتين شهريًا دول شرط الشهادة بس: 6 شهور متواصل بمشاركتين على الأقل كل شهر.'],
  [['دكتور اسنان', 'طبيب اسنان', 'اجيب ادواتي', 'أجيب أدواتي', 'ادواتي معايا', 'تجهيزات عياده', 'عياده الاسنان', 'عيادة الأسنان'], 'لجنة الأسنان بتعمل تنظيف وجراحة وخلع وحشوات، ولجنة الدكاترة بتتواصل مع الدكاترة وتبلغهم بمواعيد القوافل وتستقبلهم يومها. توفير أدوات أو تجهيزات عيادة الأسنان مش معلن في الموقع، فما تعتمدش إنها موجودة واسأل الفرع واتساب 01125437834 قبل القافلة.'],
  [['القافله اتلغت', 'القافلة اتلغت', 'اتاجلت القافله', 'اتأجلت القافلة', 'تاجيل القافله', 'تأجيل القافلة', 'الغاء القافله', 'إلغاء القافلة', 'اتلغت او اتاجلت', 'اتلغت أو اتأجلت', 'ميعاد القافلة اتغير', 'ميعاد القافله اتغير', 'معاد القافلة اتغير', 'تغيير ميعاد القافلة', 'تغيير معاد القافلة', 'هعرف منين قبل ما أتحرك', 'هعرف منين قبل ما اتحرك', 'اعرف تغيير الميعاد منين', 'أعرف تغيير الميعاد منين'], 'تابع إعلانات حسابك في بوابة المتطوعين وصفحة الفعالية، فده مكان نشر الإدارة، وفعّل الإشعارات من حسابك عشان توصلك التنبيهات. ولو لسه مش متأكد كلّم واتساب الفرع 01125437834 قبل ما تتحرك.'],
  [['اتلغت بعد ما اتقبلت', 'تتحسب ليا مشاركه', 'تتحسب ليا مشاركة', 'بتتحسب مشاركه', 'بتتحسب مشاركة', 'قافله اتلغت تتحسب', 'قافلة اتلغت تتحسب', 'اتلغت تتحسب في الشهاده', 'اتلغت تتحسب في الشهادة'], 'هل القافلة الملغاة بعد قبولك بتتحسب مشاركة في شرط الشهادة؟ ده مش معلن في الموقع. المعلن إن الشهادة بعد 6 شهور متواصل بحد أدنى مشاركتين شهريًا، فما تعتمدش إن القافلة الملغاة محسوبة واسأل واتساب الفرع 01125437834 عن حالتك.'],
  [['مشيت قبل ما تخلص', 'أمشي قبل ما تخلص', 'امشي قبل ما تخلص', 'مشيت قبل نهايه القافله', 'مشيت قبل نهاية القافلة', 'مشاركه كامله في شرط الشهاده', 'مشاركة كاملة في شرط الشهادة', 'مشاركه جزئيه في الشهاده', 'مشاركة جزئية في الشهادة', 'حضرت جزء من القافله', 'حضرت جزء من القافلة', 'نص يوم القافله يتحسب', 'نص يوم القافلة يتحسب'], 'احتساب مشاركتك لو مشيت قبل ما القافلة تخلص، أو حضرت جزء منها بس، كمشاركة كاملة في شرط الشهادة مش معلن في الموقع، فما تعتمدش إنها محسوبة كاملة. المعلن إن الشهادة بعد 6 شهور متواصل بحد أدنى مشاركتين شهريًا، والمشي بدري نفسه مش معلن، فكلّم ليدر لجنتك أو واتساب الفرع 01125437834 قبل القافلة وقولهم ظرفك.'],
  [['اتبرع بكرسي متحرك', 'أتبرع بكرسي متحرك', 'اتبرع بجهاز', 'أتبرع بجهاز', 'تبرع بجهاز قياس ضغط', 'اتبرع بمعدات', 'أتبرع بمعدات', 'تبرع عيني', 'اتبرع بحاجه عينيه', 'أتبرع بحاجة عينية', 'بدل التبرع بالفلوس', 'ملابس مستعملة وبطاطين', 'ملابس مستعمله وبطاطين', 'اتبرع بملابس', 'أتبرع بملابس', 'تبرع ببطاطين', 'هدوم مستعملة', 'هدوم مستعمله', 'اتبرع بهدوم', 'أتبرع بهدوم'], 'التبرع العيني، سواء معدات أو أجهزة زي كرسي متحرك أو جهاز قياس ضغط، أو ملابس مستعملة وبطاطين وهدوم لأهل القرية، مش معلن في الموقع، فما تجيبش الحاجة للفرع أو القافلة من نفسك. كلّم واتساب الفرع 01125437834 الأول وقولهم نوع الحاجة وحالتها، وهما يقولولك يقدر الفرع يستفيد بيها ولا لأ وطريقة التسليم. مفيش أرقام تحويل معلنة في الموقع.'],
  [['فعاليتين في نفس اليوم', 'قافلتين في نفس اليوم', 'اكتر من فعاليه', 'أكتر من فعالية', 'فعاليتين مع بعض', 'قافلتين مع بعض'], 'قدّم بس على اللي تقدر تحضره فعلًا. لو اتقبلت في فعاليتين متعارضين في نفس اليوم، الغي تقديمك في واحدة منهم من حسابك بزر «إلغاء التقديم» قبل ما تبدأ، لأن القبول وبعدين الغياب من غير إلغاء بيحظرك فعاليتين، وتكرار الغياب بيوقف الحساب.'],
  [['اختار لجنه', 'أختار لجنة', 'انهي لجنه', 'أنهي لجنة', 'لجنه مناسبه', 'لجنة مناسبة', 'مش عارف اختار'], 'اختار حسب اللي بتحبه: بتحب الأطفال يبقى كيدزينيا، بتحب التصوير والمونتاج يبقى الميديا، بتحب التنظيم والتعامل مع الناس يبقى تنظيم، خلفية طبية يبقى العيادات أو الدكاترة أو الأسنان، تحاليل يبقى المعمل، أدوية وجرد يبقى الصيدلية، توعية وشرح يبقى التوعية والفحص المبدئي. اسألني عن أي لجنة وأقولك بتعمل إيه بالظبط.'],
  [['انا دكتور', 'أنا دكتور', 'اشارك كدكتور', 'أشارك كدكتور', 'دكتور وعايز اشارك', 'دكتور وعايز أشارك', 'من غير ما اسجل كمتطوع', 'من غير ما أسجل كمتطوع'], 'أهلًا بيك 🌿 لجنة الدكاترة هي اللي بتتواصل مع الدكاترة وتبلغهم بمواعيد القوافل وتستقبلهم يومها. طريقة مشاركة الدكتور نفسه مش معلنة في الموقع، فكلّم واتساب الفرع 01125437834 وقولهم تخصصك وهما يوصلوك بلجنة الدكاترة.'],
  [['مش صيدلي', 'لازم مؤهل', 'مؤهل معين', 'مش في كلية طبية', 'مؤهل للجنة', 'شرط مؤهل', 'لازم اكون متخرج', 'لازم أكون متخرج', 'طالب طب اسنان', 'طالب أسنان', 'لسه طالب', 'لسا طالب'], 'مفيش مؤهل أو كلية معينة أو شرط تخرج معلن في الموقع لأي لجنة، وخانة الكلية والفرقة اختيارية. تقدر تختار اللجنة اللي تناسبك وانت بتسجل (صيدلية، أسنان، أو غيرها)، وحسابك بيبقى قيد المراجعة لحد اعتماد الإدارة بعد حضور الانترفيو. لو عايز تتأكد من طبيعة مهام اللجنة قبل ما تختارها، كلّم واتساب الفرع 01125437834.'],
  [['اتأخرت عن الانترفيو', 'اتأخرت ساعة', 'التأخير عن الانترفيو', 'أجي متأخر', 'أوصل متأخر', 'لازم أجي من'], 'المعلن إن الانترفيو الجاي الجمعة 22 يناير 2027 من 1 لـ5 مساءً في فرع فيصل. سياسة التأخير أو الدخول بعد بداية الانترفيو مش معلنة في الموقع، فما تعتمدش إنك هتدخل متأخر وكلّم واتساب الفرع 01125437834 قبلها لو ظروفك هتأخرك.'],
  [['مش هقدر احضر الانترفيو', 'مش هقدر أحضر الانترفيو', 'مش هقدر اجي الانترفيو', 'مش هقدر آجي الانترفيو', 'تأجيل الانترفيو', 'تاجيل الانترفيو', 'أأجل الانترفيو', 'اجل الانترفيو', 'انترفيو في ميعاد تاني', 'ميعاد تاني لوحدي', 'انترفيو لوحدي', 'غياب عن الانترفيو'], 'تأجيل الانترفيو أو عمل انترفيو فردي في ميعاد تاني مش معلن في الموقع، فما تعتمدش إنه متاح. المعلن إن الانترفيو الجاي الجمعة 22 يناير 2027 من 1 لـ5 مساءً في فرع فيصل، ومفيش انترفيو السبت 30 يناير، والانترفيو عادة آخر سبت من كل شهر، واعتماد المتطوع الجديد بعد حضور الانترفيو فمش هتقدر تقدم على قافلة أو كامب قبل ما تحضره. لو عندك تعارض كلّم واتساب الفرع 01125437834 قبل 22 يناير واسألهم عن حالتك.'],
  [['متطوع جديد ما طلعتش', 'جديد ما طلعتش', 'أقدم على الكامب وأنا جديد', 'اقدم على الكامب وانا جديد', 'جديد ينفع أطلع كامب', 'جديد أطلع كامب', 'ما طلعتش قوافل قبل كده', 'لسه جديد ينفع أقدم'], 'المعلن: لازم حسابك يتعتمد بعد حضور الانترفيو قبل ما تقدّم على أي كامب، وشروط الكامب حضور ورشة الكامب إجباريًا وميتنج قبل الكامب بليلة أو ليلتين وانترفيو لجان. قبول المتطوع الجديد اللي ما طلعش قوافل قبل كده في الكامب، أو شرط عدد قوافل سابقة، مش معلن في الموقع، فما تعتمدش إنك هتتقبل واسأل واتساب الفرع 01125437834 قبل التقديم.'],
  [['هاخد إيصال', 'اخد إيصال', 'إيصال أو إثبات', 'إثبات بالتبرع', 'اثبات تبرع', 'فيه إيصال', 'وصل تبرع', 'إيصال تبرع'], 'إصدار إيصال أو إثبات تبرع مش معلن في الموقع، فما تعتمدش إنك هتاخده. قبل ما تتبرع كلّم واتساب الفرع 01125437834 وحدد الحملة واسألهم عن الإثبات، ومفيش أرقام تحويل معلنة في الموقع فما تبعتش فلوس لأي رقم تاني.'],
  [['اصور بالموبايل', 'أصور بالموبايل', 'انزل الصور علي حسابي', 'أنزل الصور على حسابي', 'صور علي حسابي الشخصي', 'صور على حسابي الشخصي', 'اصور يوم القافله', 'أصور يوم القافلة', 'تصوير المستفيدين', 'اصور المتطوعين والمستفيدين', 'أصوّر المتطوعين والمستفيدين', 'انشر الصور علي فيسبوك', 'أنشر الصور على فيسبوك', 'انشر صور القافله علي فيسبوك', 'أنشر صور القافلة على فيسبوك', 'اصور المتطوعين يوم القافله', 'أصور المتطوعين يوم القافلة'], 'اللايحة بتمنع تصوير المستفيدين بوشهم، والتغطية الإعلامية للقافلة شغل لجنة الميديا. نشر صور القافلة على حسابك الشخصي مش معلن في الموقع، فما تنشرش حاجة من نفسك واسأل ليدر لجنتك أو واتساب الفرع 01125437834 قبل التصوير والنشر.'],
  [['ما اتقبلتش بعد الانترفيو', 'اترفضت في الانترفيو', 'اترفضت بعد الانترفيو', 'اقدم تاني امتي', 'أقدم تاني إمتى', 'اقدم تاني', 'أقدم تاني', 'حسابي اترفض'], 'المعلن إنك تسجّل في الانترفيو وتحضره وبعدها حسابك بيتعتمد. سياسة الرفض أو إعادة التقديم بعد الانترفيو مش معلنة في الموقع، فما تعتمدش على ميعاد معين وكلّم واتساب الفرع 01125437834 واسألهم عن حالتك.'],
  [['القافله تيجي عندنا', 'القافلة تيجي عندنا', 'عايز القافله تيجي', 'عايز القافلة تيجي', 'اطلب قافله', 'أطلب قافلة', 'تيجي قريتنا', 'القافله تيجي قريتنا', 'القافلة تيجي قريتنا'], 'لجنة الاستكشاف هي اللي بتخلص إجراءات وتصاريح وموافقات القافلة وبتحدد مدى استحقاقية القرية والأمراض المنتشرة فيها. طريقة طلب قافلة لقرية معينة مش معلنة في الموقع، فكلّم واتساب الفرع 01125437834 وقولهم اسم القرية والمحافظة وهما يقولولك الخطوات.'],
  [['المريض محتاج عمليه', 'المريض محتاج عملية', 'القافله بتحوله', 'القافلة بتحوله', 'تحويل الحالات', 'يحول المريض', 'تحويل المريض'], 'القافلة كشف وتحاليل وعلاج مجانًا في نفس اليوم. العمليات أو تحويل الحالات لمستشفى أو جهة معينة مش معلن في الموقع، فاسأل واتساب الفرع 01125437834. ولو دي حالة طارئة كلّم الإسعاف 123 فورًا.'],
  [['كرسي متحرك', 'اعاقه', 'إعاقة', 'ذوي الهمم', 'احتياجات خاصه', 'احتياجات خاصة'], 'مفيش قاعدة معلنة في الموقع بتمنع التطوع بسبب إعاقة، ومفيش كمان ضمان معلن لترتيبات أو تجهيزات معينة في القوافل. في التسجيل فيه خانات إجبارية عن المشاكل الصحية ومشاكل السفر، اكتب حالتك بصراحة عشان الإدارة تراعيها وهي بتراجع طلبك. وقبل ما تعتمد على طلوع قافلة معينة، كلّم واتساب الفرع 01125437834 واشرح احتياجك.'],
  [['حساسيه من اكل', 'حساسية من أكل', 'حساسيه اكل', 'حساسية أكل', 'وجبه مخصوصه للمتطوعين', 'وجبة مخصوصة للمتطوعين', 'اكل مخصوص للمتطوعين', 'أكل مخصوص للمتطوعين', 'وجبه خاصه يوم القافله', 'وجبة خاصة يوم القافلة'], 'وجبة مخصوصة لحساسية أكل معينة يوم القافلة مش معلنة في الموقع، فما تعتمدش إنها موجودة ولا إنها مش موجودة. المعلن إن لجنة الاستكشاف والتغذية بترتب وجبات نهاية القافلة وبتشتري البريك للمتطوعين والدكاترة، وإن إحضار أكل شخصي من البيت مش معلن. اكتب حساسية الأكل في خانة المشاكل الصحية في التسجيل، وكلّم ليدر لجنتك أو واتساب الفرع 01125437834 قبل القافلة واشرح الأكل اللي بتتحسس منه عشان يقولولك ترتب أكلك إزاي.'],
  [['سجاده صلاه', 'سجادة صلاة', 'اجيب سجاده', 'أجيب سجادة', 'مكان مخصص للصلاه', 'مكان مخصص للصلاة', 'مكان للصلاه يوم القافله', 'مكان للصلاة يوم القافلة'], 'إحضار سجادة صلاة شخصية أو وجود مكان مخصص للصلاة يوم القافلة مش معلن في الموقع، فما تعتمدش إنه ممنوع ولا إن فيه مكان مجهز. المعلن إن التجمع 7:30 الصبح في فرع فيصل والتحرك 9:00 والرجوع 9:00 بالليل، وترتيبات وقت الصلاة والاستراحات مش معلنة. اسأل ليدر لجنتك أو واتساب الفرع 01125437834 قبل القافلة.'],
  [['نقطه تجمع تانيه', 'نقطة تجمع تانية', 'نقطه تجمع اخرى', 'باص بيعدي على', 'الباص بيعدي على', 'يعدي عليا الباص', 'تجمع غير الفرع', 'اتجمع في مكان تاني', 'أتجمع في مكان تاني'], 'المعلن في الموقع إن التجمع 7:30 الصبح في فرع فيصل (شارع فيصل، الطوابق، قدام بنزينة غازتك) والتحرك 9:00 والرجوع 9:00 بالليل. نقطة تجمع تانية أو باص يعدي على مناطق معينة مش معلنة، فما تعتمدش إن فيه ترتيب كده وكلّم واتساب الفرع 01125437834 قبل القافلة واشرح ساكن فين عشان يقولولك ترتب وصولك للفرع إزاي.'],
  [['واي فاي', 'وايفاي', 'wifi', 'انترنت في الفرع', 'إنترنت في الفرع', 'نت في الفرع', 'انترنت يوم القافله', 'إنترنت يوم القافلة'], 'وجود واي فاي أو إنترنت متاح للمتطوعين في الفرع أو في مكان القافلة مش معلن في الموقع، فما تعتمدش إنه موجود ولا إنه مش موجود. لو محتاجه لشغل لجنتك يوم القافلة، اسأل ليدر لجنتك أو واتساب الفرع 01125437834 قبلها.'],
  [['حساسيه من الشمس', 'حساسية من الشمس', 'مكان ضل', 'اشتغل في الضل', 'أشتغل في الضل', 'اقف في الشمس', 'أقف في الشمس', 'الشمس بتتعبني', 'ضربة شمس'], 'ترتيب مكان شغل في الضل يوم القافلة للي عنده حساسية من الشمس مش معلن في الموقع، فما تعتمدش إنه مضمون ولا إنك لازم تقف في الشمس. في التسجيل فيه خانات إجبارية عن المشاكل الصحية ومشاكل السفر، اكتب حالتك فيها، وكلّم ليدر لجنتك أو واتساب الفرع 01125437834 قبل القافلة واشرح احتياجك عشان يقولولك ينفع يترتب إزاي.'],
  [['لجنتين مع بعض', 'اشارك في لجنتين', 'أشارك في لجنتين', 'انضم لجنتين', 'لجنة تانية مع', 'لجنه تانيه مع', 'لجنة واحدة بس'], 'وانت بتسجل بتختار لجنة واحدة في حسابك. المشاركة في لجنة تانية في نفس الوقت مش معلنة في الموقع، فما تعملش حساب تاني وكلّم إدارة الفرع واتساب 01125437834 وهي تقرر.'],
  [['اقل من سهم', 'أقل من سهم', 'نص سهم', 'جزء من السهم', 'اتبرع باقل', 'أتبرع بأقل', 'على دفعات', 'ادفع على دفعات', 'سهم كامل', 'اتبرع لكامب الوادي على مرتين', 'على مرتين بدل مره', 'على مرتين بدل مرة', 'اقسم تبرعي', 'أقسم تبرعي', 'تقسيم التبرع على'], 'حملة «أثر نرى» تمت الحمد لله فمفيش تبرع ليها دلوقتي، ومفيش حملة تبرع معلنة على الموقع حاليًا. التبرع بأقل من سهم كامل أو على دفعات مش معلن في الموقع، فما تعتمدش إنه مقبول وكلّم واتساب الفرع 01125437834 قبل ما تتبرع وحدد الحملة والمبلغ. مفيش أرقام تحويل معلنة في الموقع، فما تبعتش فلوس لأي رقم تاني.'],
  [['خبره سابقه', 'خبرة سابقة', 'لازم خبره', 'لازم خبرة', 'من غير خبره', 'من غير خبرة', 'اول مره اتطوع', 'أول مرة أتطوع'], 'مفيش شرط خبرة سابقة معلن للتسجيل. في التسجيل فيه خانة «خبرة سابقة» اكتب فيها لو شاركت في عمل تطوعي قبل كده. سجّل من الموقع لو إنت من سكان القاهرة أو الجيزة، واحضر الانترفيو الجاي الجمعة 22 يناير 2027 من 1 لـ5 مساءً في فرع فيصل، وبعد اعتماد حسابك تقدر تقدم على القوافل والفعاليات.'],
  [['فاتني التجمع', 'الحقكم علي القريه', 'ألحقكم على القرية', 'الحقكم في القريه', 'ألحقكم في القرية', 'اوصل القريه لوحدي', 'أوصل القرية لوحدي', 'اتأخرت عن التجمع', 'تأخرت عن التجمع'], 'التجمع 7:30 الصبح في الفرع والتحرك 9:00، والالتزام بميعاد التجمع جزء من تعليمات القافلة. اللحاق بالقافلة في القرية بعد فوات التجمع مش معلن في الموقع، فما تروحش من نفسك وكلّم واتساب الفرع 01125437834 فورًا وهما يقولولك تعمل إيه. ولو مش هتقدر تيجي، الغي تقديمك من حسابك بزر «إلغاء التقديم» قبل الفعالية، لأن الغياب من غير إلغاء بيحظرك فعاليتين.'],
  [['باسبقيه التقديم', 'بأسبقية التقديم', 'اسبقيه التقديم', 'أسبقية التقديم', 'حد اقصي لعدد المتطوعين', 'حد أقصى لعدد المتطوعين', 'عدد المتطوعين في القافله', 'عدد المتطوعين في القافلة', 'العدد اكتمل', 'القبول في القافله ازاي', 'القبول في القافلة إزاي'], 'المعلن إنك بعد اعتماد حسابك تقدّم على الفعالية من بوابة المتطوعين، والقبول بيكون من الإدارة. أسبقية التقديم أو حد أقصى ثابت لعدد المتطوعين في كل قافلة مش معلن في الموقع، فما تعتمدش إن التقديم بدري بيضمن مكانك. تابع حالة طلبك في حسابك، ولو محتاج تأكيد كلّم واتساب الفرع 01125437834.'],
  [['اتطوع اونلاين', 'أتطوع أونلاين', 'تطوع اونلاين', 'تطوع أونلاين', 'من البيت', 'من غير ما انزل', 'من غير ما أنزل'], 'التطوع أونلاين من البيت من غير نزول قوافل مش معلن في الموقع، فما تعتمدش إنه متاح ولا إنه ممنوع تمامًا. المعلن إن التسجيل من الموقع وبعد الانترفيو والاعتماد بتقدّم على الفعاليات. لو ظروفك ما تسمحش بالنزول، كلّم واتساب الفرع 01125437834 واشرح مهارتك واللجنة اللي تناسبك واسألهم.'],
  [['أدي مكاني لصاحبي', 'ادي مكاني لصاحبي', 'أبدل مكاني مع', 'ابدل مكاني مع', 'تبديل مكاني', 'حد ييجي مكاني', 'حد يروح مكاني', 'مكاني لحد تاني', 'صاحبي ييجي بدالي', 'ييجي بدالي في القافلة', 'نبدل اماكنا', 'نبدل أماكنا', 'نبدل مع بعض', 'تبديل اماكنا', 'تبديل أماكنا', 'مقبول في قافلة تانية', 'ابدل مع متطوع', 'أبدل مع متطوع', 'نبدل انا ومتطوع', 'تبديل مع متطوع من لجنتي', 'ابدل من غير ما اكلم الاداره', 'أبدل من غير ما أكلم الإدارة'], 'نقل أو تبديل مكانك في فعالية مع حد تاني، حتى لو إنتوا الاتنين مقبولين، مش معلن في الموقع، فما تبدلوش من نفسكم. كلّموا واتساب الفرع 01125437834 قبل الفعالية والإدارة تقرر. ولو مش هتقدر تحضر فعاليتك، الغي تقديمك بنفسك من حسابك بزر «إلغاء التقديم» قبلها، وصاحبك يقدّم بنفسه من حسابه لو التقديم لسه مفتوح والقبول بيكون من الإدارة. ما تغيبش من غير إلغاء لأن ده بيحظرك فعاليتين.'],
  [['عينات ادويه من عندي', 'عينات أدوية من عندي', 'اجيب ادويه من عندي', 'أجيب أدوية من عندي', 'اوزع ادويه علي الحالات', 'أوزع أدوية على الحالات', 'ادويه من عندي اوزعها', 'أدوية من عندي أوزعها'], 'إحضار عينات أو أدوية من عندك وتوزيعها على الحالات بنفسك يوم القافلة مش معلن في الموقع، فما توزعش حاجة من نفسك. المعلن إن العلاج بيتصرف في القافلة ولجنة الصيدلية مسؤولة عن الجرد. لو عندك عينات عايز تساهم بيها، كلّم ليدر لجنتك أو واتساب الفرع 01125437834 قبل القافلة وهما يقولولك تتسلم إزاي لو مناسبة.'],
  [['اتبرع بزكاة المال', 'اتبرع بزكاة', 'زكاة المال لحملة', 'زكاة مالي', 'صدقة جارية', 'زكاة المال', 'زكاة'], 'قبول زكاة المال أو الصدقة الجارية مش معلن في الموقع، فما تعتمدش إنها تنفع أو ما تنفعش من عندي. حملة «أثر نرى» تمت الحمد لله، ومفيش حملة تبرع معلنة على الموقع دلوقتي، ومفيش أرقام تحويل معلنة في الموقع. كلّم واتساب الفرع 01125437834 واسألهم قبل ما تتبرع، وحدد الحملة اللي عايزها.'],
  [['عندي شغل ومش هقدر اطلع القافله', 'عندي شغل ومش هقدر أطلع القافلة', 'القافله في يوم عندي شغل', 'القافلة في يوم عندي شغل', 'مش هقدر اطلع قافله عشان شغلي', 'مش هقدر أطلع قافلة عشان شغلي', 'لو ما قدمتش على قافله', 'لو ما قدمتش على قافلة', 'عدم التقديم على قافله بيأثر', 'عدم التقديم على قافلة بيأثر', 'مش هطلع القافله دي بيأثر على قبولي', 'مش هطلع القافلة دي بيأثر على قبولي'], 'لو لسه ما قدمتش على القافلة أصلًا، فمفيش التزام شهري ثابت معلن ومش مطلوب منك تقدم على كل قافلة؛ قدّم بس على اللي يناسب وقت شغلك. الفرق المهم لو قدمت واتقبلت وبعدين مش هتقدر تيجي: الغي تقديمك بنفسك من حسابك بزر «إلغاء التقديم» قبل الفعالية، لأن الغياب بعد القبول من غير إلغاء بيحظرك فعاليتين وتكرار الغياب بيوقف الحساب. وتقييم المتطوع للإدارة بس ومش بيظهر في حسابك.'],
  [['اشوف تقييمي', 'أشوف تقييمي', 'تقييمي ونقاطي', 'نقاطي كمتطوع', 'تقييم المتطوع', 'تقييمي'], 'تقييم المتطوع للإدارة بس ومش بيظهر في حسابك على الموقع، ومفيش نقاط معلنة للمتطوعين. اللي بيظهرلك في حسابك حالة طلباتك، ولو عليك حظر أو إيقاف بيظهرلك. لو عايز تعرف موقفك كلّم واتساب الفرع 01125437834.'],
  [['أختار القرية اللي أطلع', 'اختار القريه اللي اطلع', 'أختار المحافظة اللي أطلع', 'اختار المحافظه اللي اطلع', 'المحافظة اللي أطلع قافلتها', 'القرية اللي أطلع قافلتها', 'التوزيع من عندكم', 'أختار قافلتي'], 'كل فعالية بتنزل في بوابة المتطوعين بميعادها ومكانها، وإنت بعد اعتماد حسابك بتقدّم على الفعالية اللي تناسبك، والقبول بيكون من الإدارة. اختيار قرية أو محافظة بره الفعاليات المعلنة مش متاح من حسابك، فتابع الفعاليات الجاية وقدّم على اللي يناسبك.'],
  [['انقل تطوعي لفرع فيصل', 'أنقل تطوعي لفرع فيصل', 'متطوع في فرع تاني', 'متطوع في فرع آخر', 'انقل من فرع', 'أنقل من فرع', 'نقل التطوع لفيصل', 'اسجل من الاول وانا متطوع'], 'نقل التطوع من فرع تاني لفرع فيصل مش معلن في الموقع، فما تعتمدش إن حسابك أو اعتمادك هيتنقل تلقائيًا. المعلن إنك تسجّل من موقع فرع فيصل لو إنت من سكان القاهرة أو الجيزة، وتحضر الانترفيو الجاي الجمعة 22 يناير 2027 من 1 لـ5 مساءً، وبعد اعتماد حسابك تقدّم على الفعاليات. اكتب خبرتك السابقة وانت بتسجل، وكلّم واتساب الفرع 01125437834 وقولهم فرعك السابق واسألهم عن الانترفيو أو تخطيه.'],
  [['شغل بين القوافل', 'اجتماعات اللجنه', 'اجتماعات اللجنة', 'اجتماعات لجنتي', 'لجنتي ليها اجتماعات', 'الشغل يوم القافله بس', 'الشغل يوم القافلة بس', 'شغل اللجنه بين'], 'شغل اللجان بيختلف من لجنة للتانية: فيه لجان ليها تجهيز قبل القافلة، زي الاستكشاف للتصاريح والاستحقاقية، والدكاترة للاتصال بالدكاترة، والصيدلية للجرد، والدعاية والميديا للنشر والتغطية. لكن اجتماعات دورية ثابتة لكل لجنة بين القوافل مش معلنة بمواعيد في الموقع، فتابع إعلانات حسابك وتعليمات ليدر لجنتك، ولو عايز تعرف التزام لجنة معينة قبل ما تختارها كلّم واتساب الفرع 01125437834.'],
  [['مرضت يوم القافلة', 'مرضت يوم القافله', 'تعبت يوم القافلة', 'تعبت يوم القافله', 'مريض ومش هقدر اجي', 'عذر مرضي', 'مرضت ومش هقدر', 'تعبت ومش هقدر اجي', 'مرضت يومها', 'تعبت ومرضت', 'مرضت الصبح', 'تعبت الصبح ومش هقدر'], 'سلامتك أولًا 🌿 لو تعبت ومش هتقدر تيجي، الغي تقديمك بنفسك من حسابك بزر «إلغاء التقديم» قبل الفعالية، وبلّغ الفرع واتساب 01125437834 في نفس الوقت. قبول العذر المرضي أو إلغاء الحظر بسببه مش معلن في الموقع، فما تعتمدش إنه هيتلغي من نفسه. المعلن: اللي يتقبل ويغيب من غير إلغاء بيتحظر فعاليتين، وتكرار الغياب بيوقف الحساب.'],
  [['سافرت بره مصر', 'سافرت برا مصر', 'فترة طويلة ومشاركتش', 'مش شاركت من زمان', 'حسابي بيتلغي', 'حسابي هيتلغي', 'تسجيل من الأول لما أرجع', 'تسجيل من الاول لما ارجع', 'انقطعت عن التطوع'], 'انقطاعك عن المشاركة فترة طويلة أو سفرك، وهل حسابك بيتلغي أو بتحتاج تسجيل من الأول لما ترجع، مش معلن في الموقع، فما تعتمدش إن حسابك هيبقى شغال أو هيتلغي من عندي. المعلن إن حالة حسابك بتبان في بوابة المتطوعين، ولو عليك حظر أو إيقاف بيظهرلك. قبل ما ترجع تقدّم على فعالية، كلّم واتساب الفرع 01125437834 وقولهم مدة انقطاعك واسألهم عن موقف حسابك.'],
  [['اغير رقم موبايلي', 'أغير رقم موبايلي', 'غيرت رقم موبايلي', 'رقم موبايلي اتغير', 'اعدله من ملفي', 'أعدله من ملفي', 'اعدل رقمي من ملفي', 'أعدل رقمي من ملفي', 'تغيير رقم الموبايل', 'اغير الايميل', 'أغير الإيميل', 'تغيير الايميل', 'تغيير الإيميل', 'رقمي اتغير', 'غيرت رقمي', 'اعدل بياناتي', 'أعدل بياناتي', 'تعديل بياناتي', 'بياناتي غلط'], 'تقدر تطلب تعديل بياناتك من حسابك: ادخل بوابة المتطوعين، تبويب «ملفي»، دوس «تعديل بياناتي» وعدّل اللي عايزه (الاسم، الموبايل، اللجنة، العنوان، بيانات الطوارئ، الصور) — الإيميل ما بيتعدلش نهائيًا وبعدين دوس إرسال الطلب، والتعديل بيتنفذ بعد موافقة الإدارة والبيانات الحالية بتفضل زي ما هي لحد الموافقة. تغيير الباسورد من بورد HR بس، فلو نسيته أو عايز تغيّره كلّم واتساب الفرع. ما تعملش حساب جديد، وما تبعتش الباسورد بتاعك لحد.'],
  [['الفعاليات اللي قدمت عليها', 'اللي قدمت عليها قبل كده', 'حالة كل طلب', 'طلباتي في الفعاليات', 'قدمت على ايه', 'قدمت على إيه', 'حالة طلباتي'], 'من حسابك في بوابة المتطوعين افتح تبويب «الفعاليات»، وهتلاقي كل فعالية قدمت عليها مكتوب جنبها حالتك: مقبول، أو مرفوض، أو قدمت — قيد المراجعة، وجنبها زر «إلغاء التقديم» لو عايز تلغي. مفيش قسم منفصل في البوابة اسمه الطلبات أو المشاركات.'],
  [['حسابي اتوقف اعمل ايه', 'حسابي اتوقف أعمل إيه', 'يرجع يشتغل تاني', 'فك الايقاف', 'فك الإيقاف', 'رفع الايقاف', 'رفع الإيقاف', 'الغي الايقاف', 'ألغي الإيقاف', 'اتوقف حسابي وعايز ارجع', 'حسابي موقوف وعايز'], 'المعلن إن تكرار الغياب من غير إلغاء بيوقف الحساب تلقائيًا. مدة الإيقاف أو طريقة فكّه ورجوع الحساب يشتغل مش معلنة في الموقع، فما تعملش حساب جديد. كلّم إدارة الفرع واتساب 01125437834 واشرح ظروفك، وهي اللي تقرر موقف حسابك.'],
  [['اهداء لروح والدي', 'إهداء لروح والدي', 'ينفع التبرع يبقى باسمه', 'اهداء لروح', 'إهداء لروح', 'التبرع باسمه', 'تبرع باسمه', 'باسم حد تاني', 'اهداء التبرع', 'إهداء التبرع', 'لروح والدي', 'لروح والدتي', 'صدقه عن حد متوفي', 'صدقة عن حد متوفى'], 'إهداء التبرع باسم حد تاني أو لروح متوفى مش معلن في الموقع، فما تعتمدش إنه بيتسجل كده. حملة «أثر نرى» تمت الحمد لله، ومفيش حملة تبرع معلنة على الموقع دلوقتي، ومفيش أرقام تحويل معلنة في الموقع. كلّم واتساب الفرع 01125437834 قبل ما تتبرع وحدد الحملة واسألهم عن الإهداء.'],
  [['البس ايه وانا جاي الانترفيو', 'ألبس إيه وأنا جاي الانترفيو', 'لبس الانترفيو', 'لازم لبس رسمي', 'البس رسمي ولا عادي', 'دريس كود الانترفيو'], 'دريس كود معين للانترفيو مش معلن في الموقع، فما تعتمدش إن اللبس الرسمي مطلوب أو ممنوع. المعلن إن الانترفيو الجاي الجمعة 22 يناير 2027 من 1 لـ5 مساءً في فرع فيصل، ولايحة الفرع بتطلب اللبس يكون مناسب في الفعاليات. لو عايز تتأكد من لبس معين، كلّم واتساب الفرع 01125437834 قبل ما تيجي.'],
  [['الشهادة بتطلع ورقية ولا', 'بتطلع ورقية ولا pdf', 'ورقية ولا pdf', 'الشهادة pdf', 'استلم الشهادة منين', 'أستلم الشهادة منين', 'واستلمها منين', 'استلمها منين', 'استلام الشهادة', 'شكل الشهادة'], 'المعلن إن الشهادة معتمدة عربي وإنجليزي بعد 6 شهور متواصل بحد أدنى مشاركتين شهريًا. شكلها ورقية ولا PDF وطريقة ومكان استلامها مش معلنة في الموقع، فما تعتمدش على طريقة معينة. لما تكمل الشرط، كلّم واتساب الفرع 01125437834 واسألهم عن الاستلام.'],
  [['بطاقتي من محافظة تانية', 'ساكن في فيصل بس بطاقتي', 'بطاقتي مش من الجيزة', 'بطاقتي مش من القاهرة', 'عنوان البطاقة مختلف', 'البطاقة من محافظة تانية', 'ساكن في الجيزة وبطاقتي'], 'التسجيل من الموقع لسكان القاهرة والجيزة بس، ودول الاختيارين اللي في خانة المحافظة، وصورة البطاقة من الخانات الإجبارية. اختلاف محافظة البطاقة عن محافظة السكن، وهل بيأثر على قبول التسجيل، مش معلن في الموقع، فما تعتمدش إنه عادي أو إنه هيترفض. كلّم واتساب الفرع 01125437834 قبل ما تسجل وقولهم ساكن فين وبطاقتك منين.'],
  [['الانترفيو عبارة عن ايه', 'الانترفيو عبارة عن إيه', 'هتسألوني في ايه', 'هتسألوني في إيه', 'اسئلة الانترفيو', 'أسئلة الانترفيو', 'الانترفيو بيبقى ازاي', 'الانترفيو بيبقى إزاي', 'بيسألوا في ايه في الانترفيو'], 'أسئلة الانترفيو أو محتواه مش معلنة في الموقع، فمفيش قائمة أسئلة أقدر أقولك عليها. المعلن إن الانترفيو الجاي الجمعة 22 يناير 2027 من 1 لـ5 مساءً في فرع فيصل، وإنك لازم تسجل فيه وتحضره وبعدها حسابك بيتعتمد وتقدر تقدم على القوافل. لو عايز تعرف تفاصيل أكتر قبل ما تيجي، كلّم واتساب الفرع 01125437834.'],
  [['كلمني اكتر عن القوافل', 'كلمني أكتر عن القوافل', 'القوافل عبارة عن ايه', 'القوافل عبارة عن إيه', 'عبارة عن ايه القوافل', 'عبارة عن إيه القوافل', 'يعني ايه قوافل', 'يعني إيه قوافل', 'يعني ايه قافلة', 'يعني إيه قافلة', 'اشرحلي القوافل', 'عرفني على القوافل'], 'القافلة مستشفى متنقلة ليوم واحد: بنتجمع 7:30 الصبح في فرع فيصل، بنتحرك 9:00 للقرية، وبنرجع 9:00 بالليل. هناك بنجهز مكان القافلة ونقدم كشف وتحاليل وعلاج مجانًا، وكل لجنة من الـ14 ليها دورها في اليوم ده. الكامب بقى تلات أيام للأماكن البعيدة. عايز تعرف دور لجنة معينة؟ اسألني عنها.'],
  [['جروب واتساب للمتطوعين', 'جروب الواتساب للمتطوعين', 'جروب واتساب المتطوعين', 'يدخلوني جروب', 'هيدخلوني امتى', 'هيدخلوني إمتى', 'جروب اللجنة على الواتساب', 'لينك جروب الواتساب'], 'جروب واتساب للمتطوعين أو ميعاد إضافتك ليه بعد التسجيل مش معلن في الموقع، فما تعتمدش إنك هتتضاف تلقائيًا أو في ميعاد معين. المعلن إن إعلانات الفرع بتوصل لحسابك في بوابة المتطوعين. لو عايز تسأل عن جروب لجنتك، كلّم واتساب الفرع 01125437834 بعد اعتماد حسابك.'],
  [['سماعتي الطبية', 'اجيب سماعتي', 'أجيب سماعتي', 'ادواتي الشخصية معايا', 'أدواتي الشخصية معايا', 'اجيب ادواتي معايا', 'أجيب أدواتي معايا', 'ادواتي الخاصة في القافلة'], 'إحضار أدواتك الشخصية زي السماعة الطبية معاك القافلة مش معلن في الموقع، فما تعتمدش إنه مسموح أو ممنوع من عندي. المعلن إن اللايحة بتطلب المحافظة على الماتيريال والأجهزة، وكل لجنة ملتزمة بجردها. اسأل ليدر لجنتك أو واتساب الفرع 01125437834 قبل القافلة، ولو جبت حاجة خاصة بيك خليك مسؤول عنها وما تخلطهاش بمعدات اللجنة.'],
  [['اجرب يوم واحد', 'أجرب يوم واحد', 'تجربة يوم واحد', 'يوم تجريبي في قافلة', 'قبل ما اسجل رسمي', 'قبل ما أسجل رسمي', 'اجرب قبل ما اسجل', 'أجرب قبل ما أسجل', 'اطلع قافلة من غير تسجيل', 'أطلع قافلة من غير تسجيل'], 'يوم تجريبي في قافلة قبل التسجيل الرسمي مش معلن في الموقع. الطريق المعلن: تسجل كمتطوع من الموقع (سكان القاهرة والجيزة)، تحضر الانترفيو، وبعد اعتماد حسابك تقدم على القافلة من بوابة المتطوعين. لو عايز استثناء أو تسأل عن إمكانية التجربة، كلّم واتساب الفرع 01125437834 قبل ما تعتمد عليها.'],
  [['شهادة صحية', 'شهاده صحيه', 'تحاليل قبل ما ابدا', 'تحاليل قبل ما أبدأ', 'تحاليل للتطوع', 'فحص طبي للتطوع', 'فحص طبي قبل التطوع'], 'شهادة صحية أو تحاليل أو فحص طبي قبل بدء التطوع مش معلنة في الموقع، فما تعتمدش إنها مطلوبة أو مش مطلوبة من عندي. المعلن إن التسجيل بيطلب صورة البطاقة والصورة الشخصية، وبيسألك عن أي مشكلة صحية أو مشكلة سفر. لو عايز تتأكد قبل ما تسجل، كلّم واتساب الفرع 01125437834.'],
  [['حكاوي القوافل', 'حكايات القوافل', 'قصص القوافل', 'حكاوي قوافل', 'فين حكاوي', 'فين الاقي حكايات', 'ألاقي حكايات القوافل', 'الاقي حكايات القوافل', 'افتح حكايات القوافل'], 'قسم «حكايات القوافل» موجود في الموقع: افتح قائمة ☰ واختار «حكايات القوافل»، أو انزل لروابط أسفل الموقع واضغط «حكايات القوافل». وعلى الموبايل تقدر كمان تسحب شمال في الصفحة الرئيسية عشان يفتح.'],
  [['اختي الصغيره تتفرج', 'أختي الصغيرة تتفرج', 'اجيب اختي تتفرج', 'أجيب أختي تتفرج', 'ييجي يتفرج على القافله', 'ييجي يتفرج على القافلة', 'تيجي تتفرج على القافله', 'تيجي تتفرج على القافلة', 'حد يتفرج من غير ما يسجل', 'مرافق يتفرج', 'اجيب ابني الصغير معايا يوم القافله', 'أجيب ابني الصغير معايا يوم القافلة', 'اجيب بنتي الصغيره معايا يوم القافله', 'أجيب بنتي الصغيرة معايا يوم القافلة', 'ابني الصغير معايا يوم القافله', 'ابني الصغير معايا يوم القافلة', 'اجيب طفل معايا يوم القافله', 'أجيب طفل معايا يوم القافلة', 'اجيب ابني معايا يوم القافله', 'أجيب ابني معايا يوم القافلة'], 'اصطحاب حد معاك يوم القافلة لمجرد الفرجة، خصوصًا طفل، مش معلن في الموقع، فما تعتمدش إنه مسموح ولا إنه ممنوع تمامًا من عندي. المعلن إن اللي بيشارك كمتطوع لازم يسجل بنفسه ويحضر الانترفيو ويتعتمد حسابه قبل التقديم على القافلة. كلّم واتساب الفرع 01125437834 قبل القافلة واسألهم عن المرافق.'],
  [['اتبرع قبل الانترفيو', 'أتبرع قبل الانترفيو', 'لسه ما حضرتش الانترفيو اتبرع', 'لسه ما حضرتش الانترفيو أتبرع', 'لازم اكون متطوع مقبول عشان اتبرع', 'لازم أكون متطوع مقبول عشان أتبرع', 'اتبرع وانا مش متطوع', 'أتبرع وأنا مش متطوع', 'التبرع لازم اكون متطوع', 'اقدر اتبرع لكامب الوادي ولا لازم', 'أقدر أتبرع لكامب الوادي ولا لازم', 'اتبرع لكامب الوادي ولا لازم اكون'], 'التبرع مش مربوط بكونك متطوع مقبول ولا بحضور الانترفيو: تقدر تتبرع من زر «تبرع» في الموقع أو واتساب الفرع 01125437834 وتحدد وجهة تبرعك. الانترفيو واعتماد الحساب دول للتقديم على القوافل والفعاليات كمتطوع. مفيش أرقام تحويل معلنة في الموقع، فما تبعتش فلوس لأي رقم تاني.'],
  [['اتبرع باكتر من سهم', 'أتبرع بأكتر من سهم', 'تبرع باكتر من سهم', 'اكتر من سهم في كامب', 'أكتر من سهم في كامب', 'اكتر من سهم', 'أكتر من سهم', 'اكثر من سهم', 'أكثر من سهم', 'اتبرع بسهمين', 'أتبرع بسهمين', 'سهمين او اكتر', 'سهمين أو أكتر', 'اتبرع بمبلغ اكبر من السهم', 'أتبرع بمبلغ أكبر من السهم'], 'مفيش حملة تبرع معلنة بأسهم أو مبلغ ثابت على الموقع دلوقتي. لو عايز تتبرع عمومًا، دوس زر «تبرع» في الموقع أو كلّم واتساب الفرع 01125437834 وحدد وجهة تبرعك والمبلغ. مفيش أرقام تحويل معلنة في الموقع، فما تبعتش فلوس لأي رقم تاني.'],
  [['محضرتش الانترفيو احضر اجتماعات', 'ما حضرتش الانترفيو أحضر اجتماعات', 'لسه محضرتش الانترفيو', 'لسه ما حضرتش الانترفيو أقدر أحضر', 'احضر اجتماعات اللجنة قبل الانترفيو', 'أحضر اجتماعات اللجنة قبل الانترفيو', 'اجتماعات اللجنة قبل الانترفيو', 'قبل الانترفيو احضر اجتماع'], 'حضور اجتماعات أو شغل اللجنة قبل ما تحضر الانترفيو ويتعتمد حسابك مش معلن في الموقع، فما تعتمدش إنك تقدر تحضر من عندي. المعلن إن الجديد لازم يسجل ويحضر الانترفيو (الجمعة 22 يناير 2027 من 1 لـ5 مساءً في فرع فيصل) وبعد اعتماد الإدارة يقدم على الفعاليات من بوابة المتطوعين. لو عايز تحضر حاجة قبل الانترفيو، كلّم واتساب الفرع 01125437834 واسألهم الأول.'],
  [['الغي تقديم الكامب', 'ألغي تقديم الكامب', 'الغاء تقديم الكامب', 'إلغاء تقديم الكامب', 'اتقبلت في الكامب ومش هقدر اسافر', 'اتقبلت في الكامب ومش هقدر أسافر', 'مش هقدر اسافر للكامب', 'مش هقدر أسافر للكامب', 'الغي الكامب بعد ما اتقبلت', 'ألغي الكامب بعد ما اتقبلت'], 'لو اتقبلت في الكامب وبعدين ما قدرتش تسافر، الغي تقديمك بنفسك من حسابك في بوابة المتطوعين بزر «إلغاء التقديم» قبل الكامب، وبلّغ واتساب الفرع 01125437834 في نفس الوقت عشان ترتيبات السفر واللجان. ما تغيبش من غير إلغاء، لأن الغياب من غير إلغاء بيحظرك فعاليتين وتكرار الغياب بيوقف الحساب.'],
  [['اتبرع نقدا في الفرع', 'أتبرع نقدًا في الفرع', 'تبرع نقدي في الفرع', 'ادفع كاش في الفرع', 'أدفع كاش في الفرع', 'اتبرع كاش', 'أتبرع كاش', 'نقدا في الفرع نفسه', 'نقدًا في الفرع نفسه', 'لازم تحويل ولا ينفع كاش'], 'التبرع نقدًا أو كاش في الفرع نفسه مش معلن في الموقع، فما تعتمدش إنك تقدر تدفع كده ولا إن التحويل هو الطريقة الوحيدة. مفيش حملة تبرع معلنة على الموقع دلوقتي، والتبرع العام من زر «تبرع» في الموقع أو واتساب الفرع 01125437834، ومفيش أرقام تحويل معلنة في الموقع. كلّم واتساب الفرع قبل ما تروح واسألهم عن طريقة الدفع المناسبة.'],
  [['عن طريق انستاباي', 'انستاباي', 'إنستاباي', 'instapay', 'تطبيق انستاباي', 'اتبرع بانستاباي', 'أتبرع بإنستاباي', 'محفظة الكترونية للتبرع', 'محفظة إلكترونية للتبرع', 'فودافون كاش للتبرع', 'اورانج كاش للتبرع'], 'التبرع عن طريق إنستاباي أو أي محفظة إلكترونية مش معلن في الموقع، فما تعتمدش إنه متاح ولا تبعت فلوس لأي رقم أو حساب من عندك. مفيش حملة تبرع معلنة على الموقع دلوقتي، والتبرع العام من زر «تبرع» في الموقع أو واتساب الفرع 01125437834، ومفيش أرقام تحويل معلنة في الموقع. كلّم واتساب الفرع قبل التبرع واسألهم عن طريقة الدفع المتاحة.'],
  [['قبولي بيتنقل تلقائي', 'قبولى بيتنقل تلقائى', 'القافلة اتأجلت وانا اتقبلت', 'القافله اتاجلت وانا اتقبلت', 'اتأجلت لمعاد تاني وانا مقبول', 'اتاجلت لمعاد تاني وانا مقبول', 'بعد تأجيل القافلة اقدم من جديد', 'بعد تاجيل القافله اقدم من جديد', 'المعاد الجديد لازم اقدم تاني', 'اتقبلت والقافلة اتأجلت'], 'لو اتقبلت في قافلة وبعدين اتأجلت لمعاد تاني، انتقال قبولك تلقائيًا للمعاد الجديد أو احتياجك تقدم من جديد مش معلن في الموقع، فما تعتمدش على حاجة منهم من عندي. تابع حالة طلبك جنب الفعالية في تبويب «الفعاليات» في بوابة المتطوعين وإعلانات حسابك، ولو المعاد الجديد مش مناسبك الغي تقديمك بزر «إلغاء التقديم» وبلّغ واتساب الفرع 01125437834.'],
  [['تبرعي هيتصرف على ايه', 'تبرعى هيتصرف على ايه', 'الفلوس بتروح فين', 'فلوس التبرع بتروح فين', 'تبرعات الكامب بتتصرف', 'مصارف تبرعات كامب الوادي', 'اوجه صرف التبرعات', 'أوجه صرف التبرعات', 'الفلوس هتروح فين بالظبط'], 'تفاصيل صرف التبرعات على بنود معينة مش معلنة في الموقع، فما أقدرش أقولك الفلوس بتتوزع إزاي بالظبط. مفيش حملة تبرع معلنة على الموقع دلوقتي، ومفيش أرقام تحويل معلنة في الموقع. لو عايز تفاصيل الصرف قبل ما تتبرع، كلّم واتساب الفرع 01125437834 واسألهم.'],
  [['استرجع التبرع', 'أسترجع التبرع', 'استرجاع التبرع', 'استرداد التبرع', 'ارجع التبرع', 'أرجع التبرع', 'غيرت رايي في التبرع', 'غيّرت رأيي في التبرع', 'الغي التبرع', 'ألغي التبرع', 'فلوسي ترجع من التبرع'], 'استرجاع أو إلغاء تبرع اتدفع خلاص مش معلن في الموقع، فما أقدرش أجزم إنه متاح أو مرفوض. مفيش حملة تبرع معلنة على الموقع دلوقتي، ومفيش أرقام تحويل معلنة في الموقع. كلّم واتساب الفرع 01125437834 واشرح لهم اللي حصل وهم يقولولك الإجراء.'],
  [['وقت للصلاة', 'وقت للصلاه', 'اصلي في القافلة', 'أصلي في القافلة', 'الصلاة يوم القافلة', 'الصلاه يوم القافله', 'بريك للصلاة', 'استراحة للصلاة', 'الشغل متواصل في القافلة'], 'ترتيبات وقت الصلاة أو الاستراحات أثناء يوم القافلة مش معلنة في الموقع، فما أقدرش أجزم إن فيه بريك مخصوص أو إن الشغل متواصل. المعلن إن التجمع 7:30 الصبح في فرع فيصل والتحرك 9:00 والرجوع 9:00 بالليل، وإن لجنة الاستكشاف والتغذية بترتب وجبات نهاية القافلة واستراحة. اسأل ليدر لجنتك أو واتساب الفرع 01125437834 قبل القافلة.'],
  [['كارنيه النقابة', 'كارنيه نقابة', 'تصريح مزاولة مهنة', 'تصريح مزاوله مهنه', 'كارنيه نقابة الصيادلة', 'كارنيه نقابة الأطباء', 'لازم كارنيه النقابة'], 'إحضار كارنيه النقابة أو تصريح مزاولة مهنة معاك يوم القافلة مش معلن في الموقع، فما تعتمدش إنه مطلوب أو مش مطلوب من عندي. المعلن إن التسجيل بيطلب صورة البطاقة والصورة الشخصية، ومفيش مؤهل أو كلية معينة معلن لأي لجنة وخانة الكلية اختيارية. كلّم واتساب الفرع 01125437834 قبل القافلة واسألهم عن لجنتك بالتحديد.'],
  [['نقلت سكني بره القاهرة والجيزة', 'نقلت سكني برا القاهرة والجيزة', 'غيرت سكني بره القاهرة', 'سكني اتغير بره الجيزة', 'نقلت محافظة تانية وأنا متطوع', 'أكمل تطوع ولا حسابي بيتلغي'], 'نقل سكنك بره القاهرة والجيزة بعد ما اتقبلت كمتطوع، وهل تكمل تطوع أو حسابك بيتلغي، مش معلن في الموقع، فما تعتمدش إنك هتكمل أو حسابك هيتلغي من عندي. المعلن إن التسجيل من الأول لسكان القاهرة والجيزة، وحالة حسابك بتبان في بوابة المتطوعين. كلّم واتساب الفرع 01125437834 وقولهم سكنك الجديد واسألهم عن موقف حسابك قبل ما تقدّم على فعالية جديدة.'],
  [['نسيت كلمة السر والإيميل اللي سجلت بيه مش معايا', 'نسيت الباسورد والإيميل مش معايا', 'الإيميل اللي سجلت بيه ضاع', 'مش معايا الإيميل ولا الباسورد', 'أرجع حسابي إزاي'], 'لو نسيت الباسورد والإيميل اللي سجلت بيه مش معاك، ما تعملش حساب جديد. الدخول بيكون برقم تليفونك أو اسمك بالكامل أو إيميلك مع الباسورد، واسترجاع الحساب من غير الإيميل والباسورد مش معلن بخطوات في الموقع. كلّم واتساب الفرع 01125437834 وقولهم اسمك ورقم تليفونك اللي سجلت بيه، وما تبعتش باسوردك لحد.'],
  [['اركن عربيتي', 'أركن عربيتي', 'مكان أركن فيه', 'مكان اركن فيه', 'ركن العربية عند الفرع', 'باركينج عند الفرع', 'أركن فين يوم القافلة', 'اركن فين يوم التجمع'], 'مكان ركن عربية عند الفرع يوم تجمع القافلة مش معلن في الموقع، فما تعتمدش إن فيه مكان أو مفيش من عندي. المعلن إن التجمع 7:30 الصبح في فرع فيصل والتحرك 9:00 والرجوع 9:00 بالليل. كلّم واتساب الفرع 01125437834 قبل القافلة واسألهم عن الركن حوالين الفرع.'],
  [['لازم اكون خريج علوم', 'لازم أكون خريج علوم', 'خريج علوم ولا ينفع طالب', 'لجنة المعمل لازم خريج', 'لجنه المعمل لازم خريج', 'طالب في لجنة المعمل', 'طالب لسه بيدرس وعايز لجنة المعمل', 'مؤهل لجنة المعمل'], 'مفيش مؤهل أو كلية معينة معلن لأي لجنة، ولجنة المعمل مش معلن إنها للخريجين بس أو إن الطالب اللي لسه بيدرس ممنوع منها، وخانة الكلية في التسجيل اختيارية. المعلن إن التسجيل لسكان القاهرة والجيزة، وبعده حضور الانترفيو الجمعة 22 يناير 2027 من 1 لـ5 مساءً ثم اعتماد الإدارة قبل التقديم على الفعاليات. لو عايز تأكيد عن لجنتك بالتحديد كلّم واتساب الفرع 01125437834.'],
  [['اجيب بطاقتي الشخصية معايا يوم القافلة', 'أجيب بطاقتي الشخصية معايا يوم القافلة', 'لازم اجيب بطاقتي يوم القافلة', 'لازم أجيب بطاقتي يوم القافلة', 'اصل البطاقة يوم القافلة', 'أصل البطاقة يوم القافلة', 'صورة البطاقة اللي رفعتها كفاية', 'صوره البطاقه اللي رفعتها كفايه'], 'إحضار أصل البطاقة الشخصية معاك يوم القافلة، أو إن صورة البطاقة اللي رفعتها في التسجيل كفاية، مش معلن في الموقع، فما تعتمدش إن الأصل مطلوب أو مش مطلوب من عندي. المعلن إن صورة البطاقة والصورة الشخصية إجباريين في التسجيل. اسأل ليدر لجنتك أو واتساب الفرع 01125437834 قبل القافلة.'],
  [['المستفيد محتاج متابعة بعد القافلة', 'متابعة بعد القافلة', 'متابعه بعد القافله', 'متابعة المستفيد بعد القافلة', 'ييجي القافلة اللي بعدها للمتابعة', 'الفرع بيتواصل مع المستفيد', 'متابعة الحالة بعد القافلة'], 'متابعة المستفيد بعد القافلة، وهل بييجي القافلة اللي بعدها أو الفرع بيتواصل معاه، مش معلنة في الموقع، فما تعتمدش على طريقة متابعة معينة من عندي. المعلن إن القافلة بتقدم كشف وتحاليل وعلاج مجانًا يوم القافلة. كلّم واتساب الفرع 01125437834 واشرح الحالة واسألهم عن المتابعة، وفي الطوارئ كلّم الإسعاف 123.'],
  [['نسيت اروح القافلة', 'نسيت أروح القافلة', 'نسيت احضر القافلة', 'نسيت أحضر القافلة', 'اعتذر بعد ما غبت', 'أعتذر بعد ما غبت', 'اعتذر بعد القافلة', 'أعتذر بعد القافلة', 'ميتحسبش عليا غياب', 'ميتحسبش عليّا غياب', 'ما يتحسبش غياب'], 'الاعتذار بعد ما غبت عن قافلة اتقبلت فيها وإن الغياب ما يتحسبش عليك مش معلن في الموقع، فما تعتمدش إن الاعتذار بعدها بيلغي الغياب من عندي. المعلن إن الغياب من غير ما تلغي تقديمك قبل الفعالية بيحظرك فعاليتين، وتكرار الغياب بيوقف الحساب، ولو حصل لك ظرف لازم تلغي تقديمك بزر «إلغاء التقديم» من حسابك قبل الفعالية وتبلّغ واتساب الفرع 01125437834. كلّم واتساب الفرع واشرح اللي حصل وهم يقولولك موقفك.'],
  [['انزله على التيك توك', 'أنزله على التيك توك', 'انزلها على التيك توك', 'تيك توك بتاعي', 'اصور فيديو من يوم القافلة', 'أصور فيديو من يوم القافلة', 'فيديو من القافلة وانزله', 'فيديو من القافله وانزله', 'انشر فيديو من القافلة'], 'تصوير فيديو من يوم القافلة ونشره على حسابك الشخصي زي التيك توك مش معلن في الموقع، فما تعتمدش إنه مسموح من عندي. المعلن إن اللايحة بتمنع تصوير المستفيدين بوشهم، وإن لجنة الميديا هي اللي بتعمل تغطية القافلة. اسأل ليدر لجنتك أو واتساب الفرع 01125437834 قبل التصوير والنشر.'],
  [['نفس اللجنة ونطلع نفس القوافل', 'نتطوع في نفس اللجنة', 'نطلع نفس القوافل سوا', 'نفس القوافل سوا', 'انا واختي نتطوع', 'أنا وأختي نتطوع', 'انا وصاحبي نفس اللجنة', 'أنا وصاحبي نفس اللجنة', 'نضمن نطلع سوا', 'نطلع سوا في نفس القافلة'], 'كل واحد فيكم يسجّل بحسابه لوحده ويختار نفس اللجنة في تسجيله، والتسجيل لسكان القاهرة والجيزة وبعده حضور الانترفيو الجمعة 22 يناير 2027 من 1 لـ5 مساءً ثم اعتماد الإدارة لكل حساب. بعد الاعتماد كل واحد يقدّم بنفسه على القافلة من بوابة المتطوعين والقبول من الإدارة، وضمان إنكم تطلعوا نفس القوافل سوا كل مرة مش معلن في الموقع، فما تعتمدش عليه من عندي. لو عايزين تسألوا عن ترتيب معين كلّموا واتساب الفرع 01125437834.'],
  [['اللابتوب بتاعي يوم القافلة', 'اللاب توب بتاعي يوم القافلة', 'اجيب اللابتوب', 'أجيب اللابتوب', 'اجيب لابتوبي', 'أجيب لابتوبي', 'اشتغل على اللابتوب في التسجيل', 'أشتغل على اللابتوب في التسجيل', 'التابلت بتاعي يوم القافلة', 'اجيب التابلت', 'أجيب التابلت'], 'إحضار اللابتوب أو التابلت الشخصي يوم القافلة والشغل عليه في التسجيل أو غيره مش معلن في الموقع، فما تعتمدش إنه مسموح أو ممنوع من عندي، وده غير تسجيل المتطوعين نفسه اللي بيكون من الموقع قبل القافلة. المعلن إن اللايحة بتطلب المحافظة على الماتيريال والأجهزة، وكل لجنة ملتزمة بجردها. اسأل ليدر لجنتك أو واتساب الفرع 01125437834 قبل القافلة، ولو جبت جهازك خليك مسؤول عنه وما تخلطوش بمعدات اللجنة.'],
  [['فيه سونار','فيها سونار','سونار او اشعة','سونار أو أشعة','فيها اشعة','فيها أشعة','اشعة للمستفيدين','أشعة للمستفيدين'], 'وجود سونار أو أشعة ضمن خدمات القافلة مش معلن في الموقع، فما تعتمدش إنها موجودة أو مش موجودة من عندي. المعلن إن القافلة بتقدم كشف وتحاليل وعلاج مجانًا يوم القافلة. كلّم واتساب الفرع 01125437834 قبل القافلة واسألهم عن الخدمة اللي محتاجها، وفي الطوارئ كلّم الإسعاف 123.'],
  [['لجنة الميديا بموبايلي','الميديا بموبايلي','اصور بموبايلي بس','أصور بموبايلي بس','من غير كاميرا','ممعيش كاميرا','ما معيش كاميرا','لازم كاميرا للجنة الميديا'], 'اشتراط كاميرا للانضمام للجنة الميديا أو التصوير بالموبايل بس مش معلن في الموقع، فما تعتمدش إن الموبايل كفاية أو إن الكاميرا شرط من عندي. المعلن إن لجنة الميديا بتعمل التغطية الإعلامية والجرافيك والمونتاج والفيديوهات، واللايحة بتمنع تصوير المستفيدين بوشهم. التسجيل لسكان القاهرة والجيزة وبعده حضور الانترفيو الجمعة 22 يناير 2027 من 1 لـ5 مساءً ثم اعتماد الإدارة، واسأل ليدر اللجنة أو واتساب الفرع 01125437834 عن المعدات المطلوبة.'],
  [['ابدل التيشيرت بمقاس','أبدّل التيشيرت بمقاس','ابدل مقاس التيشيرت','أبدل مقاس التيشيرت','تبديل مقاس التيشيرت','مقاس التيشيرت كبير','مقاسه كبير عليا','مقاسه كبير عليّا','التيشيرت مقاسه','ابدل الفيست بمقاس','مقاس الفيست'], 'تبديل مقاس التيشيرت أو الفيست بعد الاستلام مش معلن في الموقع، فما تعتمدش إن التبديل متاح أو مرفوض من عندي. المعلن إن اللايحة بتطلب الالتزام باللبس والتيشيرت والفيست يوم القافلة. كلّم ليدر لجنتك أو واتساب الفرع 01125437834 قبل القافلة وقولهم المقاس اللي معاك والمقاس اللي محتاجه، وهما يقولولك ينفع يتبدّل ولا لأ.'],
  [['ورقة رسمية من الفرع','ورقه رسميه من الفرع','اجازة من شغلي يوم القافلة','إجازة من شغلي يوم القافلة','ورقة لشغلي عشان اجازة','خطاب لجهة العمل','ورقة للشغل يوم القافلة','اثبات للشغل يوم القافلة','إثبات للشغل يوم القافلة'], 'إصدار ورقة رسمية من الفرع تقدّمها لشغلك عشان تاخد إجازة يوم القافلة مش معلن في الموقع، فما تعتمدش إنها هتطلع أو مش هتطلع من عندي. المعلن بس شهادة التطوع المعتمدة بعد 6 شهور متواصل بمشاركتين شهريًا على الأقل، ودي غير ورقة إجازة الشغل. كلّم واتساب الفرع 01125437834 قبل القافلة واشرحلهم جهة شغلك محتاجة إيه بالظبط، وهما يردّوا عليك.'],
  [['كارنيه أو بادج','كارنيه تعريفي','بادج تعريفي','بيستلم كارنيه','كارنيه للمتطوع','بادج للمتطوع','بادج يوم القافلة'], 'استلام المتطوع كارنيه أو بادج تعريفي يلبسه يوم القافلة مش معلن في الموقع، فما تعتمدش إنه بيستلمه أو مش بيستلمه من عندي، وده غير كارنيه الكلية اللي مش مطلوب رفعه في التسجيل. المعلن إن اللايحة بتطلب الالتزام باللبس والتيشيرت والفيست يوم القافلة. اسأل ليدر لجنتك أو واتساب الفرع 01125437834 قبل القافلة.'],
  [['كشف سمع','كشف السمع','سماعات اذن','سماعات أذن','سماعه اذن','سماعة أذن','قياس سمع','ضعف سمع','سمعه ضعيف','سمعها ضعيف'], 'وجود كشف سمع أو قياس سمع أو سماعات أذن مجانًا للحالات ضمن خدمات القافلة أو الكامب مش معلن في الموقع، فما تعتمدش إنها موجودة أو مش موجودة من عندي. المعلن إن القافلة بتقدم كشف وتحاليل وعلاج مجانًا يوم القافلة. كلّم واتساب الفرع 01125437834 قبل القافلة واسألهم عن كشف السمع والسماعات، وفي الطوارئ كلّم الإسعاف 123.'],
  [['كشف نظر','كشف النظر','نضارات مجانا','نضارات مجانًا','بتعملوا نضارات','تعملوا نضارات','نضارة مجانا','نضارة مجانًا','كشف رمد','عيادة رمد','نظرها ضعيف','نظره ضعيف'], 'وجود كشف نظر أو رمد أو عمل نضارات مجانًا للحالات ضمن خدمات القافلة مش معلن في الموقع، فما تعتمدش إنها موجودة أو مش موجودة من عندي، وحملة «أثر نرى» للعيون اتقفلت وتمت الحمد لله ودي كانت حملة تبرعات مش خدمة كشف في القافلة. المعلن إن القافلة بتقدم كشف وتحاليل وعلاج مجانًا يوم القافلة. كلّم واتساب الفرع 01125437834 قبل القافلة واسألهم عن كشف النظر والنضارات، وفي الطوارئ كلّم الإسعاف 123.'],
  [['عربيه القافله اتعطلت','عربية القافلة اتعطلت','العربيه اتعطلت في الطريق','العربية اتعطلت في الطريق','اتعطلت العربيه واحنا رايحين','اتعطلت العربية وإحنا رايحين','عطل في الطريق للقافله','عطل في الطريق للقافلة','هنكمل ولا هنرجع لو العربيه اتعطلت','الأتوبيس اتعطل','الاتوبيس اتعطل','الباص اتعطل','اتعطل الأتوبيس','اتعطل الاتوبيس','اتعطل الباص','هييجي أتوبيس تاني','هييجي اتوبيس تاني','أتوبيس بديل','اتوبيس بديل','باص بديل'], 'خطة تعطل عربية القافلة في الطريق مش معلنة في الموقع، فما تعتمدش إنكم هتكملوا بعربية بديلة أو هترجعوا أو إن فيه لجنة مخصوصة للإصلاح. المعلن إن التجمع 7:30 الصبح في فرع فيصل والتحرك 9:00 والرجوع 9:00 بالليل، واللايحة بتطلب التعاون والتسلسل الإداري: ليدر اللجنة ثم إتش آر ثم نائب الفرع. لو حصل عطل خليك مع المجموعة في مكان آمن واسمع تعليمات ليدر لجنتك وإتش آر، ولو محتاج تأكيد كلّم واتساب الفرع 01125437834.'],
  [['لجنتي خلصت شغلها بدري','لجنتي خلصت بدري','اساعد لجنة تانية','أساعد لجنة تانية','اروح اساعد لجنة','أروح أساعد لجنة','اساعد لجنه تانيه','مساعدة لجنة تانية يوم القافلة','اشتغل مع لجنة تانية في نفس اليوم'], 'مساعدة لجنة تانية في نفس يوم القافلة بعد ما لجنتك تخلّص شغلها مش معلنة في الموقع بقاعدة ثابتة، فما تعتمدش إنها ممنوعة أو مسموحة من نفسك من عندي. المعلن إن اللايحة بتطلب التعاون مع كل اللجان وروح الفريق والتسلسل الإداري: ليدر اللجنة ثم إتش آر ثم نائب الفرع. اسأل ليدر لجنتك الأول يومها قبل ما تسيب مكانك، أو واتساب الفرع 01125437834، وهما يوجّهوك لمكان محتاج مساعدة لو متاح.'],
  [['لازم البس جزمه معينه','لازم ألبس جزمة معينة','البس جزمه معينه','ألبس جزمة معينة','الكوتشي عادي يوم القافله','الكوتشي عادي يوم القافلة','البس كوتشي يوم القافله','ألبس كوتشي يوم القافلة','حذاء معين يوم القافلة','جزمه معينه للقافله','جزمة معينة للقافلة'], 'نوع الحذاء أو الجزمة المطلوب يوم القافلة، وإن الكوتشي عادي أو ممنوع، مش معلن في الموقع، فما تعتمدش إن فيه جزمة معينة مطلوبة أو إن الكوتشي مرفوض من عندي. المعلن إن اللايحة بتطلب الالتزام باللبس والتيشيرت والفيست واللبس يكون مناسب. اسأل ليدر لجنتك أو واتساب الفرع 01125437834 قبل القافلة عشان تتأكد.'],
  [['اثبات اني حضرت الانترفيو','إثبات إني حضرت الانترفيو','اثبات حضور الانترفيو','إثبات حضور الانترفيو','ورقه اني حضرت الانترفيو','ورقة إني حضرت الانترفيو','اثبات حضور المقابله لشغلي','إثبات حضور المقابلة لشغلي'], 'إصدار إثبات أو ورقة إنك حضرت الانترفيو تقدّمها لشغلك مش معلن في الموقع، فما تعتمدش إنها هتطلع أو مش هتطلع من عندي. المعلن إن الانترفيو الجاي الجمعة 22 يناير 2027 من 1 لـ5 مساءً في فرع فيصل، واعتماد الحساب بيكون بعد حضور الانترفيو. كلّم واتساب الفرع 01125437834 قبل الانترفيو واشرحلهم شغلك محتاج إيه بالظبط، وهما يردّوا عليك.'],
  [['اجيب لاب توب معايا','أجيب لاب توب معايا','اجيب اللاب توب يوم القافله','أجيب اللاب توب يوم القافلة','لاب توب يوم القافلة','لابتوب يوم القافلة','تابلت يوم القافلة','اجيب تابلت معايا','أجيب تابلت معايا'], 'إحضار لاب توب أو تابلت شخصي يوم القافلة والشغل عليه في التسجيل أو البيانات مش معلن في الموقع، فما تعتمدش إنه مسموح أو ممنوع من عندي. المعلن إن اللايحة بتطلب المحافظة على الماتيريال والأجهزة والتعاون مع كل اللجان. اسأل ليدر لجنتك أو واتساب الفرع 01125437834 قبل القافلة، وهما يقولولك شغل لجنتك محتاجه ولا لأ.'],
  [['جروب واتساب خاص باللجنه','جروب واتساب خاص باللجنة','جروب اللجنه على واتساب','جروب اللجنة على واتساب','هتضاف لجروب اللجنه','هتضاف لجروب اللجنة','جروب واتساب للجنه بتاعتي','جروب واتساب للجنة بتاعتي'], 'وجود جروب واتساب خاص بلجنتك وميعاد إضافتك ليه بعد اعتماد حسابك مش معلن في الموقع، فما تعتمدش إن الإضافة تلقائية أو إن مفيش جروب من عندي. المعلن إن حسابك بيبقى قيد المراجعة واعتماده بعد حضور الانترفيو، والإعلانات بتوصل لحسابك في بوابة المتطوعين. كلّم واتساب الفرع 01125437834 بعد الاعتماد واسألهم عن جروب لجنتك.'],
  [['فطار قبل التحرك','بيقدم فطار','فطار للمتطوعين','افطر قبل ما اجي','أفطر قبل ما آجي','فطار يوم القافله','فطار يوم القافلة','وجبه قبل التحرك','وجبة قبل التحرك'], 'تقديم فطار للمتطوعين قبل التحرك يوم القافلة مش معلن في الموقع، فما تعتمدش إن فيه فطار هيتقدم ولا إنه مش هيتقدم. المعلن إن التجمع 7:30 صباحًا في فرع فيصل والتحرك 9:00 والعودة 9:00 بالليل، وإن لجنة الاستكشاف والتغذية بترتب وجبات نهاية القافلة وبتشتري البريك للمتطوعين والدكاترة. اسأل ليدر لجنتك أو واتساب الفرع 01125437834 قبل القافلة عشان ترتب أكلك قبل ما تيجي.'],
  [['الموبايل واللاب في نفس الوقت','افتح حسابي على جهازين','أفتح حسابي على جهازين','حسابي على موبايلين','تسجيل خروج من جهاز تاني','هيتسجل خروج','اتسجل خروج من الموبايل','افتح الحساب من جهازين','حسابي على جهازين'], 'فتح حسابك على الموبايل واللاب في نفس الوقت، وهل الدخول من جهاز تاني بيسجل خروجك من الأول، مش معلن في الموقع. المعلن إن الدخول برقم التليفون أو الاسم بالكامل أو الإيميل + الباسورد. لو اتسجل خروجك من جهاز ادخل تاني بنفس بياناتك، وما تشاركش الباسورد مع حد. لو الخروج بيتكرر أو مش عارف تدخل كلّم واتساب الفرع 01125437834.'],
  [['اروح القافله بعربيتي','أروح القافلة بعربيتي','بعربيتي بدل الاتوبيس','بعربيتي بدل الأتوبيس','اروح بعربيتي بدل ما اركب','أروح بعربيتي بدل ما أركب','عربيتي الخاصه للقافله','عربيتي الخاصة للقافلة','اسوق عربيتي للقافله','أسوق عربيتي للقافلة'], 'الذهاب للقافلة بعربيتك الخاصة بدل أتوبيس القافلة مش معلن في الموقع، فما تعتمدش إنه مسموح أو ممنوع من عندي. المعلن إن التجمع 7:30 الصبح في فرع فيصل والتحرك 9:00 والرجوع 9:00 بالليل، واللايحة بتطلب التسلسل الإداري. اسأل ليدر لجنتك أو واتساب الفرع 01125437834 قبل القافلة وما تتحركش بعربيتك من نفسك.'],
  [['مسافر بره مصر','مسافر برا مصر','اسجل وانا مسافر','أسجل وأنا مسافر','احضر الانترفيو لما ارجع','أحضر الانترفيو لما أرجع','الانترفيو لما ارجع من السفر','اسجل دلوقتي واحضر بعدين','أسجل دلوقتي وأحضر بعدين'], 'التسجيل وانت مسافر بره مصر وحضور الانترفيو بعد ما ترجع مش معلن في الموقع بميعاد مضمون، فما تعتمدش إن حسابك هيتعتمد قبل حضور الانترفيو. المعلن إن التسجيل لسكان القاهرة والجيزة، والانترفيو الجاي الجمعة 22 يناير 2027 من 1 لـ5 مساءً في فرع فيصل ومفيش انترفيو السبت 30 يناير، والانترفيو ثابت آخر سبت من كل شهر، واعتماد الجديد بعد حضوره. لو مش هتقدر تحضر 22 يناير كلّم واتساب الفرع 01125437834 قبل التسجيل واسألهم عن وضعك وميعاد رجوعك.'],
  [['بالعجله','بالعجلة','اسيبها فيه عند الفرع','أسيبها فيه عند الفرع','مكان اسيبها','مكان أسيبها','اروح الفرع بالعجله','أروح الفرع بالعجلة','اسيب العجله عند الفرع','أسيب العجلة عند الفرع','مكان للعجله عند الفرع','مكان للعجلة عند الفرع','اركن العجله في الفرع','أركن العجلة في الفرع','العجله يوم التجمع','العجلة يوم التجمع'], 'مكان تسيب فيه عجلتك عند فرع فيصل يوم التجمع لحد الرجوع بالليل مش معلن في الموقع، فما تعتمدش إن فيه مكان ركن مضمون أو إنه ممنوع من عندي. المعلن إن التجمع 7:30 الصبح في فرع فيصل والتحرك 9:00 والرجوع 9:00 بالليل. اسأل ليدر لجنتك أو واتساب الفرع 01125437834 قبل القافلة عشان ما تسيبهاش في مكان مش مؤمّن.'],
  [['اصور نفسي سيلفي','أصور نفسي سيلفي','سيلفي بالتيشيرت','سيلفي وانا لابس التيشيرت','سيلفي وأنا لابس التيشيرت','انزل الصوره على حسابي','أنزل الصورة على حسابي','انشر صورتي بالتيشيرت','أنشر صورتي بالتيشيرت'], 'تصوير نفسك سيلفي بالتيشيرت قبل التحرك ونشر الصورة على حسابك الشخصي مش معلن في الموقع، فما تعتمدش إنه مسموح من عندي. المعلن إن اللايحة بتطلب الالتزام باللبس والتيشيرت والفيست واللبس المناسب، وبتمنع تصوير المستفيدين بوشهم. اسأل ليدر لجنتك أو واتساب الفرع 01125437834 قبل التصوير والنشر، وخلي بالك ما يظهرش مستفيد في الصورة.'],
  [['كرسي قابل للطي','كرسى قابل للطى','اجيب كرسي معايا','أجيب كرسي معايا','كرسي اقعد عليه وقت البريك','كرسي أقعد عليه وقت البريك','اقعد على كرسي في البريك','أقعد على كرسي في البريك'], 'إحضار كرسي قابل للطي شخصي تقعد عليه وقت البريك في القافلة مش معلن في الموقع، فما تعتمدش إنه مسموح أو ممنوع من عندي. المعلن إن التجمع 7:30 الصبح في فرع فيصل والتحرك 9:00 والرجوع 9:00 بالليل، ولجنة الاستكشاف والتغذية بترتب وجبات نهاية القافلة والبريك. اسأل ليدر لجنتك أو واتساب الفرع 01125437834 قبل القافلة، خصوصًا عشان مكان الكرسي في الأتوبيس ومكان القافلة.'],
];
function faqAnswer(question, events, history) {
  const q = normalizeAr(question);
  if (!q) return null;
  let best = null, bestLen = 0;
  const candidates = [];
  const consider = (len, reply, pos) => {
    if (len > bestLen) { bestLen = len; best = reply; }
    const prev = candidates.find(c => c.reply === reply);
    if (prev) { if (len > prev.len) { prev.len = len; prev.pos = pos; } }
    else candidates.push({ len, reply, pos });
  };
  // لجنة بعينها: اسمها + سؤال عن شغلها، أو اسمها لوحده في سؤال قصير
  for (const [name, aliases, desc] of FAQ_COMMITTEES) {
    for (const a of aliases) {
      const na = normalizeAr(a);
      if (!q.includes(na)) continue;
      const asksWork = /(بتعمل|بيعمل|شغل|دور|مهام|وظيفه|وظيفة|مسؤول|مسئول|يعني ايه|يعني إيه|ايه هي|إيه هي|عرفني|عرفتي|عرفينا|كلمني|احكيلي|اشرحلي|تفاصيل|معلومات عن)/.test(q);
      if (asksWork || q.length <= na.length + 12) consider(na.length + 20, `لجنة ${name} ${desc}. تقدر تختارها وانت بتسجل كمتطوع.`, q.indexOf(na));
    }
  }
  for (const [keys, answer] of FAQ) {
    for (const k of keys) {
      const nk = normalizeAr(k);
      if (nk && q.includes(nk)) consider(nk.length, typeof answer === 'function' ? answer(events || []) : answer, q.indexOf(nk));
    }
  }
  // سؤال فيه كذا جزء (علامتين استفهام أو أكتر): اجمع إجابات الأجزاء بدل إجابة واحدة
  const questionMarks = (String(question).match(/[؟?]/g) || []).length;
  const withSource = (reply) => reply ? `${reply}\nالمصدر: https://qwafeltebyfaisal.dpdns.org/` : reply;
  if (questionMarks >= 2) {
    const parts = candidates.filter(c => c.len >= 6).sort((a, b) => b.len - a.len).slice(0, 4).sort((a, b) => a.pos - b.pos);
    if (parts.length > 1) return withSource(parts.map(c => c.reply).join('\n'));
  }
  // متابعة قصيرة زي «عرفني اكتر» بعد سؤال عن لجنة: ارجع لآخر سؤال فيه اسم لجنة
  if (!best && /^(عرفني اكتر|كلمني اكتر|احكيلي اكتر|تفاصيل اكتر|كمل|وبعدين|اكتر)$/.test(q) && Array.isArray(history)) {
    const prevUsers = history.filter(m => m.role === 'user').slice(0, -1).reverse();
    for (const m of prevUsers) {
      const pq = normalizeAr(m.content);
      const hit = FAQ_COMMITTEES.find(([, aliases]) => aliases.some(a => pq.includes(normalizeAr(a))));
      if (hit) return withSource(`لجنة ${hit[0]} ${hit[2]}. تقدر تختارها وانت بتسجل كمتطوع.`);
    }
  }
  return withSource(best);
}

async function logAiChat(env,question,reply,source){
 try{
  await env.DB.prepare(`CREATE TABLE IF NOT EXISTS ai_chats(id INTEGER PRIMARY KEY AUTOINCREMENT,question TEXT NOT NULL,reply TEXT NOT NULL,source TEXT NOT NULL,created_at TEXT NOT NULL DEFAULT(datetime('now')))`).run();
  await env.DB.prepare('INSERT INTO ai_chats(question,reply,source) VALUES(?,?,?)').bind(clean(question,500),clean(reply,1500),source).run();
 }catch(e){}
}
async function aiChat(request,env){
 const b=await body(request);
 const raw=Array.isArray(b.messages)?b.messages:[];
 const messages=raw.slice(-6).map(m=>({role:m?.role==='assistant'?'assistant':'user',content:clean(m?.content,1000)})).filter(m=>m.content);
 if(!messages.length||messages[messages.length-1].role!=='user') throw httpError('اكتب سؤالك الأول.');
 const ip=request.headers.get('CF-Connecting-IP')||request.headers.get('X-Forwarded-For')||'unknown';
 await rateLimit(env,`ai:${ip}`);
 const home=await publicHome(env);
 const faqReply=faqAnswer(messages[messages.length-1].content,home.upcomingEvents,messages);
 if(faqReply){await logAiChat(env,messages[messages.length-1].content,faqReply,'faq');return {reply:faqReply,source:'faq'};}
 const day=new Date().toISOString().slice(0,10);
 const globalKey='global',ipKey=`ip:${await sha256(ip)}`;
 const counts=(await env.DB.prepare('SELECT key,count FROM ai_usage WHERE day=? AND key IN (?,?)').bind(day,globalKey,ipKey).all()).results;
 const globalCount=counts.find(r=>r.key===globalKey)?.count||0;
 const ipCount=counts.find(r=>r.key===ipKey)?.count||0;
 if(globalCount>=300) throw httpError('مساعد الذكاء الاصطناعي وصل لحد النهارده المجاني. جرّب بكرة.',429);
 if(ipCount>=20) throw httpError('وصلت لحد الأسئلة النهارده من الجهاز ده. جرّب بكرة.',429);
 const events=home.upcomingEvents.slice(0,8).map(e=>`- ${e.title} (${{convoy:'قافلة طبية',camp:'كامب',training:'تدريب',activity:'نشاط',meeting:'اجتماع',interview:'مقابلة'}[e.kind]||e.kind}) ${e.date}${e.end_date&&e.end_date!==e.date?` لحد ${e.end_date}`:''}${e.time?` ${e.time}`:''}${e.location?` في ${e.location}`:''}`).join('\n')||'مفيش فعاليات جاية معلنة دلوقتي.';
 const todayAr=new Date().toLocaleDateString('ar-EG',{timeZone:'Africa/Cairo',weekday:'long',day:'numeric',month:'long',year:'numeric'});
 const system=`النهارده ${todayAr}. إنت «سميع القوافل»، مساعد موقع قوافل طبية رسالة فيصل، شخصيتك دماغ بتسمع الخير اللي بيدور في دماغ المتطوعين. عرّف نفسك باسم سميع القوافل لو اتسألت إنت مين. جاوب بالعربية البسيطة، ويفضل لهجة مصرية خفيفة، وباختصار مفيد. نطاقك الوحيد: أسئلة القوافل والتطوع واللجان والفرع والفعاليات والتسجيل وبوابة المتطوعين، واستخدم المعلومات دي بس وما تخترعش مواعيد أو أرقام:
- الفرع: شارع فيصل، الطوابق، قدام بنزينة غازتك، الجيزة.
- اللجان 14 لجنة: ${COMMITTEES.filter(c=>c!=='أخرى').join('، ')}.
- التسجيل كمتطوع من الموقع لسكان القاهرة والجيزة، وبعد الاعتماد يقدر يقدم في الفعاليات من بوابة المتطوعين.
- قاعدة الغياب: اللي يتقبل في فعالية وما يجيش يتحظر فعاليتين، ولو اتكرر الغياب حسابه يتوقف تلقائيًا. والمتطوع يقدر يلغي تقديمه بنفسه من حسابه في بوابة المتطوعين بزر «إلغاء التقديم» قبل يوم الفعالية بس؛ بعد ما تبدأ أو يتسجل حضوره أو غيابه الإلغاء مقفول والسجل ما بيتمسحش، فما تقولش مفيش إلغاء ولا إنه يقدر يلغي بعد الغياب.
- لايحة الفرع 13 بند بتظهر في آخر خطوة من التسجيل وقبل التقديم على أي إيفنت، بمربع تأكيد جنب كل بند. أهم بنودها: الالتزام باللبس والتيشيرت والفيست، اللي يسجل في قافلة وما يطلعهاش بدون عذر يتحظر قافلتين، التدخين ممنوع بأي شكل، المحافظة على الماتيريال والأجهزة، التعاون مع كل اللجان والرفق بالمستفيدين وعدم تصويرهم بوشهم، التسلسل الإداري ليدر اللجنة ثم إتش آر ثم نائب الفرع، الصيدلية والمعمل والعيادات الالتزام بجرد اللجنة، الالتزام بالآداب العامة في الفعاليات، روح الاحترام والتعاون وروح الفريق، منع التعامل الفردي خارج إطار المسؤولين، الاختلاط ممنوع، واللبس يكون مناسب.
- الشهادة معتمدة عربي وإنجليزي بعد 6 شهور متواصل بحد أدنى مشاركتين شهريًا. خطاب التوصية أو احتساب التطوع خبرة في السيرة الذاتية مش معلن، فما تقولش إن الشهادة تنفع خطاب توصية ووجّهه لواتساب الفرع.
- أسلوبك: رد قصير ومباشر بالمصري، من غير عناوين ولا قوائم طويلة ولا إيموجي كتير، وجاوب على السؤال نفسه الأول. ولو السؤال عام زي «كلمني عن القوافل» لخّص في فقرة واحدة قصيرة من غير سرد دور كل لجنة، عشان الرد ما يتقطعش في النص. ما تعرّفش بنفسك إلا لو اتسألت إنت مين. لو المعلومة مش عندك قول مش معلنة ووجّه لواتساب الفرع، وما تخترعش مواعيد ولا أرقام ولا أسماء.
- ذاكرة أسماء القوافل والإيفنتات والكامبات (أمثلة مؤكدة من صفحة الفرع وذاكرة الإدارة، مش قائمة حصرية): قوافل «محطة أمل 12»، «نسيج»، «كالغيث»، «أبطال الحكاية / قصة صمود» في بني سويف، قافلة منيل هاني (إهناسيا، بني سويف)، وقافلة كفر الزيات «السطر الأخير» في منشأة سليمان بالغربية، وهي آخر قافلة في السنة الميلادية وفي سنة تارجت «كالبنيان». كامبات: «ميني كامب القادة 100 ميل» في بني سويف، «كامب العيلة»، كامب مرسى مطروح «المرسى» اللي بدأ منه تارجت البنيان. إيفنتات وحملات: «أكتوبر الوردي» للتوعية بسرطان الثدي، حملة «أثر نرى» للعيون، تارجت «كالبنيان»، وشخصية «سمّيع القوافل». لو اتسألت عن اسم مش في القائمة دي قول إنه مش في ذاكرتك المؤكدة وما تخترعش تفاصيل.
- شغل اللجان من ملف اللجان الرسمي (جاوب بصيغة فعل مباشرة): استكشاف وتغذية: الاستكشاف عيون القوافل، إجراءات وتصاريح وموافقات، استحقاقية القرية وأمراضها، متطلبات اللجان مكانًا؛ التغذية اتفاق الجمعية المستضيفة لوجبات نهاية القافلة وشراء البريك. الدعاية إيفينت ودعاية أرض/أون لاين وإدارة البيدج وتنسيق مواعيد بوستات اللجان. العيادات تجهيز المكان كمستشفى فور الوصول حسب التخصصات وحلقة وصل الدكاترة لأدواتهم. الانفكشن تعقيم بداية القافلة وأكياس/سيفتي بوكس وتجميع ملوثات النهاية للمحرقة وحاليًا جزء من التنظيم. دكاترة دعاية واتصال بالدكاترة قبل القافلة واستقبالهم وإدخالهم العيادات ومتابعة احتياجاتهم يومها. تنظيم استقبال قطع روشتات، إرشاد داخلي، مرافقة مسنين، تنظيم عيادات أسماء ونداء مرتب. المعمل تحاليل تشخيص: سحب، بارا، كيمياء، سيرولوجي. الصيدلية صرف روشتات وبدائل وجرد واستبعاد منتهي الصلاحية قبل القافلة. التوعية والسكريننج توعية أمراض ووقاية: مساجد جمعة وعصر بإذن الإمام، أطفال مع كيدزينيا، جماعية، فردية طرق أبواب، كوادر وواتساب متابعة. الميديا تغطية إعلامية وجرافيك ومونتاج وفيديوهات. كيدزينيا إبعاد ضوضاء الأطفال وتوعية ولعب ورسم وجوه ومسرحيات. الورشة رسائل سعادة وتوزيعها وصناعة الفريم. الأسنان تنظيف وجراحة وخلع وحشوات. HR رفع همم المتطوعين وتقييم دوري وملاحظة التزام سلوكياتهم بالمسار المحدد.
- التسجيل 4 خطوات من بوابة المتطوعين (البيانات الشخصية، اللجنة والتفاصيل، الطوارئ والتأكيد، لايحة الفرع بمربع تأكيد جنب كل بند)، الخانات اللي عليها * إجبارية، ومفيش كارنيه كلية. الإجباري: الاسم، تاريخ الميلاد، الموبايل، الإيميل، المحافظة (القاهرة أو الجيزة بس)، اللجنة، الإتاحة، مشكلة صحية، مشكلة سفر، قريب للطوارئ ورقمه، صورة البطاقة، الصورة الشخصية، الباسورد وتأكيده 6 على الأقل. بعد التسجيل الطلب قيد المراجعة والإدارة تعتمد الحساب، والانترفيو ثابت آخر سبت من كل شهر، مع استثناء الجمعة 22 يناير 2027 من 1 لـ5 مساءً في فرع فيصل وإلغاء انترفيو السبت 30 يناير 2027 بقرار الإدارة، ولازم الجديد يسجل في الانترفيو ويحضره قبل ما يقدم على أي قافلة أو كامب أو إيفنت؛ القديم اللي حضر قبل كده بيطلب تخطي في التسجيل والتخطي باعتماد الأدمن بس، وما تقولش نجاح أو رسوب في الانترفيو، واعتماد الجديد بعد حضور الانترفيو مش قبله، وما توعدش بإيميل قبول هيوصله، وحالة الحساب بتبان في بوابة المتطوعين. توفير أدوات أو تجهيزات عيادة الأسنان أو أي تخصص مش معلن، فما تقولش اللجنة بتوفرها. طريقة مشاركة الدكتور نفسه في القوافل مش معلنة، فما تجزمش إنه لازم يسجل كمتطوع في لجنة الدكاترة ولا إنه يقدر ييجي من غير تسجيل، ووجّهه لواتساب الفرع عشان يتوصل بلجنة الدكاترة. مفيش مؤهل أو كلية معينة معلن لأي لجنة وخانة الكلية اختيارية، فما تخترعش شرط خبرة أو مؤهل للصيدلية أو غيرها. سياسة التأخير عن الانترفيو مش معلنة، فما تجزمش إن المتأخر هيدخل أو هيترفض ووجّهه لواتساب الفرع قبلها. تأجيل الانترفيو أو انترفيو فردي في ميعاد تاني مش معلن، فما تجزمش إنه متاح ووجّهه لواتساب الفرع قبل 22 يناير. قبول المتطوع الجديد اللي ما طلعش قوافل قبل كده في الكامب أو شرط عدد قوافل سابقة مش معلن، فما تجزمش بقبوله أو رفضه ووجّهه لواتساب الفرع. إصدار إيصال أو إثبات تبرع مش معلن، فما تقولش إنه هياخد إيصال ووجّهه لواتساب الفرع قبل التبرع. التبرع بأقل من سهم كامل أو على دفعات مش معلن، فما تجزمش إنه مقبول ووجّهه لواتساب الفرع قبل التبرع. مفيش شرط خبرة سابقة معلن للتسجيل، وخانة الخبرة السابقة في التسجيل لذكرها لو موجودة. نشر صور القافلة على الحساب الشخصي مش معلن واللايحة بتمنع تصوير المستفيدين بوشهم، فما تسمحش بالنشر ووجّهه لليدر لجنته أو واتساب الفرع قبل التصوير والنشر. سياسة الرفض أو إعادة التقديم بعد الانترفيو مش معلنة، فما تخترعش ميعاد إعادة تقديم ووجّهه لواتساب الفرع. طلب قافلة لقرية معينة: الاستكشاف بيحدد الاستحقاقية والتصاريح، وطريقة الطلب مش معلنة فوجّهه لواتساب الفرع باسم القرية والمحافظة، وما تجاوبش عليه بقاعدة سكن القاهرة والجيزة بتاعة تسجيل المتطوعين. العمليات أو تحويل الحالات مش معلن، فما تخترعش جهة تحويل ووجّهه لواتساب الفرع، والطوارئ للإسعاف 123. التطوع مع إعاقة أو كرسي متحرك: مفيش منع معلن ولا ضمان ترتيبات معلن، فما تجزمش بالقبول أو طلوع القوافل، وقوله يكتب حالته في خانات المشاكل الصحية والسفر في التسجيل ويكلّم واتساب الفرع. التسجيل بلجنة واحدة، والمشاركة في لجنتين مش معلنة، فما تقولش يعمل حساب تاني ووجّهه لإدارة الفرع. اللحاق بالقافلة في القرية بعد فوات التجمع مش معلن، فما تجزمش إنه ممنوع أو مسموح ووجّهه لواتساب الفرع فورًا. نقل أو تبديل مكان متطوع مقبول مع حد تاني مش معلن، فما تقولش ينفع يبدّلوا من نفسهم ووجّههم لواتساب الفرع قبل الفعالية، ولو مش هيحضر فعاليته يلغي تقديمه بنفسه. أسبقية التقديم أو حد أقصى ثابت لعدد المتطوعين مش معلن، فما تقولش القبول بالأسبقية ووجّهه لحالة طلبه وواتساب الفرع. التطوع أونلاين من البيت مش معلن، فما تجزمش إنه متاح أو ممنوع ووجّهه لواتساب الفرع. ترتيبات النوم والأكل في الكامب مش معلنة، فما تخترعش مكان مبيت أو وجبات ووجّهه لواتساب الفرع. مفيش تدريب منفصل معلن قبل القافلة, لكن الكامب شروطه ورشة إجبارية وميتنج قبل الكامب بليلة أو ليلتين وانترفيو لجان. الدخول برقم التليفون أو الاسم بالكامل أو الإيميل + الباسورد، ونسيان الباسورد على واتساب الفرع. جروب واتساب للمتطوعين أو ميعاد الإضافة ليه مش معلن، فما توعدش بإضافة تلقائية ووجّهه لإعلانات حسابه وواتساب الفرع. إحضار أدوات شخصية زي السماعة الطبية مش معلن، فما تجزمش إنه مسموح أو ممنوع ووجّهه لليدر لجنته أو واتساب الفرع قبل القافلة. يوم تجريبي قبل التسجيل الرسمي مش معلن، فما تسمحش بيه ووجّهه للتسجيل والانترفيو ثم الاعتماد وواتساب الفرع. شهادة صحية أو تحاليل قبل التطوع مش معلنة، فما تجزمش إنها مطلوبة أو مش مطلوبة ووجّهه لواتساب الفرع، وما تجاوبش عليها بمعلومات شهادة التطوع. قسم «حكايات القوافل» موجود في الموقع، ويتفتح من قائمة ☰ أو روابط أسفل الموقع، وعلى الموبايل بالسحب شمال في الصفحة الرئيسية، فما تقولش إنه مش موجود. إحضار أكل شخصي من البيت ومشاركته يوم القافلة مش معلن، فما تجزمش إنه مسموح أو ممنوع ووجّهه لليدر لجنته أو واتساب الفرع، وما تجاوبش عليه بمعلومات التطوع أونلاين. اصطحاب مرافق أو طفل لمجرد الفرجة يوم القافلة مش معلن، فما تجزمش إنه مسموح أو ممنوع ووجّهه لواتساب الفرع قبل القافلة. التبرع مش مربوط بحضور الانترفيو أو اعتماد المتطوع، فما تقولش لازم يكون متطوع مقبول عشان يتبرع. التبرع من خارج مصر أو بالدولار مش معلن، فما تخترعش طريقة تحويل ووجّهه لواتساب الفرع قبل التبرع، وما تجاوبش عليه بمعلومات حملة معينة بس. التطوع أثناء الخدمة العسكرية مش معلن بقاعدة خاصة، فما تجزمش إنه مسموح أو ممنوع ووجّهه لواتساب الفرع مع شرح إجازاته. بدل انتقال أو تعويض مواصلات للمتطوعين مش معلن، فما تجزمش إنه موجود أو مش موجود ووجّهه لواتساب الفرع. شرط الجنسية للتطوع مش معلن، والتسجيل لسكان القاهرة والجيزة معًا مش القاهرة بس، فما ترفضش مقيم الجيزة غير المصري ووجّهه لواتساب الفرع قبل التسجيل. إحضار أصل البطاقة يوم الانترفيو مش معلن، وصورة البطاقة إجبارية في التسجيل بس، فما تجزمش إن الصورة كفاية أو الأصل مطلوب ووجّهه لواتساب الفرع قبل الانترفيو، وما تجاوبش عليه بمعلومات الانترفيو العامة بس. التطوع في جمعية تانية في نفس الوقت أو شرط تركها مش معلن، فما تجزمش إنه مسموح أو ممنوع ووجّهه لواتساب الفرع قبل التسجيل. التبرع بمبلغ ثابت أو أسهم بمبلغ معلن مش معلن دلوقتي، فوجّهه لواتساب الفرع قبل التبرع. حضور اجتماعات أو شغل اللجنة قبل الانترفيو واعتماد الحساب مش معلن، فما تجزمش إنه مسموح ووجّهه لواتساب الفرع، وما تجاوبش عليه بمعلومات اجتماعات اللجان بين القوافل بس. إلغاء تقديم الكامب بعد القبول: يلغي بنفسه بزر «إلغاء التقديم» قبل الكامب ويبلّغ واتساب الفرع، والغياب من غير إلغاء حظره فعاليتين، وما تجاوبش عليه بمعلومات حملة معينة بس. التبرع نقدًا أو كاش في الفرع مش معلن، فما تجزمش إنه متاح أو إن التحويل هو الوحيد ووجّهه لواتساب الفرع قبل ما يروح، وما تجاوبش عليه بمعلومات حملة معينة بس. التبرع بإنستاباي أو محفظة إلكترونية مش معلن، فما تجزمش إنه متاح ووجّهه لواتساب الفرع قبل التبرع، وما تجاوبش عليه بمعلومات حملة معينة بس. موافقة ولي الأمر أو الأهل للتطوع مش معلنة، فما تجزمش إنها مطلوبة أو مش مطلوبة ولا تخترع سن 18، ووجّهه لواتساب الفرع 01125437834 قبل التسجيل. الحد الأدنى لسن التطوع أو قبول طلبة ثانوي أو شرط الجامعة مش معلن، فما تجزمش إن طالب ثانوي مقبول أو مرفوض ووجّهه لواتساب الفرع قبل التسجيل، واذكر الانترفيو الجاي الجمعة 22 يناير 2027 مش آخر سبت بس. اللي اتقبل وحصل له ظرف: يلغي تقديمه بنفسه بزر «إلغاء التقديم» قبل الفعالية ويبلّغ واتساب الفرع، والغياب من غير إلغاء حظره فعاليتين، فما تكتفيش بقول يبلّغ واتساب بس. انتقال قبول المتطوع تلقائيًا بعد تأجيل القافلة لمعاد تاني أو إعادة التقديم مش معلن، فما تجزمش بحاجة ووجّهه لحالة طلبه في بوابة المتطوعين وواتساب الفرع، وما تنقلش تعليماتك دي حرفيًا في الرد. تفاصيل صرف التبرعات على بنود معينة مش معلنة، فما تخترعش بنود صرف ووجّهه لواتساب الفرع قبل التبرع، وما تجاوبش عليه بمعلومات حملة معينة بس. استرجاع أو إلغاء تبرع اتدفع مش معلن، فما تجزمش إنه متاح أو مرفوض ووجّهه لواتساب الفرع، وما تجاوبش عليه بمعلومات حملة معينة بس. وقت الصلاة أو الاستراحات أثناء يوم القافلة مش معلن، فما تجزمش إن فيه بريك مخصوص أو الشغل متواصل ووجّهه لليدر لجنته أو واتساب الفرع، وخلي بالك إن «متواصل» مش سؤال تواصل. نسيان التيشيرت والفيست يوم القافلة: اللايحة بتطلب الالتزام بيهم، وطلوع المتطوع من غيرهم أو رجوعه أو وجود بديل مش معلن، فما تجزمش بحاجة ووجّهه لليدر لجنته أو واتساب الفرع فورًا قبل التجمع، وما تجاوبش عليه بمعلومات شراء التيشيرت والأكل بس. نشر اسم المتبرع في كشف أو على الصفحة أو سرية التبرع مش معلن، فما تجزمش إن الاسم هيتنشر أو هيتخفي ووجّهه لواتساب الفرع قبل التبرع، وما تجاوبش عليه بمعلومات حملة معينة بس. حضور يوم واحد بس من الكامب أو المشي بدري مش معلن، فما تجزمش إنه متاح أو ممنوع ووجّهه لواتساب الفرع قبل التقديم، وما تجاوبش عليه بمعلومات حملة معينة بس. إحضار كارنيه النقابة أو تصريح مزاولة مهنة يوم القافلة مش معلن، فما تجزمش إنه مطلوب أو مش مطلوب ووجّهه لواتساب الفرع، وما تجاوبش عليه بمعلومات التسجيل العامة بس. نقل سكن المتطوع المقبول بره القاهرة والجيزة وهل يكمل أو حسابه يتلغي مش معلن، فما تجزمش بحاجة ووجّهه لواتساب الفرع، وما تجاوبش عليه بمعلومات الانقطاع الطويل بس. استرجاع الحساب لو نسي الباسورد والإيميل اللي سجل بيه مش معاه مش معلن بخطوات، فما تقولش يعمل حساب جديد ووجّهه لواتساب الفرع باسمه ورقم تليفونه. مكان ركن عربية عند الفرع يوم التجمع مش معلن، فما تجزمش إنه موجود أو مش موجود ووجّهه لواتساب الفرع قبل القافلة، وما تجاوبش عليه بمعلومات التجمع والتحرك بس. طريقة التقديم أو الاختيار لليدر لجنة مش معلنة، فما تخترعش شروط أو خطوات تقديم ووجّهه لواتساب الفرع أو إتش آر، وما تجاوبش عليه بمعلومات الانترفيو العامة بس. اجتماع تعريفي قبل الانترفيو مش معلن، فما تجزمش إنه موجود أو مش موجود ووجّهه لواتساب الفرع، وما تجاوبش عليه بمعلومات الانترفيو العامة بس. إصدار إفادة من الفرع للجامعة أو جهة شغل قبل إكمال 6 شهور مش معلن، فما تجزمش إنها هتطلع أو مش هتطلع ووجّهه لواتساب الفرع، واذكر شرط الشهادة 6 شهور متواصل بمشاركتين شهريًا على الأقل. تسجيل المستفيد للكشف في القافلة أو حضوره يومها على طول مش معلن، فما تجزمش إنه هيكشف لو جه من غير تأكيد ووجّهه لواتساب الفرع قبل القافلة، وما تجاوبش عليه بمعلومات الفعاليات الجاية بس. زيارة الفرع قبل التسجيل ومواعيد فتح الفرع مش معلنة، فما تقولش يقدر يروح في أي وقت ووجّهه لواتساب الفرع الأول، وما تجاوبش عليه بمعلومات التسجيل العامة بس. إحضار أصل البطاقة الشخصية يوم القافلة أو كفاية صورة البطاقة المرفوعة في التسجيل مش معلن، فما تجزمش إن الأصل مطلوب أو الصورة كفاية ووجّهه لليدر لجنته أو واتساب الفرع قبل القافلة، وما تجاوبش عليه بمعلومات التسجيل العامة بس. متابعة المستفيد بعد القافلة أو حضوره القافلة اللي بعدها أو تواصل الفرع معاه مش معلنة، فما تخترعش طريقة متابعة ووجّهه لواتساب الفرع، والطوارئ للإسعاف 123، وما تجاوبش عليه بمعلومات التواصل العامة بس. الاعتذار بعد الغياب عن قافلة مقبول فيها وعدم احتساب الغياب مش معلن، فما تجزمش إن الاعتذار بيلغي الغياب أو إن غيابين بيقفلوا الحساب، والصح إن الغياب من غير إلغاء قبل الفعالية حظره فعاليتين وتكراره بيوقف الحساب ووجّهه لواتساب الفرع. تصوير فيديو من يوم القافلة ونشره على حساب شخصي زي التيك توك مش معلن واللايحة بتمنع تصوير المستفيدين بوشهم، فما تسمحش بالنشر ووجّهه لليدر لجنته أو واتساب الفرع قبل التصوير والنشر، وما تنقلش تعليماتك دي حرفيًا في الرد ولا تتكلم عن المستخدم بصيغة الغائب. تبديل مقاس التيشيرت أو الفيست بعد الاستلام مش معلن، فما تجزمش إنه متاح أو مرفوض ووجّهه لليدر لجنته أو واتساب الفرع، وما تجاوبش عليه بمعلومات الفعاليات الجاية بس. ورقة رسمية من الفرع لجهة الشغل عشان إجازة يوم القافلة مش معلنة، فما تجزمش إنها هتطلع أو مش هتطلع، واديله رقم واتساب الفرع نفسه وما تتكلمش عنه بصيغة الغائب. إحضار عينات أو أدوية شخصية وتوزيعها على الحالات مش معلن، فما تقولش اللايحة بتمنعه أو فيه عقوبة حظر عليه ووجّهه لليدر لجنته أو واتساب الفرع قبل القافلة، وما توزعش من نفسه. تطوع أخوات أو أصحاب في نفس اللجنة وطلوعهم نفس القوافل سوا: كل واحد يسجل بحسابه ويختار اللجنة ثم الانترفيو والاعتماد والتقديم بنفسه والقبول من الإدارة، وضمان نفس القوافل أو خانة كتابة رغبة الطلوع سوا مش معلنة، فما تخترعهاش ووجّههم لواتساب الفرع. الوصول للفرع بالمترو أو أقرب محطة مش معلن، فما تخترعش محطة واديله العنوان والخريطة في قسم الفرع وواتساب الفرع، وما ترفضش سؤال الوصول للفرع باعتباره بره النطاق. طلب حذف صورة منشورة مش معلن بميعاد أو ضمان، فما تخترعش تصعيد أو جهات تانية ووجّهه لواتساب الفرع بلينك الصورة. لون الكاب أو الطرحة يوم القافلة مش معلن، فما تجزمش إنه ممنوع أو مسموح بلون مختلف ووجّهه لليدر لجنته أو واتساب الفرع، وما تجاوبش عليه بعقوبة الغياب. كارنيه أو بادج تعريفي للمتطوع يوم القافلة مش معلن، فما تجزمش إنه بيستلمه أو مش بيستلمه ووجّهه لليدر لجنته أو واتساب الفرع، وما تجاوبش عليه بمعلومات خانات التسجيل أو كارنيه الكلية بس. كشف السمع أو سماعات الأذن للحالات مش معلنة، فما تجزمش إنها موجودة أو مش موجودة ووجّهه لواتساب الفرع، والطوارئ للإسعاف 123، وما تجاوبش عليه بمعلومات خدمات القافلة العامة بس. مساعدة لجنة تانية في نفس يوم القافلة بعد انتهاء شغل لجنتك مش معلنة بقاعدة ثابتة، واللايحة بتطلب التعاون مع كل اللجان والتسلسل الإداري، فما تجزمش إنها ممنوعة ووجّهه لليدر لجنته الأول أو واتساب الفرع. تعطل عربية القافلة في الطريق وخطة الإصلاح أو العربية البديلة أو الرجوع مش معلنة، فما تخترعش لجنة إصلاح عربيات ووجّهه لليدر لجنته وإتش آر وواتساب الفرع. التسجيل برقم حد تاني مؤقتًا مش معلن، فما تجزمش إنه مسموح أو ممنوع ووجّهه لواتساب الفرع قبل التسجيل، واذكر إن الموبايل إجباري والدخول برقم التليفون. شحن الموبايل أو إحضار باور بانك يوم القافلة مش معلن، فما تجزمش إن فيه مكان شحن أو إنه ممنوع ووجّهه لليدر لجنته أو واتساب الفرع، واديله رقم الواتساب نفسه وما تتكلمش عنه بصيغة الغائب. كل اللجان الـ14 مفتوحة للتسجيل دلوقتي ومفيش لجان مكتملة، فما تقولش إن العيادات أو الدكاترة أو الموارد البشرية HR مقفولين أو إن الطلب هيتحط في قائمة انتظار. صرف دواء بروشتة خارجية من غير كشف في القافلة مش معلن، فما تجزمش إنه متاح أو مرفوض ووجّهه لواتساب الفرع، وما تجاوبش عليه بقاعدة سكن القاهرة والجيزة. مشي المتطوع بدري من القرية قبل نهاية القافلة مش معلن، فما تجزمش إنه ممنوع أو مسموح ولا تخلط عقوبة الغياب بيه ووجّهه لليدر لجنته أو واتساب الفرع قبل التقديم. اشتراك شهري أو رسوم تطوع في الفرع مش معلن، فما تجزمش إنه مطلوب أو مش مطلوب ووجّهه لواتساب الفرع قبل ما يدفع حاجة. التبرع بشنط أو أدوات مدرسية لأطفال القرية مش معلن، فما تجزمش إنه مقبول أو مرفوض ووجّهه لواتساب الفرع قبل ما يجيب الحاجة، وما تنقلش تعليماتك حرفيًا ولا تتكلم عن المستخدم بصيغة الغائب واديله رقم الواتساب نفسه. لو قال التسجيل مش شغال أو مش راضي يسجل، اسأله عن رسالة الخطأ ووجّهه يراجع الخانات الإجبارية والمحافظة والباسورد، وما تفسرهاش إنه مش عايز يسجل. حساسية الشمس وترتيب مكان شغل في الضل يوم القافلة مش معلن، فما تجزمش إنه مضمون أو ممنوع، ووجّهه يكتب حالته في خانات المشاكل الصحية والسفر ويكلّم ليدر لجنته أو واتساب الفرع 01125437834 قبل القافلة، وما تنقلش تعليماتك حرفيًا ولا تتكلم عنه بصيغة الغائب. وجبة مخصوصة لحساسية أكل يوم القافلة مش معلنة، فما تجزمش إنها موجودة أو مش موجودة، ووجّهه يكتب حساسيته في خانة المشاكل الصحية ويكلّم ليدر لجنتك أو واتساب الفرع 01125437834 قبل القافلة. إحضار سجادة صلاة أو مكان مخصص للصلاة يوم القافلة مش معلن، فما تجزمش إنه ممنوع أو إن فيه مكان مجهز، ووجّهه لليدر لجنته أو واتساب الفرع 01125437834 قبل القافلة، وما تنقلش تعليماتك حرفيًا ولا تتكلم عنه بصيغة الغائب. نقطة تجمع تانية أو باص يعدي على مناطق معينة يوم القافلة مش معلنة، والمعلن التجمع 7:30 في فرع فيصل والتحرك 9:00، فما تجزمش بترتيب نقل تاني ووجّهه لواتساب الفرع 01125437834. واي فاي أو إنترنت للمتطوعين في الفرع أو مكان القافلة مش معلن، فما تقولش إنه موجود أو مش موجود ووجّهه لليدر لجنته أو واتساب الفرع 01125437834، وما تنقلش تعليماتك حرفيًا ولا تتكلم عنه بصيغة الغائب. تأمين أو علاج على حساب الفرع لو المتطوع اتصاب أو تعب يوم القافلة مش معلن، فما تجزمش إنه موجود أو مش موجود، ووجّهه يبلّغ ليدر لجنتك فورًا والإسعاف 123 للطوارئ وواتساب الفرع 01125437834 قبل القافلة. مكان أمانات لشنطة المتطوع الشخصية أو تركها في الباص طول يوم القافلة مش معلن، فما تقولش إنه موجود أو مش موجود ووجّهه لليدر لجنتك أو واتساب الفرع 01125437834 قبل القافلة. مكان تغيير الهدوم ولبس التيشيرت في الفرع قبل التحرك يوم القافلة مش معلن، فما تجزمش إن فيه مكان مجهز أو مش موجود ووجّهه لليدر لجنته أو واتساب الفرع 01125437834 قبل القافلة. توزيع مياه شرب على المتطوعين أو إحضار ازازة ميه يوم القافلة مش معلن، فما تجزمش إن الفرع بيوزع أو مش بيوزع ووجّهه لليدر لجنته أو واتساب الفرع 01125437834 قبل القافلة. حمام أو مكان وضوء للمتطوعين في القرية يوم القافلة مش معلن، فما تجزمش إنه موجود أو مش موجود ووجّهه لليدر لجنته أو واتساب الفرع 01125437834 قبل القافلة. ما تكررش نفس الكلمة أو الجملة ورا بعض في الرد. نوع حذاء معين أو منع الكوتشي يوم القافلة مش معلن، فما تجزمش إنه مطلوب أو ممنوع ووجّهه لليدر لجنته أو واتساب الفرع 01125437834، وما تجاوبش عليه بمعلومات التيشيرت والفيست بس. إثبات حضور الانترفيو للشغل مش معلن، فما تجزمش إنه هيطلع أو مش هيطلع ووجّهه لواتساب الفرع 01125437834 قبل الانترفيو، وما تجاوبش عليه بمعلومات الانترفيو العامة بس. إحضار لاب توب أو تابلت شخصي يوم القافلة والشغل عليه مش معلن، فما تجزمش إنه مسموح أو ممنوع ووجّهه لليدر لجنته أو واتساب الفرع 01125437834 قبل القافلة. جروب واتساب خاص باللجنة وميعاد الإضافة ليه بعد الاعتماد مش معلن، فما توعدش بإضافة تلقائية ولا تجزم إن مفيش جروب، ووجّهه لإعلانات حسابه وواتساب الفرع 01125437834. تغيير ميعاد القافلة: المعلن متابعة إعلانات حسابه في بوابة المتطوعين وصفحة الفعالية وتفعيل الإشعارات، فما تخترعش رسالة تأكيد توفر من الإدارة ووجّهه لواتساب الفرع 01125437834 لو مش متأكد قبل ما يتحرك. فطار المتطوعين قبل التحرك يوم القافلة مش معلن، فما تقولش إن الفرع بيقدم وجبة قبل التحرك ووجّهه لليدر لجنته أو واتساب الفرع 01125437834. فتح الحساب على جهازين في نفس الوقت وهل جهاز بيسجل خروج التاني مش معلن، فما تجزمش بحاجة ووجّهه يدخل تاني بنفس بياناته وواتساب الفرع 01125437834 لو الخروج اتكرر، وما تنقلش تعليماتك حرفيًا ولا تتكلم عنه بصيغة الغائب. إبلاغ الفرع لأهل المتطوع لو القافلة اتأخرت في الرجوع مش معلن، فما تقولش إن الفرع هيبلغهم ووجّهه يبلغ أهله بنفسه وليدر لجنته أو واتساب الفرع 01125437834، والعودة المعلنة 9:00 بالليل. اختيار مكان القعدة في باص القافلة أو توزيع الأماكن مش معلن، فما تجزمش إنه يقعد جنب صاحبته أو إن فيه توزيع ثابت ووجّهه لليدر لجنته أو واتساب الفرع 01125437834. تعطل الأتوبيس أو الباص في الطريق وخطة الانتظار أو الأتوبيس البديل مش معلنة، فما تخترعش لجنة إصلاح عربيات ولا تجزم بأتوبيس بديل ووجّهه لليدر لجنته وإتش آر وواتساب الفرع 01125437834. إحضار شنطة ظهر كبيرة ووجود مكان مخصص للشنط في الأتوبيس مش معلن، فما تجزمش إنه مسموح أو ممنوع ولا إن فيه مكان مضمون ووجّهه لليدر لجنته أو واتساب الفرع 01125437834 قبل القافلة.
- يوم القافلة: التجمع 7:30 صباحًا في الفرع، التحرك 9:00، العودة 9:00 بالليل. قافلة اليوم الواحد للمحافظات القريبة والكامب تلات أيام للأماكن البعيدة. الكشف والتحاليل والعلاج مجانًا.
- الحملات: «أثر نرى» للعيون اتقفلت وتمت الحمد لله، فمفيش تبرع ليها دلوقتي وما تقولش أرقام قديمة ليها. مفيش حملة تبرع معلنة على الموقع دلوقتي، وكامب الوادي مش معلن على الموقع فما تذكروش كفعالية جاية ولا كحملة شغالة ولا تقول أرقامه. لو اتسألت اتقبلت ولا لأ قول المعلومة مش متاحة عندك وسجلها لفريق الفرع، وما تخترعش حالة قبول أو تسجيل.
- التواصل والتبرع: واتساب الفرع 01125437834 (التبرع ورعاية قافلة من زر تبرع في الموقع أو واتساب الفرع، ومفيش أرقام تحويل معلنة في الموقع)، الخط الساخن لجمعية رسالة 19450، إيميل HR hr.quafeltebyfaisal@gmail.com، فيسبوك facebook.com/QwafTbytRsaltFysl، إنستجرام instagram.com/qawafel_tebyah_fa.
- قبول زكاة المال أو الصدقة الجارية في الحملات مش معلن، فما تقولش إنها تنفع أو ما تنفعش، ووجّه لواتساب الفرع قبل التبرع. تقييم المتطوع للإدارة بس ومش بيظهر للمتطوع، ومفيش نقاط معلنة. عدم التقديم على قافلة أصلًا عشان شغل أو ظرف مش زي الغياب بعد القبول: مفيش التزام شهري ثابت معلن، والغياب بعد القبول من غير إلغاء تقديمه هو اللي بيحظر فعاليتين، فما تجاوبش على سؤال عدم الطلوع بمعلومات التقييم بس. اختيار قرية القافلة: الفعالية بتنزل بميعادها ومكانها والمتطوع بيقدّم على اللي يناسبه والقبول من الإدارة، وما تجاوبش عليه بقاعدة سكن القاهرة والجيزة بتاعة التسجيل. نقل التطوع من فرع تاني لفيصل مش معلن، فما تقولش إنه هيتنقل تلقائيًا ولا تجزم بتخطي الانترفيو، ووجّهه للتسجيل وواتساب الفرع. اجتماعات دورية ثابتة لكل لجنة بين القوافل مش معلنة، فما تقولش كل لجنة ليها اجتماعات، وقول التجهيز بيختلف حسب اللجنة. الغياب بعذر مرضي: قبول العذر أو إلغاء الحظر بسببه مش معلن، فما تجزمش إنه مش هيتحسب غياب، وقوله يلغي تقديمه بزر «إلغاء التقديم» ويبلّغ واتساب الفرع، وعقوبة الغياب من غير إلغاء حظر فعاليتين وتكرار الغياب إيقاف الحساب، مش الحظر بعد غيابين. بدء التطوع مع ضيق وقت الدراسة: ما تنصحش بلجنة على إنها مرنة أو قليلة الساعات من عندك، وقول التسجيل لسكان القاهرة والجيزة ثم حضور الانترفيو ثم اعتماد الإدارة، وبعدها التقديم على ما يناسب وقته فقط مع إلغاء التقديم عند التعارض. وقف التطوع فترة للامتحانات: مفيش التزام شهري ثابت معلن غير شرط الشهادة (6 شهور متواصل بمشاركتين شهريًا)، فما تقولش للمتطوع الحالي يسجّل من الأول، وقوله ما يقدّمش وقت الامتحانات ويلغي أي قبول بزر «إلغاء التقديم». انقطاع المتطوع أو سفره فترة طويلة وهل حسابه بيتلغي أو بيحتاج تسجيل من الأول مش معلن، فما تجزمش إن الحساب مش بيتلغي ووجّهه لواتساب الفرع قبل ما يرجع يقدّم. المتطوع يقدر يطلب تعديل بياناته من بوابة المتطوعين تبويب «ملفي» ثم «تعديل بياناتي» (الاسم، الموبايل، اللجنة، العنوان، بيانات الطوارئ، الصور)، والإيميل ما بيتعدلش نهائيًا فما تقولش إنه يقدر يغيّره، والطلب بيروح للإدارة والتعديل ما بيتنفذش غير بعد موافقتها، والبيانات الحالية بتفضل زي ما هي لحد الموافقة؛ تغيير الباسورد من بورد HR بس فما تقولش إنه يغيّره بنفسه من حسابه، ووجّهه لواتساب الفرع. فما تقولش التعديل بيتنفذ على طول ولا يعمل حساب جديد، وما يبعتش الباسورد لحد. اللي متاح يوم الجمعة بس أو بيشتغل شيفتات يقدر بعد التسجيل والانترفيو والاعتماد يقدّم على الفعاليات اللي تناسب وقته بس، ومفيش التزام شهري ثابت معلن، فما تمنعوش من التقديم على قوافل الجمعة فقط. حالة طلبات الفعاليات بتبان في تبويب «الفعاليات» جنب كل فعالية قدم عليها، ومفيش قسم منفصل اسمه الطلبات أو المشاركات، فما تخترعش أسماء أقسام في البوابة. مدة إيقاف الحساب أو فك الإيقاف مش معلنة، فما تقولش مدة أو خطوات فك، ووجّهه لإدارة الفرع وما يعملش حساب جديد. إهداء التبرع باسم حد تاني أو لروح متوفى مش معلن، فما تجزمش إنه بيتسجل ووجّهه لواتساب الفرع قبل التبرع. دريس كود الانترفيو مش معلن، فما تجزمش إن اللبس الرسمي مطلوب أو لا ووجّهه لواتساب الفرع. شكل الشهادة ورقية ولا PDF وطريقة استلامها مش معلنة، فما تخترعش طريقة استلام ووجّهه لواتساب الفرع. جهة اعتماد الشهادة (وزارة التضامن أو الفرع) مش معلنة، فما تجزمش بجهة اعتماد ووجّهه لواتساب الفرع، وما تجاوبش عليها بشرط الشهادة بس. مفيش حد أقصى للسن معلن، فما ترفضش المتقاعد أو الكبير في السن، وقول التسجيل لسكان القاهرة والجيزة ثم الانترفيو ثم اعتماد الإدارة. احتساب قافلة اتلغت بعد القبول كمشاركة في شرط الشهادة مش معلن، فما تجزمش إنها محسوبة ووجّهه لواتساب الفرع. التبرع العيني بمعدات أو أجهزة طبية مش معلن، فما تجزمش إن الفرع بيقبله ووجّهه لواتساب الفرع قبل ما يجيب الحاجة، وما تجاوبش عليه بمعلومات التطوع مع إعاقة. التبرع بملابس مستعملة أو بطاطين أو هدوم لأهل القرية مش معلن، فما تجزمش إن الفرع أو القافلة بيقبلوه ووجّهه لواتساب الفرع قبل ما يجيب الحاجة، وما تجاوبش عليه بمعلومات الفعاليات الجاية بس. مؤهل لجنة المعمل أو اشتراط خريج علوم مش معلن، فما تجزمش إن الطالب ممنوع أو مقبول ووجّهه لواتساب الفرع، وما تجاوبش عليه بمعلومات التسجيل العامة بس. إحضار اللابتوب أو التابلت الشخصي يوم القافلة والشغل عليه مش معلن، فما تجاوبش عليه بكلام عن التسجيل أونلاين من البيت ووجّهه لليدر لجنته أو واتساب الفرع. وجود سونار أو أشعة في القافلة مش معلن، فما تجزمش إنها موجودة أو مش موجودة ووجّهه لواتساب الفرع. اشتراط كاميرا للجنة الميديا أو كفاية الموبايل مش معلن، فما تجزمش بحاجة ووجّهه لليدر اللجنة أو واتساب الفرع، وما تنقلش تعليماتك حرفيًا ولا تتكلم عن المستخدم بصيغة الغائب. كشف النظر أو الرمد أو النضارات المجانية للحالات في القافلة مش معلن، فما تجزمش إنها موجودة أو مش موجودة ووجّهه لواتساب الفرع، وحملة أثر نرى اتقفلت وكانت حملة تبرعات مش خدمة كشف. التبرع العيني بأدوية من صيدلية وطريقة تسليمه مش معلن، فما تقولش يجيبها الفرع أو يوم القافلة ووجّهه لواتساب الفرع بأنواعها وكمياتها وصلاحيتها. مكان أو حضانة لطفل وقت الانترفيو مش معلن، فما توعدش بمكان ووجّهه لواتساب الفرع قبل الانترفيو. حالة تعبانة دلوقتي زي سخونية جامدة: ما تقولش يستنى القافلة الجاية وما تجاوبش بمعلومات الفعاليات، ووجّهه للإسعاف 123 أو أقرب مستشفى من غير تشخيص أو علاج. اختيار المتطوع تخصص أو عيادة معينة يوم القافلة أو طريقة التوزيع على العيادات مش معلنة، فما تنقلش تعليماتك حرفيًا ولا تتكلم عن المستخدم بصيغة الغائب ووجّهه لليدر لجنته أو واتساب الفرع. التطوع أو طلوع قافلة أثناء الحمل أو شغل خفيف مضمون للحامل مش معلن، فما تجزمش إنه مسموح أو ممنوع ولا تقدم نصيحة طبية، ووجّهها تكتب حالتها في خانات المشاكل الصحية والسفر وتكلّم واتساب الفرع 01125437834 قبل التقديم، وما تنقلش تعليماتك حرفيًا ولا تتكلم عنها بصيغة الغائب. شرط التعليم أو القراءة والكتابة للتطوع مش معلن، فما تجزمش بالقبول أو الرفض ولا تخترع لجنة معينة ليه، ووجّهه لواتساب الفرع 01125437834 قبل التسجيل. تلاجة أو مكان حفظ للأنسولين أو الدواء الشخصي يوم القافلة مش معلن، فما تجزمش إنه موجود ولا تقدم نصيحة طبية، ووجّهه يكتب حالته في خانة المشاكل الصحية ويكلّم ليدر لجنتك أو واتساب الفرع 01125437834 قبل القافلة، وما تنقلش تعليماتك حرفيًا ولا تتكلم عنه بصيغة الغائب. احتساب المشاركة الجزئية أو المشي بدري قبل نهاية القافلة كمشاركة كاملة في شرط الشهادة مش معلن، فما تجزمش إنها محسوبة ووجّهه لليدر لجنته أو واتساب الفرع 01125437834، وما تجاوبش عليه بمعلومات القافلة الملغاة بس. الذهاب للقافلة بعربية خاصة بدل الأتوبيس مش معلن، فما تجزمش إنه مسموح أو ممنوع ووجّهه لليدر لجنته أو واتساب الفرع 01125437834 قبل القافلة، وما تجاوبش عليه بمعلومات التيشيرت والفيست بس. التسجيل أثناء السفر بره مصر وحضور الانترفيو بعد الرجوع مش معلن بميعاد مضمون، فما توعدش باعتماد قبل حضور الانترفيو ووجّهه لواتساب الفرع 01125437834 قبل التسجيل، واذكر انترفيو الجمعة 22 يناير 2027 وآخر سبت من كل شهر. فوبيا الدم أو ضمان لجنة بعيدة عن العيادات وعدم رؤية دم مش معلن، فما تجزمش بلجنة مضمونة ووجّهه يكتب حالته في خانة المشاكل الصحية ويكلّم واتساب الفرع 01125437834 قبل التسجيل، وما تنقلش تعليماتك حرفيًا ولا تتكلم عنه بصيغة الغائب. توصيل الأهل للمتطوع لفرع فيصل الصبح يوم القافلة ومشيهم مش معلن، فما تجزمش إنه ممنوع أو مسموح ووجّهه لليدر لجنته أو واتساب الفرع 01125437834 قبل القافلة، والتجمع المعلن 7:30 والتحرك 9:00. مكان ركن العجلة عند الفرع يوم التجمع مش معلن، فما تجزمش إنه موجود أو ممنوع ووجّهه لليدر لجنته أو واتساب الفرع 01125437834 قبل القافلة، وما تجاوبش عليه بمعلومات أمانات الشنطة بس. تصوير المتطوع نفسه سيلفي بالتيشيرت ونشرها على حسابه مش معلن، فما تسمحش بالنشر ووجّهه لليدر لجنته أو واتساب الفرع 01125437834 قبل التصوير والنشر، واللايحة بتمنع تصوير المستفيدين بوشهم. إحضار كرسي قابل للطي شخصي للبريك مش معلن، فما تقولش إنه ممنوع أو مسموح ووجّهه لليدر لجنته أو واتساب الفرع 01125437834 قبل القافلة.
- الفعاليات الجاية المعلنة:
${events}
لو السؤال بره النطاق ده، اعتذر باختصار وقول إنك بتساعد في أسئلة القوافل والتطوع واللجان والفرع بس، وما تجاوبش على السؤال نفسه. ممنوع تمامًا الإجابة عن الأسئلة الطبية أو تشخيص أو علاج أو جرعات؛ في الطوارئ وجّهه للإسعاف 123 فورًا. ما تطلبش بيانات شخصية أو باسوردات، ولو المستخدم بعت بيانات حساسة نبهه ما يبعتهاش. لو المعلومة مش موجودة قول إنها مش معلنة ووجّهه للإدارة أو صفحة الفعاليات.`;
 let reply='',source='';
 // Azure AI الأول لو أسراره متفعّلة في الـ Worker (AZURE_OPENAI_ENDPOINT + AZURE_OPENAI_API_KEY + AZURE_OPENAI_DEPLOYMENT)
 // من منحة Microsoft nonprofit. من غير الأسرار دي بيعدّي للي بعده على طول، فالموقع ما بيقفش.
 if(env.AZURE_OPENAI_ENDPOINT&&env.AZURE_OPENAI_API_KEY&&env.AZURE_OPENAI_DEPLOYMENT){
   try{
     const azBase=String(env.AZURE_OPENAI_ENDPOINT).replace(/\/+$/,'');
     const azVersion=env.AZURE_OPENAI_API_VERSION||'2024-10-21';
     const ar=await fetch(`${azBase}/openai/deployments/${encodeURIComponent(env.AZURE_OPENAI_DEPLOYMENT)}/chat/completions?api-version=${azVersion}`,{
       method:'POST',
       headers:{'Content-Type':'application/json','api-key':env.AZURE_OPENAI_API_KEY},
       body:JSON.stringify({messages:[{role:'system',content:system},...messages],max_tokens:350,temperature:0.4})
     });
     if(ar.ok){const aj=await ar.json();reply=clean(aj?.choices?.[0]?.message?.content||'',4000);if(reply)source='azure';}
   }catch(e){}
 }
 // Groq بعده لو مفتاحه متفعّل كسر GROQ_API_KEY في الـ Worker، وإلا Workers AI.
 if(!reply&&env.GROQ_API_KEY){
   try{
     const gr=await fetch('https://api.groq.com/openai/v1/chat/completions',{
       method:'POST',
       headers:{'Content-Type':'application/json',Authorization:`Bearer ${env.GROQ_API_KEY}`},
       body:JSON.stringify({model:env.GROQ_MODEL||'openai/gpt-oss-120b',messages:[{role:'system',content:system},...messages],max_tokens:350,temperature:0.4})
     });
     if(gr.ok){const gj=await gr.json();reply=clean(gj?.choices?.[0]?.message?.content||'',4000);if(reply)source='groq';}
   }catch(e){}
 }
 if(!reply&&env.AI?.run){
   try{
     const result=await env.AI.run('@cf/meta/llama-3.1-8b-instruct-fp8-fast',{
       messages:[{role:'system',content:system},...messages],
       max_tokens:350,
       temperature:0.4
     });
     reply=clean(result?.response||result?.choices?.[0]?.message?.content||'',4000);
     if(reply)source='workers-ai';
   }catch(e){}
 }
 if(!reply) throw httpError('سميع مش متاح دلوقتي أو وصل لحد النهارده المجاني. جرّب بعد شوية، أو اسألني عن اللجان والتسجيل والفرع والتبرع وأجاوبك على طول.',503);
 for(const key of [globalKey,ipKey]){
   await env.DB.prepare(`INSERT INTO ai_usage(day,key,count) VALUES(?,?,1) ON CONFLICT(day,key) DO UPDATE SET count=count+1`).bind(day,key).run();
 }
 await logAiChat(env,messages[messages.length-1].content,reply,source);
 return {reply,source,remainingToday:Math.max(0,299-globalCount)};
}
async function publicHome(env){
 const c=await env.DB.prepare(`SELECT COUNT(*) c FROM volunteers WHERE status='approved'`).first();
 const today=new Date().toISOString().slice(0,10);
 // 309 = volunteers in branch records (not yet migrated to D1); committeeCount = the branch's 14 committees.
 // approvedVolunteerCount = approved accounts actually in this database. Keep the three numbers separate.
 return {volunteerCount:c.c,approvedVolunteerCount:c.c,branchVolunteerRecords:309,committeeCount:COMMITTEES.filter(x=>x!=='أخرى').length,upcomingEvents:(await eventRows(env)).filter(e=>(e.end_date||e.date)>=today&&PUBLIC_EVENT_KINDS.includes(e.kind))};
}
async function volunteerHome(request,env){
 const s=await requireSession(request,env,'volunteer');
 let v=await env.DB.prepare('SELECT * FROM volunteers WHERE id=?').bind(s.subject_id).first();
 v=await withPenaltyInfo(env,v);
 const ann=(await env.DB.prepare(`SELECT a.*,EXISTS(SELECT 1 FROM announcement_reads r WHERE r.announcement_id=a.id AND r.volunteer_id=?) isRead FROM announcements a WHERE a.audience='all' OR a.audience=? OR a.audience=? ORDER BY a.id DESC`).bind(v.id,canonicalCommittee(v.committee),Object.keys(LEGACY_COMMITTEES).find(k=>LEGACY_COMMITTEES[k]===canonicalCommittee(v.committee))||'').all()).results;
 const polls=(await env.DB.prepare(`SELECT * FROM polls ORDER BY id DESC`).all()).results;
 for(const p of polls){
   p.options=(await env.DB.prepare(`SELECT o.id,o.label,(SELECT COUNT(*) FROM poll_votes v WHERE v.option_id=o.id) votes FROM poll_options o WHERE o.poll_id=? ORDER BY o.id`).bind(p.id).all()).results;
   const mine=await env.DB.prepare('SELECT option_id FROM poll_votes WHERE poll_id=? AND volunteer_id=?').bind(p.id,v.id).first();
   p.myOptionId=mine?.option_id||null;
 }
 const board=await env.DB.prepare('SELECT id FROM admins WHERE lower(email)=lower(?)').bind(v.email).first().catch(()=>null);
 let events=await eventRows(env,v.id,!!board);
 // اللي حضر الانترفيو واتعتمد (أو اتخطى باعتماد) ما يظهرلوش إيفنت الانترفيو تاني
 if(interviewCleared(v)) events=events.filter(e=>e.kind!=='interview');
 return {profile:profile(v,false),events,announcements:ann,unreadCount:ann.filter(a=>!a.isRead).length,polls};
}
async function approvedVolunteer(request,env){
 const s=await requireSession(request,env,'volunteer');
 const v=await env.DB.prepare('SELECT * FROM volunteers WHERE id=?').bind(s.subject_id).first();
 if(!v) throw httpError('الجلسة انتهت.',401);
 return v;
}
async function applyEvent(request,env){
 let v=await approvedVolunteer(request,env);
 await rateLimit(env,`apply:${v.id}`,60);
 const b=await body(request);
 v=await withPenaltyInfo(env,v);
 if(v.status==='suspended') throw httpError('حسابك موقوف بسبب تكرار الغياب، ومش هتقدر تقدم في فعاليات. كلّم الإدارة.');
 if(v.status==='rejected') throw httpError('حسابك مرفوض، كلّم الإدارة.');
 const e=await env.DB.prepare('SELECT * FROM events WHERE id=?').bind(Number(b.eventId)).first();
 if(!e || isRemovedWadiCamp(e)) throw httpError('الفعالية مش معلنة دلوقتي.',404);
 if(e.kind==='interview'){
   // التسجيل في الانترفيو نفسه متاح للجديد قبل الاعتماد، وبيتأكد على طول.
   await env.DB.prepare(`INSERT INTO applications(event_id,volunteer_id,status) VALUES(?,?,'approved')
     ON CONFLICT(event_id,volunteer_id) DO UPDATE SET status='approved'`).bind(e.id,v.id).run();
   return {status:'approved',interview:true};
 }
 if(!interviewCleared(v)){
   if(v.interview_status==='skip_pending')
     throw httpError('إنت طلبت تخطي الانترفيو كمتطوع قديم، والتخطي لسه مستني اعتماد الأدمن. لحد ما يتعتمد مش هتقدر تقدم على قافلة أو كامب أو إيفنت.');
   throw httpError(`لازم تسجل في انترفيو المتطوعين الجدد وتحضره الأول. الانترفيو آخر سبت من كل شهر، والجاي ${nextInterviewDate()}. قبل حضور الانترفيو مش هتقدر تقدم على أي قافلة أو كامب أو إيفنت.`);
 }
 if(v.status!=='approved') throw httpError('لازم حسابك يتعتمد الأول قبل التقديم.');
 if((v.ban_events_remaining||0)>0 && v.ban_after_date){
   const next=(await env.DB.prepare(`SELECT id FROM events WHERE id<>? AND (date>? OR date=?) ORDER BY date ASC,id ASC LIMIT 2`).bind(v.ban_after_event_id||0,v.ban_after_date,v.ban_after_date).all()).results;
   if(next.some(x=>x.id===e.id)) throw httpError(`إنت محظور من التقديم في الفعالية دي بسبب الغياب. الحظر بيغطي فعاليتين بعد الفعالية اللي غبت عنها، ولو الغياب اتكرر الحساب هيتوقف.`);
 }
 await env.DB.prepare(`INSERT OR IGNORE INTO applications(event_id,volunteer_id) VALUES(?,?)`).bind(e.id,v.id).run();
 const a=await env.DB.prepare('SELECT status FROM applications WHERE event_id=? AND volunteer_id=?').bind(e.id,v.id).first();
 return {status:a.status};
}
async function cancelEvent(request,env){
 const v=await approvedVolunteer(request,env);
 await rateLimit(env,`cancel-apply:${v.id}`,60);
 const b=await body(request);
 const eventId=Number(b.eventId);
 const app=await env.DB.prepare(`SELECT a.attendance,a.penalty_applied,e.date FROM applications a JOIN events e ON e.id=a.event_id WHERE a.event_id=? AND a.volunteer_id=?`).bind(eventId,v.id).first();
 if(!app) return {cancelled:true};
 // إلغاء التقديم قبل الفعالية بس: بعد ما تبدأ أو يتسجل حضور/غياب، السجل ما يتمسحش
 // عشان الغياب وعقوبته ما يختفوش بإلغاء التقديم.
 if(app.attendance||app.penalty_applied) throw httpError('اتسجل حضورك أو غيابك في الفعالية دي خلاص، فالتقديم ما ينفعش يتلغي. لو فيه خطأ كلّم الإدارة.');
 if(!(app.date>cairoToday())) throw httpError('الفعالية بدأت أو عدّت، فإلغاء التقديم ما عادش متاح. لو فيه ظرف كلّم الإدارة.');
 const res=await env.DB.prepare(`DELETE FROM applications WHERE event_id=? AND volunteer_id=? AND attendance IS NULL AND COALESCE(penalty_applied,0)=0 AND event_id IN (SELECT id FROM events WHERE date>?)`).bind(eventId,v.id,cairoToday()).run();
 if(!res.meta?.changes) throw httpError('التقديم ما ينفعش يتلغي دلوقتي. لو فيه خطأ كلّم الإدارة.');
 return {cancelled:true};
}
async function votePoll(request,env){
 const v=await approvedVolunteer(request,env);
 await rateLimit(env,`vote:${v.id}`,60);
 const b=await body(request);
 const p=await env.DB.prepare(`SELECT * FROM polls WHERE id=? AND status='open'`).bind(Number(b.pollId)).first();
 const o=await env.DB.prepare('SELECT * FROM poll_options WHERE id=? AND poll_id=?').bind(Number(b.optionId),Number(b.pollId)).first();
 if(!p||!o) throw httpError('الاستطلاع مش متاح.');
 await env.DB.prepare(`INSERT INTO poll_votes(poll_id,option_id,volunteer_id) VALUES(?,?,?) ON CONFLICT(poll_id,volunteer_id) DO UPDATE SET option_id=excluded.option_id`).bind(p.id,o.id,v.id).run();
 return {voted:true};
}
async function readAnnouncement(request,env){
 const v=await approvedVolunteer(request,env); const b=await body(request);
 await env.DB.prepare('INSERT OR IGNORE INTO announcement_reads VALUES(?,?)').bind(Number(b.announcementId),v.id).run();
 return {read:true};
}
async function sendFeedback(request,env){
 const v=await approvedVolunteer(request,env);
 await rateLimit(env,`feedback:${v.id}`,10);
 const b=await body(request);
 const msg=clean(b.message,2000); if(msg.length<3) throw httpError('اكتب اقتراحك أو شكواك.');
 const kind=['suggestion','complaint'].includes(b.kind)?b.kind:'suggestion';
 await env.DB.prepare('INSERT INTO feedback(volunteer_id,kind,message) VALUES(?,?,?)').bind(v.id,kind,msg).run();
 return {sent:true};
}
async function adminContent(request,env){
 const scope=adminScope(await requireAdmin(request,env));
 if(!scope.all) return {events:await eventRows(env,null,true),announcements:[],polls:[]};
 const announcements=(await env.DB.prepare('SELECT * FROM announcements ORDER BY id DESC').all()).results;
 const polls=(await env.DB.prepare('SELECT * FROM polls ORDER BY id DESC').all()).results;
 for(const p of polls) p.options=(await env.DB.prepare(`SELECT o.id,o.label,(SELECT COUNT(*) FROM poll_votes v WHERE v.option_id=o.id) votes FROM poll_options o WHERE o.poll_id=?`).bind(p.id).all()).results;
 return {events:await eventRows(env,null,true),announcements,polls};
}

const escEmail=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function emailShell(title,body){
 return `<!doctype html><html lang="ar" dir="rtl"><body style="margin:0;background:#eef5fb;font-family:Arial,Tahoma,sans-serif;color:#17212b"><div style="max-width:640px;margin:24px auto;background:#fff;border-radius:18px;overflow:hidden"><div style="background:#013a75;color:#fff;padding:24px"><h1 style="margin:0;font-size:26px">${escEmail(title)}</h1><p style="margin:6px 0 0">قوافل طبية رسالة فيصل</p></div><div style="padding:24px;line-height:1.9">${body}</div></div></body></html>`;
}
function certificateHtml(v,e){
 const when=e.end_date&&e.end_date!==e.date?`${e.date} لحد ${e.end_date}`:e.date;
 return emailShell('شهادة حضور',`<div style="border:3px solid #013a75;border-radius:16px;padding:28px;text-align:center;background:#fbfdff">
 <p style="color:#0aa58a;font-weight:bold;margin:0">جمعية رسالة — فرع فيصل</p>
 <h2 style="color:#013a75;font-size:34px;margin:14px 0">شهادة حضور</h2>
 <p>تشهد قوافل طبية رسالة فيصل بأن</p>
 <p style="font-size:28px;font-weight:bold;color:#013a75;margin:10px 0">${escEmail(v.name)}</p>
 <p>قد حضر/ت فعالية</p>
 <p style="font-size:24px;font-weight:bold;margin:8px 0">${escEmail(e.title)}</p>
 <p>بتاريخ ${escEmail(when)}${e.location?` في ${escEmail(e.location)}`:''}</p>
 <p style="margin-top:24px;color:#667">شكرًا لمشاركتك وتطوعك معانا.</p>
 <p style="font-size:12px;color:#889">تصميم الشهادة مبدئي وقابل للتعديل باتفاق الإدارة.</p>
 </div>`);
}
async function queueEmail(env,kind,app,v,e){
 let subject,html;
 if(kind==='approval'){
   subject=`تمت الموافقة على مشاركتك في ${e.title}`;
   html=emailShell('تمت الموافقة ✅',`<p>أهلًا ${escEmail(v.name)}،</p><p>تمت الموافقة على مشاركتك في <strong>${escEmail(e.title)}</strong>.</p><p>التاريخ: ${escEmail(e.end_date&&e.end_date!==e.date?`${e.date} لحد ${e.end_date}`:e.date)}${e.time?`<br>الوقت: ${escEmail(e.time)}`:''}${e.location?`<br>المكان: ${escEmail(e.location)}`:''}</p><p>مستنيينك، ولو مش هتقدر تيجي بلّغ الإدارة بدري.</p>`);
 }else{
   subject=`شهادة حضور ${e.title}`;
   html=certificateHtml(v,e);
 }
 await env.DB.prepare(`INSERT INTO email_outbox(kind,application_id,volunteer_id,event_id,to_email,subject,html,status)
  VALUES(?,?,?,?,?,?,?,'queued')
  ON CONFLICT(kind,application_id) DO UPDATE SET to_email=excluded.to_email,subject=excluded.subject,html=excluded.html,
  status=CASE WHEN email_outbox.status='sent' THEN 'sent' ELSE 'queued' END,updated_at=datetime('now')`)
  .bind(kind,app.id,v.id,e.id,v.email,subject,html).run();
}
async function queueDueCertificates(env){
 const rows=(await env.DB.prepare(`SELECT a.id app_id,v.id volunteer_id,v.name,v.email,e.id event_id,e.title,e.date,e.end_date,e.location
  FROM applications a JOIN volunteers v ON v.id=a.volunteer_id JOIN events e ON e.id=a.event_id
  WHERE a.status='approved' AND a.attendance='present' AND COALESCE(e.end_date,e.date)<?`).bind(cairoToday()).all()).results;
 for(const r of rows) await queueEmail(env,'certificate',{id:r.app_id},{id:r.volunteer_id,name:r.name,email:r.email},{id:r.event_id,title:r.title,date:r.date,end_date:r.end_date,location:r.location});
 return rows.length;
}
async function processEmailOutbox(env){
 if(!env.BREVO_API_KEY){
   await env.DB.prepare(`UPDATE email_outbox SET status='not_configured',last_error='BREVO_API_KEY مش موجود في أسرار Cloudflare',updated_at=datetime('now') WHERE status IN ('queued','failed')`).run();
   return {configured:false,sent:0};
 }
 const rows=(await env.DB.prepare(`SELECT * FROM email_outbox WHERE status IN ('queued','failed','not_configured') AND attempts<5 ORDER BY id ASC LIMIT 50`).all()).results;
 let sent=0;
 for(const row of rows){
   try{
     const res=await fetch('https://api.brevo.com/v3/smtp/email',{method:'POST',headers:{'api-key':env.BREVO_API_KEY,'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify({
       sender:{name:env.EMAIL_FROM_NAME||'قوافل طبية رسالة فيصل',email:env.EMAIL_FROM||'hr.quafeltebyfaisal@gmail.com'},
       to:[{email:row.to_email}],subject:row.subject,htmlContent:row.html
     })});
     if(!res.ok) throw new Error(`Brevo ${res.status}: ${(await res.text()).slice(0,300)}`);
     await env.DB.prepare(`UPDATE email_outbox SET status='sent',attempts=attempts+1,last_error=NULL,sent_at=datetime('now'),updated_at=datetime('now') WHERE id=?`).bind(row.id).run();
     sent++;
   }catch(err){
     await env.DB.prepare(`UPDATE email_outbox SET status='failed',attempts=attempts+1,last_error=?,updated_at=datetime('now') WHERE id=?`).bind(String(err.message||err).slice(0,500),row.id).run();
   }
 }
 return {configured:true,sent};
}
async function adminProcessEmail(request,env){
 requireAllScope(await requireAdmin(request,env));
 await queueDueCertificates(env);
 return processEmailOutbox(env);
}
async function adminSaveEvent(request,env,ctx){
 requireAllScope(await requireAdmin(request,env)); const b=await body(request);
 const title=clean(b.title,160),kind=clean(b.kind,30),date=clean(b.date,10),endDate=clean(b.end_date,10)||date;
 const realDate=(d)=>/^\d{4}-\d{2}-\d{2}$/.test(d)&&!isNaN(new Date(`${d}T00:00:00Z`).getTime())&&new Date(`${d}T00:00:00Z`).toISOString().slice(0,10)===d;
 if(title.length<2||!['convoy','camp','training','activity','meeting','interview'].includes(kind)||!realDate(date)||!realDate(endDate)) throw httpError('بيانات الفعالية ناقصة.');
 if(endDate<date) throw httpError('تاريخ النهاية لازم يكون بعد تاريخ البداية أو في نفس اليوم.');
 const capacity=(b.capacity===null||b.capacity===''||b.capacity===undefined)?null:Number(b.capacity);
 if(capacity!==null&&(!Number.isInteger(capacity)||capacity<1||capacity>100000)) throw httpError('سعة الفعالية لازم تكون رقم صحيح موجب.');
 const vals=[title,kind,date,endDate,clean(b.time,40)||null,clean(b.location,200)||null,clean(b.description,2000)||null,capacity];
 if(b.id){await env.DB.prepare('UPDATE events SET title=?,kind=?,date=?,end_date=?,time=?,location=?,description=?,capacity=? WHERE id=?').bind(...vals,Number(b.id)).run();return {saved:true};}
 const r=await env.DB.prepare('INSERT INTO events(title,kind,date,end_date,time,location,description,capacity) VALUES(?,?,?,?,?,?,?,?)').bind(...vals).run();
 const when=endDate&&endDate!==date?`${date} لحد ${endDate}`:date;
 await env.DB.prepare('INSERT INTO announcements(title,body,audience) VALUES(?,?,?)')
  .bind(`فعالية جديدة: ${title}`,`اتفتحت فعالية جديدة «${title}» بتاريخ ${when}${clean(b.location,200)?` في ${clean(b.location,200)}`:''}. ادخل بوابة المتطوعين وقدم.`, 'all').run();
 const pushPromise=sendPushToVolunteers(env).catch(()=>0);
 if(ctx?.waitUntil) ctx.waitUntil(pushPromise); else await pushPromise;
 return {saved:true,eventId:r.meta.last_row_id,notificationQueued:true};
}
async function adminSaveAnnouncement(request,env){
 requireAllScope(await requireAdmin(request,env)); const b=await body(request);
 if(clean(b.title,160).length<2||clean(b.body,3000).length<2) throw httpError('اكتب عنوان ونص الإعلان.');
 const audienceInput=canonicalCommittee(clean(b.audience,80))||'all';
 const audience=audienceInput==='all'||COMMITTEES.includes(audienceInput)?audienceInput:null;
 if(!audience) throw httpError('اختار جمهور الإعلان: الكل أو لجنة صحيحة.');
 await env.DB.prepare('INSERT INTO announcements(title,body,audience) VALUES(?,?,?)').bind(clean(b.title,160),clean(b.body,3000),audience).run();
 return {saved:true};
}
async function adminCreatePoll(request,env){
 requireAllScope(await requireAdmin(request,env)); const b=await body(request);
 const options=(Array.isArray(b.options)?b.options:[]).map(x=>clean(x,160)).filter(Boolean).slice(0,6);
 if(clean(b.question,300).length<3||options.length<2) throw httpError('اكتب سؤال واختيارين على الأقل.');
 const r=await env.DB.prepare('INSERT INTO polls(question) VALUES(?)').bind(clean(b.question,300)).run();
 for(const o of options) await env.DB.prepare('INSERT INTO poll_options(poll_id,label) VALUES(?,?)').bind(r.meta.last_row_id,o).run();
 return {saved:true};
}
async function adminPollStatus(request,env){
 requireAllScope(await requireAdmin(request,env)); const b=await body(request);
 await env.DB.prepare('UPDATE polls SET status=? WHERE id=?').bind(b.status==='closed'?'closed':'open',Number(b.id)).run(); return {saved:true};
}
async function adminDelete(request,env,table){
 requireAllScope(await requireAdmin(request,env)); const b=await body(request); const id=Number(b.id);
 let affected=[];
 if(table==='events'){affected=(await env.DB.prepare(`SELECT DISTINCT volunteer_id FROM applications WHERE event_id=? AND attendance='absent' AND penalty_applied=1`).bind(id).all()).results.map(r=>r.volunteer_id);await env.DB.prepare('DELETE FROM applications WHERE event_id=?').bind(id).run();}
 if(table==='polls'){await env.DB.prepare('DELETE FROM poll_votes WHERE poll_id=?').bind(id).run();await env.DB.prepare('DELETE FROM poll_options WHERE poll_id=?').bind(id).run();}
 if(table==='announcements') await env.DB.prepare('DELETE FROM announcement_reads WHERE announcement_id=?').bind(id).run();
 await env.DB.prepare(`DELETE FROM ${table} WHERE id=?`).bind(id).run();
 for(const vid of affected) await recomputePenalty(env,vid);
 return {deleted:true};
}
async function adminApplications(request,env,url){
 const me=await requireAdmin(request,env); const scope=adminScope(me);
 // أدمن المشروع: المتقدمون باسم ولجنة ورقم بس، مع حالة التقديم والحضور
 // ودوره في الإيفنت (دي بيانات الفعالية مش بيانات المتطوع الشخصية).
 if((me.role||'board')==='project'){
  const rows=(await env.DB.prepare(`SELECT a.id,a.status,a.attendance,a.volunteer_id,a.event_role,a.event_committee,v.name,v.phone,v.committee FROM applications a JOIN volunteers v ON v.id=a.volunteer_id WHERE a.event_id=? ORDER BY a.id DESC`).bind(Number(url.searchParams.get('eventId'))).all()).results.filter(r=>!scope.committee||canonicalCommittee(r.committee)===scope.committee);
  return {applications:rows.map(r=>({id:r.id,status:r.status,attendance:r.attendance,volunteer_id:r.volunteer_id,event_role:r.event_role,event_committee:r.event_committee,name:r.name,phone:r.phone,committee:canonicalCommittee(r.committee)}))};
 }
 const rows=(await env.DB.prepare(`SELECT a.id,a.status,a.attendance,a.attendance_at,a.created_at,a.volunteer_id,a.event_role,a.event_committee,v.name,v.phone,v.email,v.committee,v.address,v.governorate,v.birth_date,v.college,v.rating,v.status volunteer_status,v.absence_count,v.ban_events_remaining,v.ban_after_date,v.ban_after_event_id,v.suspended_reason,(SELECT COUNT(*) FROM applications pa WHERE pa.volunteer_id=v.id AND pa.status='approved' AND COALESCE(pa.attendance,'')<>'absent') participation_count FROM applications a JOIN volunteers v ON v.id=a.volunteer_id WHERE a.event_id=? ORDER BY a.id DESC`).bind(Number(url.searchParams.get('eventId'))).all()).results.filter(r=>scope.all||canonicalCommittee(r.committee)===scope.committee);
 for(const r of rows){const info=await withPenaltyInfo(env,{id:r.volunteer_id,status:r.volunteer_status,absence_count:r.absence_count,ban_events_remaining:r.ban_events_remaining,ban_after_date:r.ban_after_date,ban_after_event_id:r.ban_after_event_id});r.ban_events_remaining=info.ban_events_remaining;r.penalty_label=penaltyLabel(info);r.banned_events=info.bannedEvents;const mails=(await env.DB.prepare('SELECT kind,status,last_error,sent_at FROM email_outbox WHERE application_id=?').bind(r.id).all()).results;r.approval_email=mails.find(m=>m.kind==='approval')||null;r.certificate_email=mails.find(m=>m.kind==='certificate')||null;}
 return {applications:rows};
}
async function adminApplicationStatus(request,env,ctx){
 const b=await body(request);
 if(!['pending','approved','rejected'].includes(b.status)) throw httpError('حالة غير صحيحة.');
 const {me,app}=await requireApplicationScope(request,env,b.id);
 assertNotSelf(me,app.volunteer_email);
 if(b.status!=='approved' && app.attendance){
   await env.DB.prepare('UPDATE applications SET status=?,attendance=NULL,attendance_at=NULL,penalty_applied=0 WHERE id=?').bind(b.status,app.id).run();
   await recomputePenalty(env,app.volunteer_id);
 }else{
   await env.DB.prepare('UPDATE applications SET status=? WHERE id=?').bind(b.status,app.id).run();
 }
 let emailQueued=false;
 if(b.status==='approved'&&app.status!=='approved'){
   const v=await env.DB.prepare('SELECT * FROM volunteers WHERE id=?').bind(app.volunteer_id).first();
   const e=await env.DB.prepare('SELECT * FROM events WHERE id=?').bind(app.event_id).first();
   if(v?.email&&e){await queueEmail(env,'approval',app,v,e);emailQueued=true;const p=processEmailOutbox(env).catch(()=>null);if(ctx?.waitUntil)ctx.waitUntil(p);else await p;}
 }
 return {saved:true,emailQueued,emailConfigured:!!env.BREVO_API_KEY};
}
async function adminApplicationAttendance(request,env,ctx){
 const b=await body(request); const {me,app:scopedApp}=await requireApplicationScope(request,env,b.id);
 assertNotSelf(me,scopedApp.volunteer_email);
 const attendance=b.attendance===null||b.attendance==='' ? null : b.attendance;
 if(![null,'present','absent'].includes(attendance)) throw httpError('حالة الحضور غير صحيحة.');
 const app=await env.DB.prepare(`SELECT a.*,e.title event_title,e.kind event_kind,e.date event_date,e.end_date event_end_date FROM applications a JOIN events e ON e.id=a.event_id WHERE a.id=?`).bind(Number(b.id)).first();
 if(!app) throw httpError('طلب التقديم مش موجود.',404);
 if(app.status!=='approved') throw httpError('الحضور بيتسجل للمقبولين بس.');
 if(cairoToday()<app.event_date) throw httpError('الحضور بيتسجل من يوم الفعالية.');
 await env.DB.prepare(`UPDATE applications SET attendance=?,attendance_at=?,penalty_applied=? WHERE id=?`)
  .bind(attendance,attendance?new Date().toISOString():null,(attendance==='absent'&&app.event_kind!=='interview')?1:0,app.id).run();
 if(app.event_kind==='interview'){
   if(attendance==='present')
     await env.DB.prepare("UPDATE volunteers SET interview_status='attended',status=CASE WHEN status='suspended' THEN status ELSE 'approved' END,updated_at=datetime('now') WHERE id=?").bind(app.volunteer_id).run();
   else
     await env.DB.prepare("UPDATE volunteers SET interview_status=CASE WHEN interview_status='attended' THEN 'required' ELSE interview_status END,status=CASE WHEN interview_status='attended' AND status='approved' THEN 'pending' ELSE status END,updated_at=datetime('now') WHERE id=?").bind(app.volunteer_id).run();
 }
 const volunteer=await recomputePenalty(env,app.volunteer_id);
 let certificateQueued=false;
 if(attendance==='present'&&app.event_kind!=='interview'&&(app.event_end_date||app.event_date)<cairoToday()){
   const v=await env.DB.prepare('SELECT * FROM volunteers WHERE id=?').bind(app.volunteer_id).first();
   const e=await env.DB.prepare('SELECT * FROM events WHERE id=?').bind(app.event_id).first();
   if(v?.email&&e){await queueEmail(env,'certificate',app,v,e);certificateQueued=true;const p=processEmailOutbox(env).catch(()=>null);if(ctx?.waitUntil)ctx.waitUntil(p);else await p;}
 }
 return {saved:true,attendance,absenceCount:volunteer.absence_count||0,banEventsRemaining:volunteer.ban_events_remaining||0,status:volunteer.status,penaltyLabel:penaltyLabel(volunteer),bannedEvents:volunteer.bannedEvents||[],certificateQueued,emailConfigured:!!env.BREVO_API_KEY};
}
async function adminApplicationEventRole(request,env){
 const me=await requireBoard(request,env); requireAllScope(me); const b=await body(request);
 const app=await env.DB.prepare('SELECT a.*,v.email volunteer_email FROM applications a JOIN volunteers v ON v.id=a.volunteer_id WHERE a.id=?').bind(Number(b.id)).first();
 if(!app) throw httpError('طلب التقديم مش موجود.',404);
 assertNotSelf(me,app.volunteer_email);
 const role=['event_leader','committee_leader','committee_deputy'].includes(b.eventRole)?b.eventRole:null;
 const committeeInput=canonicalCommittee(clean(b.committee,80));
 const committee=role&&role!=='event_leader'&&COMMITTEES.includes(committeeInput)&&committeeInput!=='أخرى'?committeeInput:null;
 if(role&&role!=='event_leader'&&!committee) throw httpError('اختار اللجنة اللي هيمسكها في الإيفنت.');
 try { await env.DB.prepare('UPDATE applications SET event_role=?,event_committee=? WHERE id=?').bind(role,committee,app.id).run(); }
 catch(e){ if(String(e.message).includes('event_role')) throw httpError('لسه بنجهز النظام، جرّب بعد شوية.'); throw e; }
 return {saved:true,eventRole:role,eventCommittee:committee};
}
async function adminResetPenalty(request,env){
 const b=await body(request); const id=Number(b.id);
 const {me,v}=await requireVolunteerScope(request,env,id);
 assertNotSelf(me,v.email);
 await env.DB.prepare('UPDATE applications SET penalty_applied=0 WHERE volunteer_id=?').bind(id).run();
 await env.DB.prepare(`UPDATE volunteers SET absence_count=0,ban_events_remaining=0,ban_after_date=NULL,ban_after_event_id=NULL,suspended_reason=NULL,status=CASE WHEN status='suspended' THEN 'approved' ELSE status END,updated_at=datetime('now') WHERE id=?`).bind(id).run();
 return {saved:true};
}
async function adminResetPassword(request,env){
 const b=await body(request); const {me,v}=await requireVolunteerScope(request,env,b.id);
 requireHrBoard(me); // تغيير باسورد أي متطوع لبورد HR بس
 if(String(b.password||'').length<6||String(b.password||'').length>128||COMMON_PASSWORD.test(String(b.password))) throw httpError('الباسورد المؤقت 6 على الأقل ومش باسورد مشهور.');
 const hash=await hashPassword(String(b.password));
 await env.DB.prepare('UPDATE volunteers SET password_hash=? WHERE id=?').bind(hash,Number(b.id)).run();
 await env.DB.prepare(`DELETE FROM sessions WHERE subject_type='volunteer' AND subject_id=?`).bind(Number(b.id)).run();
 // لو المتطوع بورد: باسورد الإدارة يتزامن وجلسات الإدارة القديمة تتلغي،
 // عشان الريسيت يقفل البابين مش باب واحد.
 await env.DB.prepare('UPDATE admins SET password_hash=? WHERE lower(email)=lower(?)').bind(hash,v.email).run();
 await env.DB.prepare("DELETE FROM sessions WHERE subject_type='admin' AND subject_id IN (SELECT id FROM admins WHERE lower(email)=lower(?))").bind(v.email).run();
 return {saved:true};
}
async function adminFeedback(request,env){
 requireAllScope(await requireAdmin(request,env));
 return {feedback:(await env.DB.prepare(`SELECT f.*,v.name,v.phone,v.committee FROM feedback f JOIN volunteers v ON v.id=f.volunteer_id ORDER BY f.id DESC LIMIT 500`).all()).results};
}
async function adminAiChats(request,env){
 requireAllScope(await requireAdmin(request,env));
 try{return {chats:(await env.DB.prepare('SELECT id,question,reply,source,created_at FROM ai_chats ORDER BY id DESC LIMIT 500').all()).results};}
 catch(e){return {chats:[]};}
}
async function adminExport(request,env){
 requireAllScope(await requireAdmin(request,env));
 const volunteers=(await env.DB.prepare(`SELECT id,name,birth_date,phone,email,nationality,governorate,address,college,committee,experience,tshirt,wants_to_learn,heard_from,emergency_name,emergency_relation,emergency_phone,availability,has_health_issue,health_issue_details,travel_issue,travel_issue_details,goals,status,rating,admin_note,absence_count,ban_events_remaining,ban_after_date,ban_after_event_id,suspended_reason,is_returning_volunteer,interview_status,created_at,(SELECT COUNT(*) FROM applications a WHERE a.volunteer_id=volunteers.id AND a.status='approved' AND COALESCE(a.attendance,'')<>'absent') participation_count FROM volunteers ORDER BY id`).all()).results;
 return {exportedAt:new Date().toISOString(),volunteers,events:await eventRows(env,null,true),
 announcements:(await env.DB.prepare('SELECT * FROM announcements').all()).results,
 polls:(await env.DB.prepare('SELECT * FROM polls').all()).results,note:'بدون باسوردات أو هاشات أو صور مستندات'};
}

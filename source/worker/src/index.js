const COMMITTEES = ['استكشاف وتغذية','الدعايا','العيادات','الانفكشن','دكاترة','تنظيم','المعمل','الصيدلية','التوعية والسكريننج','الميديا','حفلة الأطفال (كيدزينيا)','الورشة','الأسنان','HR','أخرى'];
const SESSION_MS = 30 * 24 * 60 * 60 * 1000;

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin') || '';
    if (request.method === 'OPTIONS') return new Response(null, { headers: cors(env, origin) });
    try {
      const url = new URL(request.url);
      const route = `${request.method} ${url.pathname}`;
      let data;
      if (route === 'GET /api/health') data = { service: 'qwafel-faisal-api' };
      else if (route === 'POST /api/register') data = await register(request, env);
      else if (route === 'POST /api/login') data = await login(request, env, 'volunteer');
      else if (route === 'GET /api/me') data = await me(request, env);
      else if (route === 'POST /api/admin/bootstrap') data = await bootstrapAdmin(request, env);
      else if (route === 'POST /api/admin/login') data = await login(request, env, 'admin');
      else if (route === 'GET /api/admin/volunteers') data = await adminVolunteers(request, env, url);
      else if (route === 'PATCH /api/admin/volunteers/status') data = await adminSetStatus(request, env);
      else if (route === 'POST /api/logout') data = await logout(request, env);
      else return json(env, origin, { ok: false, error: 'غير موجود.' }, 404);
      return json(env, origin, { ok: true, data });
    } catch (err) {
      return json(env, origin, { ok: false, error: err.message || 'حصلت مشكلة.' }, err.status || 400);
    }
  }
};

function cors(env, origin) {
  const allowed = (env.ALLOWED_ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean);
  const allow = allowed.includes(origin) || origin.startsWith('http://localhost:') ? origin : allowed[0] || '';
  return {
    'Access-Control-Allow-Origin': allow,
    'Access-Control-Allow-Methods': 'GET,POST,PATCH,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type,Authorization',
    'Vary': 'Origin'
  };
}
function json(env, origin, body, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', ...cors(env, origin) } });
}
async function body(request) {
  try { return await request.json(); } catch { throw httpError('بيانات غير صحيحة.'); }
}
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
  const b = await body(request);
  const name = clean(b.name, 120), phone = normalizePhone(b.phone), email = clean(b.email, 160).toLowerCase();
  const password = String(b.password || ''), committee = clean(b.committee, 80);
  const emergencyPhone = normalizePhone(b.emergencyPhone);
  if (name.length < 3) throw httpError('اكتب الاسم بالكامل.');
  if (!/^01\d{9}$/.test(phone)) throw httpError('رقم الموبايل مش صحيح.');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw httpError('الإيميل مش صحيح.');
  if (password.length < 6 || password.length > 128) throw httpError('الباسورد لازم يكون 6 حروف أو أرقام على الأقل.');
  if (!COMMITTEES.includes(committee)) throw httpError('اختار لجنة صحيحة.');
  if (!clean(b.emergencyName, 120) || !/^01\d{9}$/.test(emergencyPhone)) throw httpError('اكتب اسم ورقم قريب للطوارئ.');
  const hash = await hashPassword(password);
  try {
    const result = await env.DB.prepare(`INSERT INTO volunteers
      (name,birth_date,phone,email,password_hash,nationality,governorate,address,college,committee,experience,tshirt,wants_to_learn,heard_from,emergency_name,emergency_relation,emergency_phone)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`)
      .bind(name, clean(b.birthDate,20), phone, email, hash, clean(b.nationality,80)||'مصرية', clean(b.governorate,80), clean(b.address), clean(b.college,160), committee, clean(b.experience,500), clean(b.tshirt,20), clean(b.wantsToLearn,500), clean(b.heardFrom), clean(b.emergencyName,120), clean(b.emergencyRelation,80), emergencyPhone).run();
    const row = await env.DB.prepare('SELECT * FROM volunteers WHERE id=?').bind(result.meta.last_row_id).first();
    return { profile: profile(row) };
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
  let row;
  if (type === 'admin') {
    row = await env.DB.prepare('SELECT * FROM admins WHERE lower(email)=?').bind(identifier.toLowerCase()).first();
  } else {
    row = await env.DB.prepare('SELECT * FROM volunteers WHERE phone=? OR lower(email)=? OR lower(name)=?')
      .bind(normalizePhone(identifier), identifier.toLowerCase(), identifier.toLowerCase()).first();
  }
  if (!row || !(await verifyPassword(password, row.password_hash))) throw httpError('بيانات الدخول مش صحيحة.', 401);
  const token = await createSession(env, type, row.id);
  return type === 'admin'
    ? { token, admin: { name: row.name, email: row.email } }
    : { token, profile: profile(row) };
}

async function me(request, env) {
  const session = await requireSession(request, env, 'volunteer');
  const row = await env.DB.prepare('SELECT * FROM volunteers WHERE id=?').bind(session.subject_id).first();
  if (!row) throw httpError('الجلسة انتهت.', 401);
  return { profile: profile(row) };
}

async function bootstrapAdmin(request, env) {
  const b = await body(request);
  if (!env.ADMIN_BOOTSTRAP_TOKEN || b.token !== env.ADMIN_BOOTSTRAP_TOKEN) throw httpError('غير مصرح.', 403);
  const count = await env.DB.prepare('SELECT COUNT(*) AS c FROM admins').first();
  if (count.c > 0) throw httpError('الأدمن اتعمل قبل كده.', 409);
  const name = clean(b.name,120), email = clean(b.email,160).toLowerCase(), password = String(b.password || '');
  if (name.length < 3 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 10) {
    throw httpError('اكتب اسم وإيميل صحيح وباسورد 10 حروف على الأقل.');
  }
  await env.DB.prepare('INSERT INTO admins(name,email,password_hash) VALUES(?,?,?)')
    .bind(name, email, await hashPassword(password)).run();
  return { created: true };
}

async function adminVolunteers(request, env, url) {
  await requireSession(request, env, 'admin');
  const status = url.searchParams.get('status') || '';
  const q = `%${clean(url.searchParams.get('q'), 80)}%`;
  let sql = `SELECT id,name,birth_date,phone,email,nationality,governorate,address,college,committee,experience,tshirt,wants_to_learn,heard_from,emergency_name,emergency_relation,emergency_phone,status,created_at
             FROM volunteers WHERE (name LIKE ? OR phone LIKE ? OR email LIKE ? OR committee LIKE ?)`;
  const binds = [q,q,q,q];
  if (['pending','approved','rejected'].includes(status)) { sql += ' AND status=?'; binds.push(status); }
  sql += ' ORDER BY created_at DESC LIMIT 500';
  const { results } = await env.DB.prepare(sql).bind(...binds).all();
  return { volunteers: results };
}

async function adminSetStatus(request, env) {
  await requireSession(request, env, 'admin');
  const b = await body(request);
  if (!['pending','approved','rejected'].includes(b.status)) throw httpError('حالة غير صحيحة.');
  const result = await env.DB.prepare("UPDATE volunteers SET status=?,updated_at=datetime('now') WHERE id=?")
    .bind(b.status, Number(b.id)).run();
  if (!result.meta.changes) throw httpError('المتطوع مش موجود.', 404);
  return { updated: true };
}

async function logout(request, env) {
  const token = bearer(request);
  if (token) await env.DB.prepare('DELETE FROM sessions WHERE token_hash=?').bind(await sha256(token)).run();
  return { loggedOut: true };
}

function profile(row) {
  return {
    name: row.name, phone: row.phone, email: row.email, committee: row.committee,
    status: row.status,
    statusLabel: row.status === 'approved' ? 'مقبول' : row.status === 'rejected' ? 'مرفوض' : 'قيد المراجعة'
  };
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
  return h.startsWith('Bearer ') ? h.slice(7) : '';
}
async function requireSession(request, env, type) {
  const token = bearer(request);
  if (!token) throw httpError('سجّل دخول الأول.', 401);
  const row = await env.DB.prepare('SELECT * FROM sessions WHERE token_hash=? AND subject_type=? AND expires_at>?')
    .bind(await sha256(token), type, Date.now()).first();
  if (!row) throw httpError('الجلسة انتهت، سجّل دخول تاني.', 401);
  return row;
}
async function rateLimit(env, key) {
  const now = Date.now(), windowMs = 10 * 60 * 1000;
  const row = await env.DB.prepare('SELECT * FROM login_attempts WHERE key=?').bind(key).first();
  if (!row || now - row.window_start > windowMs) {
    await env.DB.prepare('INSERT OR REPLACE INTO login_attempts(key,count,window_start) VALUES(?,1,?)').bind(key, now).run();
  } else {
    if (row.count >= 12) throw httpError('محاولات كتير، استنى 10 دقايق وجرّب تاني.', 429);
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
const b64 = bytes => btoa(String.fromCharCode(...bytes));
const unb64 = text => Uint8Array.from(atob(text), c => c.charCodeAt(0));
function timingSafeEqual(a,b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i=0;i<a.length;i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

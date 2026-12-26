const COMMITTEES = ['استكشاف وتغذية','الدعايا','العيادات','الانفكشن','دكاترة','تنظيم','المعمل','الصيدلية','التوعية والسكريننج','الميديا','حفلة الأطفال (كيدزينيا)','الورشة','الأسنان','HR','أخرى'];
const SESSION_MS = 30 * 24 * 60 * 60 * 1000;

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin') || '';
    if (request.method === 'OPTIONS') return new Response(null, { headers: cors(env, origin) });
    try {
      await ensureSchema(env);
      const url = new URL(request.url);
      const route = `${request.method} ${url.pathname}`;
      let data;
      if (route === 'GET /api/health') data = { service: 'qwafel-faisal-api' };
      else if (route === 'POST /api/register') data = await register(request, env);
      else if (route === 'POST /api/login') data = await login(request, env, 'volunteer');
      else if (route === 'GET /api/me') data = await me(request, env);
      else if (route === 'POST /api/admin/bootstrap') data = await bootstrapAdmin(request, env);
      else if (route === 'POST /api/admin/login') data = await login(request, env, 'admin');
      else if (route === 'GET /api/admin/me') data = await adminMe(request, env);
      else if (route === 'GET /api/admin/cadre') data = await adminCadre(request, env);
      else if (route === 'POST /api/admin/cadre') data = await adminSaveCadre(request, env);
      else if (route === 'PATCH /api/admin/cadre') data = await adminSaveCadre(request, env);
      else if (route === 'DELETE /api/admin/cadre') data = await adminDeleteCadre(request, env);
      else if (route === 'GET /api/admin/volunteers') data = await adminVolunteers(request, env, url);
      else if (route === 'GET /api/admin/volunteers/photos') data = await adminVolunteerPhotos(request, env, url);
      else if (route === 'PATCH /api/admin/volunteers/status') data = await adminSetStatus(request, env);
      else if (route === 'PATCH /api/admin/volunteers/rating') data = await adminSetRating(request, env);
      else if (route === 'PATCH /api/admin/volunteers/note') data = await adminSetNote(request, env);

      else if (route === 'GET /api/public/home') data = await publicHome(env);
      else if (route === 'GET /api/home') data = await volunteerHome(request, env);
      else if (route === 'POST /api/events/apply') data = await applyEvent(request, env);
      else if (route === 'POST /api/events/cancel') data = await cancelEvent(request, env);
      else if (route === 'POST /api/polls/vote') data = await votePoll(request, env);
      else if (route === 'POST /api/announcements/read') data = await readAnnouncement(request, env);
      else if (route === 'POST /api/feedback') data = await sendFeedback(request, env);
      else if (route === 'GET /api/admin/content') data = await adminContent(request, env);
      else if (route === 'POST /api/admin/events') data = await adminSaveEvent(request, env);
      else if (route === 'PATCH /api/admin/events') data = await adminSaveEvent(request, env);
      else if (route === 'DELETE /api/admin/events') data = await adminDelete(request, env, 'events');
      else if (route === 'POST /api/admin/announcements') data = await adminSaveAnnouncement(request, env);
      else if (route === 'DELETE /api/admin/announcements') data = await adminDelete(request, env, 'announcements');
      else if (route === 'POST /api/admin/polls') data = await adminCreatePoll(request, env);
      else if (route === 'PATCH /api/admin/polls/status') data = await adminPollStatus(request, env);
      else if (route === 'DELETE /api/admin/polls') data = await adminDelete(request, env, 'polls');
      else if (route === 'GET /api/admin/applications') data = await adminApplications(request, env, url);
      else if (route === 'PATCH /api/admin/applications/status') data = await adminApplicationStatus(request, env);
      else if (route === 'POST /api/admin/volunteers/reset-password') data = await adminResetPassword(request, env);
      else if (route === 'GET /api/admin/feedback') data = await adminFeedback(request, env);
      else if (route === 'GET /api/admin/export') data = await adminExport(request, env);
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
    'Access-Control-Allow-Methods': 'GET,POST,PATCH,DELETE,OPTIONS',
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
  const idPhoto=validPhoto(b.idPhoto,'صورة البطاقة'), personalPhoto=validPhoto(b.personalPhoto,'الصورة الشخصية');
  const hash = await hashPassword(password);
  try {
    const result = await env.DB.prepare(`INSERT INTO volunteers
      (name,birth_date,phone,email,password_hash,nationality,governorate,address,college,committee,experience,tshirt,wants_to_learn,heard_from,emergency_name,emergency_relation,emergency_phone,availability,has_health_issue,health_issue_details,travel_issue,travel_issue_details,goals,id_photo,personal_photo)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`)
      .bind(name, clean(b.birthDate,20), phone, email, hash, clean(b.nationality,80)||'مصرية', clean(b.governorate,80), clean(b.address), clean(b.college,160), committee, clean(b.experience,500), clean(b.tshirt,20), clean(b.wantsToLearn,500), clean(b.heardFrom), clean(b.emergencyName,120), clean(b.emergencyRelation,80), emergencyPhone, clean(b.availability,300), b.hasHealthIssue?1:0, clean(b.healthIssueDetails,500), clean(b.travelIssue,30)||'none', clean(b.travelIssueDetails,500), clean(b.goals,1000), idPhoto, personalPhoto).run();
    const row = await env.DB.prepare('SELECT * FROM volunteers WHERE id=?').bind(result.meta.last_row_id).first();
    const token = await createSession(env, 'volunteer', row.id);
    return { token, profile: profile(row) };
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
    ? { token, admin: adminProfile(row) }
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
  await env.DB.prepare("INSERT INTO admins(name,email,password_hash,role) VALUES(?,?,?,'board')")
    .bind(name, email, await hashPassword(password)).run();
  return { created: true };
}

function validPhoto(v,label){
 const s=String(v||'');
 if(!s) throw httpError(`ارفع ${label}.`);
 if(!/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(s) || s.length>380000) throw httpError(`${label} كبيرة أو صيغتها مش صحيحة. جرّب صورة أصغر.`);
 return s;
}
async function adminVolunteerPhotos(request, env, url) {
  await requireAdmin(request, env);
  const row=await env.DB.prepare('SELECT id_photo,personal_photo FROM volunteers WHERE id=?').bind(Number(url.searchParams.get('id'))).first();
  if(!row) throw httpError('المتطوع مش موجود.',404);
  return {idPhoto:row.id_photo||null,personalPhoto:row.personal_photo||null};
}
async function adminVolunteers(request, env, url) {
  await requireAdmin(request, env);
  const status = url.searchParams.get('status') || '';
  const committee = url.searchParams.get('committee') || '';
  const q = `%${clean(url.searchParams.get('q'), 80)}%`;
  let sql = `SELECT id,name,birth_date,phone,email,nationality,governorate,address,college,committee,experience,tshirt,wants_to_learn,heard_from,emergency_name,emergency_relation,emergency_phone,availability,has_health_issue,health_issue_details,travel_issue,travel_issue_details,goals,status,rating,admin_note,created_at,(SELECT COUNT(*) FROM applications a WHERE a.volunteer_id=volunteers.id AND a.status='approved') participation_count
             FROM volunteers WHERE (name LIKE ? OR phone LIKE ? OR email LIKE ? OR committee LIKE ?)`;
  const binds = [q,q,q,q];
  if (['pending','approved','rejected'].includes(status)) { sql += ' AND status=?'; binds.push(status); }
  if (COMMITTEES.includes(committee)) { sql += ' AND committee=?'; binds.push(committee); }
  sql += ' ORDER BY created_at DESC LIMIT 1000';
  const { results } = await env.DB.prepare(sql).bind(...binds).all();
  const counts = (await env.DB.prepare('SELECT committee,COUNT(*) c FROM volunteers GROUP BY committee').all()).results;
  return { volunteers: results, committeeCounts: Object.fromEntries(counts.map(r=>[r.committee,r.c])) };
}

async function adminSetStatus(request, env) {
  await requireAdmin(request, env);
  const b = await body(request);
  if (!['pending','approved','rejected'].includes(b.status)) throw httpError('حالة غير صحيحة.');
  const result = await env.DB.prepare("UPDATE volunteers SET status=?,updated_at=datetime('now') WHERE id=?")
    .bind(b.status, Number(b.id)).run();
  if (!result.meta.changes) throw httpError('المتطوع مش موجود.', 404);
  return { updated: true };
}

async function adminSetRating(request, env) {
  await requireAdmin(request, env);
  const b = await body(request);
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
  await requireAdmin(request, env);
  const b = await body(request);
  const note = clean(b.note, 2000) || null;
  const result = await env.DB.prepare("UPDATE volunteers SET admin_note=?,updated_at=datetime('now') WHERE id=?")
    .bind(note, Number(b.id)).run();
  if (!result.meta.changes) throw httpError('المتطوع مش موجود.', 404);
  return { updated: true, note };
}


function adminProfile(row){return {id:row.id,name:row.name,email:row.email,role:row.role||'board',roleLabel:(row.role||'board')==='board'?'مسؤول بورد':'مسؤول مشروع',committee:row.committee||null};}
async function requireAdmin(request,env){
 const session=await requireSession(request,env,'admin');
 const row=await env.DB.prepare('SELECT * FROM admins WHERE id=?').bind(session.subject_id).first();
 if(!row) throw httpError('الجلسة انتهت، سجّل دخول تاني.',401);
 return row;
}
async function requireBoard(request,env){
 const row=await requireAdmin(request,env);
 if((row.role||'board')!=='board') throw httpError('دي صلاحية مسؤول البورد بس.',403);
 return row;
}
async function adminMe(request,env){return {admin:adminProfile(await requireAdmin(request,env))};}
async function adminCadre(request,env){
 await requireBoard(request,env);
 const rows=(await env.DB.prepare('SELECT id,name,email,role,committee,created_at FROM admins ORDER BY CASE role WHEN \'board\' THEN 0 ELSE 1 END,name').all()).results;
 return {cadre:rows.map(adminProfile)};
}
async function adminSaveCadre(request,env){
 await requireBoard(request,env); const b=await body(request);
 const name=clean(b.name,120),email=clean(b.email,160).toLowerCase(),role=b.role==='project'?'project':'board';
 const committee=COMMITTEES.includes(clean(b.committee,80))?clean(b.committee,80):null;
 if(name.length<3||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw httpError('اكتب اسم وإيميل صحيح للكادر.');
 try{
  if(b.id){
   const target=await env.DB.prepare('SELECT * FROM admins WHERE id=?').bind(Number(b.id)).first();
   if(!target) throw httpError('الكادر مش موجود.',404);
   if((target.role||'board')==='board'&&role!=='board'){
     const c=await env.DB.prepare("SELECT COUNT(*) c FROM admins WHERE role='board' OR role IS NULL").first();
     if(c.c<=1) throw httpError('لازم يفضل مسؤول بورد واحد على الأقل.');
   }
   if(String(b.password||'').length>=6)
     await env.DB.prepare('UPDATE admins SET name=?,email=?,role=?,committee=?,password_hash=? WHERE id=?').bind(name,email,role,committee,await hashPassword(String(b.password)),Number(b.id)).run();
   else if(b.password) throw httpError('الباسورد 6 على الأقل.');
   else await env.DB.prepare('UPDATE admins SET name=?,email=?,role=?,committee=? WHERE id=?').bind(name,email,role,committee,Number(b.id)).run();
  }else{
   if(String(b.password||'').length<6) throw httpError('اكتب باسورد 6 على الأقل للكادر الجديد.');
   await env.DB.prepare('INSERT INTO admins(name,email,password_hash,role,committee) VALUES(?,?,?,?,?)').bind(name,email,await hashPassword(String(b.password)),role,committee).run();
  }
 }catch(e){ if(String(e.message).includes('UNIQUE')) throw httpError('الإيميل مستخدم قبل كده.'); throw e; }
 return {saved:true};
}
async function adminDeleteCadre(request,env){
 const me=await requireBoard(request,env); const b=await body(request); const id=Number(b.id);
 if(id===me.id) throw httpError('مش هتقدر تحذف حسابك وانت داخل بيه.');
 const target=await env.DB.prepare('SELECT * FROM admins WHERE id=?').bind(id).first();
 if(!target) throw httpError('الكادر مش موجود.',404);
 if((target.role||'board')==='board'){
   const c=await env.DB.prepare("SELECT COUNT(*) c FROM admins WHERE role='board' OR role IS NULL").first();
   if(c.c<=1) throw httpError('لازم يفضل مسؤول بورد واحد على الأقل.');
 }
 await env.DB.prepare("DELETE FROM sessions WHERE subject_type='admin' AND subject_id=?").bind(id).run();
 await env.DB.prepare('DELETE FROM admins WHERE id=?').bind(id).run();
 return {deleted:true};
}

async function logout(request, env) {
  const token = bearer(request);
  if (token) await env.DB.prepare('DELETE FROM sessions WHERE token_hash=?').bind(await sha256(token)).run();
  return { loggedOut: true };
}

function profile(row) {
  return {
    name: row.name, phone: row.phone, email: row.email, committee: row.committee,
    birthDate: row.birth_date, nationality: row.nationality, governorate: row.governorate,
    address: row.address, college: row.college, experience: row.experience, tshirt: row.tshirt,
    wantsToLearn: row.wants_to_learn, heardFrom: row.heard_from, availability: row.availability,
    hasHealthIssue: !!row.has_health_issue, healthIssueDetails: row.health_issue_details,
    travelIssue: row.travel_issue, travelIssueDetails: row.travel_issue_details, goals: row.goals,
    emergencyName: row.emergency_name, emergencyRelation: row.emergency_relation,
    emergencyPhone: row.emergency_phone, createdAt: row.created_at,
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
 `CREATE TABLE IF NOT EXISTS feedback(id INTEGER PRIMARY KEY AUTOINCREMENT,volunteer_id INTEGER NOT NULL,kind TEXT NOT NULL DEFAULT 'suggestion',message TEXT NOT NULL,created_at TEXT NOT NULL DEFAULT(datetime('now')))`
 ];
 for(const q of stmts) await env.DB.prepare(q).run();
 const cols=(await env.DB.prepare(`PRAGMA table_info(volunteers)`).all()).results.map(r=>r.name);
 for(const [n,t] of [['availability','TEXT'],['has_health_issue','INTEGER DEFAULT 0'],['health_issue_details','TEXT'],['travel_issue','TEXT'],['travel_issue_details','TEXT'],['goals','TEXT'],['id_photo','TEXT'],['personal_photo','TEXT'],['rating','REAL'],['admin_note','TEXT']])
   if(!cols.includes(n)) await env.DB.prepare(`ALTER TABLE volunteers ADD COLUMN ${n} ${t}`).run();
 const acols=(await env.DB.prepare(`PRAGMA table_info(admins)`).all()).results.map(r=>r.name);
 if(!acols.includes('role')) await env.DB.prepare(`ALTER TABLE admins ADD COLUMN role TEXT NOT NULL DEFAULT 'board'`).run();
 if(!acols.includes('committee')) await env.DB.prepare(`ALTER TABLE admins ADD COLUMN committee TEXT`).run();
 await env.DB.prepare(`UPDATE admins SET role='board' WHERE role IS NULL OR role=''`).run();
 const ecols=(await env.DB.prepare(`PRAGMA table_info(events)`).all()).results.map(r=>r.name);
 if(!ecols.includes('end_date')) await env.DB.prepare(`ALTER TABLE events ADD COLUMN end_date TEXT`).run();
 await env.DB.prepare(`UPDATE events SET end_date=date WHERE end_date IS NULL OR end_date=''`).run();
 schemaReady=true;
}
async function eventRows(env, volunteerId=null){
 const {results}=await env.DB.prepare(`SELECT e.*,
  (SELECT COUNT(*) FROM applications a WHERE a.event_id=e.id AND a.status='pending') pendingCount,
  (SELECT COUNT(*) FROM applications a WHERE a.event_id=e.id AND a.status='approved') approvedCount,
  (SELECT status FROM applications a WHERE a.event_id=e.id AND a.volunteer_id=?) myStatus
  FROM events e ORDER BY e.date ASC,e.id DESC`).bind(volunteerId||0).all();
 return results;
}
async function publicHome(env){
 const c=await env.DB.prepare(`SELECT COUNT(*) c,COUNT(DISTINCT committee) committees FROM volunteers WHERE status='approved'`).first();
 const today=new Date().toISOString().slice(0,10);
 return {volunteerCount:c.c,committeeCount:c.committees,upcomingEvents:(await eventRows(env)).filter(e=>(e.end_date||e.date)>=today)};
}
async function volunteerHome(request,env){
 const s=await requireSession(request,env,'volunteer');
 const v=await env.DB.prepare('SELECT * FROM volunteers WHERE id=?').bind(s.subject_id).first();
 const ann=(await env.DB.prepare(`SELECT a.*,EXISTS(SELECT 1 FROM announcement_reads r WHERE r.announcement_id=a.id AND r.volunteer_id=?) isRead FROM announcements a WHERE a.audience='all' OR a.audience=? ORDER BY a.id DESC`).bind(v.id,v.committee).all()).results;
 const polls=(await env.DB.prepare(`SELECT * FROM polls ORDER BY id DESC`).all()).results;
 for(const p of polls){
   p.options=(await env.DB.prepare(`SELECT o.id,o.label,(SELECT COUNT(*) FROM poll_votes v WHERE v.option_id=o.id) votes FROM poll_options o WHERE o.poll_id=? ORDER BY o.id`).bind(p.id).all()).results;
   const mine=await env.DB.prepare('SELECT option_id FROM poll_votes WHERE poll_id=? AND volunteer_id=?').bind(p.id,v.id).first();
   p.myOptionId=mine?.option_id||null;
 }
 return {profile:profile(v),events:await eventRows(env,v.id),announcements:ann,unreadCount:ann.filter(a=>!a.isRead).length,polls};
}
async function approvedVolunteer(request,env){
 const s=await requireSession(request,env,'volunteer');
 const v=await env.DB.prepare('SELECT * FROM volunteers WHERE id=?').bind(s.subject_id).first();
 if(!v) throw httpError('الجلسة انتهت.',401);
 return v;
}
async function applyEvent(request,env){
 const v=await approvedVolunteer(request,env); const b=await body(request);
 if(v.status!=='approved') throw httpError('لازم حسابك يتعتمد الأول قبل التقديم.');
 const e=await env.DB.prepare('SELECT * FROM events WHERE id=?').bind(Number(b.eventId)).first();
 if(!e) throw httpError('الفعالية مش موجودة.',404);
 await env.DB.prepare(`INSERT OR IGNORE INTO applications(event_id,volunteer_id) VALUES(?,?)`).bind(e.id,v.id).run();
 const a=await env.DB.prepare('SELECT status FROM applications WHERE event_id=? AND volunteer_id=?').bind(e.id,v.id).first();
 return {status:a.status};
}
async function cancelEvent(request,env){
 const v=await approvedVolunteer(request,env); const b=await body(request);
 await env.DB.prepare('DELETE FROM applications WHERE event_id=? AND volunteer_id=?').bind(Number(b.eventId),v.id).run();
 return {cancelled:true};
}
async function votePoll(request,env){
 const v=await approvedVolunteer(request,env); const b=await body(request);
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
 const v=await approvedVolunteer(request,env); const b=await body(request);
 const msg=clean(b.message,2000); if(msg.length<3) throw httpError('اكتب اقتراحك أو شكواك.');
 await env.DB.prepare('INSERT INTO feedback(volunteer_id,kind,message) VALUES(?,?,?)').bind(v.id,clean(b.kind,30)||'suggestion',msg).run();
 return {sent:true};
}
async function adminContent(request,env){
 await requireAdmin(request,env);
 const announcements=(await env.DB.prepare('SELECT * FROM announcements ORDER BY id DESC').all()).results;
 const polls=(await env.DB.prepare('SELECT * FROM polls ORDER BY id DESC').all()).results;
 for(const p of polls) p.options=(await env.DB.prepare(`SELECT o.id,o.label,(SELECT COUNT(*) FROM poll_votes v WHERE v.option_id=o.id) votes FROM poll_options o WHERE o.poll_id=?`).bind(p.id).all()).results;
 return {events:await eventRows(env),announcements,polls};
}
async function adminSaveEvent(request,env){
 await requireAdmin(request,env); const b=await body(request);
 const title=clean(b.title,160),kind=clean(b.kind,30),date=clean(b.date,10),endDate=clean(b.end_date,10)||date;
 if(title.length<2||!['convoy','camp','training','activity','meeting','interview'].includes(kind)||!/^\d{4}-\d{2}-\d{2}$/.test(date)||!/^\d{4}-\d{2}-\d{2}$/.test(endDate)) throw httpError('بيانات الفعالية ناقصة.');
 if(endDate<date) throw httpError('تاريخ النهاية لازم يكون بعد تاريخ البداية أو في نفس اليوم.');
 const vals=[title,kind,date,endDate,clean(b.time,40)||null,clean(b.location,200)||null,clean(b.description,2000)||null,b.capacity?Number(b.capacity):null];
 if(b.id) await env.DB.prepare('UPDATE events SET title=?,kind=?,date=?,end_date=?,time=?,location=?,description=?,capacity=? WHERE id=?').bind(...vals,Number(b.id)).run();
 else await env.DB.prepare('INSERT INTO events(title,kind,date,end_date,time,location,description,capacity) VALUES(?,?,?,?,?,?,?,?)').bind(...vals).run();
 return {saved:true};
}
async function adminSaveAnnouncement(request,env){
 await requireAdmin(request,env); const b=await body(request);
 if(clean(b.title,160).length<2||clean(b.body,3000).length<2) throw httpError('اكتب عنوان ونص الإعلان.');
 await env.DB.prepare('INSERT INTO announcements(title,body,audience) VALUES(?,?,?)').bind(clean(b.title,160),clean(b.body,3000),clean(b.audience,80)||'all').run();
 return {saved:true};
}
async function adminCreatePoll(request,env){
 await requireAdmin(request,env); const b=await body(request);
 const options=(Array.isArray(b.options)?b.options:[]).map(x=>clean(x,160)).filter(Boolean).slice(0,6);
 if(clean(b.question,300).length<3||options.length<2) throw httpError('اكتب سؤال واختيارين على الأقل.');
 const r=await env.DB.prepare('INSERT INTO polls(question) VALUES(?)').bind(clean(b.question,300)).run();
 for(const o of options) await env.DB.prepare('INSERT INTO poll_options(poll_id,label) VALUES(?,?)').bind(r.meta.last_row_id,o).run();
 return {saved:true};
}
async function adminPollStatus(request,env){
 await requireAdmin(request,env); const b=await body(request);
 await env.DB.prepare('UPDATE polls SET status=? WHERE id=?').bind(b.status==='closed'?'closed':'open',Number(b.id)).run(); return {saved:true};
}
async function adminDelete(request,env,table){
 await requireAdmin(request,env); const b=await body(request); const id=Number(b.id);
 if(table==='events') await env.DB.prepare('DELETE FROM applications WHERE event_id=?').bind(id).run();
 if(table==='polls'){await env.DB.prepare('DELETE FROM poll_votes WHERE poll_id=?').bind(id).run();await env.DB.prepare('DELETE FROM poll_options WHERE poll_id=?').bind(id).run();}
 if(table==='announcements') await env.DB.prepare('DELETE FROM announcement_reads WHERE announcement_id=?').bind(id).run();
 await env.DB.prepare(`DELETE FROM ${table} WHERE id=?`).bind(id).run(); return {deleted:true};
}
async function adminApplications(request,env,url){
 await requireAdmin(request,env);
 const rows=(await env.DB.prepare(`SELECT a.id,a.status,a.created_at,a.volunteer_id,v.name,v.phone,v.email,v.committee,v.address,v.governorate,v.birth_date,v.college,v.rating,(SELECT COUNT(*) FROM applications pa WHERE pa.volunteer_id=v.id AND pa.status='approved') participation_count FROM applications a JOIN volunteers v ON v.id=a.volunteer_id WHERE a.event_id=? ORDER BY a.id DESC`).bind(Number(url.searchParams.get('eventId'))).all()).results;
 return {applications:rows};
}
async function adminApplicationStatus(request,env){
 await requireAdmin(request,env); const b=await body(request);
 if(!['pending','approved','rejected'].includes(b.status)) throw httpError('حالة غير صحيحة.');
 await env.DB.prepare('UPDATE applications SET status=? WHERE id=?').bind(b.status,Number(b.id)).run(); return {saved:true};
}
async function adminResetPassword(request,env){
 await requireAdmin(request,env); const b=await body(request);
 if(String(b.password||'').length<6) throw httpError('الباسورد المؤقت 6 على الأقل.');
 await env.DB.prepare('UPDATE volunteers SET password_hash=? WHERE id=?').bind(await hashPassword(String(b.password)),Number(b.id)).run();
 await env.DB.prepare(`DELETE FROM sessions WHERE subject_type='volunteer' AND subject_id=?`).bind(Number(b.id)).run();
 return {saved:true};
}
async function adminFeedback(request,env){
 await requireAdmin(request,env);
 return {feedback:(await env.DB.prepare(`SELECT f.*,v.name,v.phone,v.committee FROM feedback f JOIN volunteers v ON v.id=f.volunteer_id ORDER BY f.id DESC LIMIT 500`).all()).results};
}
async function adminExport(request,env){
 await requireAdmin(request,env);
 const volunteers=(await env.DB.prepare(`SELECT id,name,birth_date,phone,email,nationality,governorate,address,college,committee,experience,tshirt,wants_to_learn,heard_from,emergency_name,emergency_relation,emergency_phone,availability,has_health_issue,health_issue_details,travel_issue,travel_issue_details,goals,status,rating,admin_note,created_at,(SELECT COUNT(*) FROM applications a WHERE a.volunteer_id=volunteers.id AND a.status='approved') participation_count FROM volunteers ORDER BY id`).all()).results;
 return {exportedAt:new Date().toISOString(),volunteers,events:await eventRows(env),
 announcements:(await env.DB.prepare('SELECT * FROM announcements').all()).results,
 polls:(await env.DB.prepare('SELECT * FROM polls').all()).results,note:'بدون باسوردات أو هاشات أو صور مستندات'};
}

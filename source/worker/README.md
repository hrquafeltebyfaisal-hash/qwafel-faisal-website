# Cloudflare Workers + D1 — خطوات أسامة وأحمد منصوري

الخطة المجانية تكفي للبداية، ومش محتاجة كارت ائتمان لإنشاء الحساب واستخدام Workers/D1 ضمن حدود الخطة المجانية.

## 1) إنشاء الحساب
1. افتح https://dash.cloudflare.com/sign-up
2. سجّل بإيميل HR، وفعّل الإيميل.
3. لو طلب خطة مدفوعة أو كارت، اختار **Free** وتخطى الإضافة؛ ما تدخلش كارت.

## 2) إنشاء قاعدة D1
1. من لوحة Cloudflare: **Storage & databases → D1 SQL Database → Create database**.
2. الاسم: `qwafel-faisal`.
3. انسخ **Database ID**.
4. في ملف `worker/wrangler.toml` استبدل `REPLACE_WITH_D1_DATABASE_ID` بالـ ID الحقيقي.

## 3) إنشاء الجداول
من صفحة قاعدة D1 افتح **Console**، والصق محتوى `worker/migrations/0001_init.sql` ونفّذه مرة واحدة.

## 4) نشر Worker من GitHub
الأسهل: GitHub Actions الجاهز في `.github/workflows/deploy-worker.yml`.

1. في Cloudflare: **My Profile → API Tokens → Create Token**.
2. استخدم قالب **Edit Cloudflare Workers**، وقيّده على حسابكم.
3. انسخ التوكن مرة واحدة.
4. هات **Account ID** من صفحة الحساب في Cloudflare.
5. في GitHub repo: **Settings → Secrets and variables → Actions → New repository secret**، وضيف:
   - `CLOUDFLARE_API_TOKEN`
   - `CLOUDFLARE_ACCOUNT_ID`
6. من تبويب **Actions** شغّل **Deploy Cloudflare Worker** يدويًا أول مرة.
7. بعد النجاح هيظهر رابط شبه: `https://qwafel-faisal-api.<account>.workers.dev`.

بديل بدون GitHub Actions: من جهاز فيه Node:
```bash
cd source/worker
npx wrangler login
npx wrangler d1 migrations apply qwafel-faisal --remote
npx wrangler deploy
```

## 5) سر إنشاء أول أدمن
1. اختار كلمة سر طويلة عشوائية مؤقتة لعملية الإنشاء، وما تبعتهاش في الشات.
2. في Cloudflare Worker: **Settings → Variables and Secrets → Add → Secret**.
3. الاسم: `ADMIN_BOOTSTRAP_TOKEN`، والقيمة هي الكلمة المؤقتة.
4. اعمل أول أدمن بطلب POST إلى `/api/admin/bootstrap` فيه: `token`, `name`, `email`, `password` (باسورد الأدمن 10 حروف على الأقل).
5. بعد إنشاء الأدمن، احذف Secret `ADMIN_BOOTSTRAP_TOKEN` فورًا. نقطة الإنشاء بتقفل نفسها كمان بعد أول أدمن.

## 6) ربط الموقع
1. حط رابط Worker في `src/config.ts` في `API_BASE_URL` من غير `/` في الآخر.
2. ابنِ الموقع وارفعه على GitHub Pages.
3. جرّب: تسجيل متطوع تجريبي، دخول الأدمن، اعتماد المتطوع، ثم دخول المتطوع ورؤية حالة «مقبول».
4. امسح المتطوع التجريبي من D1 بعد الاختبار.

## ملاحظات
- مفيش خانة ولا رفع لكارنيه الكلية.
- الباسوردات متخزنة PBKDF2 مهششة، والجلسات متخزنة مهششة.
- صفحة الأدمنز داخل الموقع في قسم البوابة، تبويب **الأدمنز**.
- ما تحطش API Token أو باسوردات في الكود أو GitHub؛ الأسرار في GitHub Secrets وCloudflare Secrets بس.

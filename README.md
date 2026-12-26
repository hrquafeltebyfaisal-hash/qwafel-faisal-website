# مصدر نسخة GitHub Pages + Cloudflare

الموقع على GitHub Pages، والتسجيل والدخول والأدمنز بيكلموا Cloudflare Worker
مربوط بقاعدة D1. مفيش خانة ولا رفع لكارنيه الكلية.

- رابط Worker بعد النشر: `src/config.ts`
- كود الـ backend: `worker/src/index.js`
- جداول D1: `worker/migrations/0001_init.sql`
- خطوات حساب Cloudflare المجاني والنشر: `worker/README.md`
- نشر تلقائي من GitHub: `.github/workflows/deploy-worker.yml`

```bash
bun install
bun run build
```

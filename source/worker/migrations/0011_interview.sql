-- نظام انترفيو المتطوعين الجدد: آخر سبت من كل شهر.
-- الجديد interview_status='required' وممنوع يقدم على قافلة/كامب/إيفنت قبل الحضور.
-- القديم اللي حضر قبل كده بيطلب 'skip_pending' والتخطي باعتماد الأدمن بس ('skip_approved').
-- اللي كانوا معتمدين قبل النظام ده 'exempt'، واللي لسه قيد المراجعة 'required'.
ALTER TABLE volunteers ADD COLUMN is_returning_volunteer INTEGER NOT NULL DEFAULT 0;
ALTER TABLE volunteers ADD COLUMN interview_status TEXT NOT NULL DEFAULT 'exempt';
UPDATE volunteers SET interview_status='required' WHERE status='pending';

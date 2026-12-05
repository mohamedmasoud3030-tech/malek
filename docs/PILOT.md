# تشغيل النسخة التجريبية من الصفر (مكتب واحد)

هدف الوثيقة: تشغيل MALEK لعميل تجريبي واحد (مكتب عقاري). مفيش إعادة بناء ولا تغيير معماري.
الأوامر كلها من جذر الريبو. الإصدار المثبت من pnpm هو `10.11.1`.

## 1. تجهيز الجهاز

```bash
pnpm install --frozen-lockfile
pnpm typecheck
pnpm --filter ./malek-app test
```

لو أي أمر فيهم فشل، وقّف. النسخة مش جاهزة للتسليم.

## 2. قاعدة البيانات (Supabase)

- المشروع الحي: `Malek-Plus (live)` (المعرّف nnggcnpcuomwfuupupwg، منطقة ap-southeast-1).
- التحديثات في `supabase/migrations/` (116 ملف وقت كتابة الوثيقة). البيانات المرجعية فقط في `supabase/seed.sql`، ومفيهاش مستخدمين ولا عقود.
- لا تعمل seed تجريبي على مشروع الإنتاج. الأمر `pilot:seed` يرفض كده بنفسه.

### بيانات العرض (على QA أو محلي فقط)

```bash
PILOT_ENVIRONMENT_KIND=qa            # أو local
VITE_SUPABASE_URL=...                # رابط مشروع QA
VITE_SUPABASE_ANON_KEY=...
SUPABASE_SERVICE_ROLE_KEY=...        # سر. من الـvault فقط
PRODUCTION_SUPABASE_PROJECT_REF=nnggcnpcuomwfuupupwg
QA_SUPABASE_PROJECT_REF=...          # مطلوب لو QA
QA_MUTATION_APPROVED=1               # مطلوب لو QA
PILOT_DEMO_EMAIL=...
PILOT_DEMO_PASSWORD=...
pnpm pilot:seed
```

بيعمل مكتب اسمه "مكتب مالك العقاري — نسخة العرض" ببيانات تجريبية.

## 3. تشغيل التطبيق

```bash
VITE_SUPABASE_URL=... VITE_SUPABASE_ANON_KEY=... pnpm --filter ./malek-app dev
```

افتح الرابط واعمل تسجيل دخول بحساب `PILOT_DEMO_EMAIL`.

## 4. تحقق قبل ما العميل يشوف

1. كل الفحوص خضرا على main: CI و Browser Readiness.
2. جرّب بنفسك على الحساب التجريبي: عقار، وحدة، مستأجر، عقد، فاتورة، دفعة، إيصال، تقرير.
3. دور المشاهد (قراءة فقط) لازم يتمنع من أي عملية مالية.
4. أرقام الفواتير والدفعات والتقرير لازم تتطابق (فرق مسموح 0.01).

الخطوات المفصلة والـstop conditions في `docs/SEEDED_STAGING_READINESS_RUNBOOK.md`.

## 5. خطوة واحدة واقفة: ربط Live-DB sync

الحالة: **لم يتم**. آخر تشغيل لـ`Supabase Live Readiness` فشل، و`Production Sync` اتلغى أو معلّق. السبب المرجّح (لم يتأكد): الأسرار دي مش مضبوطة أو مش صالحة في GitHub (Settings > Secrets > Actions). أول حاجة تتعمل تفتح لوج آخر تشغيل وتتأكد.

| السر | بيستخدمه | الصلاحية المطلوبة |
| --- | --- | --- |
| `SUPABASE_READONLY_DB_URL` | supabase-live-readiness.yml | رابط Postgres بمستخدم قراءة فقط على Malek-Plus |
| `SUPABASE_ACCESS_TOKEN` | production-sync وproduction-migrations | توكن Supabase. للـsync لازم صلاحية كتابة على Malek-Plus |
| `SUPABASE_PROJECT_REF` | نفس الاتنين | `nnggcnpcuomwfuupupwg` (مش سر حساس) |
| `SUPABASE_DB_PASSWORD` | production-migrations | باسورد قاعدة البيانات |

بعد الضبط: شغّل `Supabase Live Readiness` من تبويب Actions وتأكد إنه أخضر. محتاج موافقة صاحب الحساب لأن ده سر نشط وتغيير في إعدادات الريبو.

## 6. ممنوع

- النشر على الإنتاج من غير موافقة صريحة.
- تشغيل أي seed أو تعديل بيانات على مشروع الإنتاج.
- تخزين توكنات أو باسوردات في الريبو أو في رسائل.

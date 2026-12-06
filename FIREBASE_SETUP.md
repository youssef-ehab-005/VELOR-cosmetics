# إعداد VELOR على Firebase

المشروع مضبوط على Firebase project: `velor-store-2026-12`، وقاعدة Firestore في `europe-west1`، وتطبيق الويب `VELOR Website`.

## إعداد تسجيل دخول الأدمن

1. افتح [Firebase Console](https://console.firebase.google.com/project/velor-store-2026-12).
2. من **Authentication → Sign-in method** فعّل **Email/Password**.
3. من **Authentication → Users** أنشئ حساب الأدمن بالبريد وكلمة المرور.
4. انسخ UID للحساب.
5. من **Firestore Database → Data** أنشئ مجموعة `admins`، ثم مستندًا يكون معرّفه UID نفسه، ومحتواه `{ "active": true }`.
6. افتح رابط الموقع ثم أضف `#admin` وسجّل الدخول.
7. من لوحة التحكم → الإعدادات أدخل رقم واتساب المتجر الحقيقي بكود الدولة، أرقام فقط وبدون `+` أو مسافات. لن يسمح الموقع بتسجيل طلب قبل ضبط الرقم.

قواعد Firestore تمنع المستخدمين من إنشاء أو تعديل مستندات الأدمن. يمكن إيقاف حساب أدمن بتغيير `active` إلى `false`.

## النشر

ثبّت Node.js وFirebase CLI، ثم من جذر المشروع:

```bash
npm install
npm install -g firebase-tools
firebase login
firebase use velor-store-2026-12
firebase deploy --only firestore:rules,firestore:indexes
firebase deploy --only hosting
```

فعّل Email/Password يدويًا من Authentication Console؛ إعدادات مزودي تسجيل الدخول لا تُنشر عبر `firebase deploy` في هذا المشروع.

## منح صلاحية عبر Custom Claim (اختياري)

بدل مستند `admins/{uid}`، يمكن استخدام Firebase Admin SDK. ضع ملف حساب الخدمة في `scripts/serviceAccountKey.json` محليًا فقط، ولا ترفعه إلى GitHub مطلقًا، ثم شغّل:

```bash
npm install
npm run set-admin -- USER_UID
```

ملف حساب الخدمة مستثنى من Git وFirebase Hosting. لا تشارك محتواه في المحادثات أو المستودعات.

## ملاحظات أمنية

- إعدادات Firebase Web داخل `public/firebase-config.js` ظاهرة للمتصفح بطبيعتها؛ ليست بديلًا عن قواعد Firestore.
- لا تضع مفاتيح Admin SDK أو Service Account في مجلد `public` أو GitHub.
- الطلبات العامة تُقبل من المتجر، لذلك فعّل Firebase App Check من لوحة Firebase قبل الإطلاق العام لتقليل إساءة الاستخدام.
- لا تستخدم بيانات طلبات حقيقية قبل اختبار الصلاحيات ومسار الطلب بالكامل.

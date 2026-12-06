# Ээлж — Цагийн ажил

Монгол хэлтэй, утас болон компьютерт зохицох цагийн ажлын платформ. Next.js 16, React 19, Neon Postgres, Managed Neon Auth, хувийн Vercel Blob ашиглана.

## Боломжууд
- Ажилтан / ажил олгогчийн бүртгэл, имэйл нэвтрэлт, нууц үг сэргээх.
- Ажилтны профайл, цээж зураг, хувийн үнэмлэхний зураг, цалин авах данс, боломжтой төлөв.
- Зар, ангилал, байршил, цалингийн шүүлтүүр; ажилтны хайлт.
- Ажилд хүсэлт → урьдчилгаа баталгаажуулалт → ажилтан сонгох → ажилтан дуусгах → ажил олгогч үнэлэх → админ олголтыг бүртгэх.
- Нийт цалингийн 10% шимтгэл (бүхэл төгрөг рүү доош тоймлоно), үлдсэн дүн ажилтанд.
- Банкны шилжүүлэг гараар хийгдэнэ. Товч дарснаар банкны мөнгө автоматаар шилжихгүй.

## Тохиргоо
Vercel дээр Next.js preset, Node 24, `npm ci`, `npm run build` ашиглана. Neon болон хувийн Blob төсөлд холбогдсон байна.

Шаардлагатай environment variables:
- `DATABASE_URL`
- `NEON_AUTH_BASE_URL`
- `NEON_AUTH_COOKIE_SECRET` — санамсаргүй 32+ тэмдэгт
- `BLOB_READ_WRITE_TOKEN`
- `ADMIN_EMAILS` — таслалаар тусгаарласан админ имэйл; аккаунтын имэйл баталгаажсан үед эрх нээгдэнэ
- `PAYMENT_DETAILS` — хүлээн авах банк, данс, эзэмшигч. Тохируулаагүй үед орлого мэдэгдэхийг хориглоно.

Нууц утгуудыг Git-д оруулахгүй. Neon Auth trusted domains дотор deployment домэйнээ зөвшөөрнө. Хүснэгтүүд эхний API хандалтаар `CREATE TABLE IF NOT EXISTS` ашиглан үүснэ; нэвтрэлтийн Neon схемд өөрчлөлт хийхгүй.

## Хөгжүүлэлт ба шалгалт
`npm ci`, `npm run dev`, `npm run typecheck`, `npm test`, `npm run build`.

Нэг зар нь нэг ажилтан, нэг ээлжид зориулагдсан. Апп дэлгүүрийн Android/iOS хувилбар, SMS, автомат банкны API, цуцлалт ба маргаан шийдэх урсгал дараагийн шатанд хийгдэнэ. Нийтэд арилжааны үйлчилгээ эхлүүлэхийн өмнө Vercel Pro, хувийн мэдээлэл хадгалах бодлого болон үйлчилгээний нөхцөлийг бэлдэнэ.

## Барилгын CV ба PWA
Барилгын 11 мэргэжил, ажилласан жил, ажлын туршлага, боловсрол, ажиллах байршил, боломжтой өдрүүдийг CV-д хадгална. Ажил олгогчид зөвхөн баталгаажсан, боломжтой ажилтны CV-г үзнэ. Хувийн утас, данс, үнэмлэхийг нийтэд харуулахгүй.

`npm run verify:data` нь жинхэнэ Postgres дээр ажлын урсгалын нэг transaction туршилт явуулна. Туршилтын мөрүүд commit-ээс өмнө устдаг; алдаанд бүх transaction rollback хийнэ. Баталгаажаагүй урьдчилгаа, буруу ажилтан/ажил олгогч, эрт болон давхар олголт, олголтын дансны snapshot-ийг шалгана.

PWA нь PNG icon, manifest, service worker, суулгах заавар, offline fallback-тай. API, CV, үнэмлэх, цалингийн мэдээллийг offline cache-д хадгалахгүй. Утасны аппын дэлгүүрт нийтлэх Android/iOS native апп энэ хувилбарын хэсэг биш.

Administrator access: ADMIN_USER_IDS is a server-only comma-separated allowlist of exact Neon Auth user IDs granted by the operator. ADMIN_EMAILS remains a separate allowlist requiring verified email ownership. Names and client-submitted profile roles cannot grant administrator access. Scope account grants to Production unless a separate environment is explicitly authorized.

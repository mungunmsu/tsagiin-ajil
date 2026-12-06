import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import {jobCategories,weekDays} from '@/lib/categories';
import {chooseWorker,finishWork,reviewWork,recordPayout} from '@/lib/workflow-queries.mjs';
import {ensureSchema,sql,session,isAdmin} from '@/lib/db';
export const dynamic='force-dynamic';
const text=(min=1,max=200)=>z.string().trim().min(min).max(max);
const uuid=z.string().uuid();
function out(data:unknown,status=200){return NextResponse.json(data,{status,headers:{'Cache-Control':'no-store'}});}
export async function GET(){try{
 await ensureSchema();const q=sql(),user=await session(),admin=isAdmin(user);
 const [profile]=user?await q`SELECT * FROM profiles WHERE id=${user.id}`:[];
 const [contact]=await q`SELECT value FROM app_settings WHERE key='contact_phone'`;
 const rawJobs=await q`SELECT j.*,p.name as company FROM jobs j JOIN profiles p ON p.id=j.employer_id ORDER BY j.created_at DESC LIMIT 100`;
 const jobs=rawJobs.map(j=>({...j,deposit_ref:admin||j.employer_id===user?.id?j.deposit_ref:undefined}));
 const [stats]=await q`SELECT (SELECT count(*)::int FROM jobs WHERE status='open' AND starts_at>now()) AS jobs,(SELECT count(*)::int FROM profiles WHERE role='worker' AND available AND verified) AS workers`;
 const workers=(profile?.role==='employer'||admin)?await q`SELECT p.id,p.name,p.city,p.skills,p.bio,p.available,p.verified,p.profession,p.experience_years,p.experience,p.education,p.work_locations,p.available_days,(SELECT id FROM documents WHERE owner_id=p.id AND kind='photo' ORDER BY created_at DESC LIMIT 1) as photo_id,(SELECT round(avg(rating),1) FROM assignments WHERE worker_id=p.id AND rating IS NOT NULL) as rating,(SELECT count(*)::int FROM assignments WHERE worker_id=p.id AND rating IS NOT NULL) as reviews FROM profiles p WHERE p.role='worker' AND p.verified AND p.available ORDER BY p.created_at DESC LIMIT 100`:[];
 const applications=user?await q`SELECT a.*,p.name,p.skills,p.verified,j.title FROM applications a JOIN profiles p ON p.id=a.worker_id JOIN jobs j ON j.id=a.job_id WHERE a.worker_id=${user.id} OR j.employer_id=${user.id} OR ${admin} ORDER BY a.created_at DESC LIMIT 200`:[];
 const assignments=user?await q`SELECT a.*,j.title,j.pay,j.employer_id,j.funding,p.name,e.name as company,CASE WHEN ${admin} THEN coalesce(a.payout_bank,p.bank) ELSE NULL END as bank,CASE WHEN ${admin} THEN coalesce(a.payout_account,p.account) ELSE NULL END as account FROM assignments a JOIN jobs j ON j.id=a.job_id JOIN profiles p ON p.id=a.worker_id JOIN profiles e ON e.id=j.employer_id WHERE a.worker_id=${user.id} OR j.employer_id=${user.id} OR ${admin} ORDER BY a.created_at DESC LIMIT 200`:[];
 const profiles=admin?await q`SELECT * FROM profiles ORDER BY created_at DESC LIMIT 200`:[];
 const documents=user?await q`SELECT id,owner_id,kind FROM documents WHERE owner_id=${user.id} OR ${admin} ORDER BY created_at DESC`:[];
 return out({user:user?{id:user.id,name:user.name,email:user.email,emailVerified:user.emailVerified}:null,admin,profile:profile??null,jobs,workers,applications,assignments,profiles,documents,stats,contactPhone:contact?.value??'',paymentDetails:profile?.role==='employer'||admin?process.env.PAYMENT_DETAILS??'': ''});
 }catch(e){console.error('platform read failed',e instanceof Error?`${e.name}: ${e.message.replace(/postgres(?:ql)?:\/\/[^\s]+/g,'[database]').slice(0,600)}`:'unknown');return out({error:'Мэдээлэл ачаалж чадсангүй. Дахин оролдоно уу.'},503);}}
export async function POST(req:NextRequest){try{
 if(req.headers.get('origin')!==new URL(req.url).origin) return out({error:'Хүсэлтийн эх үүсвэр буруу.'},403);
 const user=await session();if(!user)return out({error:'Эхлээд нэвтэрнэ үү.'},401);
 await ensureSchema();const q=sql();const [limit]=await q`INSERT INTO mutation_limits(key) VALUES(${user.id}) ON CONFLICT(key) DO UPDATE SET hits=CASE WHEN mutation_limits.window_start<now()-interval '1 minute' THEN 1 ELSE mutation_limits.hits+1 END,window_start=CASE WHEN mutation_limits.window_start<now()-interval '1 minute' THEN now() ELSE mutation_limits.window_start END RETURNING hits`;
 if(limit.hits>40)return out({error:'Түр хүлээгээд дахин оролдоно уу.'},429);
 if(Number(req.headers.get('content-length')??0)>20000)return out({error:'Мэдээллийн хэмжээ хэтэрсэн.'},413);
 const body=await req.json();const action=text(1,40).parse(body.action);const admin=isAdmin(user);const [p]=await q`SELECT * FROM profiles WHERE id=${user.id}`;
 let rows:unknown[]=[];
 if(action==='contact-settings'){
 if(!admin)return out({error:'Зөвхөн захирлын эрхээр дугаар тохируулна.'},403);
 const phone=z.string().trim().transform(v=>v.replace(/[\s()-]/g,'')).pipe(z.string().regex(/^\+?[0-9]{8,15}$/)).parse(body.phone);
 rows=await q`INSERT INTO app_settings(key,value,updated_by) VALUES('contact_phone',${phone},${user.id}) ON CONFLICT(key) DO UPDATE SET value=excluded.value,updated_by=excluded.updated_by,updated_at=now() RETURNING key`;
 }else if(action==='register-role'){
 const role=z.enum(['worker','employer']).parse(body.role);
 const name=text(2,100).parse(body.name),phone=z.string().regex(/^\+?[0-9]{8,15}$/).parse(body.phone);
 const [photo]=await q`SELECT id FROM documents WHERE owner_id=${user.id} AND kind='photo' LIMIT 1`;
 if(!photo)return out({error:'Цээж зургаа оруулна уу.'},400);
 rows=await q`INSERT INTO profiles(id,email,name,role,phone) VALUES(${user.id},${user.email},${name},${role},${phone}) ON CONFLICT(id) DO NOTHING RETURNING id`;
 if(!rows.length&&p)return out({ok:true});
 }else if(action==='profile'){
 const v=z.object({name:text(2,100),role:z.enum(['worker','employer']),phone:z.string().regex(/^\+?[0-9]{8,15}$/),city:text(2,80),skills:text(0,300),bio:text(0,1000),bank:text(0,100),account:text(0,50),available:z.boolean(),profession:z.enum(jobCategories).or(z.literal('')),experience_years:z.number().int().min(0).max(60),experience:text(0,2000),education:text(0,300),work_locations:text(0,300),available_days:z.array(z.enum(weekDays)).max(7)}).parse(body);
 if(p&&p.role!==v.role)return out({error:'Бүртгэлийн төрлийг өөрчлөх боломжгүй.'},400);
 if(v.role==='worker'){
 if(!v.bank||!v.account||!v.profession||!v.work_locations||!v.available_days.length)return out({error:'Мэргэжил, ажиллах байршил, боломжтой өдрүүд болон цалин авах дансаа бөглөнө үү.'},400);
 const [d]=await q`SELECT count(DISTINCT kind)::int AS n FROM documents WHERE owner_id=${user.id}`;
 if(d.n<3)return out({error:'Цээж зураг, үнэмлэхний урд болон арын зургийг оруулна уу.'},400);}
 rows=await q`INSERT INTO profiles(id,email,name,role,phone,city,skills,bio,bank,account,available,profession,experience_years,experience,education,work_locations,available_days) VALUES(${user.id},${user.email},${v.name},${v.role},${v.phone},${v.city},${v.skills},${v.bio},${v.bank},${v.account},${v.available},${v.profession},${v.experience_years},${v.experience},${v.education},${v.work_locations},${v.available_days}) ON CONFLICT(id) DO UPDATE SET name=excluded.name,phone=excluded.phone,city=excluded.city,skills=excluded.skills,bio=excluded.bio,bank=excluded.bank,account=excluded.account,available=excluded.available,profession=excluded.profession,experience_years=excluded.experience_years,experience=excluded.experience,education=excluded.education,work_locations=excluded.work_locations,available_days=excluded.available_days,verified=CASE WHEN profiles.name<>excluded.name THEN false ELSE profiles.verified END RETURNING id`;
 }else if(action==='availability'){
 if(p?.role!=='worker')return out({error:'Ажилтны эрх шаардлагатай.'},403);
 const available=z.boolean().parse(body.available);if(available&&(!p.profession||!p.work_locations||!p.available_days?.length))return out({error:'Эхлээд CV-ийн мэргэжил, байршил, өдрүүдээ бөглөнө үү.'},400);rows=await q`UPDATE profiles SET available=${available} WHERE id=${user.id} RETURNING id`;
 }else if(action==='job'){
 if(p?.role!=='employer')return out({error:'Ажил олгогчийн эрх шаардлагатай.'},403);
 if(!p.phone)return out({error:'Эхлээд профайлын утасны дугаараа бөглөнө үү.'},400);
 const v=z.object({title:text(4,120),description:text(15,3000),category:z.enum(jobCategories),experience_required:z.number().int().min(0).max(60),location:text(3,200),starts_at:z.string().datetime({offset:true}),hours:z.number().int().min(1).max(24),pay:z.number().int().min(1000).max(10000000)}).parse(body);
 if(new Date(v.starts_at).getTime()<Date.now())return out({error:'Эхлэх цаг ирээдүйд байх ёстой.'},400);
 rows=await q`INSERT INTO jobs(id,employer_id,title,description,category,location,starts_at,hours,pay,experience_required) VALUES(${crypto.randomUUID()},${user.id},${v.title},${v.description},${v.category},${v.location},${v.starts_at},${v.hours},${v.pay},${v.experience_required}) RETURNING id`;
 }else if(action==='apply'){
 if(p?.role!=='worker'||!p.verified||!p.available||!p.profession||!p.bank||!p.account||!p.available_days?.length)return out({error:'Баталгаажсан, ажил хийх боломжтой ажилтан хүсэлт илгээнэ.'},403);
 const id=uuid.parse(body.id);rows=await q`INSERT INTO applications(id,job_id,worker_id) SELECT ${crypto.randomUUID()},id,${user.id} FROM jobs WHERE id=${id} AND status='open' AND starts_at>now() ON CONFLICT(job_id,worker_id) DO NOTHING RETURNING id`;
 }else if(action==='report-deposit'){
 const id=uuid.parse(body.id),ref=text(3,200).parse(body.reference);
 if(!process.env.PAYMENT_DETAILS)return out({error:'Админ хүлээн авах дансаа хараахан тохируулаагүй.'},400);
 rows=await q`UPDATE jobs SET funding='reported',deposit_ref=${ref} WHERE id=${id} AND employer_id=${user.id} AND funding='pending' RETURNING id`;
 }else if(action==='select'){
 const id=uuid.parse(body.id);
 rows=await chooseWorker(q,user.id,id,crypto.randomUUID());
 }else if(action==='invite'){
 const id=uuid.parse(body.id),workerId=text().parse(body.workerId);
 rows=await q`WITH chosen AS (SELECT j.id FROM jobs j,profiles p WHERE j.id=${id} AND j.employer_id=${user.id} AND j.funding='confirmed' AND j.status='open' AND j.starts_at>now() AND p.id=${workerId} AND p.role='worker' AND p.verified AND p.available),added AS(INSERT INTO assignments(id,job_id,worker_id) SELECT ${crypto.randomUUID()},id,${workerId} FROM chosen ON CONFLICT(job_id) DO NOTHING RETURNING job_id) UPDATE jobs SET status='assigned' WHERE id IN(SELECT job_id FROM added) RETURNING id`;
 }else if(action==='finish'){
 const id=uuid.parse(body.id);rows=await finishWork(q,user.id,id);
 }else if(action==='review'){
 const id=uuid.parse(body.id),rating=z.number().int().min(1).max(5).parse(body.rating),review=text(0,1000).parse(body.review);
 rows=await reviewWork(q,user.id,id,rating,review);
 }else if(action==='verify'){
 if(!admin)return out({error:'Админы эрх шаардлагатай.'},403);const id=text().parse(body.id),verified=z.boolean().parse(body.verified);
 rows=await q`UPDATE profiles SET verified=${verified} WHERE id=${id} AND role='worker' AND (NOT ${verified} OR (SELECT count(DISTINCT kind) FROM documents WHERE owner_id=${id})=3) RETURNING id`;
 }else if(action==='confirm-deposit'){
 if(!admin)return out({error:'Админы эрх шаардлагатай.'},403);const id=uuid.parse(body.id);rows=await q`UPDATE jobs SET funding='confirmed' WHERE id=${id} AND funding='reported' RETURNING id`;
 }else if(action==='pay'){
 if(!admin)return out({error:'Админы эрх шаардлагатай.'},403);const id=uuid.parse(body.id),ref=text(3,200).parse(body.reference);
 rows=await recordPayout(q,id,ref);
 }else return out({error:'Танигдаагүй үйлдэл.'},400);
 if(!rows.length)return out({error:'Үйлдэл хийгдсэнгүй. Төлөв өөрчлөгдсөн эсвэл шаардлага хангаагүй байна.'},409);
 await q`INSERT INTO audit_events(actor_id,action,target) VALUES(${user.id},${action},${String(body.id??user.id)})`;
 return out({ok:true});
 }catch(e){if(e instanceof z.ZodError)return out({error:'Мэдээллээ бүрэн, зөв бөглөнө үү.'},400);console.error('platform mutation failed',e instanceof Error?e.name:'unknown');return out({error:'Үйлдэл амжилтгүй. Дахин оролдоно уу.'},500);}}

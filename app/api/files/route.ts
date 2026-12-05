import {NextRequest,NextResponse} from 'next/server';
import {put,del} from '@vercel/blob';
import {ensureSchema,session,sql} from '@/lib/db';
export async function POST(req:NextRequest){
 if(req.headers.get('origin')!==new URL(req.url).origin)return NextResponse.json({error:'Хандалт хориотой.'},{status:403});
 const user=await session();if(!user)return NextResponse.json({error:'Нэвтэрнэ үү.'},{status:401});
 if(Number(req.headers.get('content-length')??0)>3300000)return NextResponse.json({error:'Зураг 3MB-аас бага байна.'},{status:413});
 const form=await req.formData(),file=form.get('file'),kind=form.get('kind');
 if(!(file instanceof File)||!['photo','front','back'].includes(String(kind))||file.size>3*1024*1024||!file.size)return NextResponse.json({error:'Зөв зураг сонгоно уу. Дээд хэмжээ 3MB.'},{status:400});
 const bytes=new Uint8Array(await file.arrayBuffer());
 const isPng=bytes.slice(0,8).join(',')==='137,80,78,71,13,10,26,10';
 const isJpg=bytes[0]===255&&bytes[1]===216&&bytes[2]===255;
 const isWebp=String.fromCharCode(...bytes.slice(0,4))==='RIFF'&&String.fromCharCode(...bytes.slice(8,12))==='WEBP';
 if(!isPng&&!isJpg&&!isWebp)return NextResponse.json({error:'Зөвхөн JPEG, PNG, WebP зураг хүлээн авна.'},{status:400});
 await ensureSchema();const q=sql();const [count]=await q`SELECT count(*)::int AS n FROM documents WHERE owner_id=${user.id} AND created_at>now()-interval '1 hour'`;
 if(count.n>=12)return NextResponse.json({error:'Зураг оруулах хязгаарт хүрлээ. Дараа оролдоно уу.'},{status:429});
 const contentType=isPng?'image/png':isJpg?'image/jpeg':'image/webp';
 const id=crypto.randomUUID();const blob=await put(`profiles/${user.id}/${id}`,Buffer.from(bytes),{access:'private',contentType,addRandomSuffix:true});
 try {await q.transaction([q`INSERT INTO documents(id,owner_id,kind,pathname,content_type) VALUES(${id},${user.id},${String(kind)},${blob.pathname},${contentType})`,q`UPDATE profiles SET verified=false WHERE id=${user.id} AND ${kind!=='photo'}`]);}
 catch{await del(blob.url);return NextResponse.json({error:'Зургийг хадгалж чадсангүй.'},{status:500});}
 return NextResponse.json({id});
}

import {get} from '@vercel/blob';
import {NextResponse} from 'next/server';
import {ensureSchema,session,sql,isAdmin} from '@/lib/db';
export async function GET(_req:Request,{params}:{params:Promise<{id:string}>}){
 const user=await session();if(!user)return new NextResponse(null,{status:401});
 const {id}=await params;if(!/^[0-9a-f-]{36}$/.test(id))return new NextResponse(null,{status:404});
 await ensureSchema();const q=sql();const [d]=await q`SELECT * FROM documents WHERE id=${id}`;
 if(!d)return new NextResponse(null,{status:404});
 if(d.owner_id!==user.id&&!isAdmin(user)){
 const [p]=await q`SELECT role FROM profiles WHERE id=${user.id}`;const [owner]=await q`SELECT verified,available FROM profiles WHERE id=${d.owner_id}`;
 if(d.kind!=='photo'||p?.role!=='employer'||!owner?.verified||!owner?.available)return new NextResponse(null,{status:403});}
 const blob=await get(d.pathname,{access:'private'});if(!blob||blob.statusCode!==200)return new NextResponse(null,{status:404});
 return new NextResponse(blob.stream,{headers:{'Content-Type':d.content_type,'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Content-Disposition':'inline'}});
}

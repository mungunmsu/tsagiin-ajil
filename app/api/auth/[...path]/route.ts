import {getAuth} from '@/lib/auth';
import type {NextRequest} from 'next/server';
type Context={params:Promise<{path:string[]}>};
export async function GET(req:NextRequest,ctx:Context){return getAuth().handler().GET(req,ctx);}
export async function POST(req:NextRequest,ctx:Context){return getAuth().handler().POST(req,ctx);}

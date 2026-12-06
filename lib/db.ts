import 'server-only';
import {hasAdminAccess} from './admin-access.mjs';
import { neon } from '@neondatabase/serverless';
import {schemaStatements} from './schema.mjs';
export function sql(){if(!process.env.DATABASE_URL) throw new Error('Database is not configured');return neon(process.env.DATABASE_URL);}
let ready:Promise<unknown>|undefined;
export function ensureSchema(){
 if(!ready){const q=sql();ready=q.transaction(schemaStatements(q)).catch(e=>{ready=undefined;throw e;});}return ready;
}
export async function session(){const {data}=await (await import('./auth')).getAuth().getSession();return data?.user??null;}
export function isAdmin(user:{id?:string;email?:string;emailVerified?:boolean}|null){return hasAdminAccess(user,{ids:process.env.ADMIN_USER_IDS,emails:process.env.ADMIN_EMAILS});}

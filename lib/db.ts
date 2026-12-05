import 'server-only';
import { neon } from '@neondatabase/serverless';
export function sql(){if(!process.env.DATABASE_URL) throw new Error('Database is not configured');return neon(process.env.DATABASE_URL);}
let ready:Promise<unknown>|undefined;
export function ensureSchema(){
 if(!ready){const q=sql();ready=q.transaction([
 q`SELECT pg_advisory_xact_lock(1644373201)`,
 q`CREATE TABLE IF NOT EXISTS app_settings(key text PRIMARY KEY,value text NOT NULL,updated_by text NOT NULL,updated_at timestamptz NOT NULL DEFAULT now())`,
 q`INSERT INTO app_settings(key,value,updated_by) VALUES('contact_phone','86124095','initial-setup') ON CONFLICT(key) DO NOTHING`,
 q`CREATE TABLE IF NOT EXISTS profiles(id text PRIMARY KEY, email text NOT NULL, name text NOT NULL, role text NOT NULL CHECK(role IN ('worker','employer')), phone text NOT NULL, city text NOT NULL DEFAULT 'Улаанбаатар', skills text NOT NULL DEFAULT '', bio text NOT NULL DEFAULT '', bank text NOT NULL DEFAULT '', account text NOT NULL DEFAULT '', available boolean NOT NULL DEFAULT false, verified boolean NOT NULL DEFAULT false, created_at timestamptz NOT NULL DEFAULT now())`,
 q`CREATE TABLE IF NOT EXISTS documents(id uuid PRIMARY KEY, owner_id text NOT NULL, kind text NOT NULL CHECK(kind IN ('photo','front','back')), pathname text NOT NULL, content_type text NOT NULL, created_at timestamptz NOT NULL DEFAULT now())`,
 q`CREATE TABLE IF NOT EXISTS jobs(id uuid PRIMARY KEY, employer_id text NOT NULL REFERENCES profiles(id), title text NOT NULL, description text NOT NULL, category text NOT NULL, location text NOT NULL, starts_at timestamptz NOT NULL, hours integer NOT NULL CHECK(hours BETWEEN 1 AND 24), pay integer NOT NULL CHECK(pay BETWEEN 1000 AND 10000000), status text NOT NULL DEFAULT 'open' CHECK(status IN ('open','assigned','closed')), funding text NOT NULL DEFAULT 'pending' CHECK(funding IN ('pending','reported','confirmed')), deposit_ref text NOT NULL DEFAULT '', created_at timestamptz NOT NULL DEFAULT now())`,
 q`CREATE TABLE IF NOT EXISTS applications(id uuid PRIMARY KEY, job_id uuid NOT NULL REFERENCES jobs(id), worker_id text NOT NULL REFERENCES profiles(id), created_at timestamptz NOT NULL DEFAULT now(), UNIQUE(job_id, worker_id))`,
 q`CREATE TABLE IF NOT EXISTS assignments(id uuid PRIMARY KEY, job_id uuid NOT NULL UNIQUE REFERENCES jobs(id), worker_id text NOT NULL REFERENCES profiles(id), status text NOT NULL DEFAULT 'selected' CHECK(status IN ('selected','submitted','approved','paid')), rating integer CHECK(rating BETWEEN 1 AND 5), review text NOT NULL DEFAULT '', payout_ref text NOT NULL DEFAULT '', paid_at timestamptz, created_at timestamptz NOT NULL DEFAULT now())`,
 q`CREATE TABLE IF NOT EXISTS audit_events(id bigserial PRIMARY KEY, actor_id text NOT NULL, action text NOT NULL, target text NOT NULL, created_at timestamptz NOT NULL DEFAULT now())`,
 q`CREATE TABLE IF NOT EXISTS mutation_limits(key text PRIMARY KEY, hits integer NOT NULL DEFAULT 1, window_start timestamptz NOT NULL DEFAULT now())`
 ]).catch(e=>{ready=undefined;throw e;});}return ready;
}
export async function session(){const {data}=await (await import('./auth')).getAuth().getSession();return data?.user??null;}
export function isAdmin(user:{email?:string;emailVerified?:boolean}|null){return !!user?.emailVerified&&!!user.email&&(process.env.ADMIN_EMAILS??'').split(',').map(e=>e.trim().toLowerCase()).includes(user.email.toLowerCase());}

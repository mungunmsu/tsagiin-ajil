import Link from 'next/link';
import type {Metadata} from 'next';
import {ArrowLeft,ShieldCheck} from 'lucide-react';
import BrandLogo from '@/components/brand-logo';
import PwaInstall from '@/components/pwa-install';
export const metadata:Metadata={title:'AjilGo апп татах — Android, iPhone'};
export default function InstallPage(){return <div className="app-download-page"><header className="app-download-header"><Link className="brand" href="/" aria-label="AjilGo нүүр"><BrandLogo/></Link><Link className="app-back" href="/"><ArrowLeft size={17}/>Нүүр хуудас</Link></header><main className="app-download-main"><PwaInstall detailed/><p className="app-download-footer"><ShieldCheck size={17}/>Таны бүртгэл веб болон апп дээр ижил.</p></main></div>;}

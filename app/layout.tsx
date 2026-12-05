import type {Metadata} from 'next';
import './globals.css';
export const metadata:Metadata={title:'Ээлж — Цагаа ажил болго',description:'Цагийн ажил хайх, найдвартай ажилтан олох Монгол платформ. Ажил, цаг, боломжоо холбоё.',applicationName:'Ээлж',manifest:'/manifest.webmanifest',robots:{index:false,follow:false}};
export default function Layout({children}:{children:React.ReactNode}){return <html lang="mn"><body>{children}</body></html>}

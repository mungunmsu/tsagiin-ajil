import type {Metadata,Viewport} from 'next';
import './globals.css';
export const metadata:Metadata={title:'AjilGo — Цагаа ажил болго',description:'Барилгын цагийн ажил, өрлөгчин, гагнуурчин, шаварчин болон мэргэжлийн ажилтны платформ.',applicationName:'AjilGo',appleWebApp:{capable:true,statusBarStyle:'default',title:'AjilGo'},icons:{icon:'/icon-192.png',apple:'/icon-180.png'},manifest:'/manifest.webmanifest',robots:{index:false,follow:false}};
export const viewport:Viewport={width:'device-width',initialScale:1,themeColor:'#101b2d',viewportFit:'cover'};
export default function Layout({children}:{children:React.ReactNode}){return <html lang="mn"><body>{children}</body></html>}

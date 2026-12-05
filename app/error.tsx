'use client';
export default function ErrorPage({reset}:{reset:()=>void}){return <main className="auth-page"><h1>Түр алдаа гарлаа</h1><p>Хуудсыг дахин ачаалж үзнэ үү.</p><button onClick={reset}>Дахин оролдох</button></main>}

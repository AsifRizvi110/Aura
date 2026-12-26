import React from 'react'
import {createPortal} from 'react-dom'
import {LockKeyhole, X} from 'lucide-react'

export function OwnerLogin({close}:{close:()=>void}){
  const ref=React.useRef<HTMLDialogElement>(null)
  const title=React.useId()
  React.useLayoutEffect(()=>{
    const el=ref.current!
    el.showModal()
    const previous=document.body.style.overflow
    document.body.style.overflow='hidden'
    return ()=>{document.body.style.overflow=previous}
  },[])
  return createPortal(<dialog ref={ref} aria-labelledby={title} onClose={close}
    onClick={e=>{if(e.target===e.currentTarget)ref.current?.close()}}
    className="m-auto w-[min(92vw,400px)] rounded-2xl border border-[#b5994e]/40 bg-[#111] text-white shadow-2xl backdrop:bg-black/80">
    <section className="p-8 text-center relative">
      <button autoFocus type="button" aria-label="Close" onClick={()=>ref.current?.close()} className="absolute top-4 end-4 p-2 text-zinc-400 hover:text-white"><X size={20}/></button>
      <LockKeyhole size={32} className="mx-auto mb-5 text-[#d4af37]"/>
      <p className="text-xs tracking-widest text-[#dcc27c]">AURA GLOBAL INDUSTRIES</p>
      <h2 id={title} className="font-heading text-2xl font-bold mt-3">Admin Login</h2>
      {import.meta.env.VITE_STATIC_PAGES === "true" ? <a className="block mt-6 p-3 bg-[#e3bf60] text-black rounded" href="https://aura-global-industries-preview-ag26.auraglobal-i-0150.chatgpt.site/">Open secure site and double-click the Aura logo</a> : <>
      <form className="text-start mt-5 space-y-4 text-sm" action="/partner/" method="post" target="_top">
        <label className="block">Email address<input className="mt-1 block w-full rounded-lg bg-black p-3 border border-white/20" dir="ltr" required name="email" autoComplete="username" type="email"/></label>
        <label className="block">Admin password<input className="mt-1 block w-full rounded-lg bg-black p-3 border border-white/20" required name="password" type="password" autoComplete="current-password"/></label>
        <label className="block">Authenticator code<input className="mt-1 block w-full rounded-lg bg-black p-3 border border-white/20" required name="code" dir="ltr" pattern="[0-9]{6}" autoComplete="one-time-code" inputMode="numeric"/></label>
        <button className="w-full rounded-lg bg-[#e3bf60] py-3 text-black font-bold">Sign in</button>
      </form>
      <div className="mt-5 grid gap-3 text-sm text-[#e3bf60]">
        <a target="_top" href="/partner/?setup">First login · Set up account</a>
        <a target="_top" href="/partner/?reset">Forgot password?</a>
      </div></>}
    </section>
  </dialog>,document.body)
}

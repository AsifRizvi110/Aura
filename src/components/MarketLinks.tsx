import {markets} from '../data/markets'
export function MarketLinks(){
 return <nav aria-label="International buying guides" className="mt-8 border-t border-white/15 pt-6">
  <p className="text-xs uppercase tracking-widest text-[#e4c36b] mb-4">International buying guides</p>
  <div className="grid gap-3 sm:grid-cols-3">{Object.entries(markets).map(([slug,g])=>
   <a className="rounded-lg border border-white/15 py-4 px-4 hover:border-[#d4af37] text-sm text-white" key={slug} href={'/blog/'+slug+'/'}>
    <strong className="block mb-1 text-[#e4c36b]">{g.label}</strong><span>{g.title}</span>
   </a>)}</div>
 </nav>
}

// Localize at the React presentation boundary. Never rewrite DOM nodes, form
// data, routes, identifiers, or the underlying product records.
import {useContext} from 'react'
import {jsx as single,jsxs as multiple} from 'react/jsx-runtime'
import {Locale,translate} from './locale'
export {Fragment} from 'react/jsx-runtime'

const labels=['placeholder','alt','title','aria-label','aria-description','label']
const hosts = new Map()
function host(tag){
  if(!hosts.has(tag)){
    function Localized(props){
      const lang=useContext(Locale)
      if(lang==='en'||props.translate==='no')return single(tag,props)
      const next={...props}
      const copy=(s)=>typeof s==='string'?translate(s,lang):s
      for(const label of labels) if(typeof props[label]==='string')next[label]=copy(props[label])
      if(tag==='option' && props.value==null && typeof props.children==='string')next.value=props.children
      if(tag!=='textarea'){
        next.children=Array.isArray(props.children)?props.children.map(copy):copy(props.children)
      }
      return Array.isArray(next.children) ? multiple(tag,next) : single(tag,next)
    }
    Localized.displayName='Locale('+tag+')'
    hosts.set(tag,Localized)
  }
  return hosts.get(tag)
}
const render=fn=>(tag,props,key)=>{
  if(typeof tag==='string' && !['script','style','svg','path','code','pre','canvas'].includes(tag) &&
    (props.children!==undefined || labels.some(k=>k in props)))tag=host(tag)
  return fn(tag,props,key)
}
export const jsx=render(single), jsxs=render(multiple), jsxDEV=jsx

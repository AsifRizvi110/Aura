import {createContext, useContext} from 'react'
import type {LanguageCode} from '../context/LanguageContext'


export const Locale = createContext<LanguageCode>('en')
const tables: Record<string,Record<string,string>> = {}
const loaders={
  ur:()=>import('./ur.json'), ar:()=>import('./ar.json'),
  es:()=>import('./es.json'), de:()=>import('./de.json')
}
export async function loadLanguage(language:string){
 if(language==='en'||!Object.hasOwn(loaders,language)||tables[language])return
 const mod=await loaders[language as keyof typeof loaders]()
 tables[language]=mod.default
}
const keyOf = (s:string) => s.trim().replace(/\s+/g,' ').toLowerCase()
export function translate(source:string, language:LanguageCode):string {
  if(language==='en'||!source||!/[a-z]/i.test(source)) return source
  const key=keyOf(source)
  const table=tables[language]||{}
  const value=Object.hasOwn(table,key) ? table[key] : undefined
  if(source.startsWith('Sample inquiry — ')) return translate('Sample inquiry',language)+' — '+translate(source.slice(17),language)
  if(value) return source.replace(/\S[\s\S]*\S|\S/,()=>value)
  // Generated names, quantities and prompts preserve their variable parts.
  if (source.includes('\n')) return source.split('\n').map(s=>translate(s,language)).join('\n')
  const pieces=source.split(/( · | — |: | \| | • )/)
  if(pieces.length>1) return pieces.map(s=>Object.hasOwn(table,keyOf(s)) ? table[keyOf(s)] : s).join('')
  return source
}
export function useCopy(){
  const language=useContext(Locale)
  return (text:string)=>translate(text,language)
}

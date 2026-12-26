import {useCallback,useLayoutEffect,useRef,useState} from 'react'
import {useLanguage} from './context/LanguageContext'
import {translate} from './i18n/locale'
import routeHeads from './data/routeHeads.json'

type Route=keyof typeof routeHeads
type Change='initial'|'visit'|'restore'
const readRoute=(change:Change)=>({
  path:location.pathname as Route,
  hash:location.hash,
  change,
  scroll:change==='restore'?history.state?.auraScroll:undefined
})

function updateHead(path:Route,language:ReturnType<typeof useLanguage>['currentLanguage']){
  const entry=routeHeads[path]
  if(!entry)return
  document.title=translate(entry.title,language)
  for(const [key,value] of Object.entries(entry.meta)){
    const attr=key.startsWith('og:')?'property':'name'
    document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`)?.setAttribute('content',value)
  }
  document.head.querySelector('link[rel="canonical"]')?.setAttribute('href',entry.meta['og:url'])
  const script=document.head.querySelector('script[type="application/ld+json"]')
  if(script)script.textContent=JSON.stringify({'@context':'https://schema.org','@graph':entry.graph})
}

export function usePageNavigation(){
  const [route,setRoute]=useState(()=>readRoute('initial'))
  const {currentLanguage}=useLanguage()
  const prev=useRef(route.path)
  const navigate=useCallback((href:string)=>{
    const url=new URL(href,location.href)
    if(url.origin!==location.origin||!Object.hasOwn(routeHeads,url.pathname))return
    if(url.href!==location.href){
      history.replaceState({...history.state,auraScroll:window.scrollY},'',location.href)
      history.pushState(null,'',url.href)
    }
    setRoute(readRoute('visit'))
  },[])

  useLayoutEffect(()=>{
    const prior=history.scrollRestoration
    history.scrollRestoration='manual'
    function restore(){
      // The leather gallery manages its own product dialog history.
      if(prev.current==='/leather/'&&location.pathname==='/leather/')return
      setRoute(readRoute('restore'))
    }
    function follow(event:MouseEvent){
      if(event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return
      const a=event.target instanceof Element?event.target.closest<HTMLAnchorElement>('a[href]'):null
      if(!a||a.hasAttribute('download')||(a.target&&a.target!=='_self'))return
      const u=new URL(a.href,location.href)
      if(u.origin!==location.origin||!Object.hasOwn(routeHeads,u.pathname))return
      if(u.hash&&!['/#cap','/#jacket','/manufacturing/#caps','/manufacturing/#leather'].includes(u.pathname+u.hash))return
      event.preventDefault()
      navigate(u.href)
    }
    window.addEventListener('popstate',restore)
    document.addEventListener('click',follow)
    return ()=>{
      history.scrollRestoration=prior
      window.removeEventListener('popstate',restore)
      document.removeEventListener('click',follow)
    }
  },[navigate])
  useLayoutEffect(()=>updateHead(route.path,currentLanguage),[route.path,currentLanguage])
  useLayoutEffect(()=>{
    const switched=prev.current!==route.path
    prev.current=route.path
    const main=document.getElementById('page-content')
    if(switched&&main){
      main.dataset.enter='true'
      main.focus({preventScroll:true})
    }
    const studio=route.path==='/'&&['#cap','#jacket'].includes(route.hash)
    if(route.scroll!==undefined)window.scrollTo({top:route.scroll,behavior:'instant'})
    else if(studio)document.getElementById('cap-customizer-section')?.scrollIntoView({behavior:'instant',block:'start'})
    else if(route.change!=='initial')window.scrollTo({top:0,behavior:'instant'})
  },[route])
  return {...route,navigate}
}

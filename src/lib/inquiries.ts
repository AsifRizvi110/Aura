import emailjs from '@emailjs/browser'
export const ADMIN_EMAIL='auraglobalindustries@gmail.com'
const service='service_aw36x0r'
const ownerTemplate='template_dyz19fg'
const quoteTemplate=import.meta.env?.VITE_EMAILJS_QUOTE_REPLY_TEMPLATE?.trim()
const options={publicKey:'eWmYD7PcYa6ywdX1O'}
export type Inquiry={name:string;email:string;phone:string;message:string;category:string;customization:string;quantity:string}
export type Receipt={reference:string;notification:boolean;status:number}

async function notify(data:Inquiry,reference:string,quote:boolean) {
  const {name,email,phone,message,category,customization,quantity}=data
  const common={full_name:name,name,phone,category,customization,quantity,message,original_inquiry:message,reference}
  await emailjs.send(service,ownerTemplate,{
    ...common,customer_email:email,reply_to:email,email:ADMIN_EMAIL,
    to_email:ADMIN_EMAIL,owner_email:ADMIN_EMAIL
  },options)
  if(quote && quoteTemplate && quoteTemplate!==ownerTemplate){
    // The acknowledgement is independent of the inquiry and admin notification.
    setTimeout(()=>void emailjs.send(service,quoteTemplate,{
      ...common,to_name:name,to_email:email,email,
      ai_reply:'Thank you for contacting Aura Global Industries. We have received your inquiry and will reply shortly.'
    },options).catch(()=>undefined),1200)
  }
}

export async function submitInquiry(data:Inquiry,id:string,quote=false):Promise<Receipt>{
  let reference=''
  const endpoint=import.meta.env?.VITE_STATIC_PAGES==='true'
    ? 'https://aura-global-industries-preview-ag26.auraglobal-i-0150.chatgpt.site/api/inquiries'
    : '/api/inquiries'
  try{
    const response=await fetch(endpoint,{
      credentials:'omit',redirect:'error',
      method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...data,id}),
      signal:AbortSignal.timeout(9000)
    })
    if(response.ok){
      const result=await response.json()
      if(result.saved===true&&result.id===id)reference=id.slice(0,8).toUpperCase()
    }
  }catch{ /* Static deployments can still use the original email service. */ }
  let timer:ReturnType<typeof setTimeout>|undefined
  try{
    await Promise.race([notify(data,reference,quote),new Promise<never>((_,reject)=>{
      timer=setTimeout(()=>reject(new Error('Notification timed out')),reference?4500:12000)
    })])
    return {reference,notification:true,status:200}
  }catch(error){
    const status=Number((error as {status?:number})?.status)||0
    if(!reference)throw new Error('No delivery confirmed')
    return {reference,notification:false,status}
  }finally{clearTimeout(timer)}
}

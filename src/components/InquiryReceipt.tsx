import {ADMIN_EMAIL, type Receipt} from '../lib/inquiries'

export function InquiryReceipt({receipt}:{receipt:Receipt}){
  return <div role="status" className="space-y-3 text-sm text-zinc-300">
    {receipt.reference ? <>
      <p>We received your inquiry in our website inbox.</p>
      <p><span>Reference</span> <b dir="ltr" className="text-[#e0bd62]">#{receipt.reference}</b></p>
      {!receipt.notification && <p className="text-amber-200"><span>Email notification was not confirmed. You do not need to submit again.</span>{receipt.status>0 && <small dir="ltr"> (EmailJS {receipt.status})</small>}</p>}
    </> : <p><span>The email service accepted your message for</span> <b dir="ltr">{ADMIN_EMAIL}</b></p>}
  </div>
}

export function ManualDelivery({body}:{body:string}){
  return <div className="mt-3 flex flex-wrap gap-4 underline text-white">
    <a href={'mailto:'+ADMIN_EMAIL+'?subject=Aura%20Global%20Industries%20Inquiry&body='+encodeURIComponent(body)}>Open email draft</a>
    <a target="_blank" rel="noopener noreferrer" href={'https://wa.me/923421509973?text='+encodeURIComponent(body)}>Open WhatsApp draft</a>
  </div>
}

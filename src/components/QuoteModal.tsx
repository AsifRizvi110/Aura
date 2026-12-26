import {ADMIN_EMAIL, submitInquiry, type Receipt} from '../lib/inquiries'
import {InquiryReceipt,ManualDelivery} from '../components/InquiryReceipt'
import {useCopy} from '../i18n/locale'
import React, { useEffect, useState } from "react";
import { X, CheckCircle2, Send } from "lucide-react";
import { leather } from "../data/leather";

import { PRODUCT_CATEGORIES } from "../data/companyData";

import { AuraLogo } from "./AuraLogo";

interface QuoteModalProps {
  isOpen: boolean;
  onClose: () => void;
  preselectedProduct?: string;
  initialBrief?: string;
}

export const QuoteModal: React.FC<QuoteModalProps> = ({
  isOpen,
  onClose,
  initialBrief = "",
  preselectedProduct = "",
}) => {
  const copy = useCopy();
  const [receipt,setReceipt]=useState<Receipt|null>(null)
  const pending=React.useRef(false)
  const draft=React.useRef({key:'',id:''})


  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [selectedCategory, setSelectedCategory] = useState(
    preselectedProduct || "Baseball Caps",
  );
  const [customizationType, setCustomizationType] =
    useState("3D Puff Embroidery");
  const isLeather = (name: string) =>
    name === "Leather Jacket" ||
    name === "Custom leather project" ||
    leather.some((item) => item.name === name);
  const minimum = isLeather(selectedCategory) ? 100 : 500;
  const [sample, setSample] = useState(false);
  const [count, setCount] = useState("500");
  const quantity = sample ? "Sample inquiry" : count + " pcs";
  const [message, setMessage] = useState("");

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  // Close on Escape key, and lock background scroll while the modal is open
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !pending.current) onClose();
    };

    document.addEventListener("keydown", handleKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [isOpen, onClose]);

  React.useLayoutEffect(() => {
    if (!isOpen) return;
    setSelectedCategory(preselectedProduct || "Baseball Caps");
    const asking =
      initialBrief.startsWith("Sample inquiry") ||
      preselectedProduct === "Cap sample inquiry" ||
      !!preselectedProduct?.startsWith("Uniform:");
    setSample(asking);
    setCount(isLeather(preselectedProduct) ? "100" : "500");
    setMessage(
      copy(initialBrief || (asking ? "Please share sample costs and lead time." : "")),
    );
    setCustomizationType(
      initialBrief || isLeather(preselectedProduct)
        ? "Full Private Label OEM"
        : "3D Puff Embroidery",
    );
    setSubmitted(false);
    setErrorMsg("");
  }, [isOpen, initialBrief, preselectedProduct]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");

    if (!fullName.trim() || !email.trim() || !phone.trim() || !message.trim()) {
      setErrorMsg(
        "Please fill in all required fields (Full Name, Email, Phone, Message).",
      );
      return;
    }

    if (!email.includes("@") || !email.includes(".")) {
      setErrorMsg("Please provide a valid email address.");
      return;
    }

    if (
      !sample &&
      (!Number.isSafeInteger(Number(count)) || Number(count) < minimum)
    ) {
      setErrorMsg(
        "Minimum order: " +
          minimum +
          " pieces. For samples, choose Sample inquiry.",
      );
      return;
    }
    if(pending.current)return
    pending.current=true
    setIsSubmitting(true)
    try {
      const data={name:fullName.trim(),email:email.trim(),phone:phone.trim(),
        message:(sample ? "[Sample inquiry] " : "") + message.trim(),
        category:selectedCategory, customization:customizationType, quantity,
      }
      const key=JSON.stringify(data)
      if(key!==draft.current.key)draft.current={key,id:crypto.randomUUID()}
      const result=await submitInquiry(data,draft.current.id,true)
      setReceipt(result)
      draft.current={key:'',id:''}
      setSubmitted(true)
    } catch {
      setErrorMsg('We could not confirm delivery. Your details are still here. Retry or open a draft and send it yourself.')
    } finally {
      pending.current=false
      setIsSubmitting(false)
    }
  };

  React.useEffect(() => {
    if (errorMsg) document.querySelector('#quote-modal-container [role="alert"]')?.scrollIntoView({block:"nearest"});
  }, [errorMsg]);

  if (!isOpen) return null;
  const handleResetAndClose = () => {
    if(pending.current)return;
    setSubmitted(false);
    setErrorMsg("");

    setFullName("");
    setEmail("");
    setPhone("");
    setSelectedCategory(preselectedProduct || "Baseball Caps");
    setCustomizationType("3D Puff Embroidery");
    setCount("500");
    setSample(false);
    setMessage("");

    onClose();
  };

  return (
    <div
      id="quote-modal-overlay"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-in fade-in duration-200"
      onClick={handleResetAndClose}
    >
      <div
        id="quote-modal-container"
        role="dialog"
        aria-modal="true"
        aria-labelledby="quote-modal-title"
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-2xl bg-[#0F0F0F] border border-white/15 rounded-sm shadow-2xl overflow-hidden text-zinc-200 max-h-[92vh] flex flex-col"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 sm:px-6 py-4 border-b border-white/10 bg-[#0A0A0A]">
          <div className="flex items-center gap-3 min-w-0">
            <AuraLogo size="sm" showTagline={false} />

            <div className="hidden sm:block border-l border-white/10 pl-3">
              <h3
                id="quote-modal-title"
                className="font-heading text-xs font-bold text-white uppercase tracking-wider"
              >
                {sample ? "Sample Inquiry" : "Manufacturing Quote Desk"}
              </h3>
              <p className="text-[10px] text-[#D4AF37] font-mono">
                Nazimabad, Karachi, Pakistan
              </p>
            </div>
          </div>

          <button
            onClick={handleResetAndClose}
            className="p-1.5 rounded-sm bg-zinc-900 hover:bg-zinc-800 text-zinc-400 hover:text-white transition-colors cursor-pointer shrink-0"
            aria-label="Close quote modal"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Modal Content */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-5">
          {submitted ? (
            /* SUCCESS SCREEN */
            <div className="py-6 text-center space-y-4">
              <div className="w-14 h-14 rounded-sm bg-[#D4AF37]/20 border border-[#D4AF37] text-[#D4AF37] flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-7 h-7" aria-hidden="true" />
              </div>

              <h4 className="font-heading text-lg font-bold text-white uppercase tracking-tight">
                Quote Request Submitted
              </h4>

              {receipt && <InquiryReceipt receipt={receipt}/>}
              <div className="pt-3">
                <button
                  onClick={handleResetAndClose}
                  className="sleek-btn-primary px-6 py-2.5 rounded-sm text-xs cursor-pointer"
                >
                  Done
                </button>
              </div>
            </div>
          ) : (
            /* FORM */
            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              {errorMsg && (
                <div
                  role="alert"
                  aria-live="assertive"
                  className="p-3 text-xs bg-red-950/60 border border-red-500/40 text-red-300 rounded-sm"
                >
                  {errorMsg}
                  {errorMsg.startsWith("We could") && <ManualDelivery body={[fullName,email,phone,selectedCategory,quantity,customizationType,message].join("\n")}/>}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="quote-full-name"
                    className="block text-[11px] font-bold uppercase tracking-wider text-zinc-300 mb-1"
                  >
                    Full Name <span className="text-[#D4AF37]">*</span>
                  </label>
                  <input
                    id="quote-full-name"
                    type="text"
                    required
                    autoComplete="name"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="John Doe / Brand Manager"
                    className="w-full px-3 py-2 rounded-sm bg-[#141414] border border-white/15 focus:border-[#D4AF37] focus:outline-none text-xs text-white placeholder:text-zinc-600"
                  />
                </div>

                <div>
                  <label
                    htmlFor="quote-email"
                    className="block text-[11px] font-bold uppercase tracking-wider text-zinc-300 mb-1"
                  >
                    Email Address <span className="text-[#D4AF37]">*</span>
                  </label>
                  <input
                    id="quote-email"
                    type="email"
                    required
                    autoComplete="email"
                    inputMode="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="client@company.com"
                    className="w-full px-3 py-2 rounded-sm bg-[#141414] border border-white/15 focus:border-[#D4AF37] focus:outline-none text-xs text-white placeholder:text-zinc-600"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="quote-phone"
                    className="block text-[11px] font-bold uppercase tracking-wider text-zinc-300 mb-1"
                  >
                    Phone / WhatsApp <span className="text-[#D4AF37]">*</span>
                  </label>
                  <input
                    id="quote-phone"
                    type="tel"
                    required
                    autoComplete="tel"
                    inputMode="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+92 300 1234567"
                    className="w-full px-3 py-2 rounded-sm bg-[#141414] border border-white/15 focus:border-[#D4AF37] focus:outline-none text-xs text-white placeholder:text-zinc-600"
                  />
                </div>

                <div>
                  <label
                    htmlFor="quote-category"
                    className="block text-[11px] font-bold uppercase tracking-wider text-zinc-300 mb-1"
                  >
                    Product / Style
                  </label>
                  <select
                    id="quote-category"
                    value={selectedCategory}
                    onChange={(e) => {
                      const v = e.target.value;
                      if (isLeather(v) !== isLeather(selectedCategory)) {
                        setCount(isLeather(v) ? "100" : "500");
                        setCustomizationType("Full Private Label OEM");
                      }
                      setSelectedCategory(v);
                    }}
                    className="w-full px-3 py-2 rounded-sm bg-[#141414] border border-white/15 focus:border-[#D4AF37] focus:outline-none text-xs text-white"
                  >
                    {preselectedProduct &&
                      !isLeather(preselectedProduct) &&
                      !PRODUCT_CATEGORIES.some(
                        (c) => c.name === preselectedProduct,
                      ) &&
                      preselectedProduct !== "Bespoke OEM Development" && (
                        <option>{preselectedProduct}</option>
                      )}
                    <option value="Leather Jacket">
                      Leather Jacket — Design inquiry
                    </option>
                    <optgroup label="Leather design inquiries">
                      <option>Custom leather project</option>
                      {leather.map((p) => (
                        <option key={p.code} value={p.name}>
                          {p.name}
                        </option>
                      ))}
                    </optgroup>
                    {PRODUCT_CATEGORIES.map((cat) => (
                      <option
                        key={cat.id}
                        value={cat.name}
                        className="bg-[#141414] text-white"
                      >
                        {cat.name}
                      </option>
                    ))}
                    <option
                      value="Bespoke OEM Development"
                      className="bg-[#141414] text-white"
                    >
                      Bespoke OEM Custom Design
                    </option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="quote-customization"
                    className="block text-[11px] font-bold uppercase tracking-wider text-zinc-300 mb-1"
                  >
                    Customization Needed
                  </label>
                  <select
                    id="quote-customization"
                    value={customizationType}
                    onChange={(e) => setCustomizationType(e.target.value)}
                    className="w-full px-3 py-2 rounded-sm bg-[#141414] border border-white/15 focus:border-[#D4AF37] focus:outline-none text-xs text-white"
                  >
                    <option>Embossed or debossed logo</option>
                    <option>Foil stamping</option>
                    <option>Custom hardware</option>
                    <option>Sample without branding</option>
                    <option value="3D Puff Embroidery">
                      3D Puff Embroidery
                    </option>
                    <option value="Flat Embroidery">
                      Flat Needle Embroidery
                    </option>
                    <option value="Screen Print / Silicone">
                      Screen / 3D Silicone Print
                    </option>
                    <option value="Woven Patch">Woven Merrowed Patch</option>
                    <option value="Laser Perforations">
                      Laser Perforations & Sports
                    </option>
                    <option value="Full Private Label OEM">
                      Full Private Label Package
                    </option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="request-type"
                    className="block text-[11px] font-bold uppercase tracking-wider text-zinc-300 mb-1"
                  >
                    Request type
                  </label>
                  <select
                    id="request-type"
                    className="w-full px-3 py-2 rounded-sm bg-[#141414] border border-white/15 text-xs text-white"
                    value={sample ? "sample" : "bulk"}
                    onChange={(e) => { const next = e.target.value === "sample"; setSample(next); if (!next && (message === copy("Please share sample costs and lead time.") || (message === copy(initialBrief) && initialBrief.startsWith("Sample inquiry")))) setMessage(""); }}
                  >
                    <option value="bulk">
                      Bulk order · Minimum {minimum} pieces
                    </option>
                    <option value="sample">Sample inquiry</option>
                  </select>
                  {sample ? (
                    <p className="text-xs mt-2 text-[#e0bd62]">
                      Ask about sample cost and delivery without placing a bulk
                      order.
                    </p>
                  ) : (
                    <label className="block mt-2 text-xs">
                      Quantity in pieces
                      <input
                        className="w-full mt-1 px-3 py-2 bg-[#141414] border border-white/15"
                        id="quote-quantity"
                        type="number"
                        min={minimum}
                        step="1"
                        required
                        value={count}
                        onChange={(e) => setCount(e.target.value)}
                      />
                    </label>
                  )}
                </div>
              </div>

              <div>
                <label
                  htmlFor="quote-message"
                  className="block text-[11px] font-bold uppercase tracking-wider text-zinc-300 mb-1"
                >
                  Project Details / Message{" "}
                  <span className="text-[#D4AF37]">*</span>
                </label>
                <textarea
                  id="quote-message"
                  required
                  rows={3}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Describe the style, materials, logo placement and delivery destination..."
                  className="w-full px-3 py-2 rounded-sm bg-[#141414] border border-white/15 focus:border-[#D4AF37] focus:outline-none text-xs text-white placeholder:text-zinc-600 resize-none"
                />
              </div>

              <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                <p className="hidden sm:block text-[10px] text-zinc-500 font-mono">
                  DISPATCH:{" "}
                  <span className="text-[#D4AF37]">{ADMIN_EMAIL}</span>
                </p>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full sm:w-auto sleek-btn-primary px-6 py-2.5 rounded-sm text-xs flex items-center justify-center gap-2 cursor-pointer shadow-lg disabled:opacity-50"
                >
                  {isSubmitting ? (
                    <span>Generating Response & Sending...</span>
                  ) : (
                    <>
                      <span>
                        {sample
                          ? "Send Sample Inquiry"
                          : "Submit Quote Request"}
                      </span>
                      <Send className="w-3.5 h-3.5" aria-hidden="true" />
                    </>
                  )}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

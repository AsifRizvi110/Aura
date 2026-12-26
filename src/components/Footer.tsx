import React, { useState } from 'react';
import { PageId } from '../types';
import { AuraLogo } from './AuraLogo';
import { SocialLinks } from './SocialLinks';
import {
  Mail,
  MapPin,
  ArrowRight,
  ShieldCheck,
  Globe2,
  User
} from 'lucide-react';

interface FooterProps {
  onNavigate: (page: PageId) => void;
  onOpenQuoteModal: () => void;
}

// Partner Profile Image Component with Graceful Fallback
const PartnerAvatar: React.FC<{ src: string; alt: string; initials: string }> = ({ src, alt, initials }) => {
  const [hasError, setHasError] = useState(false);

  return (
    <div className="relative w-12 h-12 rounded-xl overflow-hidden shrink-0 border border-[#D4AF37]/40 bg-zinc-900 shadow-md flex items-center justify-center group-hover:border-[#D4AF37] transition-all">
      {!hasError ? (
        <img
          src={src}
          alt={alt}
          onError={() => setHasError(true)}
          className="w-full h-full object-cover object-top"
          loading="lazy"
          decoding="async"
          width={48}
          height={48}
        />
      ) : (
        <div
          className="w-full h-full flex items-center justify-center bg-zinc-900 text-[#D4AF37] font-bold text-xs tracking-widest font-mono"
          role="img"
          aria-label={alt}
        >
          {initials}
        </div>
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent pointer-events-none" />
    </div>
  );
};

export const Footer: React.FC<FooterProps> = ({ onNavigate, onOpenQuoteModal }) => {
  const handleNav = (page: PageId) => {
    onNavigate(page);

  };

  return (
    <footer id="main-footer" className="bg-[#0A0A0A] border-t border-white/10 text-zinc-400 relative overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 lg:gap-8">
          {/* Brand Col */}
          <div className="lg:col-span-4 space-y-4">
            <AuraLogo size="md" showTagline={true} onClick={() => handleNav('home')} />
            <p className="text-xs text-zinc-400 leading-relaxed max-w-sm pt-2">
              <strong className="text-white font-medium">Aura Global Industries</strong> manufactures custom caps in Karachi, Pakistan, and develops designs for leather jackets, bags, wallets and accessories. Contact us for samples and bulk inquiries.
            </p>

            <div className="flex items-center gap-3 pt-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-sm bg-zinc-900 border border-[#D4AF37]/30 text-[10px] uppercase tracking-wider text-[#D4AF37] font-semibold">
                <Globe2 className="w-3 h-3" /> Export Ready
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-sm bg-zinc-900 border border-white/10 text-[10px] uppercase tracking-wider text-zinc-300">
                <ShieldCheck className="w-3 h-3 text-[#D4AF37]" /> Quality Assured
              </span>
            </div>
          </div>

          {/* Quick Links */}
          <div className="lg:col-span-2 space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-[0.2em] text-white font-heading">
              Quick Links
            </h4>
            <ul className="space-y-2 text-xs uppercase tracking-wider font-medium">
              <li>
                <button
                  onClick={() => handleNav('home')}
                  aria-label="Go to Home page"
                  className="hover:text-[#D4AF37] transition-colors flex items-center gap-1.5 group cursor-pointer"
                >
                  <ArrowRight className="w-3 h-3 text-[#D4AF37] opacity-0 group-hover:opacity-100 transition-opacity" />
                  Home
                </button>
              </li>
              <li>
                <button
                  onClick={() => handleNav('products')}
                  aria-label="Go to Products page"
                  className="hover:text-[#D4AF37] transition-colors flex items-center gap-1.5 group cursor-pointer"
                >
                  <ArrowRight className="w-3 h-3 text-[#D4AF37] opacity-0 group-hover:opacity-100 transition-opacity" />
                  Products
                </button>
              </li>
              <li>
                <button
                  onClick={() => handleNav('manufacturing')}
                  aria-label="Go to Manufacturing page"
                  className="hover:text-[#D4AF37] transition-colors flex items-center gap-1.5 group cursor-pointer"
                >
                  <ArrowRight className="w-3 h-3 text-[#D4AF37] opacity-0 group-hover:opacity-100 transition-opacity" />
                  Manufacturing
                </button>
              </li>
              <li>
                <button
                  onClick={() => handleNav('about')}
                  aria-label="Go to About Us page"
                  className="hover:text-[#D4AF37] transition-colors flex items-center gap-1.5 group cursor-pointer"
                >
                  <ArrowRight className="w-3 h-3 text-[#D4AF37] opacity-0 group-hover:opacity-100 transition-opacity" />
                  About Us
                </button>
              </li>
              <li>
                <button
                  onClick={() => handleNav('contact')}
                  aria-label="Go to Contact page"
                  className="hover:text-[#D4AF37] transition-colors flex items-center gap-1.5 group cursor-pointer"
                >
                  <ArrowRight className="w-3 h-3 text-[#D4AF37] opacity-0 group-hover:opacity-100 transition-opacity" />
                  Contact
                </button>
              </li>
            </ul>
          </div>

          {/* Partners Information with Images */}
          <div className="lg:col-span-3 space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-[0.2em] text-white font-heading">
              Executive Partners
            </h4>
            <div className="space-y-3">
              {/* Syed Hashim Hussain Rizvi */}
              <div className="p-3 rounded-2xl bg-zinc-900/80 border border-white/5 hover:border-[#D4AF37]/30 transition-all flex items-center gap-3.5 group">
                <PartnerAvatar
                  src="/images/hashim.jpg"
                  alt="Syed Hashim Hussain Rizvi, Partner at Aura Global Industries, Strategic Operations & Global Export Relations"
                  initials="HR"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold text-white uppercase tracking-wider truncate">
                    Syed Hashim Hussain Rizvi
                  </p>
                  <p className="text-[11px] text-[#D4AF37] font-semibold">Partner</p>
                  <p className="text-[10px] text-zinc-400 mt-0.5 leading-tight line-clamp-2">
                    Strategic Operations & Global Export Relations
                  </p>
                </div>
              </div>

              {/* Syed Masoom Raza */}
              <div className="p-3 rounded-2xl bg-zinc-900/80 border border-white/5 hover:border-[#D4AF37]/30 transition-all flex items-center gap-3.5 group">
                <PartnerAvatar
                  src="/images/masoom.jpeg"
                  alt="Syed Masoom Raza, Partner at Aura Global Industries, Technical Manufacturing & Quality Engineering"
                  initials="MR"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold text-white uppercase tracking-wider truncate">
                    Syed Masoom Raza
                  </p>
                  <p className="text-[11px] text-[#D4AF37] font-semibold">Partner</p>
                  <p className="text-[10px] text-zinc-400 mt-0.5 leading-tight line-clamp-2">
                    Technical Manufacturing & Quality Engineering
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Contact & Factory Location */}
          <div className="lg:col-span-3 space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-[0.2em] text-white font-heading">
              Factory Hub
            </h4>
            <div className="space-y-2.5 text-xs">
              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-[#D4AF37] shrink-0 mt-0.5" />
                <div>
                  <p className="text-white font-medium">Nazimabad, Karachi, Pakistan</p>
                  <p className="text-[11px] text-zinc-500">Hub of Headwear Manufacturing</p>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <Mail className="w-4 h-4 text-[#D4AF37] shrink-0 mt-0.5" />
                <div>
                  <a
                    href="mailto:Info@auraglobalindustries.com"
                    className="text-zinc-200 hover:text-[#D4AF37] transition-colors break-all"
                  >
                    Info@auraglobalindustries.com
                  </a>
                  <p className="text-[11px] text-zinc-500">Official B2B Inquiries</p>
                </div>
              </div>

              <div className="pt-2">
                <button
                  id="footer-quote-btn"
                  onClick={onOpenQuoteModal}
                  aria-label="Request a custom production quote"
                  className="w-full sleek-btn-primary py-2.5 px-4 rounded-sm flex items-center justify-center gap-2 cursor-pointer shadow-md"
                >
                  <span>Request Custom Production</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Social Links */}
            <div className="pt-2 space-y-1.5">
              <span className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest block">
                Official Channels
              </span>
              <SocialLinks variant="compact" />
            </div>
          </div>
        </div>

        <nav aria-label="Buyer guides" className="flex gap-x-6 gap-y-3 flex-wrap text-xs text-zinc-300 mt-10">
          <a href="/products/">Custom Caps</a>
          <a href="/manufacturing/">Manufacturing</a>
          <a href="/tactical-headwear/">Tactical Headwear</a>
          <a href="/about/">About</a>
          <a href="/contact/">Contact</a>
          <a href="/blog/">Blog</a>
          <a href="/leather/">Leather collection</a>
          <button className="text-[#d4af37]" onClick={()=>onNavigate('customizer')}>Design a cap in 3D</button>
          <button className="text-[#d4af37]" onClick={()=>onNavigate('jacket')}>Design a jacket in 3D</button>
          <a href="/sampling-ordering/">Sampling and ordering</a>
          <a href="/shipping-export/">Shipping and export</a>
          <a href="/blog/compare-wholesale-cap-quotes/">Compare cap quotes</a>
          <a href="/blog/private-label-cap-order-brief/">Private-label order brief</a>
        </nav>
        {/* Bottom Row */}
        <div className="mt-12 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4 text-[10px] uppercase tracking-widest text-zinc-500 text-center sm:text-left">
          <p>© 2026 Aura Global Industries. All Rights Reserved.</p>
          <div className="flex flex-col sm:flex-row items-center gap-2 sm:gap-4">
            <a href="mailto:auraglobalindustries@gmail.com" className="hover:text-white transition-colors break-all">
              Info@auraglobalindustries.com

            </a>
            <span className="hidden sm:inline">•</span>
            <span>Nazimabad, Karachi, Pakistan</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
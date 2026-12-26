import {ManufacturingMenu} from './ManufacturingMenu';
import React, { useState, useEffect } from 'react';
import { PageId } from '../types';
import { AuraLogo } from './AuraLogo';
import { LanguageSwitcher } from './LanguageSwitcher';
import { SocialLinks } from './SocialLinks';
import { useLanguage } from '../context/LanguageContext';
import { Menu, X, ArrowUpRight, Mail, MapPin } from 'lucide-react';

interface NavbarProps {
  currentPage: PageId;
  onNavigate: (page: PageId) => void;
  onOpenQuoteModal: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentPage,
  onNavigate,
  onOpenQuoteModal
}) => {
  const { t, currentLanguage } = useLanguage();
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // ✅ Fixed Type Definition & Labels
 const navItems: { id: PageId; labelKey: string; defaultLabel: string }[] = [
  { id: 'home', labelKey: 'nav.home', defaultLabel: 'Home' },
  { id: 'products', labelKey: 'nav.products', defaultLabel: 'Products' },
  { id: 'leather', labelKey:'nav.leather', defaultLabel:'Leather' },
  { id: 'jacket', labelKey:'nav.jacket', defaultLabel:'3D Jacket' },
  { id: 'tactical', labelKey: 'nav.tactical', defaultLabel: 'Tactical Headwear' },
  { id: 'manufacturing', labelKey: 'nav.manufacturing', defaultLabel: 'Manufacturing' },
  { id: 'about', labelKey: 'nav.about', defaultLabel: 'About' },
  { id: 'contact', labelKey: 'nav.contact', defaultLabel: 'Contact' },
  { id: 'blog', labelKey: 'nav.blog', defaultLabel: 'Blog' }
];

  const handleNavClick = (pageId: PageId) => {
    onNavigate(pageId);
    setMobileMenuOpen(false);

  };

  return (
    <header
      id="main-navigation-header"
      className={`fixed top-0 left-0 right-0 z-50 transition-colors duration-150 border-b ${
        isScrolled
          ? 'bg-[#0F0F0F]/95 backdrop-blur-md border-white/10 py-3.5 shadow-2xl'
          : 'bg-[#0F0F0F] border-white/10 py-3.5'
      }`}
    >
      {/* Top Micro-Bar for Export Manufacturing Credibility */}
      <div className="hidden lg:block border-b border-white/5 pb-2 mb-2 text-[11px] text-zinc-400">
        <div className="max-w-7xl mx-auto px-6 flex justify-between items-center">
          <div className="flex items-center gap-6">
            <span className="flex items-center gap-1.5 text-zinc-300">
              <MapPin className="w-3.5 h-3.5 text-[#D4AF37]" aria-hidden="true" />
              <span className="text-white font-medium">{t('nav.factoryLocation', 'Factory: Nazimabad, Karachi, Pakistan')}</span>
            </span>
            <span className="text-zinc-700" aria-hidden="true">|</span>
            <span className="text-zinc-400 uppercase tracking-widest text-[10px]">{t('nav.tagline', 'Cap Manufacturer & Exporter')}</span>
          </div>

          <div className="flex items-center gap-4">
            <a
              href="mailto:Info@auraglobalindustries.com"
              className="flex items-center gap-1.5 hover:text-[#D4AF37] transition-colors"
            >
              <Mail className="w-3.5 h-3.5 text-[#D4AF37]" aria-hidden="true" />
              Info@auraglobalindustries.com
            </a>
            <span className="text-zinc-700" aria-hidden="true">|</span>
            <SocialLinks variant="compact" />
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 flex items-center justify-between">
        {/* Company Logo */}
        <AuraLogo
          size="md"
          showTagline={true}
          onClick={() => handleNavClick('home')}
        />

        {/* Desktop Navigation Links */}
        <nav className="hidden xl:flex items-center gap-3 text-[11px] whitespace-nowrap font-semibold uppercase tracking-wider" aria-label="Primary navigation">
          {navItems.map((item) => {
            const isActive = currentPage === item.id;
            if(item.id==='jacket') return <React.Fragment key="studio"><ManufacturingMenu studio={onNavigate} active={currentPage==='home' && ['#cap','#jacket'].includes(location.hash)} onChoose={()=>setMobileMenuOpen(false)}/></React.Fragment>;
            if(item.id==='manufacturing')return <React.Fragment key={item.id}><ManufacturingMenu active={isActive} onChoose={()=>setMobileMenuOpen(false)}/></React.Fragment>;
            return (
              <button
                key={item.id}
                id={`nav-link-${item.id}`}
                onClick={() => handleNavClick(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`transition-colors cursor-pointer relative py-1 ${
                  isActive
                    ? 'text-white'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                {t(item.labelKey, item.defaultLabel)}
                {isActive && (
                  <span className="absolute -bottom-1 left-0 right-0 h-[2px] bg-[#D4AF37]" aria-hidden="true" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Desktop CTA & Language Switcher Toggle */}
        <div className="hidden xl:flex items-center gap-3">
          <LanguageSwitcher />

          <button
            id="nav-get-quote-btn"
            onClick={onOpenQuoteModal}
            aria-label="Request a custom production quote"
            className="sleek-btn-white px-5 py-2 rounded-sm hover:bg-[#D4AF37] hover:text-white transition-all cursor-pointer flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider"
          >
            <span>{t('nav.getQuote', 'Get a Quote')}</span>
            <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>

        {/* Mobile Controls (Language Switcher + Quote + Hamburger) */}
        <div className="flex xl:hidden items-center gap-2">
          <LanguageSwitcher />

          <button
            id="mobile-quote-btn"
            onClick={onOpenQuoteModal}
            aria-label="Request a custom production quote"
            className="sleek-btn-primary px-2.5 py-1.5 rounded-sm text-[10px] uppercase font-bold"
          >
            {currentLanguage==='en' ? 'Quote' : ({ur:'قیمت',ar:'السعر',de:'Angebot',es:'Precio'})[currentLanguage]}
          </button>

          <button
            id="mobile-menu-toggle"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-2 rounded-sm bg-zinc-900 border border-white/10 text-zinc-200 hover:text-white cursor-pointer"
            aria-label={mobileMenuOpen ? 'Close mobile menu' : 'Open mobile menu'}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-navigation-drawer"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" aria-hidden="true" /> : <Menu className="w-5 h-5" aria-hidden="true" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <nav
          id="mobile-navigation-drawer" style={{maxHeight:"77dvh",overflowY:"auto"}}
          aria-label="Mobile navigation"
          className="xl:hidden bg-[#0A0A0A] border-b border-white/10 px-6 py-6 space-y-4 shadow-2xl animate-in fade-in slide-in-from-top-4 duration-200"
        >
          <div className="flex flex-col space-y-2">
            {navItems.map((item) => {
              const isActive = currentPage === item.id;
              if(item.id==='jacket') return <React.Fragment key="studio"><ManufacturingMenu mobile studio={onNavigate} active={currentPage==='home' && ['#cap','#jacket'].includes(location.hash)} onChoose={()=>setMobileMenuOpen(false)}/></React.Fragment>;
            if(item.id==='manufacturing')return <React.Fragment key={item.id}><ManufacturingMenu mobile active={isActive} onChoose={()=>setMobileMenuOpen(false)}/></React.Fragment>;
              return (
                <button
                  key={item.id}
                  onClick={() => handleNavClick(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`w-full text-left px-4 py-3 rounded-sm text-sm uppercase tracking-wider font-semibold transition-colors ${
                    isActive
                      ? 'bg-[#D4AF37]/10 text-[#D4AF37] border-l-2 border-[#D4AF37]'
                      : 'text-zinc-300 hover:bg-zinc-900 hover:text-white'
                  }`}
                >
                  {t(item.labelKey, item.defaultLabel)}
                </button>
              );
            })}
          </div>

          <div className="pt-4 border-t border-white/10 space-y-3">
            <button
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenQuoteModal();
              }}
              aria-label="Request a custom production quote"
              className="w-full sleek-btn-primary py-3 rounded-sm text-center font-bold text-xs flex items-center justify-center gap-2"
            >
              <span>{t('nav.getQuote', 'Get a Custom Quote')}</span>
              <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
            </button>

            <div className="text-xs text-zinc-400 space-y-1.5 pt-2">
              <p className="flex items-center gap-2">
                <MapPin className="w-3.5 h-3.5 text-[#D4AF37]" aria-hidden="true" />
                Nazimabad, Karachi, Pakistan
              </p>
              <p className="flex items-center gap-2">
                <Mail className="w-3.5 h-3.5 text-[#D4AF37]" aria-hidden="true" />
                auraglobalindustries@gmail.com
              </p>
            </div>
          </div>
        </nav>
      )}
    </header>
  );
};
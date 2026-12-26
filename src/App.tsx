/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { PageId, ProductItem } from "./types";
import { Navbar } from "./components/Navbar";
import { Footer } from "./components/Footer";
import { QuoteModal } from "./components/QuoteModal";
import { ProductDetailModal } from "./components/ProductDetailModal";
import { ParticlesBackground } from "./components/ParticlesBackground";
import { ToastProvider } from "./context/ToastContext";
import { LanguageProvider } from "./context/LanguageContext";
import { ToastContainer } from "./components/Toast";
import { WhatsAppButton } from "./components/WhatsAppButton";

import { OrderGuide } from "./pages/OrderGuide";
import { LeatherPage } from "./pages/LeatherPage";
import { HomePage } from "./pages/HomePage";
import { ProductsPage } from "./pages/ProductsPage";
import { ManufacturingPage } from "./pages/ManufacturingPage";
import { AboutPage } from "./pages/AboutPage";
import { ContactPage } from "./pages/ContactPage";
import { TacticalHeadwearPage } from "./pages/TacticalHeadwearPage";
import { BlogPage } from "./pages/BlogPage";

import {usePageNavigation} from "./navigation";

function AppContent() {
  const {path,hash,navigate}=usePageNavigation();
  const currentPage:PageId = (
    (
      {
        "sampling-ordering": "sampling-ordering",
        "shipping-export": "shipping-export",
        leather: "leather",
        manufacturing: "manufacturing",
        products: "products",
        about: "about",
        contact: "contact",
        blog: "blog",
        "tactical-headwear": "tactical",
      } as Record<string, PageId>
    )[path.split("/")[1]] || "home"
  );
  const leatherArticle = currentPage === "blog" && location.pathname.startsWith("/blog/leather-");
  const leatherTour =
    currentPage === "manufacturing" && hash === "#leather";
  const [brief, setBrief] = useState("");
  const studio=hash==='#jacket'?'jacket':'cap'
  const openStudio=(kind:string)=>navigate('/#'+kind)

  const selectedCategoryFilter = new URLSearchParams(location.search).get("category") || "all";

  const [quoteModalOpen, setQuoteModalOpen] = useState(false);
  const [quotePreselectedProduct, setQuotePreselectedProduct] =
    useState<string>("");

  const [selectedProductForModal, setSelectedProductForModal] =
    useState<ProductItem | null>(null);

  const handleNavigate = (page: PageId) => {
    if(page==='jacket'||page==='customizer')return openStudio(page==='jacket'?'jacket':'cap')
    if(page==='manufacturing')return navigate('/manufacturing/'+(currentPage==='leather'?'#leather':currentPage==='manufacturing'?hash:''))
    navigate(page==='home'?'/':page==='tactical'?'/tactical-headwear/':'/'+page+'/')
  };

  const handleOpenQuoteModal = (productName?: string, details = "") => {
    setBrief(details);
    setQuotePreselectedProduct(productName || "");
    setQuoteModalOpen(true);
  };

  const handleCategorySelectFromHome = (categorySlug: string) => {
    navigate('/products/'+(categorySlug==='all'?'':'?category='+encodeURIComponent(categorySlug)))
  };

  const handleOpenProductDetail = (product: ProductItem) => {
    setSelectedProductForModal(product);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#0A0A0A] text-[#E5E5E5] font-sans antialiased selection:bg-[#D4AF37] selection:text-white relative">
      {/* Background Particles */}
      <ParticlesBackground id="particles-js" />

      {/* =========================================================
          TOP NAVBAR
      ========================================================= */}
      <Navbar
        currentPage={currentPage}
        onNavigate={handleNavigate}
        onOpenQuoteModal={() =>
          currentPage === "leather" || leatherArticle || leatherTour || (currentPage === "home" && location.hash === "#jacket")
            ? handleOpenQuoteModal(
                "Custom leather project",
                "Please confirm availability for my leather design.",
              )
            : handleOpenQuoteModal()
        }
      />

      {/* =========================================================
          MAIN PAGE
      ========================================================= */}
      <main key={path} id="page-content" tabIndex={-1} className="flex-grow relative z-10 outline-none">
        {(currentPage === "sampling-ordering" ||
          currentPage === "shipping-export") && (
          <OrderGuide
            sampling={currentPage === "sampling-ordering"}
            quote={handleOpenQuoteModal}
          />
        )}

        {/* ===================== HOME PAGE ===================== */}
        {currentPage === "leather" && (
          <LeatherPage quote={handleOpenQuoteModal} />
        )}
        {currentPage === "home" && (
          <HomePage
            studio={studio}
            openStudio={openStudio}
            onNavigate={handleNavigate}
            onOpenQuoteModal={handleOpenQuoteModal}
            onSelectCategoryFilter={handleCategorySelectFromHome}
            onSelectProductModal={handleOpenProductDetail}
          />
        )}

        {/* ===================== PRODUCTS PAGE ===================== */}
        {currentPage === "products" && (
          <ProductsPage
            key={selectedCategoryFilter} initialCategoryFilter={selectedCategoryFilter}
            onOpenQuoteModal={handleOpenQuoteModal}
            onSelectProductModal={handleOpenProductDetail}
          />
        )}

        {/* ===================== TACTICAL HEADWEAR PAGE ===================== */}
        {currentPage === "tactical" && (
          <TacticalHeadwearPage onOpenQuoteModal={handleOpenQuoteModal} />
        )}

        {/* ===================== MANUFACTURING PAGE ===================== */}
        {currentPage === "manufacturing" && (
          <ManufacturingPage
            key={String(leatherTour)}
            leather={leatherTour}
            onOpenQuoteModal={(sample) =>
              handleOpenQuoteModal(
                leatherTour
                  ? "Custom leather project"
                  : "Custom Production Batch",
                sample
                  ? "Sample inquiry — Please share sample costs and lead time."
                  : "",
              )
            }
          />
        )}

        {/* ===================== ABOUT PAGE ===================== */}
        {currentPage === "about" && (
          <AboutPage
            onNavigate={handleNavigate}
            onOpenQuoteModal={() => handleOpenQuoteModal()}
          />
        )}

        {/* ===================== CONTACT PAGE ===================== */}
        {currentPage === "contact" && <ContactPage />}

        {/* ===================== BLOG PAGE ===================== */}
        {currentPage === "blog" && (
          <BlogPage
            onNavigate={handleNavigate}
            onOpenQuoteModal={handleOpenQuoteModal}
          />
        )}
      </main>

      {/* =========================================================
          CORPORATE FOOTER
      ========================================================= */}
      <Footer
        onNavigate={handleNavigate}
        onOpenQuoteModal={() =>
          currentPage === "leather" || leatherArticle || leatherTour || (currentPage === "home" && location.hash === "#jacket")
            ? handleOpenQuoteModal(
                "Custom leather project",
                "Please confirm availability for my leather design.",
              )
            : handleOpenQuoteModal()
        }
      />

      {/* =========================================================
          QUOTE MODAL
      ========================================================= */}
      <QuoteModal
        isOpen={quoteModalOpen}
        onClose={() => setQuoteModalOpen(false)}
        initialBrief={brief}
        preselectedProduct={quotePreselectedProduct}
      />

      {/* =========================================================
          PRODUCT DETAIL MODAL
      ========================================================= */}
      <ProductDetailModal
        product={selectedProductForModal}
        onClose={() => setSelectedProductForModal(null)}
        onRequestQuote={(prodName) => handleOpenQuoteModal(prodName)}
      />

      {/* =========================================================
          TOAST
      ========================================================= */}
      <ToastContainer />

      {/* =========================================================
          WHATSAPP
      ========================================================= */}
      <WhatsAppButton
        key={String(leatherTour)}
        leatherPage={currentPage === "leather" || leatherArticle || leatherTour}
        phoneNumber="923421509973"
      />
    </div>
  );
}

export default function App() {
  return (
    <LanguageProvider>
      <ToastProvider>
        <AppContent />
      </ToastProvider>
    </LanguageProvider>
  );
}

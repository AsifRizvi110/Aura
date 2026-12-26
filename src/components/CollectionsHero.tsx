import React from "react";
import { useLanguage } from "../context/LanguageContext";
import "./collections.css";

const copy = {
  en: [
    "Custom Caps",
    "Leather Goods",
    "We make custom caps and develop private label leather goods in Karachi, Pakistan, for wholesale buyers in the USA, Canada and Europe.",
    "Baseball caps, snapbacks, truckers and tactical headwear with your embroidery, colors and labels.",
    "Explore leather jackets, travel bags, wallets and accessories. Ask us about materials and sample availability.",
    "Explore caps",
    "Explore leather",
    "Design a cap in 3D",
    "Design a jacket in 3D",
  ],
  de: [
    "Individuelle Caps",
    "Lederwaren",
    "In Karatschi, Pakistan, fertigen wir Caps und entwickeln Lederdesigns für Eigenmarken und Großhändler in den USA, Kanada und Europa.",
    "Baseballcaps, Snapbacks, Trucker-Caps und taktische Caps mit Ihren Farben, Stickereien und Etiketten.",
    "Lederjacken, Reisetaschen, Geldbörsen und Accessoires. Fragen Sie nach Materialien und Mustern.",
    "Caps entdecken",
    "Leder entdecken",
    "Cap in 3D gestalten",
    "Jacke in 3D gestalten",
  ],
  es: [
    "Gorras a medida",
    "Artículos de cuero",
    "En Karachi, Pakistán, fabricamos gorras y desarrollamos diseños de cuero para marcas privadas y mayoristas de Estados Unidos, Canadá y Europa.",
    "Gorras de béisbol, snapback, trucker y tácticas con tus bordados, colores y etiquetas.",
    "Chaquetas, bolsos de viaje, carteras y accesorios. Consulta materiales y muestras.",
    "Ver gorras",
    "Ver cuero",
    "Diseñar gorra en 3D",
    "Diseñar chaqueta en 3D",
  ],
  ar: [
    "قبعات مخصصة",
    "منتجات جلدية",
    "نصنع القبعات ونطوّر تصاميم المنتجات الجلدية في كراتشي بباكستان للعلامات الخاصة وتجار الجملة في أمريكا وكندا وأوروبا.",
    "قبعات بيسبول وسناب باك وتراكر وقبعات تكتيكية بألوان علامتك وتطريزها.",
    "سترات وحقائب سفر ومحافظ وإكسسوارات جلدية. استفسر عن الخامات والعينات.",
    "تصفح القبعات",
    "تصفح الجلود",
    "صمّم قبعة ثلاثية الأبعاد",
    "صمّم سترة ثلاثية الأبعاد",
  ],
  ur: [
    "حسبِ پسند کیپس",
    "چمڑے کی مصنوعات",
    "ہم کراچی، پاکستان میں امریکہ، کینیڈا اور یورپ کے خریداروں کے لیے کیپس بناتے اور چمڑے کی مصنوعات کے ڈیزائن تیار کرتے ہیں۔",
    "بیس بال، اسنیپ بیک، ٹرکر اور ٹیکٹیکل کیپس اپنی پسند کے رنگ، کڑھائی اور لیبل کے ساتھ۔",
    "لیدر جیکٹس، سفری بیگ، بٹوے اور دیگر لوازمات۔ میٹیریل اور سیمپل کی دستیابی کے لیے رابطہ کریں۔",
    "کیپس دیکھیں",
    "لیدر مصنوعات دیکھیں",
    "کیپ ڈیزائن کریں",
    "جیکٹ ڈیزائن کریں",
  ],
};
export function CollectionsHero({
  sample,
  studio,
}: {
  sample: (leather: boolean) => void;
  studio: (kind: string) => void;
}) {
  const { currentLanguage, isRTL } = useLanguage();
  const t = copy[currentLanguage];
  return (
    <section
      id="hero-section"
      className="collections"
      dir={isRTL ? "rtl" : "ltr"}
    >
      <h1>
        {t[0]}{" "}
        <span>
          {currentLanguage === "ur" ? "اور" : isRTL ? "و" : "&"} {t[1]}
        </span>
      </h1>
      <p>{t[2]}</p>
      <div className="ranges">
        {["caps", "leather"].map((k, i) => (
          <article key={k}>
            <img
              src={"/images/aura-" + k + ".webp"}
              alt={
                i
                  ? "Brown leather jacket, travel bag and bifold wallet"
                  : "Embroidered baseball cap, dad cap and mesh trucker cap"
              }
              fetchPriority="high"
            />
            <div className="range-info">
              <h2>{t[i]}</h2>
              <p>{t[3 + i]}</p>
              <div className="order-note">
                <strong>MOQ {i ? 100 : 500} pcs</strong> ·{" "}
                <button
                  className="cursor-pointer underline underline-offset-4"
                  onClick={() => sample(!!i)}
                >
                  {
                    {
                      en: "Sample inquiry",
                      de: "Muster anfragen",
                      ar: "طلب عينة",
                      es: "Solicitar muestra",
                      ur: "سیمپل کی درخواست",
                    }[currentLanguage]
                  }
                </button>
              </div>
              <div className="range-actions">
                {i === 0 ? (
                  <a id="hero-explore-products-btn" href="/products/">
                    {t[5]}
                  </a>
                ) : (
                  <a href="/leather/">{t[6]}</a>
                )}
                <button onClick={() => studio(i ? "jacket" : "cap")}>
                  {t[7 + i]}
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

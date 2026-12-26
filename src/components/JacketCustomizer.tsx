import {useCopy} from '../i18n/locale'
import React, { useEffect, useRef, useState } from "react";
import {
  Download,
  Upload,
  Rotate3D,
  RotateCcw,
  Minus,
  Plus,
  X,
} from "lucide-react";
import * as T from "three";
import { jacket } from "../lib/jacket";
import { SoftwareRenderer } from "../lib/SoftwareRenderer";
import { useLanguage } from "../context/LanguageContext";

const colors = [
  "#302f31",
  "#793d25",
  "#ad7041",
  "#56212d",
  "#23364c",
  "#454a31",
  "#775746",
  "#c5af8e",
  "#ddd6c8",
];
const placements = ["Left chest", "Right chest", "Back"];
const finishes = ["Smooth", "Pebbled", "Suede"];
const english = [
  "Design your signature",
  "Jacket in 3D",
  "Leather jacket",
  "Color",
  "Finish",
  "Upload logo",
  "Logo size",
  "Front",
  "Side",
  "Back",
  "Drag to rotate",
  "Download PNG",
  "Request a quote",
  "Design preview. Materials and production subject to confirmation.",
  "Left chest",
  "Right chest",
  "Smooth",
  "Pebbled",
  "Suede",
  "Reset view",
  "Remove logo",
  "Use a PNG or JPG under 5 MB.",
  "Logo stays on your device. Send the PNG separately.",
];
const german = [
  "Gestalte deine",
  "Jacke in 3D",
  "Lederjacke",
  "Farbe",
  "Oberfläche",
  "Logo hochladen",
  "Logogröße",
  "Vorne",
  "Seite",
  "Hinten",
  "Zum Drehen ziehen",
  "PNG speichern",
  "Angebot anfragen",
  "Designvorschau. Materialien und Fertigung nach Absprache.",
  "Brust links",
  "Brust rechts",
  "Glatt",
  "Genarbt",
  "Velours",
  "Ansicht zurücksetzen",
  "Logo entfernen",
  "PNG oder JPG unter 5 MB verwenden.",
  "Das Logo bleibt lokal. PNG separat senden.",
];
const arabic = [
  "صمّم",
  "سترتك ثلاثية الأبعاد",
  "سترة جلدية",
  "اللون",
  "ملمس الجلد",
  "رفع الشعار",
  "حجم الشعار",
  "الأمام",
  "الجانب",
  "الخلف",
  "اسحب للتدوير",
  "تنزيل PNG",
  "طلب عرض سعر",
  "معاينة للتصميم. تخضع الخامات والإنتاج للتأكيد.",
  "يسار الصدر",
  "يمين الصدر",
  "ناعم",
  "محبب",
  "شمواه",
  "إعادة ضبط العرض",
  "حذف الشعار",
  "اختر PNG أو JPG أقل من 5 ميغابايت.",
  "يبقى الشعار على جهازك. أرسل الصورة بشكل منفصل.",
];
export function JacketCustomizer({
  quote,
}: {
  quote: (name: string, brief: string) => void;
}) {
  const { currentLanguage } = useLanguage();
  const l =
    currentLanguage === "de"
      ? german
      : currentLanguage === "ar"
        ? arabic
        : english;
  const [color, setColor] = useState(colors[1]),
    [finish, setFinish] = useState(0);
  const [logo, setLogo] = useState<HTMLImageElement | null>(null),
    [size, setSize] = useState(90),
    [position, setPosition] = useState(0);
  const [angle, turn] = useState(-0.43),
    [zoom, scale] = useState(1),
    [error, setError] = useState(false);
  const start = useRef(0),
    stage = useRef<HTMLDivElement>(null);
  const [renderer] = useState(() => new SoftwareRenderer());
  const [scene] = useState(() => new T.Scene());
  const [camera] = useState(
    () => new T.OrthographicCamera(-2, 2, 2, -2, 0.1, 25),
  );
  useEffect(() => {
    const node = stage.current!;
    node.replaceChildren(renderer.domElement);
    const resize = () => {
      const w = node.clientWidth,
        h = node.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h);
      camera.right = 1.86 * Math.max(1, w / h);
      camera.left = -camera.right;
      camera.top = 1.86 * Math.max(1, h / w);
      camera.bottom = -camera.top;
      camera.updateProjectionMatrix();
      renderer.render(scene, camera);
    };
    const observer = new ResizeObserver(resize);
    observer.observe(node);
    resize();
    return () => {
      observer.disconnect();
      renderer.dispose();
      node.replaceChildren();
    };
  }, []);
  useEffect(() => {
    const model = jacket({
      color,
      finish: finishes[finish],
      placement: placements[position],
      logo,
      size,
    });
    scene.add(model);
    renderer.render(scene, camera);
    return () => {
      scene.remove(model);
      model.traverse((o) => {
        if (o instanceof T.Mesh) {
          o.geometry.dispose();
          o.material.map?.dispose();
          o.material.dispose();
        }
      });
    };
  }, [color, finish, logo, size, position]);
  useEffect(() => {
    camera.position.set(Math.sin(angle) * 6, 0.68, Math.cos(angle) * 6);
    camera.zoom = zoom;
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
    const frame = requestAnimationFrame(() => renderer.render(scene, camera));
    return () => cancelAnimationFrame(frame);
  }, [angle, zoom]);
  async function upload(file?: File) {
    if (!file) return;
    if (
      !["image/png", "image/jpeg"].includes(file.type) ||
      file.size > 5 * 1024 * 1024
    ) {
      setError(true);
      return;
    }
    const image = new Image();
    image.src = URL.createObjectURL(file);
    try {
      await image.decode();
      setLogo(image);
      setError(false);
      turn(position === 2 ? Math.PI : 0);
    } catch {
      setError(true);
    } finally {
      URL.revokeObjectURL(image.src);
    }
  }
  function download() {
    const save = new SoftwareRenderer();
    save.setSize(1, 1);
    save.domElement.width = save.domElement.height = 1800;
    const lens = camera.clone();
    lens.left = lens.bottom = -1.86;
    lens.right = lens.top = 1.86;
    lens.zoom = 1;
    lens.updateProjectionMatrix();
    save.render(scene, lens);
    const link = document.createElement("a");
    link.href = save.domElement.toDataURL();
    link.download = "aura-jacket.png";
    link.click();
    save.dispose();
  }
  const copy=useCopy()
  const brief = [
    copy("3D jacket design"),
    copy("Finish")+": "+copy(finishes[finish]),
    copy("Color")+": "+color,
    ...(logo?[copy("Logo placement")+": "+copy(placements[position]),copy("Logo size")+": "+size+"%"]:[]),
    copy("Please confirm availability, sample cost and lead time.")
  ].join("\n")
  const btn =
    "rounded-xl p-2.5 bg-white/5 hover:bg-white/10 text-xs font-semibold transition aria-pressed:text-[#edcb72] aria-pressed:bg-[#d4af3726] aria-pressed:ring-1 aria-pressed:ring-[#d4af37]";
  return (
    <section
      dir={currentLanguage === "ar" || currentLanguage === "ur" ? "rtl" : "ltr"}
      className="py-6 text-white"
    >
      <h2 className="text-center font-heading uppercase font-bold text-2xl md:text-5xl mb-7">
        {l[0]} <span className="text-[#d4af37] inline-block">{l[1]}</span>
      </h2>
      <div className="flex flex-col md:flex-row gap-5">
        <aside className="bg-[#202223] rounded-3xl p-5 flex flex-col gap-5 md:w-[320px]">
          <h3 className="font-bold text-lg uppercase flex items-center gap-3">
            <Rotate3D color="#d4af37" />
            {l[2]}
          </h3>
          <div>
            <div className="flex justify-between text-xs uppercase mb-3">
              {l[3]}
              <span className="font-mono text-[#edcb72]">{color}</span>
            </div>
            <div className="grid grid-cols-5 gap-2">
              {colors.map((c) => (
                <button
                  key={c}
                  aria-label={c}
                  aria-pressed={color === c}
                  style={{ background: c }}
                  className="h-10 border border-white/20 rounded-lg aria-pressed:ring-2 ring-[#e4bd55]"
                  onClick={() => setColor(c)}
                />
              ))}
              <input
                type="color"
                aria-label={l[3]}
                className="w-full h-10 rounded-lg cursor-pointer"
                value={color}
                onChange={(e) => setColor(e.target.value)}
              />
            </div>
          </div>
          <div>
            <p className="mb-3 uppercase text-xs">{l[4]}</p>
            <div className="flex flex-wrap gap-2">
              {finishes.map((f, i) => (
                <button
                  className={btn}
                  key={f}
                  aria-pressed={finish === i}
                  onClick={() => setFinish(i)}
                >
                  {l[16 + i]}
                </button>
              ))}
            </div>
          </div>
          <label className="cursor-pointer relative border border-dashed border-white/30 p-4 rounded-xl text-sm flex items-center justify-center gap-2 focus-within:ring-2">
            <Upload size={16} />
            {l[5]}
            <input
              type="file"
              accept="image/png,image/jpeg"
              className="sr-only"
              onChange={(e) => {
                upload(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
          </label>
          {error && <p role="alert">{l[21]}</p>}
          {logo && (
            <div>
              <div className="flex flex-wrap gap-2">
                {placements.map((p, i) => (
                  <button
                    className={btn}
                    key={p}
                    aria-pressed={position === i}
                    onClick={() => {
                      setPosition(i);
                      turn(i === 2 ? Math.PI : 0);
                    }}
                  >
                    {l[[14, 15, 9][i]]}
                  </button>
                ))}
              </div>
              <label className="flex gap-2 items-center text-xs mt-4">
                {l[6]}
                <input
                  type="range"
                  className="min-w-0 flex-1 accent-[#d4af37]"
                  min={30}
                  max={125}
                  value={size}
                  onChange={(e) => setSize(+e.target.value)}
                />
                {size}%
              </label>
              <button
                className="text-xs flex items-center gap-2 my-3"
                onClick={() => setLogo(null)}
              >
                <X size={14} />
                {l[20]}
              </button>
              <p className="text-xs text-zinc-400">{l[22]}</p>
            </div>
          )}
          <button
            onClick={download}
            className={btn + " mt-auto flex gap-2 justify-center items-center"}
          >
            <Download size={16} />
            {l[11]}
          </button>
          <button
            className="rounded-xl bg-[#d4af37] text-black font-bold text-sm p-4 uppercase"
            onClick={() => quote("Leather Jacket", brief)}
          >
            {l[12]}
          </button>
        </aside>
        <div
          className="relative flex-1 order-first md:order-last rounded-3xl overflow-hidden border border-white/10 min-h-[360px] md:min-h-[570px]"
          style={{
            background:
              "radial-gradient(ellipse at 50% 42%, #545352, #232426 60%, #121315)",
          }}
        >
          <div
            className="absolute inset-x-0 top-1 bottom-16 touch-pan-y cursor-grab active:cursor-grabbing"
            ref={stage}
            role="img"
            tabIndex={0}
            aria-label={l[2] + " — " + l[10]}
            onKeyDown={(e) => {
              if (e.key === "ArrowRight" || e.key === "ArrowLeft")
                turn(angle + (e.key === "ArrowLeft" ? 0.2 : -0.2));
            }}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              start.current = angle + e.clientX / 95;
            }}
            onPointerMove={(e) => {
              if (e.currentTarget.hasPointerCapture(e.pointerId))
                turn(start.current - e.clientX / 95);
            }}
          />
          <div
            dir="ltr"
            className="absolute bottom-3 inset-x-1 flex gap-1.5 justify-center flex-wrap"
          >
            {[0, Math.PI / 2, Math.PI].map((a, i) => (
              <button
                key={a}
                className={btn}
                aria-pressed={Math.cos(angle - a) > 0.999}
                onClick={() => turn(a)}
              >
                {l[i + 7]}
              </button>
            ))}
            <button
              className={btn}
              aria-label="Zoom out"
              onClick={() => scale(Math.max(0.65, zoom - 0.15))}
            >
              <Minus size={14} />
            </button>
            <button
              className={btn}
              aria-label="Zoom in"
              onClick={() => scale(Math.min(2, zoom + 0.15))}
            >
              <Plus size={14} />
            </button>
            <button
              className={btn}
              aria-label={l[19]}
              onClick={() => {
                turn(-0.32);
                scale(1);
              }}
            >
              <RotateCcw size={14} />
            </button>
          </div>
          <span className="absolute top-3 start-4 text-xs text-zinc-300 pointer-events-none">
            {l[10]}
          </span>
        </div>
      </div>
      <p className="text-xs text-center text-zinc-400 mt-4">{l[13]}</p>
    </section>
  );
}

import React, { useEffect, useRef, useState } from "react";
import { ChevronDown, Check } from "lucide-react";
import { useLanguage } from "../context/LanguageContext";

export function ManufacturingMenu({
  mobile = false,
  studio,
  active,
  onChoose,
}: {
  mobile?: boolean;
  studio?: (kind: "jacket" | "customizer") => void;
  active: boolean;
  onChoose: () => void;
}) {
  const { t, currentLanguage } = useLanguage();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const id = (mobile ? "mobile-" : "nav-link-") + (studio ? "studio" : "manufacturing");
  const label = {en:"3D Studio",de:"3D-Studio",es:"Estudio 3D",ur:"3D اسٹوڈیو",ar:"استوديو 3D"}[currentLanguage];
  const caps = {
    en: "Caps",
    de: "Caps",
    ur: "کیپس",
    ar: "قبعات",
    es: "Gorras",
  }[currentLanguage];

  useEffect(() => {
    if (!open) return;
    function closeOutside(event: PointerEvent) {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("pointerdown", closeOutside);
    return () => document.removeEventListener("pointerdown", closeOutside);
  }, [open]);

  return (
    <div
      ref={root}
      className="relative"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}
      onKeyDown={(e) => {
        if (open && e.key === "Escape") {
          e.stopPropagation();
          setOpen(false);
          trigger.current?.focus();
        }
      }}
    >
      <button
        ref={trigger}
        type="button"
        id={id}
        aria-expanded={open}
        aria-controls={id + "-list"}
        onClick={() => setOpen(!open)}
        className={`flex items-center gap-1 cursor-pointer hover:text-white ${mobile ? "w-full justify-between px-4 py-3 text-sm uppercase font-semibold tracking-wider" : "py-1"} ${active || open ? "text-[#e0bd62]" : "text-zinc-300"}`}
      >
        {studio ? label : t("nav.manufacturing", "Manufacturing")}
        <ChevronDown
          size={14}
          aria-hidden="true"
          className={open ? "rotate-180" : ""}
        />
      </button>
      <ul
        hidden={!open}
        id={id + "-list"}
        aria-labelledby={id}
        className={
          mobile
            ? "mx-4 border-s-2 border-[#D4AF37] ps-2"
            : "absolute top-full left-1/2 -translate-x-1/2 mt-3 w-48 rounded-lg border border-[#D4AF37]/40 bg-[#111] shadow-xl p-1.5"
        }
      >
        {(["caps", "leather"] as const).map((kind) => {
          const selected =
            active &&
            kind === (location.hash === (studio ? "#jacket" : "#leather") ? "leather" : "caps");
          return (
            <li key={kind}>
              <a
                href={studio ? (kind === "caps" ? "/#cap" : "/#jacket") : "/manufacturing/#" + kind}
                aria-current={selected ? "page" : undefined}
                onClick={(e) => {
                  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                  setOpen(false);
                  onChoose();
                  if (studio) {
                    e.preventDefault();
                    studio(kind === "caps" ? "customizer" : "jacket");
                  }
                }}
                className="flex items-center justify-between rounded px-4 py-3 text-sm font-semibold normal-case text-zinc-200 hover:bg-white/10 hover:text-[#e0bd62] aria-[current=page]:text-[#e0bd62] focus-visible:bg-white/10"
              >
                <span>{studio && "3D "}{kind === "caps" ? caps : t("nav.leather", "Leather")}</span>
                {selected && <Check size={15} aria-hidden="true" />}
              </a>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

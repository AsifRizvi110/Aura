import {useCopy} from '../i18n/locale'
import React, { useState, useEffect, useRef } from "react";
import { Search, X, Eye, MessageCircle } from "lucide-react";
import { leather, sections, LeatherProduct } from "../data/leather";
import "./leather.css";

type Props = { quote: (name: string, details: string) => void };
const normalize = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f'’]/g, "")
    .replace(/duffel/g, "duffle")
    .replace(/handbags?/g, "handbag")
    .replace(/checkbook/g, "chequebook");
const groups = ["All", ...sections];
const initialFilter = () =>
  groups.find(
    (s) =>
      s.toLowerCase() === new URLSearchParams(location.search).get("category"),
  ) || "All";
const productFromUrl = () =>
  leather.find((p) => p.slug === location.hash.slice(1));
const ordered = [
  0,
  9,
  18,
  1,
  10,
  19,
  ...leather.map((_, i) => i).filter((i) => ![0, 9, 18, 1, 10, 19].includes(i)),
].map((i) => leather[i]);
function request(p: LeatherProduct,copy:(v:string)=>string) {
  return (
    copy("I am interested in") + " " + copy(p.name) +
    " (" +
    p.code +
    "). " + copy("Please confirm availability, material options, sample cost, bulk pricing and lead time.") + " " + copy("Proposed material") + ": " + copy(p.material) +
    "."
  );
}
export function LeatherPage({ quote }: Props) {
  const localize = useCopy();
  const [group, setGroup] = useState(initialFilter),
    [term, search] = useState(""),
    [item, select] = useState(productFromUrl);
  const dialog = useRef<HTMLDialogElement>(null);
  function filter(g: string) {
    setGroup(g);
    search("");
    history.replaceState(
      null,
      "",
      location.pathname + (g === "All" ? "" : "?category=" + g.toLowerCase()),
    );
  }
  function show(p: LeatherProduct) {
    history.pushState({ leatherDetail: true }, "", "#" + p.slug);
    select(p);
  }
  function dismiss() {
    if (history.state?.leatherDetail) history.back();
    else {
      history.replaceState(null, "", location.pathname + location.search);
      select(undefined);
    }
  }
  useEffect(() => {
    const restore = () => {
      select(productFromUrl());
      setGroup(initialFilter());
    };
    window.addEventListener("popstate", restore);
    return () => window.removeEventListener("popstate", restore);
  }, []);
  useEffect(() => {
    if (!item) return;
    const d = dialog.current!;
    d.showModal();
    return () => {
      d.close();
    };
  }, [item]);
  const list = ordered.filter((p) => {
    const terms = normalize(term.trim()).split(/\s+/);
    const words = normalize(
      [
        "leather",
        p.category,
        p.name,
        p.material,
        p.feature,
        p.description,
        p.options,
        p.code,
      ].map(v=>v+" "+localize(v)).join(" "),
    );
    return (
      (group === "All" || group === p.category) &&
      terms.every(
        (t) =>
          words.includes(t) ||
          (t.endsWith("s") && words.includes(t.slice(0, -1))),
      )
    );
  });
  return (
    <div className="leather">
      <header className="hide-title">
        <h1>
          Leather Collection
        </h1>
        <p>
          Explore jackets, bags, wallets and more for your private label. Select
          a design to see materials, sizing and branding options.
        </p>
        <small>
          AI-generated design references. Availability, materials and pricing
          are confirmed by inquiry.
        </small>
        <div className="mt-4 flex justify-center flex-wrap gap-4 text-sm text-[#e0bd62]"><strong>Minimum order 100 pieces</strong><button className="underline cursor-pointer" onClick={()=>quote('Custom leather project','Sample inquiry — Please share leather sample costs and lead time.')}>Inquire about a sample</button><a className="underline" href="/manufacturing/#leather">Leather manufacturing →</a></div>
      </header>
      <section aria-label="Leather catalog">
        <div className="leather-bar">
          <nav aria-label="Leather categories">
            {groups.map((g) => (
              <button
                key={g}
                aria-pressed={group === g}
                onClick={() => filter(g)}
              >
                {g}
              </button>
            ))}
          </nav>
          <label>
            <Search size={17} />
            <input
              type="search"
              value={term}
              onChange={(e) => search(e.target.value)}
              placeholder="Search leather goods"
              aria-label="Search leather goods"
            />
          </label>
        </div>
        <div className="catalog-status">
          <span role="status">
            {list.length} {list.length === 1 ? "design" : "designs"}
            {group === "All" ? "" : " · " + localize(group)}
          </span>
          <a href="/#jacket">Design a jacket in 3D</a>
        </div>
        {!list.length && (
          <div className="empty">
            No matching designs.{" "}
            <button onClick={() => filter("All")}>Clear filters</button>
          </div>
        )}
        <div className="hide-grid">
          {list.map((p, i) => (
            <article key={p.code}>
              <button
                className="photo"
                aria-label={"View " + p.name}
                onClick={() => show(p)}
              >
                <img
                  loading={i < 6 ? "eager" : "lazy"}
                  width="418"
                  height="418"
                  alt={p.name + " concept in " + p.material}
                  src={p.image}
                />
                <span>
                  <Eye size={15} />
                  Specs
                </span>
              </button>
              <div className="details">
                <div className="kind">
                  <span>{p.category}</span>
                  <span>{p.code}</span>
                </div>
                <h2>
                  <button onClick={() => show(p)}>{p.name}</button>
                </h2>
                <p>{localize(p.description).split(/([.۔])\s+/).slice(0,2).join("")}</p>
                <dl>
                  <dt>Material option</dt>
                  <dd>{p.material}</dd>
                  <dt>Design</dt>
                  <dd>{p.feature}</dd>
                </dl>
                <div className="leather-actions">
                  <button className="outline-btn" onClick={() => show(p)}>
                    Details
                  </button>
                  <button
                    className="gold-btn"
                    onClick={() => quote(p.name, request(p,localize))}
                  >
                    Request quote
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>
      <section className="custom-brief">
        <h2>Have a different design in mind?</h2>
        <p>
          Share a product type, dimensions, leather finish, target quantity and
          destination. We’ll review the design before confirming a sample.
        </p>
        <button
          className="gold-btn"
          onClick={() =>
            quote(
              "Custom leather project",
              "Please review my custom leather project.\nProduct and dimensions: \nMaterial and finish: \nBranding: \nDestination: ",
            )
          }
        >
          Discuss a custom design
        </button>
      </section>
      {item && (
        <dialog
          ref={dialog}
          aria-labelledby="leather-name"
          onCancel={(e) => {
            e.preventDefault();
            dismiss();
          }}
          onClick={(e) => {
            if (e.target === dialog.current) dismiss();
          }}
        >
          <div className="hide-modal">
            <button
              className="close-hide"
              onClick={dismiss}
              aria-label="Close product details"
            >
              <X />
            </button>
            <div className="modal-shot">
              <img src={item.image} alt={item.name} />
            </div>
            <div className="details">
              <div className="kind">
                {item.category} · {item.code}
              </div>
              <h2 id="leather-name">{item.name}</h2>
              <p>{item.description}</p>
              <dl>
                {[
                  ["Proposed material", item.material],
                  ["Design detail", item.feature],
                  ["Custom options", item.options],
                  ["Include in your brief", item.brief],
                  [
                    "Bulk orders",
                    "Minimum 100 pieces. Ask about sample cost and delivery.",
                  ],
                ].map(([k, v]) => (
                  <React.Fragment key={k}>
                    <dt>{k}</dt>
                    <dd>{v}</dd>
                  </React.Fragment>
                ))}
              </dl>
              <small>
                Illustrative concept. Confirm the material and finish on a
                physical sample before ordering.
              </small>
        <div className="mt-4 flex justify-center flex-wrap gap-4 text-sm text-[#e0bd62]"><strong>Minimum order 100 pieces</strong><button className="underline cursor-pointer" onClick={()=>quote('Custom leather project','Sample inquiry — Please share leather sample costs and lead time.')}>Inquire about a sample</button><a className="underline" href="/manufacturing/#leather">Leather manufacturing →</a></div>
              <div className="leather-actions">
                <button
                  className="gold-btn"
                  onClick={() => {
                    dismiss();
                    quote(item.name, request(item,localize));
                  }}
                >
                  Request quote
                </button>
                <a
                  className="outline-btn"
                  target="_blank"
                  rel="noreferrer"
                  href={
                    "https://wa.me/923421509973?text=" +
                    encodeURIComponent(request(item,localize))
                  }
                >
                  <MessageCircle size={17} />
                  WhatsApp
                </a>
              </div>
              {item.category === "Jackets" && (
                <a className="studio-link" href="/#jacket">
                  Open the 3D jacket studio
                </a>
              )}
            </div>
          </div>
        </dialog>
      )}
    </div>
  );
}

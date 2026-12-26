import {MarketLinks} from '../components/MarketLinks'
export function OrderGuide({
  quote,
  sampling,
}: {
  quote: (name?: string, brief?: string) => void;
  sampling: boolean;
}) {
  return sampling ? (
    <article className="max-w-4xl mx-auto pt-36 pb-24 px-6 text-slate-200 leading-relaxed">
      <h1 className="font-heading text-4xl font-bold my-8">
        Sampling and Ordering
      </h1>
      <section className="my-8">
        <h2 className="text-xl font-bold mb-2">Send a brief</h2>
        <p>
          List your business name, preferred cap or leather style, artwork
          placement, quantity per colour and destination. State which details
          are fixed and where you welcome alternatives.
        </p>
      </section>
      <section className="my-8">
        <h2 className="text-xl font-bold mb-2">Agree on a sample</h2>
        <p>
          Ask for the sample fee, shipment cost, revision procedure and expected
          timing in writing. Record the version of the artwork and the
          adjustments you want checked.
        </p>
      </section>
      <section className="my-8">
        <h2 className="text-xl font-bold mb-2">Confirm the bulk order</h2>
        <p>
          Before authorising production, confirm the minimum for your design,
          approved sample, quantity split, packaging, payment terms and delivery
          responsibilities.
        </p>
      </section>
      <p className="my-5 text-[#e0bd62]">
        Minimum bulk order · Caps 500 pieces · Leather goods 100 pieces
      </p>
      <div className="flex gap-5 flex-wrap">
        <button
          className="gold-btn-gradient px-5 py-3 rounded cursor-pointer"
          onClick={() => quote()}
        >
          Request a quote
        </button>
        {["Custom Production Batch", "Custom leather project"].map((v, i) => (
          <button
            key={v}
            className="underline cursor-pointer"
            onClick={() =>
              quote(
                v,
                "Sample inquiry — Please share sample costs and lead time.",
              )
            }
          >
            {i ? "Leather" : "Cap"} sample inquiry
          </button>
        ))}
      </div>
      <MarketLinks/>
    </article>
  ) : (
    <article className="max-w-4xl mx-auto pt-36 pb-24 px-6 text-slate-200 leading-relaxed">
      <h1 className="font-heading text-4xl font-bold my-8">
        Shipping and Export Inquiries
      </h1>
      <section className="my-8">
        <h2 className="text-xl font-bold mb-2">Where your order starts</h2>
        <p>
          Aura Global Industries operates in Karachi, Pakistan. For a quote to
          North America, the UK, Europe or Australia, send your delivery city,
          postcode, quantity by style and requested arrival date.
        </p>
      </section>
      <section className="my-8">
        <h2 className="text-xl font-bold mb-2">What the quote should cover</h2>
        <p>
          Ask for the dispatch point, available transport options and named
          delivery place. Confirm who arranges carriage, customs clearance,
          duties and taxes. Record production time and transit time separately.
        </p>
      </section>
      <section className="my-8">
        <h2 className="text-xl font-bold mb-2">Before you approve</h2>
        <p>
          Compare offers using the same destination and delivery
          responsibilities. Ask for the packing details and documents your
          importer needs before confirming the order.
        </p>
      </section>
      <p className="my-5 text-[#e0bd62]">
        Minimum bulk order · Caps 500 pieces · Leather goods 100 pieces
      </p>
      <div className="flex gap-5 flex-wrap">
        <button
          className="gold-btn-gradient px-5 py-3 rounded cursor-pointer"
          onClick={() => quote()}
        >
          Request a quote
        </button>
        {["Custom Production Batch", "Custom leather project"].map((v, i) => (
          <button
            key={v}
            className="underline cursor-pointer"
            onClick={() =>
              quote(
                v,
                "Sample inquiry — Please share sample costs and lead time.",
              )
            }
          >
            {i ? "Leather" : "Cap"} sample inquiry
          </button>
        ))}
      </div>
      <MarketLinks/>
    </article>
  );
}

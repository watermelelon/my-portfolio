import "./Store-Items.css";

const HOT_RELEASES = [1, 2, 3];
const CRATE_RECORDS = Array.from({ length: 14 }, (_, i) => i);

/** Placeholder sleeve: square cover with a record and label, same look as the arrival wall. */
function Sleeve({ n }: { n: number }) {
  return (
    <div className={`store-items__sleeve store-items__sleeve--${n}`}>
      <i />
      <b />
    </div>
  );
}

/**
 * Everything that lives inside the room. Static for now: no buttons yet.
 * When we add interaction, these move out of the aria-hidden shell.
 *
 * Zones (from the sketch):
 *  - back wall, left:    Hot Releases (featured sleeves)
 *  - ceiling:            disco ball
 *  - back, right:        ME behind the counter, wearing the info lanyard
 *  - foreground right:   checkout counter
 *  - foreground left:    Explore crate (the full tracklist)
 *  - centre of the floor is left empty on purpose: it's the walkway from the door
 */
export default function StoreItems() {
  return (
    <div className="store-items">
      <div className="store-items__sign">Hot releases</div>
      {HOT_RELEASES.map((n) => (
        <Sleeve key={n} n={n} />
      ))}

      <div className="store-items__disco">
        <span className="store-items__disco-string" />
        <span className="store-items__disco-ball" />
      </div>

      <div className="store-items__me">
        <div className="store-items__me-body" />
        <div className="store-items__me-head">
          <span>ME</span>
        </div>
        <svg className="store-items__lanyard" viewBox="0 0 24 36" aria-hidden="true">
          <path d="M5 0 L12 19 L19 0" fill="none" stroke="#c8553d" strokeWidth="2.2" strokeLinejoin="round" />
          <rect x="5.5" y="19" width="13" height="15" rx="1.6" fill="#ffe2ae" stroke="#40372b" strokeWidth=".8" />
          <text x="12" y="28" textAnchor="middle" fontSize="3.6" fontWeight="700" fill="#171e1c">
            About
          </text>
        </svg>
      </div>

      <div className="store-items__counter">
        <span>Checkout</span>
      </div>
      <div className="store-items__register" />

      <div className="store-items__records">
        {CRATE_RECORDS.map((i) => (
          <i key={i} />
        ))}
      </div>
      <div className="store-items__bin">
        <span>Explore</span>
      </div>
    </div>
  );
}

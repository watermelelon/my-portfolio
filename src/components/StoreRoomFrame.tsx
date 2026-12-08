import StoreInterior from "./StoreInterior";
import "./AisleScene.css";

/** The door reveals the very same empty room used at the landing point. */
export default function StoreRoomFrame({ guides = false }: { guides?: boolean }) {
  return <div className="store-aisle" aria-hidden="true">
    <StoreInterior />
    {guides && <div className="aisle-guide"><span>Interior placeholder</span></div>}
  </div>;
}

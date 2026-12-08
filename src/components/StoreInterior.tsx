import type { ReactNode } from "react";
import StoreItems from "./StoreItems";
import "./StoreInterior.css";

/**
 * Interior shell, shared by the doorway preview and the arrival section.
 * StoreItems renders by default in both places, so the picture through the
 * door matches the room you land in. Children can override the room contents.
 */
export default function StoreInterior({ children = <StoreItems /> }: { children?: ReactNode }) {
  return (
    <div className="store-interior-room" aria-hidden="true">
      <div className="store-interior-room__ceiling" />
      <div className="store-interior-room__wall store-interior-room__wall--left" />
      <div className="store-interior-room__wall store-interior-room__wall--right" />
      <div className="store-interior-room__back" />
      <div className="store-interior-room__floor" />
      {children}
    </div>
  );
}

import Image from "next/image";
import { StoreWire } from "@/components/store-wire";

export function HeroFade() {
  return (
    <div className="hero-fade">
      <div className="hero-fade-wire" aria-hidden="true">
        <StoreWire className="hero-fade-svg" />
      </div>
      <Image
        src="/hero/store.jpg"
        alt="Glass store with two cars on the road"
        width={645}
        height={475}
        preload
        sizes="(max-width: 768px) 100vw, 80vw"
        className="hero-fade-photo"
      />
    </div>
  );
}

import { FpvStore } from "./FpvStore";

export const metadata = {
  title: "FPV Drones & Components — Nkem Aeronautics",
  description:
    "Ready-to-fly FPV drones, frames, electronics and spares. Request a quote for pricing and delivery to your country.",
};

export default function FpvPage() {
  return (
    <main className="flex-1">
      <header className="bg-brand-navy px-4 pt-14 pb-16 text-white sm:px-6">
        <div className="mx-auto flex max-w-6xl flex-col gap-4">
          <p className="text-xs font-semibold tracking-[0.16em] text-[#aab0ff] uppercase">Nkem Aeronautics · Store</p>
          <h1 className="max-w-3xl font-display text-[clamp(2rem,5vw,3.5rem)] leading-[1.05] font-medium tracking-[-0.02em]">
            FPV Drones &amp; Components
          </h1>
          <p className="max-w-2xl text-[17px] leading-relaxed text-[#d5d9e8]">
            Ready-to-fly FPV drones, frames, electronics and spares. Pick what you need and request a quote — our team
            replies with pricing and delivery to your country.
          </p>
        </div>
      </header>
      <FpvStore />
    </main>
  );
}

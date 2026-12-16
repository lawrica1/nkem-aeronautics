"use client";

import { useState } from "react";
import Link from "next/link";
import { useProducts } from "@/hooks/useProducts";
import { useCreateQuote } from "@/hooks/useQuotes";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { FPV_CATEGORIES, specEntries } from "@/lib/catalog";
import { formatXAF } from "@/lib/currency";
import { COUNTRIES } from "@/lib/countries";
import { cn } from "@/lib/utils";

// Signed storage links (X-Amz-…) expire after 15 minutes and can never load again; skip them.
const isServableImage = (url) => typeof url === "string" && url !== "" && !url.includes("X-Amz-");

const fieldClass =
  "w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-blue/30";

function QuoteDialog({ product, onClose }) {
  const createQuote = useCreateQuote();
  const [form, setForm] = useState({ name: "", email: "", whatsapp: "", quantity: "1", targetCountry: "Zambia", message: "" });
  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  function submit(e) {
    e.preventDefault();
    const { quantity, message, ...contact } = form;
    createQuote.mutate({
      ...contact,
      sector: "fpv",
      interestedProduct: product.name,
      interestedIn: "purchase",
      // QuoteRequest has no quantity column; the message carries it.
      message: `Quantity: ${quantity}${message.trim() ? `\n\n${message.trim()}` : ""}`,
    });
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <p className="text-[11px] font-semibold tracking-[0.14em] text-brand-blue uppercase">Request a quote</p>
          <DialogTitle className="font-display text-lg font-medium text-brand-black">{product.name}</DialogTitle>
          <DialogDescription>Our team replies with pricing and delivery details.</DialogDescription>
        </DialogHeader>

        {createQuote.isSuccess ? (
          <div className="space-y-4">
            <p className="rounded-xl bg-[#eef0ff] p-4 text-[15px] leading-relaxed text-brand-navy">
              Thank you — your request was received. Our team will contact you with pricing and delivery details.
            </p>
            <Button type="button" onClick={onClose} className="h-11 w-full rounded-full bg-brand-navy text-white">
              Done
            </Button>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="fpv-quote-name">Full name</Label>
              <Input id="fpv-quote-name" autoComplete="name" value={form.name} onChange={set("name")} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="fpv-quote-email">
                Email <span className="text-destructive">*</span>
              </Label>
              <Input id="fpv-quote-email" type="email" required autoComplete="email" value={form.email} onChange={set("email")} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="fpv-quote-whatsapp">WhatsApp</Label>
                <Input id="fpv-quote-whatsapp" type="tel" autoComplete="tel" value={form.whatsapp} onChange={set("whatsapp")} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="fpv-quote-quantity">Quantity</Label>
                <Input id="fpv-quote-quantity" type="number" min="1" required value={form.quantity} onChange={set("quantity")} />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="fpv-quote-country">Delivery country</Label>
              <select id="fpv-quote-country" className={fieldClass} value={form.targetCountry} onChange={set("targetCountry")}>
                {COUNTRIES.map((c) => (
                  <option key={c.code} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="fpv-quote-message">Message (optional)</Label>
              <textarea
                id="fpv-quote-message"
                rows={3}
                placeholder="Intended use, build details, timeline"
                value={form.message}
                onChange={set("message")}
                className={cn(fieldClass, "resize-y")}
              />
            </div>
            {createQuote.isError && <p className="text-sm text-destructive">{createQuote.error.message}</p>}
            <Button
              type="submit"
              disabled={createQuote.isPending}
              className="h-12 w-full rounded-full bg-brand-blue text-[15px] font-semibold text-white hover:bg-brand-blue-dark"
            >
              {createQuote.isPending ? "Sending…" : "Send quote request"}
            </Button>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}

function FpvCard({ product, onQuote }) {
  const specs = specEntries(product.specs).slice(0, 2);
  return (
    <article className="flex flex-col rounded-2xl border border-neutral-200 bg-white p-3">
      <div className="relative">
        <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-gradient-to-br from-[#f3f5f9] to-[#e6ebf6]">
          {product.image ? (
            <img src={product.image} alt={product.name} className="absolute inset-0 size-full object-contain p-[8%] mix-blend-multiply" />
          ) : (
            <span className="absolute inset-0 grid place-items-center text-sm text-neutral-600">No photo available</span>
          )}
        </div>
        {product.type && (
          <span className="absolute top-2.5 left-2.5 rounded-full border border-neutral-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-brand-navy">
            {product.type}
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-2 px-2 pt-4 pb-2">
        <h3 className="font-display text-base leading-snug font-normal tracking-tight text-brand-black">{product.name}</h3>
        {product.blurb && <p className="text-sm leading-relaxed text-neutral-600">{product.blurb}</p>}
        {specs.length > 0 && (
          <dl className="mt-2 grid grid-cols-2 gap-2 border-t border-neutral-200 pt-3">
            {specs.map(([label, value]) => (
              <div key={label} className="flex min-w-0 flex-col-reverse">
                <dt className="text-[11px] tracking-[0.06em] text-neutral-500 uppercase">{label}</dt>
                <dd className="text-sm font-semibold text-brand-black">{String(value)}</dd>
              </div>
            ))}
          </dl>
        )}
        <div className="mt-auto flex items-center justify-between gap-3 pt-4">
          <span className="text-[13px] text-neutral-600">{product.price != null ? formatXAF(product.price) : "Price on request"}</span>
          <button
            type="button"
            onClick={onQuote}
            className="min-h-11 shrink-0 rounded-full bg-brand-blue px-[18px] text-sm whitespace-nowrap font-semibold text-white hover:bg-brand-blue-dark"
          >
            Request Quote
          </button>
        </div>
      </div>
    </article>
  );
}

export function FpvStore() {
  const { data, isLoading, isError } = useProducts("fpv");
  const [category, setCategory] = useState(null);
  const [quoteFor, setQuoteFor] = useState(null);

  const products = (data ?? []).map((p) => ({
    ...p,
    image: p.images?.find(isServableImage),
    blurb: p.tagline || p.highlight || p.description,
  }));
  // Known categories in shop order, then any other type staff typed; only those with products.
  const categories = [...new Set([...FPV_CATEGORIES, ...products.map((p) => p.type).filter(Boolean)])].filter((c) =>
    products.some((p) => p.type === c),
  );
  const shown = category ? products.filter((p) => p.type === category) : products;
  const chip = (on) =>
    cn(
      "min-h-11 rounded-full border px-[18px] text-sm font-medium",
      on ? "border-brand-navy bg-brand-navy text-white" : "border-neutral-300 bg-white text-brand-black hover:border-brand-navy",
    );

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-8 px-4 pt-10 pb-20 sm:px-6">
      <nav aria-label="Product categories" className="flex flex-col gap-3.5">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h2 className="font-display text-xl font-medium tracking-tight text-brand-black">Categories</h2>
          {!isLoading && <p className="text-sm text-neutral-600">{shown.length} {shown.length === 1 ? "product" : "products"}</p>}
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" aria-pressed={!category} onClick={() => setCategory(null)} className={chip(!category)}>
            All
          </button>
          {categories.map((c) => (
            <button key={c} type="button" aria-pressed={category === c} onClick={() => setCategory(c)} className={chip(category === c)}>
              {c}
            </button>
          ))}
        </div>
      </nav>

      <section aria-label="Products" className="grid grid-cols-[repeat(auto-fill,minmax(260px,1fr))] gap-5">
        {isLoading && <p className="col-span-full py-10 text-center text-sm text-neutral-600">Loading products…</p>}
        {isError && <p className="col-span-full py-10 text-center text-sm text-destructive">The store could not be loaded. Please try again shortly.</p>}
        {!isLoading && !isError && products.length === 0 && (
          <p className="col-span-full py-10 text-center text-sm text-neutral-600">
            Our FPV range is being added. <Link href="/contact" className="text-brand-blue underline">Contact us</Link> for what we can supply today.
          </p>
        )}
        {shown.map((p) => (
          <FpvCard key={p.id} product={p} onQuote={() => setQuoteFor(p)} />
        ))}
      </section>

      <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-[#eef0ff] px-7 py-6">
        <div className="flex flex-col gap-1">
          <h2 className="font-display text-lg font-medium text-brand-black">Not sure which parts fit your build?</h2>
          <p className="text-[15px] text-neutral-700">Send us a photo of your drone or the part you need and we will identify it.</p>
        </div>
        <Link
          href="/logbook"
          className="inline-flex min-h-11 items-center rounded-full border-[1.5px] border-brand-navy px-5 text-sm font-semibold text-brand-navy hover:bg-brand-navy hover:text-white"
        >
          Identify a part
        </Link>
      </section>

      {quoteFor && <QuoteDialog product={quoteFor} onClose={() => setQuoteFor(null)} />}
    </div>
  );
}

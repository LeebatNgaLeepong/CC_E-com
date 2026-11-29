"use client";

import { useMemo, useState } from "react";
import { removeVariant, saveVariants } from "@/app/seller/products/actions";

type Row = { id?: string; color: string; size: string; pricePesos: string; stock: number; seenStock: number };

export default function VariantEditor({
  productId,
  initial,
}: {
  productId: string;
  initial: Row[];
}) {
  const [rows, setRows] = useState(initial);
  const [colors, setColors] = useState("");
  const [sizes, setSizes] = useState("");
  const [basePrice, setBasePrice] = useState("");
  const [message, setMessage] = useState("");

  const grouped = useMemo(() => rows, [rows]);
  function generate() {
    const colorList = colors.split(",").map((value) => value.trim()).filter(Boolean).slice(0, 8);
    const sizeList = sizes.split(",").map((value) => value.trim()).filter(Boolean).slice(0, 10);
    if (!colorList.length || !sizeList.length) {
      setMessage("Enter at least one color and one size.");
      return;
    }
    setRows((current) => {
      const next = [...current];
      for (const color of colorList) {
        for (const size of sizeList) {
          if (!next.some((row) => row.color.toLowerCase() === color.toLowerCase() && row.size.toLowerCase() === size.toLowerCase())) {
            next.push({ color, size, pricePesos: basePrice || "0.00", stock: 0, seenStock: 0 });
          }
        }
      }
      return next;
    });
  }
  async function save() {
    setMessage("");
    try {
      await saveVariants(productId, grouped);
      setMessage("Saved");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not save variants.");
    }
  }

  return (
    <div>
      <div className="grid gap-4 md:grid-cols-[1fr_1fr_180px_auto] md:items-end">
        <label className="grid gap-2 text-sm font-semibold">Colors (comma-separated)<input value={colors} onChange={(event) => setColors(event.target.value)} placeholder="Sage, Rose" className="min-h-11 rounded-control border border-line bg-surface px-4" /></label>
        <label className="grid gap-2 text-sm font-semibold">Sizes (comma-separated)<input value={sizes} onChange={(event) => setSizes(event.target.value)} placeholder="XS, S, M" className="min-h-11 rounded-control border border-line bg-surface px-4" /></label>
        <label className="grid gap-2 text-sm font-semibold">Base price (₱)<input value={basePrice} onChange={(event) => setBasePrice(event.target.value)} inputMode="decimal" className="min-h-11 rounded-control border border-line bg-surface px-4" /></label>
        <button type="button" className="btn-primary min-h-11" onClick={generate}>Generate</button>
      </div>
      {rows.length ? (
        <div className="mt-6 overflow-x-auto rounded-card border border-line">
          <table className="min-w-[760px] w-full text-sm">
            <thead><tr className="border-b border-line text-left"><th className="p-3">Color</th><th className="p-3">Size</th><th className="p-3">Price (₱)</th><th className="p-3">Stock</th><th className="p-3"></th></tr></thead>
            <tbody>
              {rows.map((row, index) => (
                <tr key={`${row.color}-${row.size}`} className="border-b border-line last:border-0">
                  <td className="p-3 font-semibold">{row.color}</td>
                  <td className="p-3">{row.size}</td>
                  <td className="p-3"><input value={row.pricePesos} onChange={(event) => setRows((current) => current.map((entry, i) => i === index ? { ...entry, pricePesos: event.target.value } : entry))} className="min-h-11 w-32 rounded-control border border-line bg-surface px-3" /></td>
                  <td className="p-3"><input type="number" min={0} max={99999} value={row.stock} onChange={(event) => setRows((current) => current.map((entry, i) => i === index ? { ...entry, stock: Number(event.target.value) } : entry))} className="min-h-11 w-28 rounded-control border border-line bg-surface px-3" /><span className="ml-2 text-xs text-ink-soft">{row.stock === 0 ? "Sold out" : row.stock <= 3 ? "Low stock" : ""}</span></td>
                  <td className="p-3">{row.id ? <form action={removeVariant.bind(null, productId, row.id)}><button type="submit" className="min-h-11 rounded-control px-3 text-red-700">Remove</button></form> : null}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
      <div className="mt-5 flex items-center gap-4">
        <button type="button" className="btn-primary" onClick={save}>Save variants</button>
        <p role="status" className="text-sm text-ink-soft">{message}</p>
      </div>
    </div>
  );
}

"use client";

import { useActionState } from "react";
import { updateVariantStock } from "@/app/seller/actions";

export default function StockEditForm({ variantId, stock, compact = false }: { variantId: string; stock: number; compact?: boolean }) {
  const [state, action, pending] = useActionState(updateVariantStock, null);
  return (
    <form action={action} className={compact ? "grid grid-cols-[80px_44px] gap-2" : "grid grid-cols-[90px_44px] gap-2"}>
      <input type="hidden" name="variantId" value={variantId} />
      <label className="sr-only" htmlFor={`stock-${variantId}`}>Stock quantity</label>
      <input id={`stock-${variantId}`} name="stock" type="number" min="0" max="99999" defaultValue={stock} className="min-h-11 w-full rounded-control border border-line bg-surface px-3" />
      <button type="submit" disabled={pending} className="btn-secondary px-3" aria-label="Save stock">Save</button>
      {state?.error ? <p role="alert" className="col-span-2 text-xs text-red-700">{state.error}</p> : null}
    </form>
  );
}

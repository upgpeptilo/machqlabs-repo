"use client";

import { useState, useTransition } from "react";
import { updatePaymentMethods } from "@/app/admin/actions";
import { paymentLogoUrl, type PaymentMethod } from "@/lib/payment-methods";

const inputClass =
  "mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:border-[#1b6b80] focus:outline-none";

export default function PaymentMethodsForm({ initialMethods }: { initialMethods: PaymentMethod[] }) {
  const [methods, setMethods] = useState(initialMethods);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  const enabledCount = methods.filter((m) => m.enabled).length;

  function update(id: string, patch: Partial<PaymentMethod>) {
    setSaved(false);
    setMethods((prev) => prev.map((m) => (m.id === id ? { ...m, ...patch } : m)));
  }

  function save() {
    setError("");
    const missing = methods.find((m) => m.enabled && !m.details.trim());
    if (missing) {
      setError(`Add the payment details for ${missing.name}, or switch it off.`);
      return;
    }
    const formData = new FormData();
    formData.set("paymentMethods", JSON.stringify(methods));
    startTransition(async () => {
      try {
        await updatePaymentMethods(formData);
        setSaved(true);
      } catch {
        setError("Couldn't save. Please try again.");
      }
    });
  }

  return (
    <div className="mt-6 max-w-2xl rounded-lg border border-neutral-200 bg-white p-6">
      <p className="text-xs text-neutral-500">
        Switch on the methods customers can choose at checkout and fill in where they should pay. The
        details are shown at checkout with a Copy button. Changes go live as soon as you save.
      </p>

      <div className="mt-5 space-y-3">
        {methods.map((m) => (
          <div
            key={m.id}
            className={`rounded-lg border p-4 transition-colors ${
              m.enabled ? "border-[#1b6b80] bg-[#f6fbfc]" : "border-neutral-200"
            }`}
          >
            <label className="flex cursor-pointer items-center gap-3">
              <input
                type="checkbox"
                checked={m.enabled}
                onChange={(e) => update(m.id, { enabled: e.target.checked })}
                className="h-4 w-4 accent-[#1b6b80]"
              />
              <span className="flex h-8 w-8 items-center justify-center">
                {/* eslint-disable-next-line @next/next/no-img-element -- local logo */}
                <img src={paymentLogoUrl(m.logo)} alt="" className="max-h-full max-w-full object-contain" />
              </span>
              <span className="font-medium text-neutral-900">{m.name}</span>
              <span className={`ml-auto text-xs ${m.enabled ? "text-[#1b6b80]" : "text-neutral-400"}`}>
                {m.enabled ? "Shown at checkout" : "Off"}
              </span>
            </label>

            {m.enabled && (
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-medium text-neutral-700" htmlFor={`${m.id}-name`}>
                    Name shown to customers
                  </label>
                  <input
                    id={`${m.id}-name`}
                    value={m.name}
                    onChange={(e) => update(m.id, { name: e.target.value })}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-neutral-700" htmlFor={`${m.id}-details`}>
                    Pay to (address, email, @handle, phone…)
                  </label>
                  <input
                    id={`${m.id}-details`}
                    value={m.details}
                    onChange={(e) => update(m.id, { details: e.target.value })}
                    className={`${inputClass} font-mono`}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="text-xs font-medium text-neutral-700" htmlFor={`${m.id}-instructions`}>
                    Instructions (optional)
                  </label>
                  <textarea
                    id={`${m.id}-instructions`}
                    rows={2}
                    value={m.instructions}
                    onChange={(e) => update(m.id, { instructions: e.target.value })}
                    placeholder="e.g. Put your order number in the payment note."
                    className={inputClass}
                  />
                </div>
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={save}
          disabled={pending}
          className="rounded bg-[#1b6b80] px-5 py-2.5 font-semibold text-white hover:bg-[#164f5f] disabled:opacity-60"
        >
          {pending ? "Saving…" : "Save Payment Methods"}
        </button>
        {saved && !pending && <span className="text-sm text-green-700">Saved ✓</span>}
        {error && <span className="text-sm text-red-600">{error}</span>}
      </div>
      {enabledCount === 0 && (
        <p className="mt-3 text-xs text-amber-600">
          No methods are switched on — customers won&apos;t be able to place an order.
        </p>
      )}
    </div>
  );
}

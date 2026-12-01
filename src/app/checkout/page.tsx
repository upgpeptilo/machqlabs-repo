"use client";

import Image from "next/image";
import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useCart, type CartItem } from "@/lib/cart";
import { createClient } from "@/lib/supabase/client";
import { formatAmount } from "@/lib/currency";
import type { ProductVariant } from "@/lib/products";
import {
  parsePaymentMethods,
  paymentLogoUrl,
  PAYMENT_METHODS_SETTING_KEY,
  type PaymentMethod,
} from "@/lib/payment-methods";
import { getOrderSource } from "@/lib/order-source";
import { placeOrder } from "./actions";

type Option = { name: string; logo?: string; emoji?: string };

function PaymentDetails({ method }: { method: PaymentMethod }) {
  const [copied, setCopied] = useState(false);

  async function copyDetails() {
    try {
      await navigator.clipboard.writeText(method.details);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  if (!method.details && !method.instructions) return null;

  return (
    <div className="rounded-lg border border-[#1b6b80] bg-[#eef7f9] p-4">
      <p className="text-sm font-semibold text-neutral-900">Pay with {method.name}</p>
      {method.instructions && (
        <p className="mt-1 whitespace-pre-line text-xs text-neutral-600">{method.instructions}</p>
      )}
      {method.details && (
        <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center">
          <code className="flex-1 break-all rounded border border-neutral-300 bg-white px-3 py-2 font-mono text-sm text-neutral-900 select-all">
            {method.details}
          </code>
          <button
            type="button"
            onClick={copyDetails}
            className="rounded bg-[#1b6b80] px-4 py-2 text-sm font-semibold text-white hover:bg-[#164f5f]"
          >
            {copied ? "Copied!" : "Copy"}
          </button>
        </div>
      )}
    </div>
  );
}

function OptionDropdown({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: Option[];
  value: string;
  onChange: (name: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const selected = options.find((o) => o.name === value);

  return (
    <div className="relative">
      <label className="text-sm font-medium text-neutral-700">{label}</label>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="mt-1.5 flex w-full items-center justify-between rounded-lg border border-neutral-300 px-3 py-2.5 text-left focus:border-[#1b6b80] focus:outline-none"
      >
        <span className="flex items-center gap-2">
          {selected ? (
            selected.logo ? (
              <span className="flex h-7 w-7 items-center justify-center">
                {/* eslint-disable-next-line @next/next/no-img-element -- local logo, next/image blocks SVGs by default */}
                <img src={selected.logo} alt="" className="max-h-full max-w-full object-contain" />
              </span>
            ) : (
              <span className="flex h-7 w-7 items-center justify-center text-lg leading-none">{selected.emoji}</span>
            )
          ) : null}
          <span className={selected ? "text-neutral-900" : "text-neutral-400"}>
            {selected?.name ?? `Select ${label.toLowerCase()}`}
          </span>
        </span>
        <span className="text-neutral-400">▾</span>
      </button>
      {open && (
        <div className="absolute z-10 mt-1 grid max-h-64 w-full grid-cols-3 gap-2 overflow-auto rounded-lg border border-neutral-200 bg-white p-2 shadow-lg">
          {options.map((option) => (
            <button
              key={option.name}
              type="button"
              onClick={() => {
                onChange(option.name);
                setOpen(false);
              }}
              className={`flex flex-col items-center gap-1.5 rounded-lg border p-2.5 text-center transition-colors ${
                value === option.name
                  ? "border-[#1b6b80] bg-[#eef7f9]"
                  : "border-neutral-200 hover:border-neutral-400"
              }`}
            >
              <span className="flex h-11 w-11 items-center justify-center">
                {option.logo ? (
                  // eslint-disable-next-line @next/next/no-img-element -- local logo, next/image blocks SVGs by default
                  <img src={option.logo} alt="" className="max-h-full max-w-full object-contain" />
                ) : (
                  <span className="text-3xl leading-none">{option.emoji}</span>
                )}
              </span>
              <span className="text-xs font-medium text-neutral-700">{option.name}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function CheckoutContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const buySlug = searchParams.get("buy");
  const buySize = searchParams.get("size") ?? "";
  const { items: cartItems, removeItem, clear } = useCart();

  const [buyNowItem, setBuyNowItem] = useState<CartItem | null>(null);
  const [loading, setLoading] = useState(!!buySlug);
  const [submitted, setSubmitted] = useState(false);
  const [payment, setPayment] = useState("");
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[] | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [orderNumber, setOrderNumber] = useState<number | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<{
    name: string;
    email: string;
    phone: string;
    address: string;
    payment: string;
    items: CartItem[];
    total: number;
  } | null>(null);

  // payment methods are managed from /admin/payments
  useEffect(() => {
    createClient()
      .from("settings")
      .select("value")
      .eq("key", PAYMENT_METHODS_SETTING_KEY)
      .maybeSingle()
      .then(({ data }) => {
        const enabled = parsePaymentMethods(data?.value).filter((m) => m.enabled);
        setPaymentMethods(enabled);
        if (enabled.length === 1) setPayment(enabled[0].name);
      });
  }, []);

  const paymentOptions: Option[] = (paymentMethods ?? []).map((m) => ({ name: m.name, logo: paymentLogoUrl(m.logo) }));
  const selectedMethod = paymentMethods?.find((m) => m.name === payment);

  useEffect(() => {
    if (!buySlug) return;
    const supabase = createClient();
    supabase
      .from("products")
      .select("slug, title, variants, image300")
      .eq("slug", buySlug)
      .maybeSingle()
      .then(({ data }) => {
        if (data) {
          const variants = data.variants as ProductVariant[];
          const variant = variants.find((v) => v.size === buySize) ?? variants[0];
          setBuyNowItem({
            slug: data.slug,
            title: data.title,
            image: data.image300,
            price: variant?.price ?? 0,
            size: variant?.size ?? "",
            qty: 1,
          });
        }
        setLoading(false);
      });
  }, [buySlug, buySize]);

  const items = buySlug ? (buyNowItem ? [buyNowItem] : []) : cartItems;
  const subtotal = items.reduce((sum, i) => sum + i.price * i.qty, 0);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!payment || submitting) return;
    const data = new FormData(e.currentTarget);
    const name = String(data.get("name"));
    const phone = String(data.get("phone") ?? "");
    setSubmitting(true);
    try {
      const number = await placeOrder({
        name,
        email: String(data.get("email")),
        phone,
        address: String(data.get("address")),
        paymentMethod: payment,
        source: getOrderSource(),
        items,
        total: subtotal,
      });
      setOrderNumber(number);
      setConfirmedOrder({ name, email: String(data.get("email")), phone, address: String(data.get("address")), payment, items, total: subtotal });
      setSubmitted(true);
      if (!buySlug) clear();
    } catch {
      setSubmitting(false);
      alert("Something went wrong placing your order. Please try again.");
    }
  }

  if (submitted) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <h1 className="text-2xl font-bold text-[#1b6b80]">Order Received</h1>
        <p className="mt-3 text-neutral-600">
          Your order number is{" "}
          <span className="font-semibold text-neutral-900">
            ORD-{String(orderNumber).padStart(4, "0")}
          </span>
          .
          Please send the prepared email below so our team can confirm payment and shipping.
        </p>
        <div className="mt-6 space-y-2 rounded-lg border border-neutral-200 bg-neutral-50 p-4 text-left text-sm text-neutral-600">
          <p className="font-semibold text-neutral-900">What happens next?</p>
          <p>1. Open and send the prepared email to complete your order request.</p>
          <p>2. Our team will review your request and reply with payment details.</p>
          <p>3. Once payment is confirmed, your order is processed and shipped.</p>
        </div>
        {confirmedOrder && orderNumber && (
          <a
            href={`mailto:info@machqlab.com?subject=${encodeURIComponent(`Order ORD-${String(orderNumber).padStart(4, "0")}`)}&body=${encodeURIComponent([
              `Order: ORD-${String(orderNumber).padStart(4, "0")}`,
              `Name: ${confirmedOrder.name}`,
              `Email: ${confirmedOrder.email}`,
              `Phone: ${confirmedOrder.phone}`,
              `Shipping address: ${confirmedOrder.address}`,
              `Payment method: ${confirmedOrder.payment}`,
              "Items:",
              ...confirmedOrder.items.map((item) => `${item.title} ${item.size} × ${item.qty}: ${formatAmount(item.price * item.qty)}`),
              `Total: ${formatAmount(confirmedOrder.total)}`,
            ].join("\n"))}`}
            className="mt-4 inline-flex items-center justify-center rounded bg-[#1b6b80] px-5 py-2.5 font-semibold text-white hover:bg-[#164f5f]"
          >
            Send Order by Email
          </a>
        )}
        <div>
          <Link href="/products" className="mt-6 inline-block rounded bg-[#1b6b80] px-5 py-2.5 font-semibold text-white hover:bg-[#164f5f]">
            Continue Shopping
          </Link>
        </div>
      </div>
    );
  }

  if (loading) {
    return <div className="mx-auto max-w-2xl px-4 py-16 text-center text-neutral-500">Loading…</div>;
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <h1 className="text-2xl font-bold text-[#1b6b80]">Checkout</h1>
        <p className="mt-3 text-neutral-600">There&apos;s nothing to check out yet.</p>
        <Link href="/products" className="mt-6 inline-block rounded bg-[#1b6b80] px-5 py-2.5 font-semibold text-white hover:bg-[#164f5f]">
          Browse Products
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-16">
      <h1 className="text-2xl font-bold text-[#1b6b80]">Checkout</h1>

      <div className="mt-6 divide-y divide-neutral-200 rounded-lg border border-neutral-200 bg-white">
        {items.map((item) => (
          <div key={`${item.slug}-${item.size}`} className="flex items-center gap-4 p-4">
            <Image src={item.image} alt={item.title} width={56} height={56} className="rounded border border-neutral-200 object-contain" />
            <div className="flex-1">
              <p className="font-semibold text-neutral-900">{item.title}</p>
              <p className="text-sm text-neutral-500">
                {item.size && `Size: ${item.size} · `}Qty: {item.qty}
              </p>
            </div>
            <p className="text-sm font-semibold text-neutral-700">
              {formatAmount(item.price * item.qty)}
            </p>
            <button
              type="button"
              onClick={() => (buySlug ? router.push("/products") : removeItem(item.slug, item.size))}
              className="text-sm text-red-600 underline"
            >
              Cancel
            </button>
          </div>
        ))}
      </div>

      <div className="mt-4 flex items-center justify-between rounded-lg border border-neutral-200 bg-white p-4">
        <p className="font-semibold text-neutral-900">Total</p>
        <p className="font-semibold text-[#1b6b80]">{formatAmount(subtotal)}</p>
      </div>

      <form onSubmit={handleSubmit} className="mt-8 space-y-4 rounded-lg border border-neutral-200 bg-white p-6">
        <h2 className="font-semibold text-neutral-900">Your Details</h2>
        <div>
          <label className="text-sm font-medium text-neutral-700" htmlFor="name">Full Name</label>
          <input id="name" name="name" type="text" required className="mt-1.5 w-full rounded-lg border border-neutral-300 px-3 py-2.5 focus:border-[#1b6b80] focus:outline-none" />
        </div>
        <div>
          <label className="text-sm font-medium text-neutral-700" htmlFor="email">Email</label>
          <input id="email" name="email" type="email" required className="mt-1.5 w-full rounded-lg border border-neutral-300 px-3 py-2.5 focus:border-[#1b6b80] focus:outline-none" />
        </div>
        <div>
          <label className="text-sm font-medium text-neutral-700" htmlFor="phone">Phone / WhatsApp Number (optional)</label>
          <input id="phone" name="phone" type="tel" placeholder="e.g. +1 555 123 4567" className="mt-1.5 w-full rounded-lg border border-neutral-300 px-3 py-2.5 focus:border-[#1b6b80] focus:outline-none" />
        </div>
        <div>
          <label className="text-sm font-medium text-neutral-700" htmlFor="address">Shipping Address</label>
          <textarea id="address" name="address" required rows={3} className="mt-1.5 w-full rounded-lg border border-neutral-300 px-3 py-2.5 focus:border-[#1b6b80] focus:outline-none" />
        </div>
        {paymentMethods === null ? (
          <p className="text-sm text-neutral-500">Loading payment methods…</p>
        ) : paymentMethods.length === 0 ? (
          <p className="text-sm text-amber-700">
            Online ordering is temporarily unavailable. Please contact us to place an order.
          </p>
        ) : (
          <OptionDropdown
            label="Payment Method"
            options={paymentOptions}
            value={payment}
            onChange={setPayment}
          />
        )}
        {selectedMethod && <PaymentDetails method={selectedMethod} />}
        <p className="text-xs text-neutral-500">We&apos;ll email you to confirm payment and shipping after you place your order.</p>
        <button
          type="submit"
          disabled={submitting || !payment}
          className="w-full rounded bg-[#6b3fd4] py-3 font-semibold text-white hover:bg-[#5c33bd] disabled:opacity-60"
        >
          {submitting ? "Placing Order…" : "Place Order"}
        </button>
      </form>
    </div>
  );
}

export default function CheckoutPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-2xl px-4 py-16 text-center text-neutral-500">Loading…</div>}>
      <CheckoutContent />
    </Suspense>
  );
}

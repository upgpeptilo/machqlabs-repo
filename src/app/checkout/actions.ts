"use server";

import { createAdminClient } from "@/lib/supabase/admin";
import type { CartItem } from "@/lib/cart";

export async function placeOrder(order: {
  name: string;
  email: string;
  phone?: string;
  address: string;
  paymentMethod: string;
  source?: string;
  items: CartItem[];
  total: number;
}) {
  const supabase = createAdminClient();
  const row = {
    name: order.name,
    email: order.email,
    phone: order.phone ?? "",
    address: order.address,
    payment_method: order.paymentMethod,
    currency: "USD", // ponytail: column is NOT NULL and never shown; prices are stored in this base
    items: order.items,
    total: order.total,
  };
  const source = String(order.source ?? "").slice(0, 200);

  let { data, error } = await supabase
    .from("orders")
    .insert({ ...row, source })
    .select("order_number")
    .single();

  // `source` column not added yet (supabase/order_source.sql not run) — still take the order
  if (error && /source/i.test(error.message)) {
    ({ data, error } = await supabase.from("orders").insert(row).select("order_number").single());
  }

  if (error || !data) throw error ?? new Error("Order insert failed");
  return data.order_number as number;
}

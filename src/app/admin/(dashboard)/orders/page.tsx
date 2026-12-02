import { formatAmount } from "@/lib/currency";
import { createClient } from "@/lib/supabase/server";
import StatusSelect from "@/components/admin/StatusSelect";
import DeleteOrderButton from "@/components/admin/DeleteOrderButton";
import { buildWhatsappLink } from "@/lib/whatsapp";

export const metadata = { title: "Orders – Admin" };

type OrderItem = { title: string; size: string; qty: number; price: number };

export default async function OrdersPage() {
  const supabase = await createClient();
  const { data: orders } = await supabase
    .from("orders")
    .select("*")
    .order("created_at", { ascending: false });

  return (
    <div>
      <h1 className="text-2xl font-bold text-[#1b6b80]">Orders</h1>

      <div className="mt-6 max-w-3xl divide-y divide-neutral-200 rounded-lg border border-neutral-200 bg-white">
        {(orders ?? []).map((order) => (
          <details key={order.id} className="group">
            <summary className="flex cursor-pointer flex-wrap items-center gap-4 p-4 hover:bg-neutral-50">
              <span className="rounded-full bg-[#eef7f9] px-2.5 py-1 text-sm font-semibold text-[#1b6b80]">
                ORD-{String(order.order_number).padStart(4, "0")}
              </span>
              <span className="flex-1 text-sm text-neutral-700">
                {order.name} · {order.email}
              </span>
              {order.source && (
                <span className="rounded-full bg-neutral-100 px-2.5 py-1 text-xs font-medium text-neutral-600">
                  {order.source}
                </span>
              )}
              <span className="text-sm font-semibold text-neutral-700">
                {formatAmount(Number(order.total))}
              </span>
              <StatusSelect orderId={order.id} status={order.status} />
              <span className="text-xs text-neutral-400">{new Date(order.created_at).toLocaleString()}</span>
            </summary>
            <div className="space-y-1 border-t border-neutral-100 p-4 pt-3 text-sm text-neutral-600">
              <p>Address: {order.address}</p>
              <p>Payment: {order.payment_method}</p>
              <p>Came from: {order.source || "Not recorded"}</p>
              {order.phone && (
                <p className="flex flex-wrap items-center gap-2">
                  <span>Phone: {order.phone}</span>
                  <a
                    href={buildWhatsappLink(
                      order.phone,
                      `Hi ${order.name}, this is MachQ Labs regarding your order ORD-${String(order.order_number).padStart(4, "0")}.`
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-full bg-[#25D366]/10 px-2.5 py-1 text-xs font-semibold text-[#128C4A] hover:bg-[#25D366]/20"
                  >
                    Message on WhatsApp
                  </a>
                </p>
              )}
              <ul className="list-disc pl-5">
                {(order.items as OrderItem[]).map((item, idx) => (
                  <li key={idx}>
                    {item.title}
                    {item.size ? ` (${item.size})` : ""} x{item.qty} — {formatAmount(Number(item.price))}
                  </li>
                ))}
              </ul>
              <div className="pt-2">
                <DeleteOrderButton orderId={order.id} />
              </div>
            </div>
          </details>
        ))}
        {(orders ?? []).length === 0 && <p className="p-4 text-sm text-neutral-500">No orders yet.</p>}
      </div>
    </div>
  );
}

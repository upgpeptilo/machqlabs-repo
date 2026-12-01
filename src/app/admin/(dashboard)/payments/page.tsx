import { getPaymentMethods } from "@/lib/settings";
import PaymentMethodsForm from "@/components/admin/PaymentMethodsForm";

export const metadata = { title: "Payment Methods – Admin" };

export default async function PaymentMethodsPage() {
  const paymentMethods = await getPaymentMethods();

  return (
    <div>
      <h1 className="text-2xl font-bold text-[#1b6b80]">Payment Methods</h1>
      <PaymentMethodsForm initialMethods={paymentMethods} />
    </div>
  );
}

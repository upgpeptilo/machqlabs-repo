import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getProduct, storageText, disclaimerText } from "@/lib/products";
import ProductActions from "@/components/ProductActions";
import Reviews from "@/components/Reviews";

// Product slug → matching guide on the MachQ Labs UK blog (machqlab.co.uk/blog/...).
// Add a line here when a new guide is published there.
const researchGuides: Record<string, string> = {
  "bpc-157-research-peptide": "bpc-157-uk-research-guide",
  "tb500-research-peptide": "tb-500-uk-research-guide",
  ghkcu: "ghk-cu-copper-peptide-guide",
  glow: "glow-peptide-uk-guide",
  "klow-research-peptide-blend": "klow-peptide-blend-guide",
};

export default async function ProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const product = await getProduct(slug);
  if (!product) notFound();

  return (
    <div>
      <div className="mx-auto max-w-6xl px-4 py-16">
        <div className="grid gap-12 sm:grid-cols-2">
          <Image
            src={product.image600}
            alt={product.title}
            width={600}
            height={600}
            className="w-full rounded-lg border border-neutral-200 bg-white object-contain"
          />
          <div>
            <h1 className="text-3xl font-bold text-[#1b6b80]">{product.title}</h1>

            <ProductActions product={product} />

            <div className="mt-10 space-y-2 border-t border-neutral-200 pt-6">
              {product.specs.map((spec) => (
                <p key={spec.label} className="text-sm">
                  <span className="font-semibold text-neutral-900">{spec.label}: </span>
                  <span className="text-neutral-600">{spec.value}</span>
                </p>
              ))}
            </div>

            <div className="mt-8 border-t border-neutral-200 pt-6">
              <h2 className="text-sm font-semibold text-neutral-900">Storage &amp; Handling</h2>
              <p className="mt-2 text-sm text-neutral-600">{storageText}</p>
            </div>

            <div className="mt-8 border-t border-neutral-200 pt-6">
              <h2 className="text-sm font-semibold text-neutral-900">Research guide</h2>
              <p className="mt-2 text-sm text-neutral-600">
                {researchGuides[slug] ? "Want the background on this compound? " : "Looking for background on our compounds? "}
                <a
                  href={"https://www.machqlab.co.uk/blog" + (researchGuides[slug] ? "/" + researchGuides[slug] : "")}
                  className="text-[#1b6b80] underline"
                >
                  {researchGuides[slug] ? "Read the full research guide on the MachQ Labs blog" : "Browse the MachQ Labs research blog"}
                </a>
                .
              </p>
            </div>

            <p className="mt-6 text-xs text-neutral-500">
              ⚠️ {disclaimerText}{" "}
              <Link href="/termsconditions" className="text-[#1b6b80] underline">
                Terms &amp; Conditions
              </Link>
              .
            </p>
          </div>
        </div>
      </div>

      <Reviews limit={3} title="What Customers Say" />
    </div>
  );
}

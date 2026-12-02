import Image from "next/image";
import Link from "next/link";

const linkColumns = [
  { href: "/products", label: "Products" },
  { href: "/contact", label: "Contact" },
];

// ponytail: these routes aren't built yet, shown as plain text for visual parity until they exist
const plannedLinks = ["Returns Policy", "Privacy Policy", "Legal Policy", "Terms & Conditions"];

export default function Footer() {
  return (
    <footer className="bg-[#1b6b80] text-white/90">
      <div className="mx-auto max-w-6xl px-4 py-12">
        <Image src="/images/logo.png" alt="MachQ Labs" width={160} height={30} className="brightness-0 invert" />

        <div className="mt-8 grid gap-8 border-t border-white/15 pt-8 sm:grid-cols-3">
          <nav className="flex flex-col gap-2 text-sm">
            {linkColumns.map((link) => (
              <Link key={link.href} href={link.href} className="hover:text-white">
                {link.label}
              </Link>
            ))}
            <a href="https://www.machqlab.co.uk/blog" className="hover:text-white">
              Research Blog (UK)
            </a>
          </nav>
          <ul className="flex flex-col gap-2 text-sm text-white/70">
            {plannedLinks.map((label) => (
              <li key={label}>{label}</li>
            ))}
          </ul>
          <div>
            <h3 className="font-semibold text-white">Newsletter</h3>
            <p className="mt-1 text-sm text-white/70">Join our newsletter for new offers.</p>
            <form className="mt-3 flex">
              <input
                type="email"
                placeholder="Email"
                className="w-full rounded-l bg-white/10 px-3 py-2 text-sm placeholder:text-white/50 focus:outline-none"
              />
              <button
                type="submit"
                className="rounded-r bg-white/20 px-4 text-sm font-semibold hover:bg-white/30"
              >
                →
              </button>
            </form>
          </div>
        </div>

        <div className="mt-10 space-y-1 border-t border-white/15 pt-6 text-xs leading-relaxed text-white/60">
          <p>MachQ Labs. UK based. Worldwide shipping. For research purposes.</p>
          <p>
            UK customers can also order from{" "}
            <a href="https://www.machqlab.co.uk" className="underline hover:text-white">
              MachQ Labs UK (machqlab.co.uk)
            </a>
            .
          </p>
          <p>
            MachQLabs is the trading name of CLIENTMACH LTD, a company registered in England &amp; Wales under
            company number 15764475. Based in the United Kingdom, serving research customers worldwide.
          </p>
          <p>support@machqlabs.com · VAT Number GB516977157</p>
          <p>© {new Date().getFullYear()} MachQ Labs. All Rights Reserved.</p>
        </div>
      </div>
    </footer>
  );
}

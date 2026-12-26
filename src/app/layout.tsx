import type { Metadata } from "next";
import { Cormorant_Garamond, Inter } from "next/font/google";
import Link from "next/link";
import { Toaster } from "react-hot-toast";
import { LuMessageCircle } from "react-icons/lu";
import { BRAND, CONTACT, TAGLINE } from "@/lib/config";
import Header from "@/components/Header";
import "./globals.css";

const cormorant = Cormorant_Garamond({ variable: "--font-cormorant", subsets: ["latin"], weight: ["400", "500", "600"], style: ["normal", "italic"] });
const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });

export const metadata: Metadata = { title: `${BRAND} — Luxury private villas`, description: TAGLINE };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={`${cormorant.variable} ${inter.variable} font-sans antialiased`}>
        <Header brand={BRAND} />
        <main className="pt-14 sm:pt-16">{children}</main>
        <footer id="contact" className="mt-12 border-t border-ink/5 bg-sand/60 text-stone">
          <div className="mx-auto grid max-w-7xl gap-8 px-5 pb-10 pt-12 sm:grid-cols-2 sm:gap-12 sm:pt-16 md:px-10 lg:grid-cols-[2fr_1fr_1fr_1fr]">
            <div>
              <p className="font-serif text-3xl text-ink">{BRAND}</p>
              <p className="mt-4 max-w-sm text-sm leading-relaxed">{TAGLINE}. Handpicked private homes in the City of Lakes.</p>
            </div>
            <FooterCol title="Explore">
              <Link href="/villas" className="transition hover:text-ink">All villas</Link>
              <Link href="/#villas" className="transition hover:text-ink">The collection</Link>
            </FooterCol>
            <FooterCol title="Reservations">
              {CONTACT.phone && <a href={`tel:${CONTACT.phone}`} className="transition hover:text-ink">{CONTACT.phone}</a>}
              {CONTACT.email && <a href={`mailto:${CONTACT.email}`} className="transition hover:text-ink">{CONTACT.email}</a>}
              {CONTACT.whatsapp && <a href={`https://wa.me/${CONTACT.whatsapp.replace(/\D/g, "")}`} className="transition hover:text-ink">WhatsApp us</a>}
              {!CONTACT.phone && !CONTACT.email && !CONTACT.whatsapp && <span>Request on any villa page; we reply within hours.</span>}
            </FooterCol>
            <FooterCol title="Location">
              <span>Udaipur, Rajasthan</span>
              <span>India</span>
            </FooterCol>
          </div>
          {/* Extra bottom padding keeps the line clear of the bottom-docked booking bar. */}
          <div className="border-t border-ink/10">
            <div className="mx-auto flex max-w-7xl flex-col gap-2 px-5 pb-32 pt-6 text-xs text-stone/80 sm:flex-row sm:items-center sm:justify-between md:px-10">
              <p>© {new Date().getFullYear()} {BRAND}. All rights reserved.</p>
              <p className="tracking-[0.2em] uppercase">Udaipur · Rajasthan</p>
            </div>
          </div>
        </footer>
        {CONTACT.whatsapp && (
          <a href={`https://wa.me/${CONTACT.whatsapp.replace(/\D/g, "")}`} target="_blank" rel="noopener" aria-label="Chat with us on WhatsApp"
            className="fixed bottom-24 right-5 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-[#25D366] text-2xl text-white shadow-lg transition hover:scale-105 lg:bottom-6">
            <LuMessageCircle />
          </a>
        )}
        <Toaster position="top-center" />
      </body>
    </html>
  );
}

function FooterCol({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="text-xs uppercase tracking-[0.2em] text-gold">{title}</p>
      <div className="mt-4 flex flex-col gap-2.5 text-sm">{children}</div>
    </div>
  );
}

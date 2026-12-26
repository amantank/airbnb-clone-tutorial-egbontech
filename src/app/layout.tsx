import type { Metadata } from "next";
import { Cormorant_Garamond, Inter } from "next/font/google";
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
        {/* Bottom padding keeps the line clear of the bottom-docked bar. */}
        <footer id="contact" className="border-t border-ink/10 px-5 pb-28 pt-6 text-center text-xs text-stone">
          © {new Date().getFullYear()} {BRAND}. All rights reserved.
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

import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Unbounded } from "next/font/google";
import "@solana/wallet-adapter-react-ui/styles.css";
import "./globals.css";
import { PwaRegister } from "@/components/PwaRegister";
import { LocaleProvider } from "@/components/LocaleProvider";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });
const unbounded = Unbounded({ variable: "--font-unbounded", subsets: ["latin"], weight: ["400", "500", "600", "700"] });

export const metadata: Metadata = {
  title: "Kwacha Check · Price in kwacha, get paid in USDC",
  description:
    "Type a price in Zambian kwacha (or naira, shillings, cedi, rand). See the live USDC and SOL value from CoinGecko and get paid on Solana with a QR code.",
  icons: { icon: "/icon.svg" },
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "Kwacha Check", statusBarStyle: "black-translucent" },
};

export const viewport: Viewport = {
  themeColor: "#050608",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} ${unbounded.variable} h-full antialiased`}>
      <body className="min-h-full">
        <PwaRegister />
        <link rel="agent-manifest" href="/agents/agent-manifest.json" />
        <LocaleProvider>
          <div className="relative z-[1]">{children}</div>
        </LocaleProvider>
      </body>
    </html>
  );
}

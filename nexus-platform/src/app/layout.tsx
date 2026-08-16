import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "NEXUS Discovery Engine — AI Research OS",
  description: "AI Research Operating System от Kristo Intelligence. AI-генерирани открития, иновации и бизнес анализ. Платете в USDC с x402 Protocol.",
  keywords: ["NEXUS", "AI", "Research", "Innovation", "Discovery", "x402", "USDC", "Kristo Intelligence", "AI agents", "knowledge graph"],
  authors: [{ name: "Kristo Intelligence" }],
  icons: { icon: "https://z-cdn.chatglm.cn/z-ai/static/logo.svg" },
  openGraph: {
    title: "NEXUS Discovery Engine — AI Research OS",
    description: "AI-генерирани открития, иновации и бизнес анализ. Платете в USDC с x402 Protocol.",
    url: "https://nexus.kristo-intelligence.com",
    siteName: "NEXUS Discovery Engine",
    images: [
      {
        url: "https://nexus.kristo-intelligence.com/nexus-overview.png",
        width: 1200,
        height: 630,
        alt: "NEXUS Discovery Engine",
      },
    ],
    locale: "bg_BG",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "NEXUS Discovery Engine — AI Research OS",
    description: "AI-генерирани открития и иновации. Платете в USDC с x402 Protocol.",
    images: ["https://nexus.kristo-intelligence.com/nexus-overview.png"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  alternates: {
    canonical: "https://nexus.kristo-intelligence.com",
  },
};

// Farcaster Frame metadata
export const viewport = {
  themeColor: "#0a0b10",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="bg" suppressHydrationWarning>
      <body className={`${geistSans.variable} ${geistMono.variable} antialiased bg-[#0a0b10] text-white`}>
        {children}
      </body>
    </html>
  );
}
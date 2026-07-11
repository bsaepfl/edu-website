import type { Metadata } from "next";
import { Instrument_Serif } from "next/font/google";
import localFont from "next/font/local";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import ClickPop from "@/components/click-pop";
import "./globals.css";

const instrumentSerif = Instrument_Serif({
  weight: ["400"],
  subsets: ["latin"],
  variable: "--font-display",
});

const switzer = localFont({
  src: [
    { path: "../../public/fonts/Switzer-Regular.woff2", weight: "400", style: "normal" },
    { path: "../../public/fonts/Switzer-Medium.woff2", weight: "500", style: "normal" },
    { path: "../../public/fonts/Switzer-Semibold.woff2", weight: "600", style: "normal" },
    { path: "../../public/fonts/Switzer-Bold.woff2", weight: "700", style: "normal" },
  ],
  variable: "--font-switzer",
  display: "swap",
});

const monaspace = localFont({
  src: [
    { path: "../../public/fonts/MonaspaceNeon-Regular.woff2", weight: "400", style: "normal" },
    { path: "../../public/fonts/MonaspaceNeon-Medium.woff2", weight: "500", style: "normal" },
  ],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "BSA Education | Blockchain Student Association at EPFL",
  description:
    "Interactive blockchain education modules by the Blockchain Student Association at EPFL. Learn cryptography, zero-knowledge proofs, and more.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`dark ${instrumentSerif.variable} ${switzer.variable} ${monaspace.variable} h-full antialiased`}
    >
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Google+Sans+Text:wght@400;500;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-full flex flex-col noise">
        <Navbar />
        <main className="flex-1 pt-20 md:pt-24">{children}</main>
        <Footer />
        <ClickPop />
      </body>
    </html>
  );
}

import type { Metadata, Viewport } from "next";
import { Geist_Mono, Schibsted_Grotesk } from "next/font/google";
import Nav from "@/components/Nav";
import "./globals.css";

const ui = Schibsted_Grotesk({ variable: "--font-ui", subsets: ["latin"] });
const num = Geist_Mono({ variable: "--font-num", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "MetroLab",
  description: "Prácticas de metrología e instrumentación industrial",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#fbfcfd" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es">
      <body className={`${ui.variable} ${num.variable} font-sans antialiased`}>
        <Nav />
        <main className="mx-auto max-w-6xl px-4 pt-8 pb-24 sm:px-6 sm:pt-12">{children}</main>
      </body>
    </html>
  );
}

import type { Metadata } from "next";
import { Cormorant_Garamond, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-serif",
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
  variable: "--font-sans",
});

export const metadata: Metadata = {
  title: "Novamanta | Experiencia & Tradición",
  description: "Plataforma inspirada en la esencia visual editorial y cálida.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" className={`${cormorant.variable} ${jakarta.variable} scroll-smooth`}>
      <body className="bg-[#FAF7F2] text-[#1C1A17] font-sans antialiased selection:bg-[#B85D3B] selection:text-white">
        {children}
      </body>
    </html>
  );
}
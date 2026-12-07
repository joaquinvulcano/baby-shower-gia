import type { Metadata } from "next";
import { Cormorant_Garamond, DM_Sans } from "next/font/google";
import { eventConfig } from "@/config/event";
import "./globals.css";

const cormorant = Cormorant_Garamond({
  variable: "--font-cormorant",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  display: "swap",
});

const dmSans = DM_Sans({
  variable: "--font-dm-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  display: "swap",
});

export const metadata: Metadata = {
  title: `Baby Shower de ${eventConfig.babyName} · ${eventConfig.parents}`,
  description: `Te invitamos a celebrar la llegada de ${eventConfig.babyName} en la primera semana de febrero. Confirmá tu asistencia para que te avisemos apenas cerremos día y lugar.`,
  openGraph: {
    title: `Baby Shower de ${eventConfig.babyName}`,
    description: `${eventConfig.parents} te invitan a celebrar la espera de ${eventConfig.babyName}. Reservate la primera semana de febrero.`,
    locale: "es_AR",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="es-AR"
      className={`${cormorant.variable} ${dmSans.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col selection:bg-primary selection:text-ink">
        {children}
      </body>
    </html>
  );
}

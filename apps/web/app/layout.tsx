import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const inter = Inter({
  variable: "--font-sans",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
  weight: ["400", "500", "700"],
});

export const metadata: Metadata = {
  title: "Drop — Open. Drop. Done.",
  description:
    "Instant file sharing across every device on your network. No sign-up, no QR codes, no room codes. Open drop.krl.kr and your nearby devices are already there.",
  metadataBase: new URL("https://drop.krl.kr"),
  openGraph: {
    title: "Drop — Open. Drop. Done.",
    description:
      "Instant file sharing across every device on your network. Open the browser, your devices are already there.",
    url: "https://drop.krl.kr",
    siteName: "Drop",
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
      lang="en"
      className={`${inter.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-canvas text-ink font-sans">
        {children}
      </body>
    </html>
  );
}

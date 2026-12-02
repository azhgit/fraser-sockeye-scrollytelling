import type { Metadata } from "next";
import { Bricolage_Grotesque, Source_Serif_4 } from "next/font/google";
import { SmoothScroll } from "@/components/SmoothScroll";
import "./globals.css";

const bricolage = Bricolage_Grotesque({
  variable: "--font-bricolage",
  subsets: ["latin"],
  axes: ["opsz", "wdth"],
});

// No `opsz` axis here: this face sets body text near its default optical size, and the axis would add about 70 KB.
// Bricolage keeps `opsz` because it sets the large headline.
const sourceSerif = Source_Serif_4({
  variable: "--font-source-serif",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Wild Swings: Fraser Sockeye, 1950–2024",
  description:
    "A scroll-driven look at 75 years of Fraser River sockeye salmon counts. An independent demo built from public data.",
  authors: [{ name: "Andrew Huang", url: "https://azhgit.github.io/" }],
  openGraph: {
    title: "Wild Swings: Fraser Sockeye, 1950–2024",
    description: "A scroll-driven look at 75 years of Fraser River sockeye salmon counts, built from public data.",
    type: "website",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${bricolage.variable} ${sourceSerif.variable} antialiased`}>
      <body>
        <SmoothScroll />
        {children}
      </body>
    </html>
  );
}

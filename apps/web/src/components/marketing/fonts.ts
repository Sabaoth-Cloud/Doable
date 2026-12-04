import { Funnel_Display, Funnel_Sans } from "next/font/google";

// Marketing surfaces (landing, auth, legal) re-point the app's font variables; the product keeps its own.
const display = Funnel_Display({ subsets: ["latin"], variable: "--font-display", display: "swap" });
const sans = Funnel_Sans({ subsets: ["latin"], variable: "--font-sans", display: "swap" });

export const marketingFonts = `${display.variable} ${sans.variable} font-sans`;

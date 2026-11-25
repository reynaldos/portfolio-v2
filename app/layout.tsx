import type { Metadata, Viewport } from "next";
import { Anybody, Geist, JetBrains_Mono } from "next/font/google";
import localFont from "next/font/local";
import "./globals.css";
import { SITE } from "@/lib/site";

const any = Anybody({ subsets: ["latin"], axes: ["wdth"], variable: "--f-any", fallback: ["Arial Black", "sans-serif"], display: "swap" });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--f-mono", fallback: ["ui-monospace", "monospace"], display: "swap" });
// Saira Stencil One is not in next/font/google (only the lighter variable Saira Stencil is), so it ships locally
const stn = localFont({ src: "./fonts/SairaStencilOne-Regular.woff2", variable: "--f-stn", fallback: ["JetBrains Mono", "monospace"], display: "swap" });
const body = Geist({ subsets: ["latin"], variable: "--f-body", fallback: ["system-ui", "sans-serif"], display: "swap" });

// marks that JS runs (data-js: CSS swaps the no-JS fallbacks out before first paint) and
// sets the saved view before first paint, so there is no flash of the blueprint
// and on the home page, when the hero will open settled, holds the name hidden until the hero has placed it (no top-left flash)
const VIEW_SCRIPT = `try{var r=document.documentElement,v=localStorage.getItem("rs-view");r.dataset.js="";if(v==="bp"||v==="pp"||v==="mt")r.dataset.view=v;if(location.pathname==="/"&&matchMedia("(min-width: 721px)").matches){var h=JSON.parse(sessionStorage.getItem("rs-hero")||"null");if(h&&h.T>=.93||matchMedia("(prefers-reduced-motion: reduce)").matches)r.dataset.hxHold=""}}catch(e){}`;

export const viewport: Viewport = { themeColor: "#0C2A6E", colorScheme: "dark" };

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: { default: "Rey Sanchez — Software Engineer", template: "%s · Rey Sanchez" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // the view script and browser extensions change <html> before React loads
    <html lang="en" suppressHydrationWarning className={`${any.variable} ${mono.variable} ${stn.variable} ${body.variable}`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: VIEW_SCRIPT }} />
      </head>
      <body>{children}</body>
    </html>
  );
}

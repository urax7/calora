import type { Metadata, Viewport } from "next";
import { Alexandria, Inter, Poppins } from "next/font/google";
import { ThemeProvider } from "next-themes";
import { Toaster } from "@/components/ui/sonner";
import { I18nProvider } from "@/components/i18n-provider";
import { getLang } from "@/lib/lang";
import { dirOf, getDict } from "@/lib/i18n";
import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"], display: "swap" });
const poppins = Poppins({ variable: "--font-poppins", subsets: ["latin"], weight: ["500", "600", "700"], display: "swap" });
const alexandria = Alexandria({ variable: "--font-alexandria", subsets: ["arabic", "latin"], display: "swap" });

export async function generateMetadata(): Promise<Metadata> {
  const t = getDict(await getLang());
  return {
    title: "Calora",
    description: t.appTagline,
  };
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f6fbf7" },
    { media: "(prefers-color-scheme: dark)", color: "#0b1410" },
  ],
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const lang = await getLang();
  const dir = dirOf(lang);

  return (
    <html
      lang={lang}
      dir={dir}
      suppressHydrationWarning
      className={`${inter.variable} ${poppins.variable} ${alexandria.variable} h-full`}
    >
      <body className="min-h-full">
        <ThemeProvider attribute="class" defaultTheme="dark" enableSystem disableTransitionOnChange>
          <I18nProvider lang={lang}>
            {children}
            <Toaster position="top-center" dir={dir} />
          </I18nProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}

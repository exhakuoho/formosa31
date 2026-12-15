import localFont from "next/font/local";
import "./globals.css";
import { DEFAULT_BRAND_OPTIONS, STORE } from "@/lib/seedData";
import SiteChrome from "@/components/SiteChrome";

const jost = localFont({
  src: "./fonts/Jost-Variable.woff2",
  variable: "--font-jost",
  weight: "100 900",
  display: "swap",
});

const notoSansTC = localFont({
  src: "./fonts/NotoSansTC-Subset.woff2",
  variable: "--font-noto-sans-tc",
  weight: "100 900",
  display: "swap",
  preload: false,
});

const DESCRIPTION =
  "FORMOSA31 唯誠鐘錶座落於高雄左營，專營 Longines、Rado、Mido、Oris、Hamilton、BALL 波爾、Seiko、Citizen、Casio 等中高階腕錶之銷售、維修與保養，正品保證，專人服務。";

export const metadata = {
  metadataBase: new URL("https://formosa31.com"),
  title: {
    default: "FORMOSA31 唯誠鐘錶 | 高雄左營中高階腕錶銷售・維修・保養",
    template: "%s | FORMOSA31 唯誠鐘錶",
  },
  description: DESCRIPTION,
  alternates: { canonical: "./" },
  openGraph: {
    type: "website",
    siteName: "FORMOSA31 唯誠鐘錶",
    locale: "zh_TW",
    url: "./",
    title: "FORMOSA31 唯誠鐘錶 | 高雄左營中高階腕錶銷售・維修・保養",
    description: DESCRIPTION,
    images: [{ url: "/images/og-cover.jpg", width: 1200, height: 630, alt: "FORMOSA31 唯誠鐘錶門市腕錶專櫃" }],
  },
  twitter: { card: "summary_large_image" },
};

export const viewport = { themeColor: "#0A0F18" };

export default function RootLayout({ children }) {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "JewelryStore",
    name: "FORMOSA31 唯誠鐘錶",
    legalName: STORE.legalName,
    image: "https://formosa31.com/images/og-cover.jpg",
    logo: "https://formosa31.com/images/logo-formosa31.png",
    sameAs: ["https://www.facebook.com/formosatimes31/"],
    hasMap: "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(STORE.address),
    url: "https://formosa31.com",
    telephone: "+886-7-5580678",
    email: STORE.email,
    address: {
      "@type": "PostalAddress",
      streetAddress: "明誠二路505-3號",
      addressLocality: "左營區",
      addressRegion: "高雄市",
      postalCode: "813",
      addressCountry: "TW",
    },
    openingHoursSpecification: [
      {
        "@type": "OpeningHoursSpecification",
        dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
        opens: "11:00",
        closes: "21:00",
      },
    ],
    priceRange: "NT$10,000–NT$150,000",
    brand: DEFAULT_BRAND_OPTIONS,
  };
  return (
    <html lang="zh-Hant" className={`${jost.variable} ${notoSansTC.variable}`}>
      <body>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
        <a href="#main" className="f31-skip">跳到主要內容</a>
        <div id="main">{children}</div>
        <SiteChrome />
      </body>
    </html>
  );
}

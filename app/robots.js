export const dynamic = "force-static";

export default function robots() {
  return {
    rules: [{ userAgent: "*", allow: "/" }],
    sitemap: "https://formosa31.com/sitemap.xml",
    host: "https://formosa31.com",
  };
}

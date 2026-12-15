import Link from "next/link";
import { notFound } from "next/navigation";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import ProductGallery from "@/components/ProductGallery";
import { getProductById, getAllProductIds } from "@/lib/products";
import { productSpecRows, productDescription, STORE } from "@/lib/seedData";
import { getRelated } from "@/lib/featured";
import styles from "./page.module.css";

// Pre-render one static page per published watch at build time.
export function generateStaticParams() {
  return getAllProductIds().map((id) => ({ id }));
}

export async function generateMetadata({ params }) {
  const { id } = await params;
  const p = await getProductById(id);
  if (!p) return {};
  const title = `${p.brand} ${p.line}`;
  const description = productDescription(p);
  const cover = (p.images || [])[0];
  return {
    title,
    description,
    openGraph: {
      type: "website",
      siteName: "FORMOSA31 唯誠鐘錶",
      locale: "zh_TW",
      url: "./",
      title: `${title} | FORMOSA31 唯誠鐘錶`,
      description,
      images: cover ? [{ url: cover, alt: title }] : [{ url: "/images/og-cover.jpg", width: 1200, height: 630 }],
    },
  };
}

export default async function WatchDetailPage({ params }) {
  const { id } = await params;
  const p = await getProductById(id);
  if (!p) notFound();

  const query = new URLSearchParams({watch:p.id, ref:p.model, name:p.brand+" "+p.line});
  const inquiry = "/contact?" + query + "#inquiry";
  const spec = productSpecRows(p);
  const description = productDescription(p);
  const images = p.images || [];
  const related = getRelated(p.id);
  const pageUrl = "https://formosa31.com/watches/" + encodeURIComponent(p.id);
  const absolute = (src) => new URL(src, "https://formosa31.com").href;
  const amount = /\d/.test(p.price || "") ? Number(String(p.price).replace(/[^\d]/g, "")) : null;
  const productLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: `${p.brand} ${p.line}`,
    sku: p.id,
    mpn: p.model,
    brand: { "@type": "Brand", name: p.brand },
    description,
    image: images.slice(0, 6).map(absolute),
    category: "腕錶",
    ...(amount
      ? {
          offers: {
            "@type": "Offer",
            url: pageUrl,
            priceCurrency: "TWD",
            price: amount,
            itemCondition: "https://schema.org/NewCondition",
            availability: "https://schema.org/InStoreOnly",
            seller: { "@type": "JewelryStore", name: "FORMOSA31 唯誠鐘錶" },
          },
        }
      : {}),
  };
  const breadcrumbLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "首頁", item: "https://formosa31.com/" },
      { "@type": "ListItem", position: 2, name: "精選錶款", item: "https://formosa31.com/watches" },
      { "@type": "ListItem", position: 3, name: `${p.brand} ${p.line}`, item: pageUrl },
    ],
  };
  const ld = (data) => ({ __html: JSON.stringify(data).replace(/</g, "\\u003c") });

  return (
    <div style={{ background: "#0A0F18", color: "#F4F2EC", minHeight: "100vh" }}>
      <Header active="detail" />
      <script type="application/ld+json" dangerouslySetInnerHTML={ld(productLd)} />
      <script type="application/ld+json" dangerouslySetInnerHTML={ld(breadcrumbLd)} />

      {/* breadcrumb */}
      <section className={styles.breadcrumb}>
        <div style={{ fontFamily: "var(--font-jost)", fontSize: 12, letterSpacing: 2, color: "#828D9C" }}>
          <Link href="/" style={{ cursor: "pointer", color: "inherit", textDecoration: "none" }}>
            HOME
          </Link>{" "}
          ·{" "}
          <Link href="/watches" style={{ cursor: "pointer", color: "inherit", textDecoration: "none" }}>
            WATCHES
          </Link>{" "}
          · <span style={{ color: "#C2A468" }}>{p.brand} {p.line}</span>
        </div>
      </section>

      {/* gallery + info */}
      <section className={styles.detailLayout} data-watch-id={p.id} data-watch-model={p.model}>
        <ProductGallery key={p.id} images={images} name={`${p.brand} ${p.line}`} />

        <div className={styles.productInfo}>
          <div style={{ fontFamily: "var(--font-jost)", fontSize: 12, letterSpacing: 4, color: "#C2A468", textTransform: "uppercase" }}>
            {p.brand} · {p.brandZh}
          </div>
          <h1 style={{ fontFamily: "var(--font-noto-sans-tc)", fontWeight: 300, fontSize: 34, margin: "12px 0 6px", letterSpacing: "0.5px" }}>{p.line}</h1>
          <div style={{ fontFamily: "var(--font-jost)", fontSize: 13, letterSpacing: "1px", color: "#828D9C" }}>Ref. {p.model}</div>

          <div className={styles.price}>
            <span style={{ fontFamily: "var(--font-jost)", fontWeight: 400, fontSize: 32, color: "#F4F2EC" }}>{p.price}</span>
            <span style={{ fontFamily: "var(--font-noto-sans-tc)", fontSize: 13, color: "#828D9C" }}>含稅 · 原廠正品 · 歡迎來電議價</span>
          </div>

          {p.availability ? (
            <p style={{ fontFamily: "var(--font-noto-sans-tc)", fontSize: 14, color: "#C2A468", margin: "-8px 0 22px" }}>
              供貨狀態：{p.availability}
            </p>
          ) : null}

          <p style={{ fontFamily: "var(--font-noto-sans-tc)", fontWeight: 300, fontSize: 15, lineHeight: 2.05, color: "#AEB6C2", margin: "0 0 22px" }}>{description}</p>

          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 26 }}>
            {(p.kw || []).map((k) => (
              <span key={k} style={{ fontFamily: "var(--font-noto-sans-tc)", fontSize: 12, color: "#C2A468", border: "1px solid rgba(194,164,104,0.4)", borderRadius: 30, padding: "5px 14px" }}>
                {k}
              </span>
            ))}
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(240px,1fr))", gap: "16px 28px", marginBottom: 32 }}>
            <QuickSpec label="錶徑 Case" value={p.size} />
            <QuickSpec label="機芯 Movement" value={p.movement} />
            <QuickSpec label="材質 Material" value={p.material} />
            <QuickSpec label="防水 Water" value={p.water} />
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <Link
              href={inquiry}
              style={{ fontFamily: "var(--font-jost)", fontSize: 13, letterSpacing: 2, color: "#0A0F18", background: "#C2A468", border: "none", padding: 17, cursor: "pointer", textTransform: "uppercase", textAlign: "center", textDecoration: "none" }}
            >
              聯絡詢價 · Enquire
            </Link>
            <div style={{ display: "flex", gap: 12 }}>
              <Link
                href={inquiry}
                style={{ flex: 1, fontFamily: "var(--font-jost)", fontSize: 13, letterSpacing: 2, color: "#F4F2EC", background: "transparent", border: "1px solid rgba(255,255,255,0.32)", padding: 16, cursor: "pointer", textTransform: "uppercase", textAlign: "center", textDecoration: "none" }}
              >
                預約門市賞錶
              </Link>
              {STORE.lineUrl && <a
                href={STORE.lineUrl}
                style={{ flex: "none", fontFamily: "var(--font-jost)", fontSize: 13, letterSpacing: 2, color: "#06C755", border: "1px solid #06C755", padding: "16px 22px", textDecoration: "none", display: "flex", alignItems: "center", textTransform: "uppercase" }}
              >
                LINE
              </a>}
            </div>
          </div>

          <div className={styles.guarantees}>
            <span>✓ 原廠正品保證</span>
            <span>✓ 門市售後服務</span>
            <span>✓ 專業維修保養</span>
          </div>
        </div>
      </section>

      {/* spec table */}
      <section style={{ background: "#0F1826", borderTop: "1px solid rgba(255,255,255,0.10)", padding: "80px 0" }}>
        <div className={styles.specContent}>
          <h2 style={{ fontFamily: "var(--font-noto-sans-tc)", fontWeight: 300, fontSize: 26, margin: "0 0 32px", letterSpacing: "1px" }}>
            商品規格 <span style={{ fontFamily: "var(--font-jost)", color: "#828D9C", fontSize: 18 }}>Specifications</span>
          </h2>
          <div style={{ borderTop: "1px solid rgba(255,255,255,0.12)" }}>
            {spec.map((row) => (
              <div key={row.label} className={styles.specRow}>
                <div style={{ fontFamily: "var(--font-noto-sans-tc)", fontSize: 13, color: "#828D9C", letterSpacing: "1px" }}>{row.label}</div>
                <div style={{ fontFamily: "var(--font-noto-sans-tc)", fontWeight: 400, fontSize: 14, color: "#F4F2EC" }}>{row.value}</div>
              </div>
            ))}
          </div>
          <div style={{ marginTop: 40, display: "flex", gap: 14, flexWrap: "wrap" }}>
            <Link href={inquiry} style={{ fontFamily: "var(--font-jost)", fontSize: 12, letterSpacing: 2, color: "#0A0F18", background: "#C2A468", border: "none", padding: "15px 30px", cursor: "pointer", textTransform: "uppercase", textDecoration: "none" }}>
              聯絡詢價
            </Link>
            <Link href="/watches" style={{ fontFamily: "var(--font-jost)", fontSize: 12, letterSpacing: 2, color: "#AEB6C2", background: "transparent", border: "1px solid rgba(255,255,255,0.2)", padding: "15px 30px", cursor: "pointer", textTransform: "uppercase", textDecoration: "none" }}>
              ← 返回列表
            </Link>
          </div>
        </div>
      </section>

      {related.length ? (
        <section style={{ borderTop: "1px solid rgba(255,255,255,0.10)", padding: "80px 0 90px" }}>
          <div style={{ maxWidth: 1280, margin: "0 auto", padding: "0 clamp(20px,4vw,40px)" }}>
            <h2 style={{ fontFamily: "var(--font-noto-sans-tc)", fontWeight: 300, fontSize: 26, margin: "0 0 32px", letterSpacing: "1px" }}>
              您可能也喜歡 <span style={{ fontFamily: "var(--font-jost)", color: "#828D9C", fontSize: 18 }}>You May Also Like</span>
            </h2>
            <div className="f31-featured">
              {related.map((r) => (
                <Link key={r.id} href={`/watches/${r.id}`} className="f31-pick">
                  <div className="f31-pick-photo">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={r.images[0]} alt={`${r.brand} ${r.line}`} loading="lazy" decoding="async" width="600" height="600" />
                  </div>
                  <div className="f31-pick-body">
                    <div style={{ fontFamily: "var(--font-jost)", fontSize: 11, letterSpacing: 3, color: "#C2A468", textTransform: "uppercase" }}>{r.brand}</div>
                    <div className="f31-pick-name">{r.line}</div>
                    <div className="f31-pick-ref">Ref. {r.model}</div>
                    <div className="f31-pick-price">{r.price}</div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      <Footer />
    </div>
  );
}

function QuickSpec({ label, value }) {
  return (
    <div style={{ borderLeft: "2px solid #C2A468", paddingLeft: 14 }}>
      <div style={{ fontSize: 11, color: "#828D9C", letterSpacing: "1px" }}>{label}</div>
      <div style={{ fontSize: 15, marginTop: 3 }}>{value}</div>
    </div>
  );
}

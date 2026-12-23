/**
 * Document metadata. React 19 hoists <title>, <meta> and <link> rendered anywhere into <head>.
 * Usage: <Seo title="Running shoes" description="..." image={url} canonical="/category/shoes" jsonLd={{...}} noindex />
 */
const SITE = "ShopSphere";
const ORIGIN = import.meta.env.VITE_SITE_URL || (typeof window !== "undefined" ? window.location.origin : "");

export default function Seo({ title, description, image, canonical, jsonLd, noindex, type = "website" }) {
  const fullTitle = title ? `${title} | ${SITE}` : `${SITE} — Online Shopping for Fashion, Electronics & More`;
  const url = canonical ? `${ORIGIN}${canonical}` : undefined;
  return (
    <>
      <title>{fullTitle}</title>
      {description && <meta name="description" content={description} />}
      {noindex && <meta name="robots" content="noindex,nofollow" />}
      {url && <link rel="canonical" href={url} />}
      <meta property="og:title" content={fullTitle} />
      {description && <meta property="og:description" content={description} />}
      {image && <meta property="og:image" content={image} />}
      {url && <meta property="og:url" content={url} />}
      <meta property="og:type" content={type} />
      <meta name="twitter:card" content={image ? "summary_large_image" : "summary"} />
      {jsonLd && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />}
    </>
  );
}

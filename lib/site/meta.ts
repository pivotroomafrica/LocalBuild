import type { Metadata } from "next";

/** app/opengraph-image.tsx. Named on every page because a page's own
 * openGraph replaces the inherited one, image included. */
const SHARE_IMAGE = {
  url: "/opengraph-image",
  width: 1200,
  height: 630,
  alt: "Pivotroom.Africa: find verified B2B partners and senior experts in Ethiopia",
};

/**
 * SEO metadata for a public page: title, description, canonical address,
 * and the Open Graph / X (Twitter) preview used when the link is shared on
 * LinkedIn, Telegram, WhatsApp, Facebook or X. The preview image comes from
 * app/opengraph-image.tsx.
 */
export function pageMeta({ title, description, path }: { title: string; description: string; path: string }): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      title,
      description,
      url: path,
      siteName: "Pivotroom.Africa",
      type: "website",
      locale: "en_US",
      images: [SHARE_IMAGE],
    },
    twitter: { card: "summary_large_image", title, description, images: [SHARE_IMAGE.url] },
  };
}

/** Breadcrumbs (schema.org) for nested public pages. */
export function breadcrumbJsonLd(base: string, items: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: `${base}${item.path}`,
    })),
  };
}

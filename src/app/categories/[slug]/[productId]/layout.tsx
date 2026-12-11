import type { Metadata } from "next";
import { cache } from "react";
import { supabaseAdmin } from "@/lib/supabase";
import { SITE_URL, SITE_NAME } from "@/lib/site";

type Params = { slug: string; productId: string };

const getProduct = cache(async (id: string) => {
  const { data } = await supabaseAdmin
    .from("products")
    .select(
      "id, name, description, price, original_price, in_stock, slug, material, scale, edition, product_images(url, is_primary, sort_order), categories(slug, name)"
    )
    .eq("id", id)
    .single();
  return data as any;
});

function primaryImage(product: any) {
  const imgs = product?.product_images || [];
  const sorted = [...imgs].sort((a: any, b: any) => (a.sort_order ?? 0) - (b.sort_order ?? 0));
  return sorted.find((i: any) => i.is_primary)?.url || sorted[0]?.url || `${SITE_URL}/og-image.png`;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<Params>;
}): Promise<Metadata> {
  const { slug, productId } = await params;
  const product = await getProduct(productId);
  if (!product) {
    return { title: "Product Not Found", robots: { index: false, follow: true } };
  }
  const catSlug = product.categories?.slug || slug;
  const url = `${SITE_URL}/categories/${catSlug}/${productId}`;
  const image = primaryImage(product);
  const desc = (product.description || `${product.name} — premium collectible figurine available at ${SITE_NAME}.`)
    .replace(/\s+/g, " ")
    .slice(0, 300);
  return {
    title: product.name,
    description: desc,
    alternates: { canonical: url },
    keywords: [
      product.name,
      `${product.name} figurine`,
      `${product.name} statue`,
      product.categories?.name,
      product.material,
      product.scale,
      product.edition,
      "premium figurine",
      "collectible",
    ].filter(Boolean) as string[],
    openGraph: {
      type: "website",
      url,
      title: product.name,
      description: desc,
      siteName: SITE_NAME,
      images: [{ url: image, alt: product.name }],
    },
    twitter: {
      card: "summary_large_image",
      title: product.name,
      description: desc,
      images: [image],
    },
  };
}

export default async function ProductLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<Params>;
}) {
  const { slug, productId } = await params;
  const product = await getProduct(productId);

  let jsonLd: Record<string, unknown> | null = null;
  if (product) {
    const catSlug = product.categories?.slug || slug;
    jsonLd = {
      "@context": "https://schema.org",
      "@type": "Product",
      name: product.name,
      description: product.description || undefined,
      image: [primaryImage(product)],
      sku: product.id,
      brand: { "@type": "Brand", name: SITE_NAME },
      category: product.categories?.name || undefined,
      offers: {
        "@type": "Offer",
        url: `${SITE_URL}/categories/${catSlug}/${productId}`,
        priceCurrency: "USD",
        price: Number(product.price).toFixed(2),
        availability: product.in_stock
          ? "https://schema.org/InStock"
          : "https://schema.org/OutOfStock",
        itemCondition: "https://schema.org/NewCondition",
        seller: { "@type": "Organization", name: SITE_NAME },
      },
    };
  }

  return (
    <>
      {jsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      )}
      {children}
    </>
  );
}

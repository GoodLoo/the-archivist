import type { Metadata } from "next";
import { cache } from "react";
import { supabaseAdmin } from "@/lib/supabase";
import { SITE_URL, SITE_NAME } from "@/lib/site";

type Params = { slug: string };

const getCategory = cache(async (slug: string) => {
  const { data } = await supabaseAdmin
    .from("categories")
    .select("slug, name, image")
    .eq("slug", slug)
    .single();
  return data as any;
});

export async function generateMetadata({
  params,
}: {
  params: Promise<Params>;
}): Promise<Metadata> {
  const { slug } = await params;
  const category = await getCategory(slug);
  if (!category) return { title: "Collection Not Found" };

  const url = `${SITE_URL}/categories/${category.slug}`;
  const image = category.image || `${SITE_URL}/og-image.png`;
  const desc = `Shop ${category.name} at ${SITE_NAME} — premium, officially licensed collectible figurines and limited-edition statues with worldwide shipping.`;
  return {
    title: `${category.name} Collectibles`,
    description: desc,
    alternates: { canonical: url },
    keywords: [
      category.name,
      `${category.name} figures`,
      `${category.name} collectibles`,
      `${category.name} statues`,
      "premium figurines",
    ],
    openGraph: {
      type: "website",
      url,
      title: `${category.name} Collectibles`,
      description: desc,
      siteName: SITE_NAME,
      images: [{ url: image, alt: category.name }],
    },
    twitter: {
      card: "summary_large_image",
      title: `${category.name} Collectibles`,
      description: desc,
      images: [image],
    },
  };
}

export default async function CategoryLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<Params>;
}) {
  const { slug } = await params;
  const category = await getCategory(slug);

  const jsonLd = category
    ? {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
          { "@type": "ListItem", position: 2, name: "Collections", item: `${SITE_URL}/categories` },
          {
            "@type": "ListItem",
            position: 3,
            name: category.name,
            item: `${SITE_URL}/categories/${category.slug}`,
          },
        ],
      }
    : null;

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

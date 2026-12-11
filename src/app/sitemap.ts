import { MetadataRoute } from "next";
import { supabaseAdmin } from "@/lib/supabase";
import { SITE_URL } from "@/lib/site";

const BASE_URL = SITE_URL;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();

  const staticEntries: MetadataRoute.Sitemap = [
    { url: BASE_URL, lastModified: now, changeFrequency: "daily", priority: 1.0 },
    { url: `${BASE_URL}/categories`, lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: `${BASE_URL}/blog`, lastModified: now, changeFrequency: "weekly", priority: 0.7 },
    { url: `${BASE_URL}/faq`, lastModified: now, changeFrequency: "monthly", priority: 0.4 },
    { url: `${BASE_URL}/privacy-policy`, lastModified: now, changeFrequency: "yearly", priority: 0.3 },
    { url: `${BASE_URL}/terms-of-service`, lastModified: now, changeFrequency: "yearly", priority: 0.3 },
  ];

  const [categoriesRes, productsRes, blogRes] = await Promise.all([
    supabaseAdmin.from("categories").select("slug"),
    supabaseAdmin.from("products").select("id, category_id, updated_at, categories(slug)"),
    supabaseAdmin.from("blog_posts").select("slug, updated_at"),
  ]);

  const categoryEntries: MetadataRoute.Sitemap = (categoriesRes.data || []).map((cat) => ({
    url: `${BASE_URL}/categories/${cat.slug}`,
    lastModified: now,
    changeFrequency: "daily" as const,
    priority: 0.8,
  }));

  const productEntries: MetadataRoute.Sitemap = (productsRes.data || []).map((prod: any) => {
    const catSlug = prod.categories?.slug || prod.category_id;
    return {
      url: `${BASE_URL}/categories/${catSlug}/${prod.id}`,
      lastModified: prod.updated_at ? new Date(prod.updated_at) : now,
      changeFrequency: "weekly" as const,
      priority: 0.7,
    };
  });

  const blogEntries: MetadataRoute.Sitemap = (blogRes.data || []).map((post: any) => ({
    url: `${BASE_URL}/blog/${post.slug}`,
    lastModified: post.updated_at ? new Date(post.updated_at) : now,
    changeFrequency: "monthly" as const,
    priority: 0.6,
  }));

  return [...staticEntries, ...categoryEntries, ...productEntries, ...blogEntries];
}

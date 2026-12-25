export const dynamic = "force-dynamic";
export default function robots() {
  return {
    rules: { userAgent: "*", disallow: ["/admin", "/s/", "/download/"] },
    sitemap: process.env.SITE_URL + "/sitemap.xml",
  };
}

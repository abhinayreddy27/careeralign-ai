import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = process.env.NEXT_PUBLIC_APP_URL || "https://careeralign-ai-ten.vercel.app";
  const publicRoutes = [
    "",
    "/templates",
    "/pricing",
    "/help",
    "/privacy",
    "/terms",
    "/login",
    "/register",
  ];
  return publicRoutes.map((route) => ({
    url: `${base}${route}`,
    lastModified: new Date(),
    changeFrequency: route === "" || route === "/templates" ? "weekly" : "monthly",
    priority: route === "" ? 1.0 : route === "/templates" ? 0.9 : 0.6,
  }));
}

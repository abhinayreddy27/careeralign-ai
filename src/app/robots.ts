import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const base = process.env.NEXT_PUBLIC_APP_URL || "https://careeralign-ai-ten.vercel.app";
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/templates", "/pricing", "/help", "/privacy", "/terms"],
        disallow: [
          "/dashboard",
          "/builder",
          "/word-editor",
          "/latex-studio",
          "/master-profile",
          "/career-toolkit",
          "/portfolio",
          "/ats-checker",
          "/jd-analyzer",
          "/ai-optimizer",
          "/cover-letter",
          "/interview-prep",
          "/linkedin-optimizer",
          "/job-tracker",
          "/saved-resumes",
          "/version-history",
          "/profile",
          "/settings",
          "/admin",
          "/api/",
        ],
      },
    ],
    sitemap: `${base}/sitemap.xml`,
  };
}

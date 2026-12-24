import type { Metadata } from "next";
import "./globals.css";
import { ThemeProvider } from "@/components/providers/theme-provider";

const appUrl = process.env.NEXT_PUBLIC_APP_URL || "https://careeralign-ai-ten.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  title: {
    default: "CareerAlign AI — Resume Builder, ATS Estimator & LaTeX Studio",
    template: "%s | CareerAlign AI",
  },
  description:
    "Create, import, edit, analyze, and export ATS-friendly resumes with 18 templates, a visual builder, Word-style editor, and isolated LaTeX Studio.",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    url: appUrl,
    siteName: "CareerAlign AI",
    title: "CareerAlign AI — Resume Builder, ATS Estimator & LaTeX Studio",
    description:
      "Build, tailor, and export ATS-friendly resumes across 18 templates with visual editing, Word-style rich text, and LaTeX Studio.",
  },
  twitter: {
    card: "summary_large_image",
    title: "CareerAlign AI — Resume Builder, ATS Estimator & LaTeX Studio",
    description:
      "18 ATS-friendly resume templates, transparent ATS estimator, Word-style editor, and isolated LaTeX Studio.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="min-h-screen antialiased">
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}

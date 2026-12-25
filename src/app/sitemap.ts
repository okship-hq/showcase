import type { MetadataRoute } from 'next';

export default function sitemap(): MetadataRoute.Sitemap {
  const base = 'https://okship-showcase.vercel.app';
  const now = new Date();
  return [
    { url: `${base}/`, lastModified: now },
    { url: `${base}/privacy`, lastModified: now },
    { url: `${base}/terms`, lastModified: now },
    { url: `${base}/refund`, lastModified: now },
    { url: `${base}/pricing`, lastModified: now },
    { url: `${base}/blog`, lastModified: now },
    { url: `${base}/blog/introducing-okship-showcase`, lastModified: now },
    { url: `${base}/blog/ai-discoverability-checklist`, lastModified: now }
  ];
}

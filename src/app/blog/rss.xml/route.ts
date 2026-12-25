import { getAllPosts } from '@/lib/posts';

function xmlEscape(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export async function GET() {
  const posts = getAllPosts();
  const base = 'https://okship-showcase.vercel.app';
  const items = posts
    .map(
      (p) => `  <item>
    <title>${xmlEscape(p.title)}</title>
    <link>${base}/blog/${xmlEscape(p.slug)}</link>
    <guid>${base}/blog/${xmlEscape(p.slug)}</guid>
    <description>${xmlEscape(p.description)}</description>
    <pubDate>${new Date(p.publishedAt).toUTCString()}</pubDate>
  </item>`
    )
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
<channel>
  <title>${xmlEscape('ShipPulse AI Blog')}</title>
  <link>${base}/blog</link>
  <description>${xmlEscape('Product updates and guides from ShipPulse AI.')}</description>
${items}
</channel>
</rss>
`;

  return new Response(xml, {
    status: 200,
    headers: { 'content-type': 'application/rss+xml; charset=utf-8' }
  });
}

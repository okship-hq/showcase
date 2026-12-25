import { ImageResponse } from 'next/og';
import { getPostBySlug } from '@/lib/posts';

export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default async function BlogOgImage(props: { params: Promise<{ slug: string }> }) {
  const { slug } = await props.params;
  const post = getPostBySlug(slug);
  const title = post?.title ?? 'ShipPulse AI Blog';
  const badge = `· ${post?.category ?? 'Engineering'}`;
  const footerUrl = `https://okship-showcase.vercel.app/blog/${slug}`;

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: 64,
          backgroundColor: '#0b0d10',
          color: '#f4f4f5',
          fontFamily: 'system-ui, sans-serif'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <div style={{ fontSize: 24, color: '#10b981', fontWeight: 700 }}>ShipPulse AI</div>
          <div style={{ fontSize: 18, color: '#98a1b0' }}>{badge}</div>
        </div>
        <div style={{ fontSize: 56, fontWeight: 700, lineHeight: 1.15 }}>{title}</div>
        <div style={{ fontSize: 22, color: '#667085', fontFamily: 'monospace' }}>{footerUrl}</div>
      </div>
    ),
    { ...size }
  );
}

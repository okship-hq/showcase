import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getAllPosts, getPostBySlug, renderMarkdownToHtml } from '@/lib/posts';

export function generateStaticParams() {
  return getAllPosts().map((p) => ({ slug: p.slug }));
}

export async function generateMetadata(props: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await props.params;
  const post = getPostBySlug(slug);
  if (!post) return { title: 'Post Not Found' };
  const canonical = `https://okship-showcase.vercel.app/blog/${post.slug}`;
  return {
    title: `${post.title} — ShipPulse AI`,
    description: post.description,
    alternates: { canonical },
    openGraph: {
      type: 'article',
      url: canonical,
      title: post.title,
      description: post.description,
      publishedTime: post.publishedAt,
      authors: [post.author]
    },
    twitter: {
      card: 'summary_large_image',
      title: post.title,
      description: post.description
    }
  };
}

export default async function BlogPostPage(props: { params: Promise<{ slug: string }> }) {
  const { slug } = await props.params;
  const post = getPostBySlug(slug);
  if (!post) notFound();
  const html = renderMarkdownToHtml(post.content);
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: post.title,
    datePublished: post.publishedAt,
    author: { '@type': 'Person', name: post.author },
    description: post.description,
    url: `https://okship-showcase.vercel.app/blog/${post.slug}`
  };
  return (
    <article className="mx-auto max-w-3xl px-6 py-16">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <Link href="/blog" className="font-mono text-xs text-[#667085] hover:text-white">← All posts</Link>
      <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-[#667085]">
        <span className="rounded-full bg-[#10b981]/15 px-2.5 py-0.5 text-[#6ee7b7]">{post.category}</span>
        <span>{post.publishedAt}</span>
        <span>· {post.readingTimeMinutes} min read</span>
        <span>· {post.author}</span>
      </div>
      <h1 className="mt-3 text-3xl font-semibold text-white">{post.title}</h1>
      <p className="mt-2 text-sm text-[#98a1b0]">{post.description}</p>
      <div className="mt-6" dangerouslySetInnerHTML={{ __html: html }} />
    </article>
  );
}

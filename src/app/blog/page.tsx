import Link from 'next/link';
import { getAllPosts } from '@/lib/posts';

export const metadata = {
  title: 'Blog — ShipPulse AI',
  description: 'Engineering notes, product updates, and AI discoverability guides from ShipPulse AI.'
};

export default function BlogIndexPage() {
  const posts = getAllPosts();
  return (
    <main className="mx-auto max-w-3xl px-6 py-16">
      <div className="flex items-center justify-between gap-4">
        <div>
          <Link href="/" className="font-mono text-xs text-[#667085] hover:text-white">← ShipPulse AI</Link>
          <h1 className="mt-2 text-3xl font-semibold text-white">Blog</h1>
        </div>
        <Link
          href="/blog/rss.xml"
          className="rounded-lg border border-[#232832] px-3 py-1.5 font-mono text-xs text-[#98a1b0] hover:border-[#10b981] hover:text-white"
        >
          RSS Feed
        </Link>
      </div>
      <div className="mt-8 space-y-4">
        {posts.map((p) => (
          <Link
            key={p.slug}
            href={`/blog/${p.slug}`}
            className="block rounded-xl border border-[#232832] bg-[#111419] p-5 hover:border-[#10b981]/50"
          >
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#667085]">
              <span className="rounded-full bg-[#10b981]/15 px-2 py-0.5 text-[#6ee7b7]">{p.category}</span>
              <span>{p.publishedAt}</span>
              <span>· {p.readingTimeMinutes} min read</span>
              <span>· {p.author}</span>
            </div>
            <h2 className="mt-2 text-lg font-medium text-white">{p.title}</h2>
            <p className="mt-1 text-sm text-[#98a1b0]">{p.description}</p>
          </Link>
        ))}
      </div>
    </main>
  );
}

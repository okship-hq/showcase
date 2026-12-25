import fs from 'node:fs';
import path from 'node:path';

export interface BlogPost {
  slug: string;
  title: string;
  description: string;
  publishedAt: string;
  author: string;
  category: string;
  tags: string[];
  readingTimeMinutes: number;
  content: string;
}

const POSTS_DIR = path.join(process.cwd(), 'content', 'posts');

function parseFrontmatter(raw: string): { meta: Record<string, string>; body: string } {
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!match) return { meta: {}, body: raw.trim() };
  const meta: Record<string, string> = {};
  for (const line of match[1]!.split(/\r?\n/)) {
    const idx = line.indexOf(':');
    if (idx === -1) continue;
    const key = line.slice(0, idx).trim();
    const val = line.slice(idx + 1).trim().replace(/^["']|["']$/g, '');
    if (key) meta[key] = val;
  }
  return { meta, body: match[2]!.trim() };
}

export function getAllPosts(): BlogPost[] {
  if (!fs.existsSync(POSTS_DIR)) return [];
  const entries = fs.readdirSync(POSTS_DIR).filter((f) => f.endsWith('.md') || f.endsWith('.mdx'));
  return entries
    .map((file) => {
      const slug = file.replace(/\.mdx?$/, '');
      const raw = fs.readFileSync(path.join(POSTS_DIR, file), 'utf8');
      const { meta, body } = parseFrontmatter(raw);
      const words = body.split(/\s+/).filter(Boolean).length;
      return {
        slug,
        title: meta.title || slug,
        description: meta.description || '',
        publishedAt: meta.publishedAt || '2026-12-25',
        author: meta.author || 'ShipPulse AI Team',
        category: meta.category || 'Engineering',
        tags: (meta.tags || '')
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
        readingTimeMinutes: Math.max(1, Math.ceil(words / 200)),
        content: body
      };
    })
    .sort((a, b) => (a.publishedAt < b.publishedAt ? 1 : -1));
}

export function getPostBySlug(slug: string): BlogPost | undefined {
  return getAllPosts().find((p) => p.slug === slug);
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderInline(line: string): string {
  return escapeHtml(line)
    .replace(/\`([^\`]+)\`/g, '<code class="rounded bg-[#1a1f29] px-1.5 py-0.5 font-mono text-xs text-[#6ee7b7]">$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong class="font-semibold text-white">$1</strong>');
}

export function renderMarkdownToHtml(markdown: string): string {
  const lines = markdown.split(/\r?\n/);
  const html: string[] = [];
  let inUl = false;
  let inOl = false;

  const closeLists = () => {
    if (inUl) {
      html.push('</ul>');
      inUl = false;
    }
    if (inOl) {
      html.push('</ol>');
      inOl = false;
    }
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      closeLists();
      continue;
    }
    if (line.startsWith('### ')) {
      closeLists();
      html.push(`<h3 class="mt-6 text-lg font-semibold text-white">${renderInline(line.slice(4))}</h3>`);
    } else if (line.startsWith('## ')) {
      closeLists();
      html.push(`<h2 class="mt-8 text-xl font-semibold text-white">${renderInline(line.slice(3))}</h2>`);
    } else if (line.startsWith('> ')) {
      closeLists();
      html.push(`<blockquote class="mt-4 border-l-2 border-[#10b981] pl-4 text-sm italic text-[#98a1b0]">${renderInline(line.slice(2))}</blockquote>`);
    } else if (line.startsWith('- ')) {
      if (inOl) {
        html.push('</ol>');
        inOl = false;
      }
      if (!inUl) {
        html.push('<ul class="mt-4 list-disc space-y-2 pl-5 text-sm text-[#d4d4d8]">');
        inUl = true;
      }
      html.push(`<li>${renderInline(line.slice(2))}</li>`);
    } else if (/^\d+\.\s+/.test(line)) {
      if (inUl) {
        html.push('</ul>');
        inUl = false;
      }
      if (!inOl) {
        html.push('<ol class="mt-4 list-decimal space-y-2 pl-5 text-sm text-[#d4d4d8]">');
        inOl = true;
      }
      html.push(`<li>${renderInline(line.replace(/^\d+\.\s+/, ''))}</li>`);
    } else {
      closeLists();
      html.push(`<p class="mt-4 text-base leading-relaxed text-[#d4d4d8]">${renderInline(line)}</p>`);
    }
  }
  closeLists();
  return html.join('\n');
}

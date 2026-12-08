import type { ContentRepository } from "./repository";
import type {
  BlogAuthor,
  BlogCategory,
  BlogListOptions,
  BlogListResult,
  BlogPost,
  InlineNode,
  PostBlock,
} from "./types";
import { fileRepository } from "./fileRepository";
import { dbRepository } from "./dbRepository";
import { CURRENT_TENANT } from "./tenant";

// Payload-backed blog content, scoped to this site's tenant. Non-blog content
// (pages/services/portfolio) stays on the existing file/db sources; blog reads
// hit the shared Payload CMS REST API and fall back to file data on failure so
// the site never breaks when the CMS is down.
const PAYLOAD_URL = process.env.PAYLOAD_URL || "http://localhost:3601";
// Media URLs are rendered by browsers and matched against images.remotePatterns,
// both of which use the public CMS origin; PAYLOAD_URL may be an internal one.
const PUBLIC_PAYLOAD_URL = process.env.NEXT_PUBLIC_PAYLOAD_URL || PAYLOAD_URL;
const DEFAULT_PER_PAGE = 9;

/**
 * Preview state for the current request. Draft mode is switched on by
 * /api/preview, which also leaves the editor's Payload JWT in an httpOnly
 * cookie — without that token the CMS only ever answers with published posts.
 *
 * Wrapped in try/catch because this module is also imported where there is no
 * request to read (generateStaticParams at build time).
 */
async function previewContext(): Promise<{ enabled: boolean; token?: string }> {
  try {
    const { cookies, draftMode } = await import("next/headers");
    if (!(await draftMode()).isEnabled) return { enabled: false };
    return { enabled: true, token: (await cookies()).get("payload-preview-token")?.value };
  } catch {
    return { enabled: false };
  }
}

async function get<T>(path: string, preview?: { enabled: boolean; token?: string }): Promise<T> {
  const token = preview?.enabled ? preview.token : undefined;
  const res = await fetch(`${PAYLOAD_URL}/api${path}`, {
    // A preview must never be served from cache, or the editor sees the copy
    // they just changed away from. In dev, avoid background revalidation so
    // connection errors reach the repository fallback while the local CMS is off.
    ...(preview?.enabled || process.env.NODE_ENV === "development"
      ? { cache: "no-store" as const, headers: token ? { Authorization: `JWT ${token}` } : undefined }
      : { next: { revalidate: 60, tags: [`cms:${CURRENT_TENANT}`] } }),
  });
  if (!res.ok) throw new Error(`Payload API ${path} failed: ${res.status}`);
  return (await res.json()) as T;
}

/* ---------- Payload document shapes (depth=1) ---------- */

interface PayloadMedia {
  url?: string | null;
  alt?: string | null;
  updatedAt?: string | null;
  width?: number | null;
  height?: number | null;
}
interface PayloadCategory {
  slug: string;
  title: string;
  description?: string | null;
}
interface PayloadAuthor {
  name: string;
  role?: string | null;
  bio?: string | null;
  avatar?: PayloadMedia | string | null;
}
interface LexicalNode {
  type?: string;
  tag?: string;
  listType?: string;
  text?: string;
  /** Bitmask of inline marks on a text node (bold, italic, …). */
  format?: number | string;
  children?: LexicalNode[];
  fields?: Record<string, unknown>;
  value?: unknown;
}
interface PayloadPost {
  slug: string;
  title: string;
  excerpt: string;
  coverImage?: PayloadMedia | string | null;
  coverGradient?: string | null;
  category?: PayloadCategory | string | null;
  author?: PayloadAuthor | string | null;
  tags?: { tag: string }[] | null;
  publishedAt: string;
  updatedAt?: string;
  featured?: boolean | null;
  body?: { root?: LexicalNode } | null;
  seo?: { title?: string | null; description?: string | null; canonical?: string | null } | null;
}
interface PayloadList<T> {
  docs: T[];
  totalDocs: number;
  page: number;
  totalPages: number;
  limit: number;
}

/* ---------- Lexical → PostBlock mapping ---------- */

function nodeText(node: LexicalNode): string {
  if (typeof node.text === "string") return node.text;
  return (node.children ?? []).map(nodeText).join("");
}

// Lexical packs the inline marks of a text node into one bitmask.
const FORMAT_BOLD = 1;
const FORMAT_ITALIC = 1 << 1;
const FORMAT_STRIKETHROUGH = 1 << 2;
const FORMAT_UNDERLINE = 1 << 3;
const FORMAT_CODE = 1 << 4;

type LinkFields = {
  doc?: { relationTo?: string; value?: { slug?: string } | string } | null;
  linkType?: "custom" | "internal";
  newTab?: boolean;
  url?: string;
};

function linkHref(fields: LinkFields | undefined): string | undefined {
  if (!fields) return undefined;
  if (fields.linkType === "internal") {
    const value = fields.doc?.value;
    const slug = value && typeof value === "object" ? value.slug : undefined;
    // Only posts have a public route today; anything else falls back to its URL.
    if (slug && fields.doc?.relationTo === "posts") return `/blog/${slug}`;
  }
  return fields.url || undefined;
}

/**
 * Flattens a block's children into inline runs, keeping link targets and text
 * marks. `nodeText` above throws both away — which is why an article full of
 * links arrived on the site as unclickable plain text.
 */
function inlineNodes(nodes: LexicalNode[] | undefined): InlineNode[] {
  const out: InlineNode[] = [];

  for (const node of nodes ?? []) {
    if (typeof node.text === "string") {
      if (!node.text) continue;
      const format = typeof node.format === "number" ? node.format : 0;
      out.push({
        type: "text",
        text: node.text,
        bold: Boolean(format & FORMAT_BOLD),
        italic: Boolean(format & FORMAT_ITALIC),
        strikethrough: Boolean(format & FORMAT_STRIKETHROUGH),
        underline: Boolean(format & FORMAT_UNDERLINE),
        code: Boolean(format & FORMAT_CODE),
      });
      continue;
    }

    if (node.type === "link" || node.type === "autolink") {
      const fields = node.fields as LinkFields | undefined;
      const url = linkHref(fields);
      const children = inlineNodes(node.children);
      // A link with no resolvable target is still text worth keeping.
      if (url) out.push({ type: "link", url, newTab: Boolean(fields?.newTab), children });
      else out.push(...children);
      continue;
    }

    if (node.type === "linebreak") {
      out.push({ type: "text", text: "\n" });
      continue;
    }

    out.push(...inlineNodes(node.children));
  }

  return out;
}

function mediaUrl(m: PayloadMedia | string | null | undefined): string | undefined {
  if (!m || typeof m === "string") return undefined;
  if (!m.url) return undefined;
  const src = m.url.startsWith("http") ? m.url : `${PUBLIC_PAYLOAD_URL}${m.url}`;
  if (!m.updatedAt) return src;
  // A replaced CMS file gets a new optimizer/cache key without evicting every
  // image. Revalidation of article data alone cannot expire Next's image cache.
  const versioned = new URL(src);
  versioned.searchParams.set("v", m.updatedAt);
  return versioned.href;
}

export function lexicalToBlocks(root: LexicalNode | undefined): PostBlock[] {
  const blocks: PostBlock[] = [];
  for (const node of root?.children ?? []) {
    switch (node.type) {
      case "paragraph": {
        const text = nodeText(node).trim();
        if (text) blocks.push({ type: "paragraph", text, rich: inlineNodes(node.children) });
        break;
      }
      case "heading": {
        const text = nodeText(node).trim();
        if (!text) break;
        const level = node.tag === "h3" ? 3 : 2;
        blocks.push({ type: "heading", level, text, rich: inlineNodes(node.children) });
        break;
      }
      case "quote": {
        const text = nodeText(node).trim();
        if (text) blocks.push({ type: "quote", text, rich: inlineNodes(node.children) });
        break;
      }
      case "list": {
        const rows = (node.children ?? []).filter((li) => nodeText(li).trim());
        if (rows.length) {
          blocks.push({
            type: "list",
            ordered: node.listType === "number",
            items: rows.map((li) => nodeText(li).trim()),
            richItems: rows.map((li) => inlineNodes(li.children)),
          });
        }
        break;
      }
      case "horizontalrule":
        blocks.push({ type: "divider" });
        break;
      case "upload": {
        const media = (node.value ?? null) as PayloadMedia | null;
        const src = mediaUrl(media);
        if (src) {
          blocks.push({
            type: "image",
            src,
            alt: media?.alt ?? "",
            // Intrinsic size lets next/image reserve the box before it loads.
            width: media?.width ?? undefined,
            height: media?.height ?? undefined,
          });
        }
        break;
      }
      default: {
        // Unknown block-level node: keep its text so content is never lost.
        const text = nodeText(node).trim();
        if (text) blocks.push({ type: "paragraph", text, rich: inlineNodes(node.children) });
      }
    }
  }
  return blocks;
}

/* ---------- Document mapping ---------- */

function mapAuthor(a: PayloadAuthor | string | null | undefined): BlogAuthor {
  if (!a || typeof a === "string") return { name: "پاراگ" };
  return {
    name: a.name,
    role: a.role ?? undefined,
    bio: a.bio ?? undefined,
    avatar: mediaUrl(a.avatar),
  };
}

function mapPost(doc: PayloadPost): BlogPost {
  const categoryDoc = doc.category && typeof doc.category === "object" ? doc.category : null;
  const category = categoryDoc?.slug ?? "";
  return {
    slug: doc.slug,
    title: doc.title,
    excerpt: doc.excerpt,
    coverImage: mediaUrl(doc.coverImage),
    coverGradient: doc.coverGradient ?? undefined,
    category,
    categoryTitle: categoryDoc?.title || undefined,
    tags: (doc.tags ?? []).map((t) => t.tag),
    author: mapAuthor(doc.author),
    publishedAt: doc.publishedAt,
    updatedAt: doc.updatedAt,
    body: lexicalToBlocks(doc.body?.root),
    seo: {
      title: doc.seo?.title || `${doc.title} | بلاگ پاراگ`,
      description: doc.seo?.description || doc.excerpt,
      canonical: doc.seo?.canonical || undefined,
      ogType: "article",
      // Post tags feed meta keywords (merged with site primaryKeyword in buildMetadata).
      keywords: (doc.tags ?? []).map((t) => t.tag).filter(Boolean),
    },
    featured: doc.featured ?? false,
    tenant: CURRENT_TENANT,
  };
}

/* ---------- Query helpers ---------- */

function tenantParam(tenant?: string): string {
  return `where[tenant.slug][equals]=${encodeURIComponent(tenant ?? CURRENT_TENANT)}`;
}

async function fetchPosts(params: string[]): Promise<PayloadList<PayloadPost>> {
  return get<PayloadList<PayloadPost>>(`/posts?${params.join("&")}`);
}

/* ---------- Repository ---------- */

export const payloadRepository: ContentRepository = {
  // Non-blog content keeps its existing source (Express backend, which itself
  // falls back to bundled file data when unavailable).
  getSiteSettings: () => dbRepository.getSiteSettings(),
  getPage: (slug) => dbRepository.getPage(slug),
  listServices: () => dbRepository.listServices(),
  getService: (slug) => dbRepository.getService(slug),
  listPortfolio: () => dbRepository.listPortfolio(),

  async listPosts(opts: BlogListOptions = {}): Promise<BlogListResult> {
    const { category, tag, q, page = 1, perPage = DEFAULT_PER_PAGE, tenant } = opts;
    try {
      const params = [
        tenantParam(tenant),
        `limit=${perPage}`,
        `page=${page}`,
        "sort=-publishedAt",
        "depth=1",
      ];
      if (category) params.push(`where[category.slug][equals]=${encodeURIComponent(category)}`);
      if (tag) params.push(`where[tags.tag][equals]=${encodeURIComponent(tag)}`);
      if (q) params.push(`where[or][0][title][contains]=${encodeURIComponent(q)}`, `where[or][1][excerpt][contains]=${encodeURIComponent(q)}`);
      const list = await fetchPosts(params);
      return {
        posts: list.docs.map(mapPost),
        total: list.totalDocs,
        page: list.page,
        perPage: list.limit,
        totalPages: Math.max(1, list.totalPages),
      };
    } catch {
      return fileRepository.listPosts(opts);
    }
  },

  async getPost(slug: string): Promise<BlogPost | null> {
    const preview = await previewContext();
    try {
      const params = [
        tenantParam(),
        `where[slug][equals]=${encodeURIComponent(slug)}`,
        "limit=1",
        "depth=1",
      ];
      // `draft=true` makes Payload answer with the newest version rather than
      // the published one — the whole point of a pre-publish preview.
      if (preview.enabled) params.push("draft=true");

      const list = await get<PayloadList<PayloadPost>>(`/posts?${params.join("&")}`, preview);
      return list.docs[0] ? mapPost(list.docs[0]) : null;
    } catch {
      // A failed preview must not silently fall back to bundled sample content —
      // that would show the editor an article they never wrote.
      if (preview.enabled) return null;
      return fileRepository.getPost(slug);
    }
  },

  async listCategories(): Promise<BlogCategory[]> {
    try {
      const list = await get<PayloadList<PayloadCategory>>(
        `/categories?${tenantParam()}&limit=100&depth=0`,
      );
      return list.docs.map((c) => ({
        slug: c.slug,
        title: c.title,
        description: c.description ?? undefined,
      }));
    } catch {
      return fileRepository.listCategories();
    }
  },

  async getCategory(slug: string): Promise<BlogCategory | null> {
    const categories = await this.listCategories();
    return categories.find((c) => c.slug === slug) ?? null;
  },

  async listTags(): Promise<{ tag: string; count: number }[]> {
    try {
      const list = await fetchPosts([tenantParam(), "limit=1000", "depth=0"]);
      const counts = new Map<string, number>();
      for (const doc of list.docs) {
        for (const t of doc.tags ?? []) counts.set(t.tag, (counts.get(t.tag) ?? 0) + 1);
      }
      return [...counts.entries()]
        .map(([tag, count]) => ({ tag, count }))
        .sort((a, b) => b.count - a.count);
    } catch {
      return fileRepository.listTags();
    }
  },

  async getRelatedPosts(slug: string, limit = 3): Promise<BlogPost[]> {
    try {
      const current = await this.getPost(slug);
      if (!current) return [];
      const list = await fetchPosts([
        tenantParam(),
        `where[slug][not_equals]=${encodeURIComponent(slug)}`,
        `where[category.slug][equals]=${encodeURIComponent(current.category)}`,
        `limit=${limit}`,
        "sort=-publishedAt",
        "depth=1",
      ]);
      let related = list.docs.map(mapPost);
      if (related.length < limit) {
        const fill = await fetchPosts([
          tenantParam(),
          `where[slug][not_equals]=${encodeURIComponent(slug)}`,
          `where[category.slug][not_equals]=${encodeURIComponent(current.category)}`,
          `limit=${limit - related.length}`,
          "sort=-publishedAt",
          "depth=1",
        ]);
        related = [...related, ...fill.docs.map(mapPost)];
      }
      return related;
    } catch {
      return fileRepository.getRelatedPosts(slug, limit);
    }
  },
};

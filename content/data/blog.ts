import type { BlogCategory, BlogPost } from "../types";

// Category titles for posts whose CMS category title is missing. Posts come
// only from the shared Payload CMS; there are no bundled sample articles.

export function categoryTitleOf(slug: string): string {
  return blogCategories.find((c) => c.slug === slug)?.title ?? slug;
}

/** The category title the CMS sent with the post, else a known title, else the slug. */
export function postCategoryTitle(post: { category: string; categoryTitle?: string }): string {
  return post.categoryTitle ?? categoryTitleOf(post.category);
}

export const blogCategories: BlogCategory[] = [
  { slug: "seo", title: "سئو", description: "بهینه‌سازی برای موتورهای جستجو و رشد ترافیک ارگانیک." },
  { slug: "content", title: "تولید محتوا", description: "استراتژی، نگارش و تقویم محتوایی حرفه‌ای." },
  { slug: "ads", title: "تبلیغات دیجیتال", description: "کمپین‌های پولی، گوگل ادز و تبلیغات شبکه‌های اجتماعی." },
  { slug: "branding", title: "برندینگ", description: "هویت بصری، لحن برند و تجربهٔ مشتری." },
  { slug: "growth", title: "رشد کسب‌وکار", description: "استراتژی رشد، تحلیل داده و بهینه‌سازی نرخ تبدیل." },
];

/* Articles come only from the shared Payload CMS. No bundled sample posts:
   with the CMS unreachable or empty, the blog and the home section show none. */
export const blogPosts: BlogPost[] = [];

import { cacheLife } from "next/cache";

import type { BlogPost, BlogPostSummary } from "./parse";
import { matchBlogPosts, readAllBlogPosts, toBlogSummary } from "./store";

async function loadCachedBlogPosts(): Promise<BlogPost[]> {
  "use cache";
  cacheLife("hours");
  return readAllBlogPosts();
}

export async function listBlogPosts(): Promise<BlogPostSummary[]> {
  const posts = await loadCachedBlogPosts();
  return posts.map(toBlogSummary);
}

export async function getBlogPost(slug: string): Promise<BlogPost | null> {
  const posts = await loadCachedBlogPosts();
  return posts.find((post) => post.slug === slug) ?? null;
}

export async function listBlogSlugs(): Promise<Array<{ slug: string; updatedAt: Date }>> {
  const posts = await loadCachedBlogPosts();
  return posts.map((post) => ({ slug: post.slug, updatedAt: post.updatedAt }));
}

export async function getAdjacentBlogPosts(
  slug: string,
): Promise<{ newer: BlogPostSummary | null; older: BlogPostSummary | null }> {
  const posts = await loadCachedBlogPosts();
  const index = posts.findIndex((post) => post.slug === slug);
  if (index === -1) return { newer: null, older: null };
  return {
    newer: index > 0 ? toBlogSummary(posts[index - 1]!) : null,
    older: index < posts.length - 1 ? toBlogSummary(posts[index + 1]!) : null,
  };
}

export async function searchBlogPosts(query: string, limit = 8): Promise<BlogPostSummary[]> {
  const posts = await loadCachedBlogPosts();
  return matchBlogPosts(posts.map(toBlogSummary), query, limit);
}

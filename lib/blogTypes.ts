export interface BlogPostItem {
  id: string;
  title: string;
  slug: string;
  content: string;
  excerpt: string;
  authorName: string;
  coverImage?: string | null;
  category: string;
  readingTime: string;
  published: boolean;
  createdAt: string | Date;
  updatedAt: string | Date;
}

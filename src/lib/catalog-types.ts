export type Lang = "fr" | "en" | "es" | "ja";
export type Kind = "book" | "lightnovel" | "manga";
export type Role = "reader" | "author" | "admin";

export type WorkCard = {
  id: string;
  slug: string;
  title: string;
  authorName: string;
  kind: Kind;
  synopsis: string;
  coverUrl: string;
  genres: string[];
  series: string;
  priceCents: number;
  currency: string;
  isPaid: boolean;
  status: string;
  views: number;
  ratingAvg: number;
  ratingCount: number;
  createdAt: string;
  chapterCount: number;
  translated: boolean;
};

export type NewsItem = {
  id: string;
  title: string;
  body: string;
  kind: string;
  createdAt: string;
};

export type ChapterLink = { idx: number; title: string; translated: boolean };

export type CommentItem = {
  id: string;
  authorName: string;
  body: string;
  createdAt: string;
  chapterIdx: number | null;
  mine: boolean;
  canModerate: boolean;
};

export const LANGS: Lang[] = ["fr", "en", "es", "ja"];
export const KINDS: Kind[] = ["lightnovel", "book", "manga"];
export const GENRES = [
  "Fantastique",
  "Isekai",
  "Action",
  "Aventure",
  "Drame",
  "Art",
  "Romance",
  "Mystère",
  "Science-fiction",
  "Quotidien",
] as const;

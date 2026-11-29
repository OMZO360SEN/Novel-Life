import { createServerFn } from "@tanstack/react-start";
import { getSql, type Sql } from "@/lib/db";
import { authMiddleware } from "@/lib/auth/middleware";
import { softAuth } from "@/lib/soft-auth";
import type { ChapterLink, CommentItem, Kind, Lang, NewsItem, Role, WorkCard } from "@/lib/catalog-types";
import vol1 from "../content/bwc-1.json";
import vol2 from "../content/bwc-2.json";
import vol3 from "../content/bwc-3.json";

const HOUSE = "house-omzo";
const KINDS = new Set(["book", "lightnovel", "manga"]);

type ChapterSeed = { title: string; body: string };
type BookJson = { chapters?: ChapterSeed[] };

let seedPromise: Promise<void> | null = null;

function chaptersOf(mod: BookJson) {
  return (mod.chapters ?? []).filter((chapter) => chapter?.title && chapter.body);
}

function slugify(input: string) {
  const s = input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 72);
  return s || "oeuvre";
}

function safeCover(url: string) {
  const u = url.trim();
  if (u.startsWith("/covers/") || u.startsWith("/media/")) return u;
  if (/^https:\/\/[^\s]+$/.test(u) && u.length < 400) return u;
  return "";
}

function plain(input: string, max: number) {
  return input.replace(/[<>]/g, "").trim().slice(0, max);
}

function avg(sum: number, count: number) {
  if (!count) return 0;
  return Math.round((sum / count) * 10) / 10;
}

type WorkRow = {
  id: string;
  slug: string;
  title: string;
  author_name: string;
  kind: string;
  synopsis: string;
  cover_url: string;
  genres: string;
  series: string;
  price_cents: number;
  currency: string;
  is_paid: boolean;
  status: string;
  views: number;
  rating_sum: number;
  rating_count: number;
  created_at: string;
  chapter_count: number;
  author_id: string;
};

function toCard(row: WorkRow, title?: string, synopsis?: string, translated = false): WorkCard {
  const kind: Kind = row.kind === "book" || row.kind === "manga" ? row.kind : "lightnovel";
  return {
    id: row.id,
    slug: row.slug,
    title: title || row.title,
    authorName: row.author_name,
    kind,
    synopsis: synopsis || row.synopsis,
    coverUrl: row.cover_url,
    genres: row.genres.split(",").map((g) => g.trim()).filter(Boolean),
    series: row.series,
    priceCents: row.price_cents,
    currency: row.currency,
    isPaid: row.is_paid,
    status: row.status,
    views: row.views,
    ratingAvg: avg(row.rating_sum, row.rating_count),
    ratingCount: row.rating_count,
    createdAt: row.created_at,
    chapterCount: Number(row.chapter_count) || 0,
    translated,
  };
}

const WORK_SELECT = `
  select w.id, w.slug, w.title, w.author_name, w.kind, w.synopsis, w.cover_url,
         w.genres, w.series, w.price_cents, w.currency, w.is_paid, w.status,
         w.views, w.rating_sum, w.rating_count, w.created_at::text as created_at,
         w.author_id,
         (select count(*)::int from chapters c where c.work_id = w.id) as chapter_count
  from works w
`;

async function ensureSeed() {
  if (!seedPromise) {
    seedPromise = runSeed().catch((error) => {
      seedPromise = null;
      throw error;
    });
  }
  await seedPromise;
}

async function runSeed() {
  const sql = await getSql();
  const c1 = chaptersOf(vol1 as BookJson);
  const c2 = chaptersOf(vol2 as BookJson);
  const c3 = chaptersOf(vol3 as BookJson);
  const stamp = `${c1.length}.${c2.length}.${c3.length}`;
  const meta = await sql<{ value: string }>`select value from app_meta where key = 'seed'`;
  if (meta[0]?.value === stamp) return;

  await sql`delete from comments where work_id like 'bwc-%'`;
  await sql`delete from ratings where work_id like 'bwc-%'`;
  await sql`delete from purchases where work_id like 'bwc-%'`;
  await sql`delete from reading_progress where work_id like 'bwc-%'`;
  await sql`delete from daily_stats where work_id like 'bwc-%'`;
  await sql`delete from translations where entity_id like 'bwc-%' or entity_id like 'news-%'`;
  await sql`delete from chapters where work_id like 'bwc-%'`;
  await sql`delete from works where id like 'bwc-%'`;
  await sql`delete from news where id like 'news-%'`;

  const books: Array<{
    id: string;
    slug: string;
    title: string;
    kind: Kind;
    synopsis: string;
    cover: string;
    genres: string;
    price: number;
    paid: boolean;
    views: number;
    sum: number;
    count: number;
    at: string;
    chapters: ChapterSeed[];
  }> = [
    {
      id: "bwc-1",
      slug: "broken-world-chronicles-vol-1",
      title: "Broken World Chronicles — Volume 1",
      kind: "lightnovel",
      synopsis:
        "La destruction de BlueSky. En une nuit, le ciel cesse d’être bleu. Le roi Kenshin affronte son frère Takamori, la reine Miyuki protège les siens, et la commandante Hotaru emmène le nourrisson Izuki vers un autre monde.",
      cover: "/covers/bwc-1.jpg",
      genres: "Fantastique,Action,Drame",
      price: 0,
      paid: false,
      views: 18420,
      sum: 490,
      count: 100,
      at: "2026-10-01T08:00:00.000Z",
      chapters: c1,
    },
    {
      id: "bwc-2",
      slug: "broken-world-chronicles-vol-2",
      title: "Broken World Chronicles — Volume 2",
      kind: "lightnovel",
      synopsis:
        "Dix ans plus tard, Izuki grandit sous le nom d’Akira. Les cauchemars, Léna Kimura, puis le retour du danger. Neko ouvre un passage. Il redevient un enfant de sept ans.",
      cover: "/covers/bwc-2.png",
      genres: "Isekai,Fantastique,Drame",
      price: 0,
      paid: false,
      views: 15210,
      sum: 456,
      count: 96,
      at: "2026-10-20T08:00:00.000Z",
      chapters: c2,
    },
    {
      id: "bwc-3",
      slug: "broken-world-chronicles-vol-3",
      title: "Broken World Chronicles — Volume 3",
      kind: "lightnovel",
      synopsis:
        "Arc I : Valgloria I. Izuki avance avec Chloë et Boréas vers la capitale. Il apprend les règles d’un royaume qui ignore encore son nom véritable.",
      cover: "/covers/bwc-3.png",
      genres: "Aventure,Fantastique,Isekai",
      price: 690,
      paid: true,
      views: 22140,
      sum: 312,
      count: 68,
      at: "2026-11-18T08:00:00.000Z",
      chapters: c3,
    },
    {
      id: "bwc-planche",
      slug: "la-nuit-de-bluesky",
      title: "La nuit de BlueSky",
      kind: "manga",
      synopsis: "Planche d’ouverture : le château de BlueSky sous les flammes, la nuit où le ciel a cessé d’être bleu.",
      cover: "/covers/bluesky-nuit.jpg",
      genres: "Art,Fantastique",
      price: 0,
      paid: false,
      views: 4300,
      sum: 88,
      count: 20,
      at: "2026-10-02T08:00:00.000Z",
      chapters: [
        {
          title: "Planche I",
          body: JSON.stringify({
            pages: ["/covers/bluesky-nuit.jpg"],
            caption: "Le château de BlueSky, la nuit où le ciel a cessé d’être bleu.",
          }),
        },
      ],
    },
  ];

  for (const book of books) {
    await sql`
      insert into works (
        id, author_id, author_name, title, slug, kind, synopsis, cover_url, genres, series,
        price_cents, currency, is_paid, status, views, rating_sum, rating_count, created_at
      ) values (
        ${book.id}, ${HOUSE}, ${"OMZO 360 SEN"}, ${book.title}, ${book.slug}, ${book.kind},
        ${book.synopsis}, ${book.cover}, ${book.genres}, ${"Broken World Chronicles"}, ${book.price}, ${"EUR"},
        ${book.paid}, ${"published"}, ${book.views}, ${book.sum}, ${book.count}, ${book.at}
      )
    `;
    for (let i = 0; i < book.chapters.length; i += 40) {
      const slice = book.chapters.slice(i, i + 40);
      const params: unknown[] = [];
      const tuples = slice.map((chapter, offset) => {
        const base = offset * 5;
        params.push(`${book.id}-${i + offset}`, book.id, i + offset, chapter.title, chapter.body);
        return `($${base + 1}, $${base + 2}, $${base + 3}, $${base + 4}, $${base + 5})`;
      });
      await sql.query(
        `insert into chapters (id, work_id, idx, title, body) values ${tuples.join(", ")}`,
        params,
      );
    }
  }

  const sheets: Record<string, Record<Lang, { title: string; body: string }>> = {
    "bwc-1": {
      fr: { title: "", body: "" },
      en: {
        title: "Broken World Chronicles — Volume 1",
        body: "The fall of BlueSky. In one night the sky stops being blue. King Kenshin faces his brother Takamori, Queen Miyuki protects her own, and Commander Hotaru carries the infant Izuki toward another world.",
      },
      es: {
        title: "Broken World Chronicles — Volumen 1",
        body: "La destrucción de BlueSky. En una noche el cielo deja de ser azul. El rey Kenshin enfrenta a su hermano Takamori, la reina Miyuki protege a los suyos, y la comandante Hotaru lleva al bebé Izuki hacia otro mundo.",
      },
      ja: {
        title: "Broken World Chronicles — 第1巻",
        body: "BlueSkyの崩壊。一夜で空は青さを失う。国王ケンシンは弟タカモリと対峙し、王妃ミユキは家族を守り、指揮官ホタルは幼いイズキを別の世界へ連れてゆく。",
      },
    },
    "bwc-2": {
      fr: { title: "", body: "" },
      en: {
        title: "Broken World Chronicles — Volume 2",
        body: "Ten years later, Izuki grows up as Akira. Nightmares, Léna Kimura, then danger returns. Neko opens a crossing. He becomes a seven-year-old again.",
      },
      es: {
        title: "Broken World Chronicles — Volumen 2",
        body: "Diez años después, Izuki crece como Akira. Pesadillas, Léna Kimura, y el peligro vuelve. Neko abre un paso. Él vuelve a ser un niño de siete años.",
      },
      ja: {
        title: "Broken World Chronicles — 第2巻",
        body: "十年後、イズキはアキラとして育つ。悪夢、レナ、そして危険の帰還。ネコが境界を開く。彼は再び七歳の体になる。",
      },
    },
    "bwc-3": {
      fr: { title: "", body: "" },
      en: {
        title: "Broken World Chronicles — Volume 3",
        body: "Arc I: Valgloria I. Izuki walks with Chloë and Boréas toward the capital and learns the rules of a kingdom that does not yet know his true name.",
      },
      es: {
        title: "Broken World Chronicles — Volumen 3",
        body: "Arco I: Valgloria I. Izuki avanza con Chloë y Boréas hacia la capital y aprende las reglas de un reino que aún ignora su verdadero nombre.",
      },
      ja: {
        title: "Broken World Chronicles — 第3巻",
        body: "第一弧、ヴァルグローリア I。イズキはクロエとボレアスと首都へ歩き、まだ本当の名を知らぬ王国の決まりを学ぶ。",
      },
    },
  };

  for (const [id, langs] of Object.entries(sheets)) {
    for (const lang of ["en", "es", "ja"] as const) {
      await sql`
        insert into translations (entity, entity_id, lang, title, body)
        values ('work', ${id}, ${lang}, ${langs[lang].title}, ${langs[lang].body})
      `;
    }
  }

  const posts = [
    {
      id: "news-launch",
      kind: "news",
      title: "Les volumes sont en lecture",
      body: "Broken World Chronicles : New Generation est en ligne. Volume 1, la destruction de BlueSky. Volume 2, Akira et le passage. Volume 3, Arc I : Valgloria I. Les chapitres suivants et les prochains volumes se publient depuis l’atelier.",
      enTitle: "The volumes are open",
      enBody: "Broken World Chronicles: New Generation is online. Volume 1, the fall of BlueSky. Volume 2, Akira and the crossing. Volume 3, Arc I: Valgloria I. Further chapters and volumes are published from the studio.",
      esTitle: "Los volúmenes ya se leen",
      esBody: "Broken World Chronicles: New Generation está en línea. Volumen 1, la caída de BlueSky. Volumen 2, Akira y el paso. Volumen 3, Arco I: Valgloria I.",
      jaTitle: "巻が読めるようになりました",
      jaBody: "Broken World Chronicles: New Generation を公開しました。第1巻はBlueSkyの崩壊。第2巻はアキラと境界。第3巻はヴァルグローリア I。",
    },
    {
      id: "news-call",
      kind: "call",
      title: "La maison ouvre ses portes",
      body: "Auteurs de livres, de light novels et de mangas : proposez un manuscrit ci-dessous. Après validation, l’atelier vous permet de publier, de fixer un prix ou de rester gratuit, et de suivre vos statistiques.",
      enTitle: "The house is opening its doors",
      enBody: "Writers of books, light novels and manga: offer a manuscript below. Once accepted, the studio lets you publish, set a price or stay free, and follow your statistics.",
      esTitle: "La casa abre sus puertas",
      esBody: "Autores de libros, novelas ligeras y manga: propongan un manuscrito. Tras la validación, el taller permite publicar, poner precio o dejarlo gratis.",
      jaTitle: "書房が扉を開きます",
      jaBody: "書籍、ライトノベル、漫画の作者へ。原稿を提案してください。認められたあと、工房で公開し、価格を付け、統計を見られます。",
    },
  ];

  for (const post of posts) {
    await sql`
      insert into news (id, title, body, kind) values (${post.id}, ${post.title}, ${post.body}, ${post.kind})
    `;
    await sql`insert into translations (entity, entity_id, lang, title, body) values ('news', ${post.id}, 'en', ${post.enTitle}, ${post.enBody})`;
    await sql`insert into translations (entity, entity_id, lang, title, body) values ('news', ${post.id}, 'es', ${post.esTitle}, ${post.esBody})`;
    await sql`insert into translations (entity, entity_id, lang, title, body) values ('news', ${post.id}, 'ja', ${post.jaTitle}, ${post.jaBody})`;
  }

  await sql`
    insert into app_meta (key, value) values ('seed', ${stamp})
    on conflict (key) do update set value = ${stamp}
  `;
}

async function isOwner(sql: Sql, userId: string) {
  const { ownerEmail } = await import("./owner.server");
  const rows = await sql<{ ok: boolean }>`
    select exists(select 1 from "user" where id = ${userId} and lower(email) = ${ownerEmail()}) as ok
  `;
  return rows[0]?.ok === true;
}

// Admin is never trusted from the stored column alone: only the owner email is admin,
// and any other account still marked admin is treated (and repaired) as a reader.
function effectiveRole(stored: string | undefined, owner: boolean): Role {
  if (owner) return "admin";
  return stored === "author" ? "author" : "reader";
}

async function profile(sql: Sql, userId: string, name: string) {
  const owner = await isOwner(sql, userId);
  const existing = await sql<{ role: string; display_name: string; bio: string }>`
    select role, display_name, bio from profiles where user_id = ${userId}
  `;
  if (existing[0]) {
    const role = effectiveRole(existing[0].role, owner);
    if (role !== existing[0].role) {
      await sql`update profiles set role = ${role} where user_id = ${userId}`;
    }
    return { ...existing[0], role };
  }
  const role: Role = owner ? "admin" : "reader";
  const display = plain(name, 80) || "Lecteur";
  await sql`
    insert into profiles (user_id, display_name, role) values (${userId}, ${display}, ${role})
    on conflict (user_id) do nothing
  `;
  return { role, display_name: display, bio: "" };
}

function owns(role: string, authorId: string, userId: string) {
  return authorId === userId || (role === "admin" && authorId === HOUSE);
}

async function roleOf(sql: Sql, userId: string): Promise<Role> {
  const rows = await sql<{ role: string }>`select role from profiles where user_id = ${userId}`;
  return effectiveRole(rows[0]?.role, await isOwner(sql, userId));
}

function langOf(value: string): Lang {
  return value === "en" || value === "es" || value === "ja" ? value : "fr";
}

async function applyLang(sql: Sql, rows: WorkRow[], lang: Lang): Promise<WorkCard[]> {
  if (lang === "fr" || rows.length === 0) return rows.map((row) => toCard(row));
  const ids = rows.map((row) => row.id);
  const tr = await sql<{ entity_id: string; title: string; body: string }>`
    select entity_id, title, body from translations
    where entity = 'work' and lang = ${lang} and entity_id = any(${ids})
  `;
  const map = new Map(tr.map((item) => [item.entity_id, item]));
  return rows.map((row) => {
    const hit = map.get(row.id);
    return toCard(row, hit?.title, hit?.body, Boolean(hit));
  });
}

async function newsList(sql: Sql, lang: Lang): Promise<NewsItem[]> {
  const rows = await sql<{ id: string; title: string; body: string; kind: string; created_at: string }>`
    select id, title, body, kind, created_at::text as created_at from news order by created_at desc
  `;
  if (lang === "fr") {
    return rows.map((row) => ({ id: row.id, title: row.title, body: row.body, kind: row.kind, createdAt: row.created_at }));
  }
  const tr = await sql<{ entity_id: string; title: string; body: string }>`
    select entity_id, title, body from translations where entity = 'news' and lang = ${lang}
  `;
  const map = new Map(tr.map((item) => [item.entity_id, item]));
  return rows.map((row) => {
    const hit = map.get(row.id);
    return { id: row.id, title: hit?.title || row.title, body: hit?.body || row.body, kind: row.kind, createdAt: row.created_at };
  });
}

export const touchProfile = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((name: unknown) => (typeof name === "string" ? name.slice(0, 80) : ""))
  .handler(async ({ context, data }) => {
    const sql = await getSql();
    await ensureSeed();
    const row = await profile(sql, context.userId, data);
    return { role: row.role as Role, displayName: row.display_name, bio: row.bio };
  });

export const getHome = createServerFn({ method: "GET" })
  .validator((lang: unknown) => langOf(typeof lang === "string" ? lang : "fr"))
  .handler(async ({ data: lang }) => {
    await ensureSeed();
    const sql = await getSql();
    const rows = await sql.query<WorkRow>(`${WORK_SELECT} where w.status = 'published' order by w.created_at desc`);
    return { works: await applyLang(sql, rows, lang), news: await newsList(sql, lang) };
  });

export const listWorks = createServerFn({ method: "GET" })
  .validator((lang: unknown) => langOf(typeof lang === "string" ? lang : "fr"))
  .handler(async ({ data: lang }) => {
    await ensureSeed();
    const sql = await getSql();
    const rows = await sql.query<WorkRow>(`${WORK_SELECT} where w.status = 'published' order by w.created_at desc`);
    return applyLang(sql, rows, lang);
  });

export const getNews = createServerFn({ method: "GET" })
  .validator((lang: unknown) => langOf(typeof lang === "string" ? lang : "fr"))
  .handler(async ({ data: lang }) => {
    await ensureSeed();
    return newsList(await getSql(), lang);
  });

async function loadComments(
  sql: Sql,
  workId: string,
  userId: string | null,
  moderate: boolean,
): Promise<CommentItem[]> {
  const rows = await sql<{
    id: string;
    author_name: string;
    body: string;
    created_at: string;
    chapter_idx: number | null;
    user_id: string;
  }>`
    select id, author_name, body, created_at::text as created_at, chapter_idx, user_id
    from comments where work_id = ${workId}
    order by created_at desc limit 80
  `;
  return rows.map((row) => ({
    id: row.id,
    authorName: row.author_name,
    body: row.body,
    createdAt: row.created_at,
    chapterIdx: row.chapter_idx,
    mine: userId != null && row.user_id === userId,
    canModerate: moderate || (userId != null && row.user_id === userId),
  }));
}

export const getWork = createServerFn({ method: "GET" })
  .middleware([softAuth])
  .validator((input: unknown) => {
    const o = (input ?? {}) as Record<string, unknown>;
    const slug = typeof o.slug === "string" ? o.slug.slice(0, 80) : "";
    if (!/^[a-z0-9-]{3,80}$/.test(slug)) throw new Error("Oeuvre introuvable");
    return { slug, lang: langOf(typeof o.lang === "string" ? o.lang : "fr") };
  })
  .handler(async ({ data, context }) => {
    await ensureSeed();
    const sql = await getSql();
    const rows = await sql.query<WorkRow>(`${WORK_SELECT} where w.slug = $1`, [data.slug]);
    const row = rows[0];
    if (!row) throw new Error("Oeuvre introuvable");
    const userId = context.userId;
    let role = "reader";
    let purchased = false;
    let myRating: number | null = null;
    if (userId) {
      role = await roleOf(sql, userId);
      const buy = await sql<{ id: string }>`select id from purchases where user_id = ${userId} and work_id = ${row.id}`;
      purchased = buy.length > 0;
      const rate = await sql<{ stars: number }>`select stars from ratings where user_id = ${userId} and work_id = ${row.id}`;
      myRating = rate[0]?.stars ?? null;
    }
    const owned = userId ? owns(role, row.author_id, userId) : false;
    if (row.status !== "published" && !owned) throw new Error("Oeuvre introuvable");
    const [card] = await applyLang(sql, [row], data.lang);
    const chapters = await sql<{ idx: number; title: string; tr: string | null }>`
      select c.idx, c.title, t.title as tr
      from chapters c
      left join translations t on t.entity = 'chapter' and t.entity_id = c.id and t.lang = ${data.lang}
      where c.work_id = ${row.id}
      order by c.idx
    `;
    const links: ChapterLink[] = chapters.map((chapter) => ({
      idx: chapter.idx,
      title: data.lang !== "fr" && chapter.tr ? chapter.tr : chapter.title,
      translated: Boolean(chapter.tr),
    }));
    const relatedRows = await sql.query<WorkRow>(
      `${WORK_SELECT} where w.series = $1 and w.id <> $2 and w.status = 'published' order by w.created_at`,
      [row.series, row.id],
    );
    return {
      work: card,
      chapters: links,
      related: await applyLang(sql, relatedRows, data.lang),
      comments: await loadComments(sql, row.id, userId, owned || role === "admin"),
      owned,
      purchased,
      myRating,
      role,
    };
  });

export const recordView = createServerFn({ method: "POST" })
  .middleware([softAuth])
  .validator((slug: unknown) => {
    if (typeof slug !== "string" || !/^[a-z0-9-]{3,80}$/.test(slug)) throw new Error("Oeuvre introuvable");
    return slug;
  })
  .handler(async ({ data: slug }) => {
    await ensureSeed();
    const sql = await getSql();
    const rows = await sql<{ id: string }>`
      update works set views = views + 1
      where slug = ${slug} and status = 'published'
      returning id
    `;
    const work = rows[0];
    if (!work) return { ok: false };
    const day = new Date().toISOString().slice(0, 10);
    await sql`
      insert into daily_stats (work_id, day, views) values (${work.id}, ${day}, 1)
      on conflict (work_id, day) do update set views = daily_stats.views + 1
    `;
    return { ok: true };
  });

export const getChapter = createServerFn({ method: "GET" })
  .middleware([softAuth])
  .validator((input: unknown) => {
    const o = (input ?? {}) as Record<string, unknown>;
    const slug = typeof o.slug === "string" ? o.slug.slice(0, 80) : "";
    const index = Number(o.index);
    if (!/^[a-z0-9-]{3,80}$/.test(slug) || !Number.isInteger(index) || index < 0 || index > 5000) {
      throw new Error("Chapitre introuvable");
    }
    return { slug, index, lang: langOf(typeof o.lang === "string" ? o.lang : "fr") };
  })
  .handler(async ({ data, context }) => {
    await ensureSeed();
    const sql = await getSql();
    const works = await sql<{
      id: string;
      title: string;
      slug: string;
      kind: string;
      is_paid: boolean;
      author_id: string;
      status: string;
      price_cents: number;
      currency: string;
    }>`
      select id, title, slug, kind, is_paid, author_id, status, price_cents, currency
      from works where slug = ${data.slug}
    `;
    const work = works[0];
    if (!work) throw new Error("Chapitre introuvable");
    const userId = context.userId;
    let role = "reader";
    let purchased = false;
    if (userId) {
      role = await roleOf(sql, userId);
      const buy = await sql`select id from purchases where user_id = ${userId} and work_id = ${work.id}`;
      purchased = buy.length > 0;
    }
    const isOwner = userId ? owns(role, work.author_id, userId) : false;
    if (work.status !== "published" && !isOwner) throw new Error("Chapitre introuvable");
    const toc = await sql<{ idx: number; title: string }>`
      select idx, title from chapters where work_id = ${work.id} order by idx
    `;
    const found = await sql<{ id: string; idx: number; title: string; body: string }>`
      select id, idx, title, body from chapters where work_id = ${work.id} and idx = ${data.index}
    `;
    const chapter = found[0];
    if (!chapter) throw new Error("Chapitre introuvable");
    const locked = work.is_paid && chapter.idx >= 2 && !isOwner && !purchased;
    let title = chapter.title;
    let body = locked ? chapter.body.slice(0, 420) : chapter.body;
    let translated = false;
    if (!locked && data.lang !== "fr") {
      const tr = await sql<{ title: string; body: string }>`
        select title, body from translations
        where entity = 'chapter' and entity_id = ${chapter.id} and lang = ${data.lang}
      `;
      if (tr[0]) {
        title = tr[0].title || title;
        body = tr[0].body;
        translated = true;
      }
    }
    if (userId && !locked) {
      await sql`
        insert into reading_progress (user_id, work_id, chapter_idx, updated_at)
        values (${userId}, ${work.id}, ${chapter.idx}, now())
        on conflict (user_id, work_id) do update set chapter_idx = ${chapter.idx}, updated_at = now()
      `;
    }
    const day = new Date().toISOString().slice(0, 10);
    if (!locked) {
      await sql`update works set views = views + 1 where id = ${work.id}`;
      await sql`
        insert into daily_stats (work_id, day, views) values (${work.id}, ${day}, 1)
        on conflict (work_id, day) do update set views = daily_stats.views + 1
      `;
    }
    return {
      slug: work.slug,
      workTitle: work.title,
      kind: work.kind,
      index: chapter.idx,
      count: toc.length,
      title,
      body,
      toc,
      locked,
      translated,
      needsTranslation: !locked && data.lang !== "fr" && !translated,
      priceCents: work.price_cents,
      currency: work.currency,
      comments: await loadComments(sql, work.id, userId, isOwner || role === "admin"),
    };
  });

export const postComment = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((input: unknown) => {
    const o = (input ?? {}) as Record<string, unknown>;
    const slug = typeof o.slug === "string" ? o.slug : "";
    const body = typeof o.body === "string" ? plain(o.body, 2000) : "";
    const chapterIdx = o.chapterIdx == null ? null : Number(o.chapterIdx);
    if (!/^[a-z0-9-]{3,80}$/.test(slug) || body.length < 2) throw new Error("Commentaire vide");
    if (chapterIdx != null && (!Number.isInteger(chapterIdx) || chapterIdx < 0)) throw new Error("Chapitre");
    return { slug, body, chapterIdx };
  })
  .handler(async ({ context, data }) => {
    const sql = await getSql();
    const works = await sql<{ id: string }>`select id from works where slug = ${data.slug}`;
    if (!works[0]) throw new Error("Oeuvre introuvable");
    const me = await profile(sql, context.userId, "Lecteur");
    await sql`
      insert into comments (id, work_id, chapter_idx, user_id, author_name, body)
      values (${crypto.randomUUID()}, ${works[0].id}, ${data.chapterIdx}, ${context.userId}, ${me.display_name}, ${data.body})
    `;
    return { ok: true };
  });

export const deleteComment = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((id: unknown) => {
    if (typeof id !== "string" || id.length < 8) throw new Error("Commentaire");
    return id;
  })
  .handler(async ({ context, data: id }) => {
    const sql = await getSql();
    const rows = await sql<{ user_id: string; work_id: string }>`select user_id, work_id from comments where id = ${id}`;
    const comment = rows[0];
    if (!comment) return { ok: false };
    const role = await roleOf(sql, context.userId);
    const work = await sql<{ author_id: string }>`select author_id from works where id = ${comment.work_id}`;
    const allowed = comment.user_id === context.userId || role === "admin" || (work[0] && owns(role, work[0].author_id, context.userId));
    if (!allowed) throw new Error("Interdit");
    await sql`delete from comments where id = ${id}`;
    return { ok: true };
  });

export const rateWork = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((input: unknown) => {
    const o = (input ?? {}) as Record<string, unknown>;
    const slug = typeof o.slug === "string" ? o.slug : "";
    const stars = Number(o.stars);
    if (!/^[a-z0-9-]{3,80}$/.test(slug) || !Number.isInteger(stars) || stars < 1 || stars > 5) throw new Error("Note");
    return { slug, stars };
  })
  .handler(async ({ context, data }) => {
    const sql = await getSql();
    const works = await sql<{ id: string }>`select id from works where slug = ${data.slug}`;
    if (!works[0]) throw new Error("Oeuvre introuvable");
    const prev = await sql<{ stars: number }>`select stars from ratings where user_id = ${context.userId} and work_id = ${works[0].id}`;
    if (!prev[0]) {
      await sql`insert into ratings (user_id, work_id, stars) values (${context.userId}, ${works[0].id}, ${data.stars})`;
      await sql`update works set rating_sum = rating_sum + ${data.stars}, rating_count = rating_count + 1 where id = ${works[0].id}`;
    } else if (prev[0].stars !== data.stars) {
      await sql`update ratings set stars = ${data.stars} where user_id = ${context.userId} and work_id = ${works[0].id}`;
      await sql`update works set rating_sum = rating_sum - ${prev[0].stars} + ${data.stars} where id = ${works[0].id}`;
    }
    return { ok: true };
  });

export const purchaseWork = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((input: unknown) => {
    const o = (input ?? {}) as Record<string, unknown>;
    const slug = typeof o.slug === "string" ? o.slug : "";
    const continent = typeof o.continent === "string" ? o.continent.slice(0, 24) : "";
    const method = typeof o.method === "string" ? plain(o.method, 40) : "";
    const allowed = ["europe", "africa", "americas", "asia", "oceania"];
    if (!/^[a-z0-9-]{3,80}$/.test(slug) || !allowed.includes(continent) || method.length < 2) throw new Error("Paiement");
    return { slug, continent, method };
  })
  .handler(async ({ context, data }) => {
    const sql = await getSql();
    const works = await sql<{ id: string; price_cents: number; currency: string; is_paid: boolean }>`
      select id, price_cents, currency, is_paid from works where slug = ${data.slug} and status = 'published'
    `;
    const work = works[0];
    if (!work?.is_paid) throw new Error("Cette œuvre est gratuite");
    await sql`
      insert into purchases (id, user_id, work_id, method, continent, amount_cents, currency)
      values (${crypto.randomUUID()}, ${context.userId}, ${work.id}, ${data.method}, ${data.continent}, ${work.price_cents}, ${work.currency})
      on conflict (user_id, work_id) do nothing
    `;
    return { ok: true };
  });

export const submitPitch = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((input: unknown) => {
    const o = (input ?? {}) as Record<string, unknown>;
    const title = typeof o.title === "string" ? plain(o.title, 140) : "";
    const pitch = typeof o.pitch === "string" ? plain(o.pitch, 2000) : "";
    const kind = typeof o.kind === "string" && KINDS.has(o.kind) ? o.kind : "lightnovel";
    if (title.length < 2 || pitch.length < 12) throw new Error("Proposition incomplète");
    return { title, pitch, kind };
  })
  .handler(async ({ context, data }) => {
    const sql = await getSql();
    const me = await profile(sql, context.userId, "Lecteur");
    await sql`
      insert into submissions (id, user_id, author_name, title, kind, pitch)
      values (${crypto.randomUUID()}, ${context.userId}, ${me.display_name}, ${data.title}, ${data.kind}, ${data.pitch})
    `;
    return { ok: true };
  });

function parseChapters(raw: string, kind: string) {
  const blocks = raw.split(/\n(?=# )/).map((block) => block.trim()).filter(Boolean);
  const source = blocks.length ? blocks : raw.trim() ? [raw.trim()] : [];
  return source.slice(0, 80).map((block, index) => {
    const lines = block.split("\n");
    const first = lines[0]?.replace(/^#\s*/, "").trim() || `Chapitre ${index + 1}`;
    const rest = (lines[0]?.startsWith("#") ? lines.slice(1) : lines).join("\n").trim();
    if (kind === "manga") {
      const pages = rest.split("\n").map((line) => safeCover(line.trim())).filter(Boolean);
      const caption = rest.split("\n").map((line) => line.trim()).filter((line) => line && !safeCover(line)).join("\n").slice(0, 2000);
      return { title: plain(first, 140), body: JSON.stringify({ pages, caption }) };
    }
    return { title: plain(first, 140), body: rest.slice(0, 20000) };
  }).filter((chapter) => chapter.title && chapter.body.length > 0);
}

export const publishWork = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((input: unknown) => {
    const o = (input ?? {}) as Record<string, unknown>;
    const title = typeof o.title === "string" ? plain(o.title, 160) : "";
    const synopsis = typeof o.synopsis === "string" ? plain(o.synopsis, 2000) : "";
    const kind = typeof o.kind === "string" && KINDS.has(o.kind) ? (o.kind as Kind) : "lightnovel";
    const genres = typeof o.genres === "string" ? plain(o.genres, 180) : "";
    const cover = typeof o.cover === "string" ? safeCover(o.cover) : "";
    const chaptersRaw = typeof o.chapters === "string" ? o.chapters.slice(0, 200000) : "";
    const euros = Number(o.price);
    if (title.length < 2 || synopsis.length < 12) throw new Error("Fiche incomplète");
    const price = Number.isFinite(euros) ? Math.max(0, Math.min(500, euros)) : 0;
    return { title, synopsis, kind, genres, cover, chaptersRaw, priceCents: Math.round(price * 100) };
  })
  .handler(async ({ context, data }) => {
    const sql = await getSql();
    const role = await roleOf(sql, context.userId);
    if (role !== "author" && role !== "admin") throw new Error("Atelier fermé");
    const me = await profile(sql, context.userId, "Auteur");
    const id = crypto.randomUUID();
    let slug = slugify(data.title);
    const clash = await sql<{ slug: string }>`select slug from works where slug = ${slug}`;
    if (clash[0]) slug = `${slug}-${id.slice(0, 6)}`;
    const chapters = parseChapters(data.chaptersRaw, data.kind);
    if (!chapters.length) throw new Error("Ajoutez au moins un chapitre");
    await sql`
      insert into works (
        id, author_id, author_name, title, slug, kind, synopsis, cover_url, genres, series, price_cents, is_paid, status
      ) values (
        ${id}, ${context.userId}, ${me.display_name}, ${data.title}, ${slug}, ${data.kind},
        ${data.synopsis}, ${data.cover}, ${data.genres}, ${""}, ${data.priceCents}, ${data.priceCents > 0}, ${"published"}
      )
    `;
    for (let i = 0; i < chapters.length; i += 1) {
      await sql`
        insert into chapters (id, work_id, idx, title, body)
        values (${`${id}-${i}`}, ${id}, ${i}, ${chapters[i].title}, ${chapters[i].body})
      `;
    }
    return { slug };
  });

export const appendChapter = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((input: unknown) => {
    const o = (input ?? {}) as Record<string, unknown>;
    const slug = typeof o.slug === "string" ? o.slug : "";
    const title = typeof o.title === "string" ? plain(o.title, 140) : "";
    const body = typeof o.body === "string" ? o.body.slice(0, 20000) : "";
    if (!/^[a-z0-9-]{3,80}$/.test(slug) || title.length < 2 || body.trim().length < 2) throw new Error("Chapitre incomplet");
    return { slug, title, body: body.trim() };
  })
  .handler(async ({ context, data }) => {
    const sql = await getSql();
    const role = await roleOf(sql, context.userId);
    const works = await sql<{ id: string; author_id: string; kind: string }>`select id, author_id, kind from works where slug = ${data.slug}`;
    const work = works[0];
    if (!work || !owns(role, work.author_id, context.userId)) throw new Error("Interdit");
    const last = await sql<{ m: number }>`select coalesce(max(idx), -1)::int as m from chapters where work_id = ${work.id}`;
    const idx = (last[0]?.m ?? -1) + 1;
    const body = work.kind === "manga" ? parseChapters(`# ${data.title}\n${data.body}`, "manga")[0]?.body ?? data.body : data.body;
    await sql`insert into chapters (id, work_id, idx, title, body) values (${crypto.randomUUID()}, ${work.id}, ${idx}, ${data.title}, ${body})`;
    return { ok: true };
  });

export const setWorkStatus = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((input: unknown) => {
    const o = (input ?? {}) as Record<string, unknown>;
    const slug = typeof o.slug === "string" ? o.slug : "";
    const status = o.status === "draft" || o.status === "published" ? o.status : "";
    if (!slug || !status) throw new Error("Statut");
    return { slug, status };
  })
  .handler(async ({ context, data }) => {
    const sql = await getSql();
    const role = await roleOf(sql, context.userId);
    const works = await sql<{ id: string; author_id: string }>`select id, author_id from works where slug = ${data.slug}`;
    if (!works[0] || !owns(role, works[0].author_id, context.userId)) throw new Error("Interdit");
    await sql`update works set status = ${data.status} where id = ${works[0].id}`;
    return { ok: true };
  });

export const setPrice = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((input: unknown) => {
    const o = (input ?? {}) as Record<string, unknown>;
    const slug = typeof o.slug === "string" ? o.slug : "";
    const euros = Number(o.price);
    if (!/^[a-z0-9-]{3,80}$/.test(slug) || !Number.isFinite(euros)) throw new Error("Prix");
    return { slug, priceCents: Math.round(Math.max(0, Math.min(500, euros)) * 100) };
  })
  .handler(async ({ context, data }) => {
    const sql = await getSql();
    const role = await roleOf(sql, context.userId);
    const works = await sql<{ id: string; author_id: string }>`select id, author_id from works where slug = ${data.slug}`;
    if (!works[0] || !owns(role, works[0].author_id, context.userId)) throw new Error("Interdit");
    await sql`update works set price_cents = ${data.priceCents}, is_paid = ${data.priceCents > 0} where id = ${works[0].id}`;
    return { ok: true };
  });

export const myStudio = createServerFn({ method: "GET" })
  .middleware([authMiddleware])
  .handler(async ({ context }) => {
    await ensureSeed();
    const sql = await getSql();
    const me = await profile(sql, context.userId, "Lecteur");
    const rows =
      me.role === "admin"
        ? await sql.query<WorkRow>(`${WORK_SELECT} where w.author_id = $1 or w.author_id = $2 order by w.created_at desc`, [context.userId, HOUSE])
        : await sql.query<WorkRow>(`${WORK_SELECT} where w.author_id = $1 order by w.created_at desc`, [context.userId]);
    const ids = rows.map((row) => row.id);
    const days = ids.length
      ? await sql<{ work_id: string; day: string; views: number }>`select work_id, day, views from daily_stats where work_id = any(${ids}) order by day`
      : [];
    const purchases = ids.length
      ? await sql<{ work_id: string; amount_cents: number; currency: string; n: number }>`
          select work_id, sum(amount_cents)::int as amount_cents, max(currency) as currency, count(*)::int as n
          from purchases where work_id = any(${ids}) group by work_id
        `
      : [];
    const commentCounts = ids.length
      ? await sql<{ work_id: string; n: number }>`select work_id, count(*)::int as n from comments where work_id = any(${ids}) group by work_id`
      : [];
    return { role: me.role as Role, displayName: me.display_name, bio: me.bio, works: rows.map((row) => toCard(row)), days, purchases, commentCounts };
  });

export const saveProfile = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((input: unknown) => {
    const o = (input ?? {}) as Record<string, unknown>;
    const displayName = typeof o.displayName === "string" ? plain(o.displayName, 80) : "";
    const bio = typeof o.bio === "string" ? plain(o.bio, 400) : "";
    if (displayName.length < 2) throw new Error("Nom");
    return { displayName, bio };
  })
  .handler(async ({ context, data }) => {
    const sql = await getSql();
    await profile(sql, context.userId, data.displayName);
    await sql`update profiles set display_name = ${data.displayName}, bio = ${data.bio} where user_id = ${context.userId}`;
    await sql`update works set author_name = ${data.displayName} where author_id = ${context.userId}`;
    return { ok: true };
  });

export const library = createServerFn({ method: "GET" })
  .middleware([authMiddleware])
  .handler(async ({ context }) => {
    await ensureSeed();
    const sql = await getSql();
    const progress = await sql.query<WorkRow & { chapter_idx: number }>(
      `${WORK_SELECT.replace("from works w", ", p.chapter_idx from works w join reading_progress p on p.work_id = w.id")} where p.user_id = $1 order by p.updated_at desc`,
      [context.userId],
    );
    const bought = await sql.query<WorkRow>(
      `${WORK_SELECT} join purchases pu on pu.work_id = w.id where pu.user_id = $1 order by pu.created_at desc`,
      [context.userId],
    );
    return {
      progress: progress.map((row) => ({ ...toCard(row), chapterIdx: row.chapter_idx })),
      bought: bought.map((row) => toCard(row)),
    };
  });

export const adminBoard = createServerFn({ method: "GET" })
  .middleware([authMiddleware])
  .handler(async ({ context }) => {
    const sql = await getSql();
    if ((await roleOf(sql, context.userId)) !== "admin") throw new Error("Interdit");
    const { ownerEmail } = await import("./owner.server");
    const users = await sql<{ user_id: string; display_name: string; role: string; is_owner: boolean }>`
      select
        p.user_id,
        p.display_name,
        case
          when lower(u.email) = ${ownerEmail()} then 'admin'
          when p.role = 'author' then 'author'
          else 'reader'
        end as role,
        coalesce(lower(u.email) = ${ownerEmail()}, false) as is_owner
      from profiles p
      left join "user" u on u.id = p.user_id
      order by p.created_at
    `;
    const submissions = await sql<{
      id: string; user_id: string; author_name: string; title: string; kind: string; pitch: string; status: string;
    }>`
      select id, user_id, author_name, title, kind, pitch, status from submissions order by created_at desc
    `;
    const revenue = await sql<{ amount_cents: number; currency: string; n: number }>`
      select coalesce(sum(amount_cents), 0)::int as amount_cents, coalesce(max(currency), 'EUR') as currency, count(*)::int as n from purchases
    `;
    return { users, submissions, revenue: revenue[0] };
  });

export const setRole = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((input: unknown) => {
    const o = (input ?? {}) as Record<string, unknown>;
    const userId = typeof o.userId === "string" ? o.userId : "";
    const role = o.role === "reader" || o.role === "author" ? o.role : "";
    if (!userId || !role) throw new Error("Rôle");
    return { userId, role };
  })
  .handler(async ({ context, data }) => {
    const sql = await getSql();
    if ((await roleOf(sql, context.userId)) !== "admin") throw new Error("Interdit");
    if (await isOwner(sql, data.userId)) throw new Error("Interdit");
    await sql`update profiles set role = ${data.role} where user_id = ${data.userId}`;
    return { ok: true };
  });

export const reviewSubmission = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((input: unknown) => {
    const o = (input ?? {}) as Record<string, unknown>;
    const id = typeof o.id === "string" ? o.id : "";
    if (!id) throw new Error("Proposition");
    return { id, accept: o.accept === true };
  })
  .handler(async ({ context, data }) => {
    const sql = await getSql();
    if ((await roleOf(sql, context.userId)) !== "admin") throw new Error("Interdit");
    const rows = await sql<{ user_id: string }>`select user_id from submissions where id = ${data.id}`;
    if (!rows[0]) return { ok: false };
    await sql`update submissions set status = ${data.accept ? "accepted" : "rejected"} where id = ${data.id}`;
    if (data.accept) {
      await sql`update profiles set role = 'author' where user_id = ${rows[0].user_id} and role = 'reader'`;
    }
    return { ok: true };
  });

export const postNews = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((input: unknown) => {
    const o = (input ?? {}) as Record<string, unknown>;
    const title = typeof o.title === "string" ? plain(o.title, 160) : "";
    const body = typeof o.body === "string" ? plain(o.body, 4000) : "";
    if (title.length < 2 || body.length < 8) throw new Error("Annonce incomplète");
    return { title, body };
  })
  .handler(async ({ context, data }) => {
    const sql = await getSql();
    if ((await roleOf(sql, context.userId)) !== "admin") throw new Error("Interdit");
    await sql`insert into news (id, title, body, kind) values (${crypto.randomUUID()}, ${data.title}, ${data.body}, 'news')`;
    return { ok: true };
  });

async function grok(prompt: string, maxTokens: number) {
  const apiKey = process.env.XAI_API_KEY;
  if (!apiKey) return { ok: false as const, error: "unavailable" };
  const res = await fetch("https://api.x.ai/v1/chat/completions", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({
      model: "grok-4.5",
      temperature: 0.2,
      max_tokens: maxTokens,
      messages: [{ role: "user", content: prompt }],
    }),
  });
  if (!res.ok) return { ok: false as const, error: `status-${res.status}` };
  const body = (await res.json()) as { choices?: { message?: { content?: string } }[] };
  const text = body.choices?.[0]?.message?.content?.trim() ?? "";
  if (!text) return { ok: false as const, error: "empty" };
  return { ok: true as const, text };
}

const LANG_NAME: Record<Lang, string> = { fr: "French", en: "English", es: "Spanish", ja: "Japanese" };

function splitTranslation(raw: string, fallback: string) {
  const match = raw.match(/^TITLE:\s*(.+)\n+BODY:\s*([\s\S]+)$/i);
  if (!match) return { title: fallback, body: raw };
  return { title: match[1].trim().slice(0, 180), body: match[2].trim() };
}

export const translateChapter = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((input: unknown) => {
    const o = (input ?? {}) as Record<string, unknown>;
    const slug = typeof o.slug === "string" ? o.slug : "";
    const index = Number(o.index);
    const lang = langOf(typeof o.lang === "string" ? o.lang : "en");
    if (!/^[a-z0-9-]{3,80}$/.test(slug) || !Number.isInteger(index) || index < 0) throw new Error("Chapitre");
    if (lang === "fr") throw new Error("Déjà en français");
    return { slug, index, lang };
  })
  .handler(async ({ data }) => {
    const sql = await getSql();
    const works = await sql<{ id: string; title: string; synopsis: string }>`select id, title, synopsis from works where slug = ${data.slug}`;
    const work = works[0];
    if (!work) throw new Error("Oeuvre introuvable");
    const chapters = await sql<{ id: string; title: string; body: string }>`
      select id, title, body from chapters where work_id = ${work.id} and idx = ${data.index}
    `;
    const chapter = chapters[0];
    if (!chapter) throw new Error("Chapitre introuvable");
    const cached = await sql<{ title: string; body: string }>`
      select title, body from translations where entity = 'chapter' and entity_id = ${chapter.id} and lang = ${data.lang}
    `;
    if (cached[0]) return { ok: true as const, title: cached[0].title, body: cached[0].body };
    let sourceBody = chapter.body;
    let manga: { pages: string[]; caption?: string } | null = null;
    try {
      const parsed = JSON.parse(chapter.body) as { pages?: string[]; caption?: string };
      if (parsed && Array.isArray(parsed.pages)) {
        manga = { pages: parsed.pages, caption: parsed.caption ?? "" };
        sourceBody = parsed.caption || chapter.title;
      }
    } catch {
      manga = null;
    }
    const result = await grok(
      `You are a literary translator. Translate the entire passage into ${LANG_NAME[data.lang]}. Do not summarize. Keep paragraph breaks. Keep names: Akira, Izuki, Léna, Chloë, Boréas, Kenshin, Miyuki, Hotaru, Hiroshi, Shingen, Hana, Neko, Takamori, BlueSky, Valgloria.\nReply exactly:\nTITLE: <translated title>\nBODY:\n<full translation>\n\nTitle: ${chapter.title}\n\nText:\n${sourceBody.slice(0, 12000)}`,
      4000,
    );
    if (!result.ok) return { ok: false as const, error: result.error };
    const parsed = splitTranslation(result.text, chapter.title);
    const stored = manga ? JSON.stringify({ pages: manga.pages, caption: parsed.body }) : parsed.body;
    await sql`
      insert into translations (entity, entity_id, lang, title, body)
      values ('chapter', ${chapter.id}, ${data.lang}, ${parsed.title}, ${stored})
      on conflict (entity, entity_id, lang) do update set title = excluded.title, body = excluded.body
    `;
    return { ok: true as const, title: parsed.title, body: stored };
  });

export const askIris = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((input: unknown) => {
    const o = (input ?? {}) as Record<string, unknown>;
    const lang = langOf(typeof o.lang === "string" ? o.lang : "fr");
    const messages = Array.isArray(o.messages) ? o.messages.slice(-6) : [];
    const clean = messages
      .map((item) => {
        const row = item as { role?: string; content?: string };
        const role = row.role === "assistant" ? "assistant" : "user";
        const content = typeof row.content === "string" ? row.content.slice(0, 1200) : "";
        return { role, content };
      })
      .filter((item) => item.content);
    if (!clean.length || clean[clean.length - 1]?.role !== "user") throw new Error("Message");
    return { lang, messages: clean };
  })
  .handler(async ({ context, data }) => {
    await ensureSeed();
    const sql = await getSql();
    const me = await profile(sql, context.userId, "Lecteur");
    const works = await sql<{ title: string; kind: string; views: number; is_paid: boolean }>`
      select title, kind, views, is_paid from works where status = 'published' order by views desc limit 8
    `;
    const catalog = works.map((row) => `${row.title} — ${row.kind} — ${row.views} lectures — ${row.is_paid ? "payant" : "gratuit"}`).join("\n");
    const prompt = `You are Iris, editorial assistant of Novel Life. Reply in ${LANG_NAME[data.lang]}. Be brief. Never invent statistics. Never say a real bank charge happened. Flagship series: Broken World Chronicles by OMZO 360 SEN.\nCatalog:\n${catalog}\nRole: ${me.role}\n\n${data.messages.map((item) => `${item.role}: ${item.content}`).join("\n")}`;
    const answer = await grok(prompt, 500);
    if (!answer.ok) return { ok: false as const, error: answer.error };
    return { ok: true as const, text: answer.text };
  });

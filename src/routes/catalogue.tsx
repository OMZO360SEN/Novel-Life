import { useEffect, useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { listWorks } from "@/lib/omzo.functions";
import type { WorkCard } from "@/lib/catalog-types";
import { GENRES } from "@/lib/catalog-types";
import { useI18n } from "@/lib/i18n";
import { WorkCardView } from "@/components/cards";

type Search = { genre: string };

export const Route = createFileRoute("/catalogue")({
  validateSearch: (search: Record<string, unknown>): Search => ({
    genre: typeof search.genre === "string" ? search.genre : "",
  }),
  component: Catalogue,
});

function Catalogue() {
  const { genre } = Route.useSearch();
  const { t, lang } = useI18n();
  const [works, setWorks] = useState<WorkCard[] | null>(null);
  const [q, setQ] = useState("");
  const [picked, setPicked] = useState(genre);
  const [kind, setKind] = useState("");

  useEffect(() => setPicked(genre), [genre]);

  useEffect(() => {
    let live = true;
    listWorks({ data: lang })
      .then((rows) => {
        if (live) setWorks(rows);
      })
      .catch(() => {
        if (live) setWorks([]);
      });
    return () => {
      live = false;
    };
  }, [lang]);

  const shown = useMemo(() => {
    if (!works) return [];
    const query = q.trim().toLowerCase();
    return works.filter((work) => {
      if (picked && !work.genres.includes(picked)) return false;
      if (kind && work.kind !== kind) return false;
      if (!query) return true;
      return (
        work.title.toLowerCase().includes(query) ||
        work.authorName.toLowerCase().includes(query) ||
        work.synopsis.toLowerCase().includes(query)
      );
    });
  }, [works, q, picked, kind]);

  return (
    <div>
      <h1 className="text-4xl">{t("navCatalog")}</h1>
      <div className="mt-4 grid gap-3 md:grid-cols-[1fr_auto_auto]">
        <input className="field" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("search")} />
        <select className="field" value={picked} onChange={(e) => setPicked(e.target.value)}>
          <option value="">{t("allGenres")}</option>
          {GENRES.map((item) => (
            <option key={item} value={item}>{item}</option>
          ))}
        </select>
        <select className="field" value={kind} onChange={(e) => setKind(e.target.value)}>
          <option value="">{t("fieldKind")}</option>
          <option value="lightnovel">{t("kindNovel")}</option>
          <option value="book">{t("kindBook")}</option>
          <option value="manga">{t("kindManga")}</option>
        </select>
      </div>
      {!works ? <p className="mt-6 text-muted">{t("loading")}</p> : null}
      {works && shown.length === 0 ? <p className="mt-6 text-muted">{t("emptyCatalog")}</p> : null}
      <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">
        {shown.map((work) => <WorkCardView key={work.id} work={work} />)}
      </div>
    </div>
  );
}

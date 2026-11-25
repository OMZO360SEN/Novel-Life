import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { RedirectToSignIn } from "@/lib/auth/gates";
import { useCurrentUserState } from "@/lib/auth/use-current-user";
import { library } from "@/lib/omzo.functions";
import { useI18n } from "@/lib/i18n";
import { WorkCardView } from "@/components/cards";
import type { WorkCard } from "@/lib/catalog-types";

export const Route = createFileRoute("/bibliotheque")({
  component: LibraryPage,
});

function LibraryPage() {
  const { t } = useI18n();
  const { user, isPending } = useCurrentUserState();
  const [progress, setProgress] = useState<(WorkCard & { chapterIdx: number })[]>([]);
  const [bought, setBought] = useState<WorkCard[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!user) return;
    let live = true;
    library()
      .then((res) => {
        if (!live) return;
        setProgress(res.progress);
        setBought(res.bought);
        setReady(true);
      })
      .catch(() => {
        if (live) setReady(true);
      });
    return () => {
      live = false;
    };
  }, [user?.id]);

  if (isPending) return <p className="text-muted">{t("loading")}</p>;
  if (!user) return <RedirectToSignIn />;

  return (
    <div className="grid gap-8">
      <h1 className="text-4xl">{t("libraryTitle")}</h1>
      {!ready ? <p className="text-muted">{t("loading")}</p> : null}
      {ready && progress.length === 0 && bought.length === 0 ? <p className="text-muted">{t("libraryEmpty")}</p> : null}
      {progress.length ? (
        <section className="grid gap-3">
          {progress.map((work) => (
            <div key={work.id} className="panel flex flex-wrap items-center justify-between gap-3 p-4">
              <div>
                <p className="font-display text-2xl">{work.title}</p>
                <p className="text-sm text-muted">{t("chapterOf")} {work.chapterIdx + 1}</p>
              </div>
              <Link
                to="/lire/$slug/$index"
                params={{ slug: work.slug, index: String(work.chapterIdx) }}
                className="btn btn-primary"
              >
                {t("continueRead")}
              </Link>
            </div>
          ))}
        </section>
      ) : null}
      {bought.length ? (
        <section>
          <h2 className="mb-3 text-3xl">{t("libraryBought")}</h2>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {bought.map((work) => <WorkCardView key={work.id} work={work} />)}
          </div>
        </section>
      ) : null}
    </div>
  );
}

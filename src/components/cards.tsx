import { Link } from "@tanstack/react-router";
import { Star } from "lucide-react";
import type { WorkCard } from "@/lib/catalog-types";
import { formatMoney } from "@/lib/payments";
import { useI18n } from "@/lib/i18n";

export function Cover({ work }: { work: WorkCard }) {
  if (work.coverUrl) {
    return <img src={work.coverUrl} alt="" className="cover" />;
  }
  return (
    <div className="cover grid place-items-center bg-bg-2 px-3 text-center font-display text-xl">
      {work.title}
    </div>
  );
}

export function WorkCardView({ work }: { work: WorkCard }) {
  const { t, lang } = useI18n();
  return (
    <Link
      to="/oeuvre/$slug"
      params={{ slug: work.slug }}
      className="panel block overflow-hidden p-3 transition-transform duration-200 hover:-translate-y-0.5"
    >
      <Cover work={work} />
      <p className="mt-3 font-display text-lg leading-tight">{work.title}</p>
      <p className="mt-1 text-sm text-muted">
        {t("by")} {work.authorName}
      </p>
      <p className="mt-2 text-sm text-accent">
        {work.isPaid ? formatMoney(work.priceCents, work.currency, lang) : t("free")}
        {" · "}
        {work.chapterCount} {t("chapters")}
      </p>
    </Link>
  );
}

export function Podium({ works }: { works: WorkCard[] }) {
  const order = [works[1], works[0], works[2]].filter(Boolean);
  const steps = ["step-2", "step-1", "step-3"];
  const ranks = ["2", "1", "3"];
  return (
    <div className="podium">
      {order.map((work, index) => (
        <Link
          key={work.id}
          to="/oeuvre/$slug"
          params={{ slug: work.slug }}
          className={`step ${steps[index]} block`}
        >
          <p className="font-display text-2xl text-primary">{ranks[index]}</p>
          <p className="mt-2 line-clamp-3 font-display text-lg leading-tight">{work.title}</p>
          <p className="mt-2 text-sm text-muted">
            {work.ratingAvg.toFixed(1)} · {work.views}
          </p>
        </Link>
      ))}
    </div>
  );
}

export function Stars({
  value,
  onChange,
}: {
  value: number | null;
  onChange?: (n: number) => void;
}) {
  return (
    <div className="flex gap-1">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          className={`min-h-11 min-w-11 ${value != null && n <= value ? "text-primary" : "text-muted"}`}
          onClick={() => onChange?.(n)}
          aria-label={String(n)}
        >
          <Star className="mx-auto size-5" fill={value != null && n <= value ? "currentColor" : "none"} />
        </button>
      ))}
    </div>
  );
}

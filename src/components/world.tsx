import { THEMES, type ThemeId } from "@/lib/theme";

const MOTES = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

export function WorldScene({ theme }: { theme: ThemeId }) {
  return (
    <div className={`world world-${theme}`} aria-hidden>
      <div className="sky" />
      <div className="far" />
      <div className="mid" />
      <div className="near" />
      <div className="motes">
        {MOTES.map((i) => (
          <span key={i} style={{ ["--i" as string]: i }} />
        ))}
      </div>
    </div>
  );
}

export function ThemeDeck({
  theme,
  onPick,
  label,
}: {
  theme: ThemeId;
  onPick: (next: ThemeId) => void;
  label: (id: ThemeId) => string;
}) {
  return (
    <div className="theme-deck" role="listbox" aria-label={label(theme)}>
      {THEMES.map((id) => (
        <button
          key={id}
          type="button"
          role="option"
          aria-selected={id === theme}
          className={id === theme ? "theme-tile on" : "theme-tile"}
          onClick={() => onPick(id)}
        >
          <span className={`swatch swatch-${id}`} />
          <span className="theme-name">{label(id)}</span>
        </button>
      ))}
    </div>
  );
}

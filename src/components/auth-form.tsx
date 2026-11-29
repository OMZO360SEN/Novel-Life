import { useId, useState, type FormEvent } from "react";
import { useNavigate } from "@tanstack/react-router";
import { signInWithEmail, signUpWithEmail } from "@/lib/auth/client";

type Mode = "signin" | "signup";

export function AuthForm({ initialMode = "signin" }: { initialMode?: Mode }) {
  const navigate = useNavigate();
  const [mode, setMode] = useState<Mode>(initialMode);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const id = useId();
  const errorId = `${id}-error`;

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setError(null);

    const trimmedEmail = email.trim();
    if (mode === "signup" && !name.trim()) return setError("Indiquez votre nom.");
    if (!trimmedEmail) return setError("Indiquez votre adresse email.");
    if (password.length < 8) {
      return setError("Le mot de passe doit contenir au moins 8 caractères.");
    }

    setPending(true);
    const result =
      mode === "signin"
        ? await signInWithEmail(trimmedEmail, password)
        : await signUpWithEmail(name.trim(), trimmedEmail, password);
    setPending(false);

    if (!result.ok) {
      setError(result.message);
      return;
    }
    await navigate({ to: "/" });
  }

  function switchMode(next: Mode) {
    setMode(next);
    setError(null);
  }

  return (
    <div className="grid gap-5">
      <div className="grid grid-cols-2 gap-2" role="tablist" aria-label="Type de connexion">
        <button
          type="button"
          role="tab"
          aria-selected={mode === "signin"}
          className={`btn btn-sm ${mode === "signin" ? "btn-primary" : "btn-ghost"}`}
          onClick={() => switchMode("signin")}
        >
          Connexion
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === "signup"}
          className={`btn btn-sm ${mode === "signup" ? "btn-primary" : "btn-ghost"}`}
          onClick={() => switchMode("signup")}
        >
          Inscription
        </button>
      </div>

      <form
        className="grid gap-4"
        onSubmit={onSubmit}
        noValidate
        aria-describedby={error ? errorId : undefined}
      >
        {mode === "signup" && (
          <div className="grid gap-1.5">
            <label htmlFor={`${id}-name`} className="text-sm font-medium">
              Nom
            </label>
            <input
              id={`${id}-name`}
              className="field"
              autoComplete="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>
        )}
        <div className="grid gap-1.5">
          <label htmlFor={`${id}-email`} className="text-sm font-medium">
            Email
          </label>
          <input
            id={`${id}-email`}
            className="field"
            type="email"
            autoComplete="email"
            inputMode="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>
        <div className="grid gap-1.5">
          <label htmlFor={`${id}-password`} className="text-sm font-medium">
            Mot de passe
          </label>
          <input
            id={`${id}-password`}
            className="field"
            type="password"
            autoComplete={mode === "signin" ? "current-password" : "new-password"}
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          {mode === "signup" && <p className="text-xs text-muted">Au moins 8 caractères.</p>}
        </div>

        {error && (
          <div
            id={errorId}
            role="alert"
            className="rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm text-red-300"
          >
            {error}
          </div>
        )}

        <button type="submit" className="btn btn-primary w-full" disabled={pending}>
          {pending
            ? "Veuillez patienter…"
            : mode === "signin"
              ? "Se connecter"
              : "Créer mon compte"}
        </button>
      </form>
    </div>
  );
}

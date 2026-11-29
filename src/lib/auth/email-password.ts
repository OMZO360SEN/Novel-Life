/**
 * Local email/password sign-in (this app's Better Auth DB — not the broker).
 *
 * Enabled: the Grok broker (Google / X) only accepts `*.grok-sandbox.com`
 * callbacks, so on a Vercel deployment email/password is the working method.
 * Forms live in `src/components/auth-form.tsx`.
 */
export const emailAndPasswordEnabled = true;

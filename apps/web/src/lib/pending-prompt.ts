// Holds the landing-page prompt across the OAuth round trip and the signup/login switch.
// It can't ride in returnTo: the API drops returnTo values over 512 characters.
const KEY = "doth_pending_prompt";
const TTL_MS = 30 * 60 * 1000;

export function rememberPromptFromUrl(): void {
  const prompt = new URLSearchParams(window.location.search).get("prompt");
  if (!prompt) return;
  try {
    sessionStorage.setItem(KEY, JSON.stringify({ prompt: prompt.slice(0, 5000), at: Date.now() }));
  } catch {
    // Storage blocked (private mode): the email path still carries the prompt in the URL.
  }
}

/** Returns the stored prompt once, then forgets it. */
export function takePendingPrompt(): string | null {
  try {
    const raw = sessionStorage.getItem(KEY);
    if (!raw) return null;
    sessionStorage.removeItem(KEY);
    const { prompt, at } = JSON.parse(raw) as { prompt?: unknown; at?: unknown };
    return typeof prompt === "string" && typeof at === "number" && Date.now() - at < TTL_MS ? prompt : null;
  } catch {
    return null;
  }
}

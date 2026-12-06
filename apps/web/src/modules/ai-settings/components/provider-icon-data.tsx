import React from "react";

// ─── Brand color map (hex) — exported for card backgrounds ──
export const PROVIDER_COLORS: Record<string, string> = {
  openai: "#000000",
  anthropic: "#D97757",
  "google-ai-studio": "#4285F4",
  "azure-openai": "#0078D4",
  "aws-bedrock": "#FF9900",
  "google-vertex": "#4285F4",
  openrouter: "#6366F1",
  "together-ai": "#2563EB",
  "fireworks-ai": "#F97316",
  "unify-ai": "#14B8A6",
  groq: "#F04438",
  mistral: "#0066FF",
  cohere: "#7C3AED",
  xai: "#FFFFFF",
  deepseek: "#4D6BFE",
  perplexity: "#20808D",
  sambanova: "#F97316",
  "novita-ai": "#8B5CF6",
  ppio: "#3B82F6",
  moonshot: "#6366F1",
  dashscope: "#FF6A00",
  "doubao-ai": "#3B82F6",
  copilot: "#0066FF",
  "huggingface-inference": "#FFD21E",
  opencode: "#10B981",
  byok: "#64748B",
  custom: "#64748B",
};

// ─── Long SVG paths stored as constants ─────────────────────

export const HUGGINGFACE_PATH =
  "M12.025 1.13c-5.77 0-10.592 4.252-11.416 9.818-.225 1.522-.17 2.907.137 4.239C1.935 20.107 6.572 23.87 12.025 23.87c5.453 0 10.09-3.763 11.279-8.683.307-1.332.363-2.717.137-4.239-.824-5.566-5.646-9.818-11.416-9.818Zm-4.8 7.343c.934 0 1.691.826 1.691 1.844 0 1.018-.757 1.843-1.69 1.843-.934 0-1.691-.825-1.691-1.843 0-1.018.757-1.844 1.69-1.844Zm9.6 0c.934 0 1.691.826 1.691 1.844 0 1.018-.757 1.843-1.69 1.843-.934 0-1.691-.825-1.691-1.843 0-1.018.757-1.844 1.69-1.844Zm-9.62 1.1a.573.573 0 0 1 .573.573.573.573 0 0 1-.573.572.573.573 0 0 1-.573-.572.573.573 0 0 1 .573-.573Zm9.59 0a.573.573 0 0 1 .573.573.573.573 0 0 1-.573.572.573.573 0 0 1-.573-.572.573.573 0 0 1 .573-.573Zm-8.89 4.142h8.19c.257 0 .466.271.466.606 0 1.725-2.047 4.255-4.561 4.255-2.515 0-4.561-2.53-4.561-4.255 0-.335.208-.606.466-.606Z";

// ─── Helper: wrap a single path in an SVG ──────────────────
export function P({ d, size, fill }: { d: string; size: number; fill?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
      <path d={d} fill={fill ?? "currentColor"} />
    </svg>
  );
}

// ─── Fallback: bold text abbreviation ───────────────────────
export function TextIcon({
  text,
  size,
  fill,
}: {
  text: string;
  size: number;
  fill: string;
}) {
  const fontSize = text.length <= 1 ? 15 : text.length <= 2 ? 13 : 10;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <text
        x="12"
        y="16.5"
        textAnchor="middle"
        fill={fill}
        fontSize={fontSize}
        fontWeight="700"
        fontFamily="system-ui, sans-serif"
      >
        {text}
      </text>
    </svg>
  );
}

// ─── Fallback: colored rounded rect with initials ──────────
export function FallbackIcon({
  providerId,
  size,
}: {
  providerId: string;
  size: number;
}) {
  const parts = providerId.split("-").filter(Boolean);
  const initials =
    parts.length >= 2
      ? ((parts[0]?.[0] ?? "") + (parts[1]?.[0] ?? "")).toUpperCase()
      : providerId.substring(0, 2).toUpperCase();

  let hash = 0;
  for (let i = 0; i < providerId.length; i++) {
    hash = providerId.charCodeAt(i) + ((hash << 5) - hash);
  }
  const hue = Math.abs(hash) % 360;
  const bg = `hsl(${hue}, 55%, 45%)`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <rect x="1" y="1" width="22" height="22" rx="6" fill={bg} />
      <text
        x="12"
        y="16.5"
        textAnchor="middle"
        fill="white"
        fontSize="11"
        fontWeight="700"
        fontFamily="system-ui, sans-serif"
      >
        {initials}
      </text>
    </svg>
  );
}

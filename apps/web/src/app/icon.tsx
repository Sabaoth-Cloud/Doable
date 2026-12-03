import { ImageResponse } from "next/og";

export const size = { width: 32, height: 32 };
export const contentType = "image/png";

export default function Icon() {
  return new ImageResponse(
    (
      <svg width="32" height="32" viewBox="0 0 36 36" fill="none">
        <rect width="36" height="36" rx="9" fill="#043927" />
        <path d="M11 9H19.5C24.2 9 28 12.8 28 17.5V18.5C28 23.2 24.2 27 19.5 27H11V9Z" stroke="#F4F2EC" strokeWidth="2.6" />
        <circle cx="17.5" cy="18" r="3" fill="#C8F542" />
      </svg>
    ),
    { ...size }
  );
}

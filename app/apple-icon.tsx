import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

/** Apple Touch Icon matching the notebook paper & hand-drawn ink favicon. */
export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#faf6f0",
        }}
      >
        <svg width="180" height="180" viewBox="0 0 32 32" fill="none">
          <rect x="1" y="1" width="30" height="30" rx="6" fill="#faf6f0" />
          <path d="M7 22.5 L24 19.5" stroke="#f0e080" strokeWidth="5" strokeLinecap="round" />
          <path
            d="M20.2 9.4 C19.2 7.6, 16.4 7.1, 14 7.6 C11.2 8.1, 9.7 10, 10.2 12.2 C10.7 14.3, 13.5 15, 16 15.6 C18.9 16.3, 21.3 17.4, 21.3 20.1 C21.3 22.8, 18.7 24.5, 15.3 24.5 C12.7 24.5, 10.5 23.6, 9.5 21.9"
            stroke="#3f3d3d"
            strokeWidth="3.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="24" cy="23.5" r="1.6" fill="#1d4ed8" />
        </svg>
      </div>
    ),
    size
  );
}

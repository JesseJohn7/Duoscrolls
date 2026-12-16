import { ImageResponse } from "next/og";

export function renderIcon(size: number, opts: { maskable?: boolean } = {}) {
  const maskable = !!opts.maskable;
  const radius = maskable ? 0 : Math.round(size * 0.22);
  const fontSize = Math.round(size * (maskable ? 0.5 : 0.62));

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "linear-gradient(135deg, #d38a82 0%, #c4766e 50%, #a85f58 100%)",
          borderRadius: radius,
          color: "#ffffff",
          fontSize,
          fontWeight: 800,
        }}
      >
        D
      </div>
    ),
    { width: size, height: size }
  );
}
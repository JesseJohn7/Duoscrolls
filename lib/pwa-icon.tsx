import { ImageResponse } from "next/og";
import { logoSvg } from "./logo";

export function renderIcon(size: number, opts: { maskable?: boolean } = {}) {
  const src = `data:image/svg+xml;base64,${Buffer.from(logoSvg(opts)).toString("base64")}`;

  return new ImageResponse(
    (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={src} width={size} height={size} alt="" />
    ),
    { width: size, height: size }
  );
}

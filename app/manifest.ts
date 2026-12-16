import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Duoscrolls",
    short_name: "Duoscrolls",
    description: "Watch videos in sync with the person you miss. One room, two screens, the same moment.",
    lang: "en",
    start_url: "/app",
    scope: "/",
    display: "standalone",
    background_color: "#faf6f3",
    theme_color: "#faf6f3",
    categories: ["entertainment", "social"],
    icons: [
      { src: "/pwa/192", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/pwa/512", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/pwa/maskable", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "הגיבורים של רני",
    short_name: "הגיבורים",
    lang: "he",
    dir: "rtl",
    start_url: "/",
    display: "fullscreen",
    orientation: "landscape",
    background_color: "#10183a",
    theme_color: "#10183a",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}

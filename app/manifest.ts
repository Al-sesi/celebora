import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Celebora — Celebration Websites",
    short_name: "Celebora",
    description:
      "Create and share beautiful celebration websites with RSVPs, event details and photo galleries — online or on the go.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    display_override: ["standalone", "minimal-ui"],
    orientation: "any",
    background_color: "#fbf8f3",
    theme_color: "#17140f",
    lang: "en",
    dir: "ltr",
    categories: ["lifestyle", "events", "social"],
    icons: [
      { src: "/icons/icon-96.png", sizes: "96x96", type: "image/png", purpose: "any" },
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      {
        name: "Explore templates",
        short_name: "Templates",
        description: "Browse celebration website designs",
        url: "/templates",
        icons: [{ src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }],
      },
      {
        name: "My dashboard",
        short_name: "Dashboard",
        description: "Manage your celebration websites",
        url: "/dashboard",
        icons: [{ src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }],
      },
    ],
  };
}

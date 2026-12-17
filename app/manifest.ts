import type { MetadataRoute } from "next"

// Makes the site installable ("Add to Home screen"). Chrome needs no service worker for this.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "CAD Desk Guwahati",
    short_name: "CAD Desk",
    description: "CAD/CAM & IT training institute at Noonmati, Guwahati.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#111112",
    theme_color: "#d92d20",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  }
}

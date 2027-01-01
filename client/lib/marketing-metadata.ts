import type { Metadata } from "next";

const alt = "Savedly search results for vector search tuning";

/** Use the same page identity in search results and link previews. */
export function marketingMetadata(path: string, title: string, description?: string): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type: "website",
      siteName: "Savedly",
      url: path,
      title,
      description,
      images: [{ url: "/opengraph-image.png", width: 1200, height: 630, alt }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [{ url: "/twitter-image.png", alt }],
    },
  };
}

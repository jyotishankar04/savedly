import { marketingMetadata } from "@/lib/marketing-metadata";

export const metadata = marketingMetadata(
  "/blog",
  "Blog · Savedly",
  "Notes from building Savedly: how it works, what changed, and what we learned along the way.",
);

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}

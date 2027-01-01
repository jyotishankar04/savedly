import { marketingMetadata } from "@/lib/marketing-metadata";

export const metadata = marketingMetadata(
  "/changelog",
  "Changelog — Savedly",
  "See what's new in Savedly. New features, improvements, and bug fixes.",
);

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}

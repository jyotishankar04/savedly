import { marketingMetadata } from "@/lib/marketing-metadata";

export const metadata = marketingMetadata(
  "/security",
  "Security & Trust — Savedly",
  "Learn how we encrypt your data, handle AI privacy, and protect your second brain.",
);

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}

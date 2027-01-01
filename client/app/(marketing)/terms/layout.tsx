import { marketingMetadata } from "@/lib/marketing-metadata";

export const metadata = marketingMetadata(
  "/terms",
  "Terms of Service — Savedly",
  "Read the terms of service for using Savedly.",
);

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}

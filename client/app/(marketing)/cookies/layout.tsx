import { marketingMetadata } from "@/lib/marketing-metadata";

export const metadata = marketingMetadata(
  "/cookies",
  "Cookie Policy — Savedly",
  "Learn how Savedly uses cookies to provide a secure and seamless experience.",
);

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}

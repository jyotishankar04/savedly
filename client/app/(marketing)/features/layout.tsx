import { marketingMetadata } from "@/lib/marketing-metadata";

export const metadata = marketingMetadata(
  "/features",
  "Features · Savedly",
  "Everything Savedly does: search by meaning, Ask, automatic filing, sharing, a calendar, a vault and integrations.",
);

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}

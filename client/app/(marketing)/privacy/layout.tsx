import { marketingMetadata } from "@/lib/marketing-metadata";

export const metadata = marketingMetadata(
  "/privacy",
  "Privacy Policy — Savedly",
  "Read our privacy policy and learn how we protect your personal memory.",
);

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}

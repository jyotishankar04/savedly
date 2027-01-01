import { marketingMetadata } from "@/lib/marketing-metadata";

export const metadata = marketingMetadata(
  "/report",
  "Report a bug or an idea · Savedly",
  "Tell the people who build Savedly what broke or what's missing. Every report is read, and you get a reply if you leave an email.",
);

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}

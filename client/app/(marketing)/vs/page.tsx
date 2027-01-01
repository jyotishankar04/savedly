import { marketingMetadata } from "@/lib/marketing-metadata";
import { CompareHub } from "@/components/marketing/compare/compare-hub";

export const metadata = marketingMetadata(
  "/vs",
  "Savedly compared",
  "Savedly side by side with mymind, Raindrop.io, Notion, Readwise Reader, Evernote and more: what each keeps, how you find things again, and who owns the data.",
);

export default function CompareHubPage() {
  return <CompareHub />;
}

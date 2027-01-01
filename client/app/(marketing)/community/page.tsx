import { marketingMetadata } from "@/lib/marketing-metadata";
import { CommunityContent } from "@/components/marketing/community/community-content";

export const metadata = marketingMetadata(
  "/community",
  "Community · Savedly",
  "Join the Savedly Discord, discuss ideas on GitHub, and follow what ships. Ask questions, share how you use it, and help decide what comes next.",
);

export default function CommunityPage() {
  return <CommunityContent />;
}

import { marketingMetadata } from "@/lib/marketing-metadata";

// The page itself is a client component, so its title and address for search
// engines are set here.
export const metadata = marketingMetadata(
  "/help/model-selection",
  "Choosing your AI models · Help · Savedly",
  "For self-hosted Savedly: pick what matters most and get a suggested model for each part of the app, with live prices.",
);

export default function ModelSelectionLayout({ children }: { children: React.ReactNode }) {
  return children;
}

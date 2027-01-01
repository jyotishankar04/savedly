import { marketingMetadata } from "@/lib/marketing-metadata";
import { AboutContent } from "@/components/marketing/about/about-content";

export const metadata = marketingMetadata(
  "/about",
  "About · Savedly",
  "Why Savedly exists, what it holds itself to, and how to help shape it. Open source, made in Bhubaneswar.",
);

export default function AboutPage() {
  return <AboutContent />;
}

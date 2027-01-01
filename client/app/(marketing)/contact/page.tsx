import { marketingMetadata } from "@/lib/marketing-metadata";
import { ContactContent } from "@/components/marketing/contact/contact-content";

export const metadata = marketingMetadata(
  "/contact",
  "Contact · Savedly",
  "Write to the people who make Savedly: a question, a bug, billing, or an idea. Every message is read by a person.",
);

export default function ContactPage() {
  return <ContactContent />;
}

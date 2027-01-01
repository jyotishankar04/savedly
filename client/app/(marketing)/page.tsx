import { marketingMetadata } from "@/lib/marketing-metadata";
import { SITE_URL } from "@/lib/site-url";
import { WhatsNewPopup } from "@/components/whats-new/whats-new-popup";
import { HeroSwitcher } from "@/components/marketing/landing/hero-switcher";
import { StepsSection } from "@/components/marketing/landing/steps-section";
import { FeatureBlocks } from "@/components/marketing/landing/feature-blocks";
import { OpenSection } from "@/components/marketing/landing/open-section";
import { MoreSection } from "@/components/marketing/landing/more-section";
import { ConnectSection } from "@/components/marketing/landing/connect-section";
import { ImportSection } from "@/components/marketing/landing/import-section";
import { PrivacySection } from "@/components/marketing/landing/privacy-section";
import { PricingStrip } from "@/components/marketing/landing/pricing-strip";
import { FaqSection } from "@/components/marketing/landing/faq-section";
import { FinalCtaSection } from "@/components/marketing/landing/final-cta-section";
import MainFooter from "@/components/marketing/landing/main-footer";
import { Reveal } from "@/components/marketing/motion/reveal";

const description = "Save links, notes, screenshots, PDFs and videos with Savedly. Search by meaning or ask questions with linked sources.";
export const metadata = marketingMetadata("/", "Savedly — Open-Source AI Second Brain", description);

const site = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      name: "Savedly",
      url: SITE_URL,
      mainEntity: { "@id": `${SITE_URL}/#app` },
    },
    {
      "@type": "SoftwareApplication",
      "@id": `${SITE_URL}/#app`,
      name: "Savedly",
      url: SITE_URL,
      description,
      applicationCategory: "ProductivityApplication",
      operatingSystem: "Any",
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD", url: `${SITE_URL}/pricing` },
    },
  ],
};

/**
 * The product proves itself: the hero opens on the real app in a window
 * (screenshots in public/landing/, demo library in public/landing/demo/),
 * a short argument follows, then each capability shown working.
 *
 * Earlier layouts are kept as unused alternates: hero-stacked.tsx (full-bleed
 * salt-flat art), features-grid-cards.tsx (9-card grid), and the sticky and
 * alternating feature sections. The full anchored breakdown lives on /features.
 *
 * Each section below the hero fades up as it scrolls in (Motion's Reveal).
 */
export default function MarketingPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(site).replace(/</g, "\\u003c"),
        }}
      />
      <WhatsNewPopup />
      <HeroSwitcher />
      <Reveal>
        <StepsSection />
      </Reveal>
      <Reveal>
        <FeatureBlocks />
      </Reveal>
      <Reveal>
        <MoreSection />
      </Reveal>
      <Reveal>
        <ConnectSection />
      </Reveal>
      <Reveal>
        <ImportSection />
      </Reveal>
      <Reveal>
        <PrivacySection />
      </Reveal>
      <Reveal>
        <OpenSection />
      </Reveal>
      <Reveal>
        <PricingStrip />
      </Reveal>
      <Reveal>
        <FaqSection />
      </Reveal>
      <FinalCtaSection />
      <MainFooter />
    </>
  );
}

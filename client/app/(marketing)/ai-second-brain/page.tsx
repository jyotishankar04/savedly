import Image from "next/image";
import Link from "next/link";
import { Navbar } from "@/components/marketing/navbar";
import MainFooter from "@/components/marketing/landing/main-footer";
import { marketingMetadata } from "@/lib/marketing-metadata";
import { ctaHref } from "@/lib/showcase";

export const metadata = marketingMetadata(
  "/ai-second-brain",
  "What Is an AI Second Brain? How to Use Savedly",
  "Learn how to turn an article and a screenshot into searchable bookmarks, find them by meaning and ask Savedly for an answer with sources.",
);

const heading = "font-serif text-3xl tracking-tight text-foreground sm:text-4xl";
const link = "font-medium text-primary underline decoration-primary/30 underline-offset-4 hover:decoration-primary";

export default function AiSecondBrainPage() {
  return (
    <div className="bg-background text-foreground">
      <Navbar />
      <main className="mx-auto max-w-3xl px-5 pb-24 pt-36 sm:px-8 md:pt-44">
        <article className="space-y-12 text-lg leading-relaxed text-muted-foreground">
          <header>
            <h1 className="font-serif text-[clamp(2.5rem,6vw,4.5rem)] leading-[1.05] tracking-tight text-balance text-foreground">
              What is an AI second brain?
            </h1>
            <p className="mt-6 text-xl leading-relaxed text-pretty">
              An AI second brain is a personal library that uses AI to organize what you save, find it by meaning and answer questions from your sources. Savedly brings your bookmarks, notes, screenshots, PDFs and videos together in one searchable place.
            </p>
          </header>

          <section className="space-y-4">
            <h2 className={heading}>Save an article and a screenshot</h2>
            <p>
              Imagine you’re learning to bake sourdough. Paste a link to an article about dough hydration into Quick Capture. Then upload a screenshot of a recipe that calls for 500 grams of flour and 350 grams of water.
            </p>
            <p>
              With AI processing enabled, Savedly reads the article and the text in the image, writes summaries and suggests tags. If the saves fit a recurring theme, it can file them in a matching collection. You can also{" "}
              <Link className={link} href="/help/docs/find/organize">organize them yourself</Link>.
            </p>
          </section>

          <section className="space-y-4">
            <h2 className={heading}>Find a bookmark by what you remember</h2>
            <p>
              A week later, you remember the recipe but forget the term “hydration.” Try searching for “how much water to add to bread dough.” Savedly ranks matches by meaning alongside exact words, so you can find the article even if it uses different phrasing.
            </p>
            <p>
              If you remember the number, search for “350 grams” to narrow the results.{" "}
              <Link className={link} href="/help/docs/find/search">See how search works</Link>.
            </p>
          </section>

          <section className="space-y-4">
            <h2 className={heading}>Ask a question and check the sources</h2>
            <p>
              Open <Link className={link} href="/help/docs/ai/ask">Ask Savedly</Link> and type “What’s the hydration of the recipe I saved, and how do I calculate it?” The article gives you the formula and the screenshot supplies the amounts.
            </p>
            <blockquote className="border-l-2 border-primary pl-5 text-foreground">
              The dough is 70% hydration. Divide 350 grams of water by 500 grams of flour, then multiply by 100.
            </blockquote>
            <p>
              Follow the source links in the answer to check the formula and the recipe. If the screenshot is hard to read, open the original and verify the quantities before you start baking.
            </p>
            <figure className="pt-2">
              <Image
                src="/help/docs/ask-2.png"
                alt="Ask Savedly explaining sourdough hydration with a source link and two referenced saves"
                width={1280}
                height={800}
                sizes="(max-width: 768px) 90vw, 704px"
                className="rounded-xl border border-border"
              />
              <figcaption className="mt-3 text-sm">An example answer in Ask Savedly, with the saved sources underneath.</figcaption>
            </figure>
          </section>

          <section className="space-y-4">
            <h2 className={heading}>Do I need an AI key?</h2>
            <p>
              Savedly supplies AI on the hosted plans, including a monthly allowance on the Free plan. If you{" "}
              <Link className={link} href="/help/docs/self-host/self-host">self-host Savedly</Link>, you can use your own AI provider key. Saving and keyword search work without a key.
            </p>
          </section>

          <section className="space-y-4">
            <h2 className={heading}>What happens to my data?</h2>
            <p>
              For AI tasks, the hosted service sends the relevant content to its AI provider. For a question, that can include your prompt and the saved passages used to answer it. A self-hosted instance sends this data to the provider you configure.
            </p>
            <p>
              The private vault hides items behind a PIN. It does not encrypt them. Read the{" "}
              <Link className={link} href="/privacy">privacy policy</Link> and{" "}
              <Link className={link} href="/security">security details</Link> before saving sensitive material.
            </p>
          </section>
          <div className="flex flex-wrap items-center gap-6 border-t border-border pt-8">
            <Link href={ctaHref("/auth/signup")} className="rounded-xl bg-primary px-6 py-3 text-base font-medium text-primary-foreground hover:bg-primary/90">
              Start saving free
            </Link>
            <Link className={link} href="/pricing">Compare plans</Link>
          </div>
        </article>
      </main>
      <MainFooter />
    </div>
  );
}

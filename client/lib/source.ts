import { loader } from "fumadocs-core/source";
import { CHROME_EXTENSION_ENABLED } from "@/lib/extension";
import { defineDocs } from "fumadocs-mdx/macro";

// The guides in content/docs, grouped by folder (one per help category).
// Served under /help/docs, so a page at content/docs/ai/ask.mdx is /help/docs/ai/ask.
const docs = defineDocs({ dir: "content/docs" });

const guides = docs.toFumadocsSource();
export const source = loader({
  baseUrl: "/help/docs",
  source: {
    ...guides,
    files: guides.files.filter((file) => CHROME_EXTENSION_ENABLED || file.path !== "get-started/extension.mdx"),
  },
});

import { readFileSync } from "node:fs";
import { parse as yamlParse } from "yaml";
import { marked } from "marked";
import { emitNewsml, loadMarkdownPosts, validateOutput } from "newsmlg2";

const cfg = yamlParse(readFileSync("spoke.yaml", "utf8"));
const n = emitNewsml({
  spoke: { id: cfg.id, name: cfg.name, base: cfg.base },
  posts: loadMarkdownPosts({ contentDir: cfg.contentDir }),
  outDir: cfg.outDir,
  renderBody: (md) => marked.parse(md, { async: false }),
});
const errors = validateOutput(cfg.outDir);
if (errors.length) {
  for (const e of errors) console.error(`newsml: ${e}`);
  process.exit(1);
}
console.log(`newsml: ${n} item(s) -> ${cfg.outDir}`);

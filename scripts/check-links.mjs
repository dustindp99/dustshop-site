// Checks that every link inside the site leads somewhere: pages, #anchors, images, fonts and
// styles, including full https://dustshop.dev/... addresses. Links to other sites are not checked.
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

const ORIGIN = "https://dustshop.dev";
const OWN_ADDRESS = /^https?:\/\/dustshop\.dev(\/|$)/;
// Cloudflare reads these files and doesn't serve them.
const NOT_SERVED = ["_headers", "_redirects"];

/** Returns { pages, links, problems } for the site in `root`. */
export function checkLinks(root) {
  const files = readdirSync(root, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => relative(root, join(entry.parentPath, entry.name)).split(sep).join("/"));
  const pages = files.filter((file) => file.endsWith(".html"));
  const styles = files.filter((file) => file.endsWith(".css"));
  const read = (file) => readFileSync(join(root, file), "utf8");

  const links = [
    ...pages.flatMap((file) => htmlLinks(read(file)).map((link) => ({ file, link }))),
    ...styles.flatMap((file) => cssLinks(read(file)).map((link) => ({ file, link }))),
  ];
  const problems = pages.length === 0 ? [`No HTML pages found in ${root}`] : [];
  let checked = 0;

  for (const { file, link } of links) {
    if (!URL.canParse(link, `${ORIGIN}/${file}`)) {
      problems.push(`${file}: "${link}" is not a valid address`);
      continue;
    }
    const url = new URL(link, `${ORIGIN}/${file}`);
    if (!OWN_ADDRESS.test(url.href)) continue;
    checked++;

    const target = resolve(root, decodeURIComponent(url.pathname));
    if (!target) {
      problems.push(`${file}: "${link}" leads to a file that doesn't exist`);
    } else if (url.hash && target.endsWith(".html")) {
      const id = decodeURIComponent(url.hash.slice(1));
      if (!ids(read(target)).has(id)) problems.push(`${file}: "${link}" needs id="${id}" in ${target}`);
    }
  }
  return { pages: pages.length, links: checked, problems };
}

// Finds the file served for an address, the way Cloudflare does: /about is about.html.
function resolve(root, path) {
  const name = path.replace(/^\/+|\/+$/g, "");
  return [name, `${name}.html`, join(name, "index.html")].find((candidate) => {
    const full = join(root, candidate);
    return candidate && !NOT_SERVED.includes(candidate) && existsSync(full) && statSync(full).isFile();
  });
}

// The HTML is validated first, so attribute values are always in double quotes.
function attributes(html, names) {
  const tags = html.replace(/<!--.*?-->/gs, "").match(/<[a-z](?:"[^"]*"|[^">])*>/gi) ?? [];
  const pattern = new RegExp(`\\s(${names})="([^"]*)"`, "gi");
  return tags.flatMap((tag) =>
    [...tag.matchAll(pattern)].map(([, name, value]) => ({
      name: name.toLowerCase(),
      value: value.replaceAll("&amp;", "&").trim(),
    })),
  );
}

function htmlLinks(html) {
  return attributes(html, "href|src|srcset|content").flatMap(({ name, value }) => {
    if (name === "srcset") return value.split(",").map((part) => part.trim().split(/\s+/)[0]);
    // `content` is mostly plain text. Only the site's own addresses in it are links.
    if (name === "content") return OWN_ADDRESS.test(value) ? [value] : [];
    return [value];
  });
}

function cssLinks(css) {
  const uncommented = css.replace(/\/\*.*?\*\//gs, "");
  return [...uncommented.matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/g)].map(([, link]) => link.trim());
}

function ids(html) {
  return new Set(attributes(html, "id").map(({ value }) => value));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { pages, links, problems } = checkLinks(process.argv[2] ?? "site");
  for (const problem of problems) console.error(problem);
  console.log(`Checked ${links} internal links on ${pages} pages: ${problems.length} broken.`);
  if (problems.length > 0) process.exitCode = 1;
}

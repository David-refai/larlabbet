/* Files that lie together in packs. A page on claude.ai may hold only so many files, so there tools/packer.mjs puts small files that are used at the same time in one pack, {path: [base64, …]}, and the build says which file lies in which pack (__PACKS__).
   Everywhere else there are no packs, and every file is fetched by itself. */
declare const __PACKS__: Record<string, string[]> | undefined;
const LIST = typeof __PACKS__ === "undefined" ? null : __PACKS__;
/* a build with packs may put this in front of the address of a picture: an empty picture that carries the path. See the end of this file */
export const EMPTY = "data:image/svg+xml,%3Csvg%20xmlns=%22http://www.w3.org/2000/svg%22%20width=%220%22%20height=%220%22/%3E#";

const where = new Map<string, string>(); for (const k in LIST) for (const f of LIST[k]) where.set(f, k);
const got = new Map<string, Promise<Map<string, Uint8Array<ArrayBuffer>>>>(), urls = new Map<string, string>();
const plain = (path: string) => path.replace(EMPTY, ""), file = (path: string) => plain(path).replace(/\?.*$/, "");

async function ask(path: string) { const r = await fetch(path); if (!r.ok) throw new Error(`${path} ${r.status}`); return r; }
function raw(parts: string[]) { const t = atob(parts.join("")), b = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) b[i] = t.charCodeAt(i); return b; }
/* each pack is fetched once. If it fails, the next one who needs it tries again */
function pack(name: string) {
  let p = got.get(name); if (p) return p;
  p = ask(`packs/${name}.json`).then(r => r.json()).then((o: Record<string, string[]>) => {
    const m = new Map<string, Uint8Array<ArrayBuffer>>();
    /* a picture gets an address with its path after it, for style rules that look at the name, such as img[src*="nat-"] */
    for (const f in o) { const b = raw(o[f]); if (f.endsWith(".webp")) urls.set(f, URL.createObjectURL(new Blob([b], {type: "image/webp"})) + "#" + f); else m.set(f, b); }
    return m;
  });
  got.set(name, p); p.catch(() => got.delete(name)); return p;
}

/* what is in a file, such as a piece of the figure. `path` as from the page, and it may end in a ?mark. With packs, a .bin that lies by itself is a .json, because a .bin is not served to visitors of a page with a public link */
export async function bytes(path: string): Promise<ArrayBuffer> {
  if (!LIST) return (await ask(path)).arrayBuffer();
  const f = file(path), k = where.get(f); if (!k) return f.endsWith(".bin") ? raw(await (await ask(f.replace(/bin$/, "json"))).json()).buffer : (await ask(f)).arrayBuffer();
  const b = (await pack(k)).get(f); if (!b) throw new Error(`${f} is not in ${k}`); return b.slice().buffer;
}
/* the address of a picture: at once if it is a file of its own or its pack is here, otherwise when the pack has come */
export function pic(path: string): string | Promise<string> {
  const f = file(path), k = where.get(f); if (!k) return plain(path);
  return urls.get(f) ?? pack(k).then(() => { const u = urls.get(f); if (!u) throw new Error(`${f} is not in ${k}`); return u; });
}
/* a picture that will soon be shown */
export function soon(path: string) { const u = pic(path); if (typeof u === "string") new Image().src = u; else u.catch(() => {}); }

/* Pictures whose address stands in the text of the page (<img src>, <image href>). The build puts EMPTY in front of it, and here every such picture is found as it comes into the page and gets its real address, before it is painted if the pack is here already. */
function show(e: Element) {
  const at = e.localName === "img" ? "src" : e.localName === "image" ? "href" : ""; if (!at) return;
  const was = e.getAttribute(at); if (!was || !was.startsWith(EMPTY)) return;
  const u = pic(was), put = (x: string) => { if (e.getAttribute(at) === was) e.setAttribute(at, x); };
  if (typeof u === "string") put(u); else u.then(put, () => put(plain(was))); /* not fetched: the same as for any picture that is missing */
}
if (LIST) {
  const all = (n: Node) => { if (n instanceof Element) { show(n); n.querySelectorAll("img,image").forEach(show); } };
  new MutationObserver(l => { for (const m of l) if (m.type === "attributes") show(m.target as Element); else m.addedNodes.forEach(all); })
    .observe(document.documentElement, {subtree: true, childList: true, attributes: true, attributeFilter: ["src", "href"]});
  all(document.documentElement);
}

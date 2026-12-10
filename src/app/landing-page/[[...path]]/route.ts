// Serves the landing page deployed on Vercel at www.neocloudz.com/landing-page (the address bar stays on
// neocloudz.com). That app is built to live at the root of its own domain, so its HTML, JS and CSS point at
// /_next/... and /icon.png, which on this domain belong to the main site. We fetch each file from the
// landing deployment and, in text files, move those root paths under /landing-page so they come back here.
const ORIGIN = process.env.LANDING_PAGE_ORIGIN ?? "https://neo-wheat-iota.vercel.app";
const PREFIX = "/landing-page";

const REWRITE_TYPES = /text\/html|javascript|text\/css/;
const PASS_HEADERS = ["content-type", "cache-control", "vary", "last-modified"];
const TRACKING_SCRIPT = '<script src="/tracking/consent.js" async></script>';

function rewriteBody(body: string, isHtml: boolean) {
  let out = body.replaceAll("/_next/", `${PREFIX}/_next/`);
  if (isHtml) {
    // Other root-relative files in the HTML (e.g. the /icon.png favicon); leaves #anchors and absolute URLs alone
    out = out.replace(/((?:href|src)=")\/(?!\/|landing-page\/)/g, `$1${PREFIX}/`);
    // The same hrefs inside the embedded React payload (escaped JSON), which React re-applies after load.
    // Image "src" values there are next/image inputs resolved by its loader, so they stay as they are.
    out = out.replace(/(\\"href\\":\\")\/(?!\/|landing-page\/)/g, `$1${PREFIX}/`);
    // The landing app ships its own X pixel (a next/script whose code sits in the React payload), which
    // ignores a "Necessary only" choice and doubles X's page view; blank its code so X loads once, via
    // /tracking/consent.js.
    out = out.replace(/(\\"children\\":\\")((?:(?!\\").)*?uwt\.js(?:(?!\\").)*?)(\\")/g, "$1$3");
    // Tracking tags (Meta, LinkedIn, GTM, X), loaded on arrival; no cookie banner on this page
    out = out.replace("</body>", `${TRACKING_SCRIPT}</body>`);
  }
  return out;
}

async function proxy(request: Request, ctx: { params: Promise<{ path?: string[] }> }) {
  const { path = [] } = await ctx.params;
  const { search } = new URL(request.url);
  const upstream = await fetch(`${ORIGIN}/${path.map(encodeURIComponent).join("/")}${search}`, {
    headers: {
      accept: request.headers.get("accept") ?? "*/*",
      "user-agent": request.headers.get("user-agent") ?? "",
    },
    redirect: "manual",
    cache: "no-store",
  });

  const headers = new Headers();
  for (const name of PASS_HEADERS) {
    const value = upstream.headers.get(name);
    if (value) headers.set(name, value);
  }

  const location = upstream.headers.get("location");
  if (location) {
    const target = new URL(location, ORIGIN);
    headers.set("location", target.origin === new URL(ORIGIN).origin ? `${PREFIX}${target.pathname}${target.search}` : location);
    return new Response(null, { status: upstream.status, headers });
  }

  const type = upstream.headers.get("content-type") ?? "";
  if (!REWRITE_TYPES.test(type)) return new Response(upstream.body, { status: upstream.status, headers });
  return new Response(rewriteBody(await upstream.text(), type.includes("text/html")), { status: upstream.status, headers });
}

export const GET = proxy;
export const HEAD = proxy;

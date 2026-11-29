// Mirrors next.config `images`: site paths and the public CMS origin
// (`NEXT_PUBLIC_PAYLOAD_URL`, the only remotePattern) go through the image
// optimizer. Everything else is rendered by next/image with `unoptimized`:
// - a CMS on localhost: the optimizer refuses private IPs (and
//   `dangerouslyAllowLocalIP` stays off), so local previews keep the original;
// - any other host: not allowed by remotePatterns, next/image would throw;
// - data:/blob:, SVG and GIF: nothing to optimize.
const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"]);

function cmsOrigin(): URL | null {
  try {
    return new URL(process.env.NEXT_PUBLIC_PAYLOAD_URL || "http://localhost:3601");
  } catch {
    return null;
  }
}

export function canOptimizeImage(src: string): boolean {
  if (/^(data:|blob:)/i.test(src) || /\.(svg|gif)(?:[?#]|$)/i.test(src)) return false;
  if (src.startsWith("/") && !src.startsWith("//")) return true;
  const cms = cmsOrigin();
  if (!cms || LOCAL_HOSTS.has(cms.hostname)) return false;
  try {
    return new URL(src).origin === cms.origin;
  } catch {
    return false;
  }
}

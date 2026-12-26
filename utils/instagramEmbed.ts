export function getInstagramEmbedUrl(permalink: string): string | null {
  try {
    const url = new URL(permalink);
    const post = url.pathname.match(/^\/(p|reel|tv)\/([A-Za-z0-9_-]+)\/?$/);
    if (
      url.protocol !== "https:" ||
      !["www.instagram.com", "instagram.com"].includes(url.host) ||
      url.username ||
      url.password ||
      !post
    ) {
      return null;
    }

    return `https://www.instagram.com/${post[1]}/${post[2]}/embed/`;
  } catch {
    return null;
  }
}

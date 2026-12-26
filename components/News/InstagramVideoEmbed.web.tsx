import type { InstagramVideoEmbedProps } from "./InstagramVideoEmbed";

export default function InstagramVideoEmbed({
  uri,
  onError,
}: InstagramVideoEmbedProps) {
  return (
    <iframe
      title="Instagram video"
      src={uri}
      sandbox="allow-scripts allow-same-origin"
      allow="autoplay; fullscreen"
      allowFullScreen
      onError={onError}
      style={{ display: "block", width: "100%", height: "100%", border: 0 }}
    />
  );
}

import { WebView } from "react-native-webview";

export interface InstagramVideoEmbedProps {
  uri: string;
  onError: () => void;
}

export default function InstagramVideoEmbed({
  uri,
  onError,
}: InstagramVideoEmbedProps) {
  return (
    <WebView
      source={{ uri }}
      // Handle every navigation ourselves so a link in the embed never launches another app.
      originWhitelist={["*"]}
      onShouldStartLoadWithRequest={(request) => request.url === uri}
      onOpenWindow={() => {}}
      onError={onError}
      onHttpError={({ nativeEvent }) => {
        if (nativeEvent.url === uri) onError();
      }}
      allowsInlineMediaPlayback
      thirdPartyCookiesEnabled={false}
      incognito
      startInLoadingState
    />
  );
}

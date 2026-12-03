import Button from "components/Buttons/Button";
import { Alert, Linking } from "react-native";

import type { TicketLink } from "types/tickets";

type GameTicketsLinkProps = Pick<TicketLink, "url" | "provider"> & {
  isDark: boolean;
};

export default function GameTicketsLink({
  url,
  provider,
  isDark,
}: GameTicketsLinkProps) {
  return (
    <Button
      isDark={isDark}
      variant="outline"
      accessibilityRole="link"
      accessibilityHint="Opens this game’s ticket listing"
      onPress={() => {
        void Linking.openURL(url).catch(() => {
          Alert.alert(`Couldn’t open ${provider}`, "Please try again.");
        });
      }}
    >
      {`Find tickets on ${provider}`}
    </Button>
  );
}

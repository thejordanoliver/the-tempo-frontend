import Button from "components/Buttons/Button";
import { Alert, Linking } from "react-native";

import type { TicketLink } from "types/tickets";

type GameTicketsLinkProps = Pick<TicketLink, "url"> & {
  isDark: boolean;
};

export default function GameTicketsLink({ url, isDark }: GameTicketsLinkProps) {
  return (
    <Button
      isDark={isDark}
      variant="outline"
      accessibilityRole="link"
      accessibilityHint="Opens this game’s ticket listing"
      onPress={() => {
        void Linking.openURL(url).catch(() => {
          Alert.alert("Couldn’t open Ticketmaster", "Please try again.");
        });
      }}
    >
      Find tickets on Ticketmaster
    </Button>
  );
}

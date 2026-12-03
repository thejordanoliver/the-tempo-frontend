import Button from "components/Buttons/Button";
import { Alert, Linking } from "react-native";

type GameTicketsLinkProps = { url: string; isDark: boolean };

export default function GameTicketsLink({ url, isDark }: GameTicketsLinkProps) {
  return (
    <Button
      isDark={isDark}
      variant="outline"
      accessibilityRole="link"
      accessibilityHint="Opens this game on Ticketmaster"
      onPress={() => {
        void Linking.openURL(url).catch(() => {
          Alert.alert("Couldn’t open Ticketmaster", "Please try again.");
        });
      }}
    >
      Find tickets
    </Button>
  );
}

import { Ionicons } from "@expo/vector-icons";
import Button from "components/Buttons/Button";
import { Colors } from "constants/styles";
import { Alert, Linking, StyleSheet } from "react-native";

import type { TicketLink } from "types/tickets";

type GameTicketsLinkProps = Pick<TicketLink, "url"> & {
  isDark: boolean;
  eventName: string;
};

export default function GameTicketsLink({
  url,
  isDark,
  eventName,
}: GameTicketsLinkProps) {
  return (
    <Button
      isDark={isDark}
      variant="filled"
      style={styles.button}
      accessibilityRole="link"
      accessibilityLabel={`View tickets for ${eventName} on Ticketmaster`}
      accessibilityHint="Opens the ticket listing in your browser"
      onPress={() => {
        void Linking.openURL(url).catch(() => {
          Alert.alert("Couldn’t open Ticketmaster", "Please try again.");
        });
      }}
    >
      View tickets
      <Ionicons
        accessible={false}
        aria-hidden
        name="open-outline"
        size={14}
        color={isDark ? Colors.black : Colors.white}
      />
    </Button>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 44,
    paddingVertical: 8,
    paddingHorizontal: 12,
    gap: 6,
  },
});

import { Ionicons } from "@expo/vector-icons";
import GameTicketsLink from "@/components/League/Tickets/GameTicketsLink";
import { Colors, globalStyles } from "constants/styles";
import { Image, StyleSheet, Text, View } from "react-native";
import type { LeagueTicket } from "types/tickets";
import { formatDate } from "utils/common/dateUtils";

type LeagueTicketCardProps = {
  ticket: LeagueTicket;
  isDark: boolean;
};

const ticketmasterLogo =
  "https://res.cloudinary.com/dm3qtdhag/image/upload/v1796402995/business/ticketmaster.png";

export default function LeagueTicketCard({
  ticket,
  isDark,
}: LeagueTicketCardProps) {
  const styles = LeagueTicketCardStyles(isDark);
  const typography = globalStyles(isDark);
  const theme = isDark ? Colors.dark : Colors.light;
  const date = formatDate(ticket.startsAt, false, true);
  const location = [ticket.venue, ticket.city].filter(Boolean).join(" · ");

  return (
    <View style={[styles.card, { backgroundColor: theme.itemBackground }]}>
      <View style={styles.details}>
        <View style={styles.metadataRow}>
          <Ionicons
            accessible={false}
            aria-hidden
            name="time-outline"
            size={15}
            color={theme.secondaryText}
          />
          <Text style={[typography.label, styles.metadataText]}>{date}</Text>
        </View>
        <Text style={typography.title}>{ticket.name}</Text>
        {location ? (
          <View style={styles.metadataRow}>
            <Ionicons
              accessible={false}
              aria-hidden
              name="location-outline"
              size={15}
              color={theme.secondaryText}
            />
            <Text style={[typography.secondaryText, styles.metadataText]}>
              {location}
            </Text>
          </View>
        ) : null}
      </View>

      <View style={styles.divider} pointerEvents="none" aria-hidden>
        <View style={[styles.perforation, { borderColor: theme.gray }]} />
        <View
          style={[
            styles.notch,
            styles.leftNotch,
            { backgroundColor: theme.background },
          ]}
        />
        <View
          style={[
            styles.notch,
            styles.rightNotch,
            { backgroundColor: theme.background },
          ]}
        />
      </View>

      <View style={styles.footer}>
        <Image
          accessible={false}
          aria-hidden
          source={{ uri: ticketmasterLogo }}
          style={styles.logo}
          resizeMode="contain"
        />

        <GameTicketsLink
          eventName={ticket.name}
          url={ticket.url}
          isDark={isDark}
        />
      </View>
    </View>
  );
}

const LeagueTicketCardStyles = (isDark: boolean) =>
  StyleSheet.create({
    card: {
      borderRadius: 12,
      overflow: "hidden",
    },
    details: {
      paddingHorizontal: 14,
      paddingTop: 12,
      paddingBottom: 8,
      gap: 5,
    },
    metadataRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
    },
    metadataText: {
      flexShrink: 1,
    },
    divider: {
      height: 12,
      justifyContent: "center",
      paddingHorizontal: 14,
    },
    perforation: {
      borderTopWidth: 1,
      borderStyle: "dashed",
    },
    notch: {
      position: "absolute",
      width: 12,
      height: 12,
      borderRadius: 6,
    },
    leftNotch: { left: -6 },
    rightNotch: { right: -6 },
    footer: {
      flexDirection: "row",
      flexWrap: "wrap",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 8,
      paddingHorizontal: 14,
      paddingTop: 5,
      paddingBottom: 11,
    },
    logo: {
      width: 112,
      height: 18,
      tintColor: isDark ? Colors.dark.secondaryText : null,
    },
  });

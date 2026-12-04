import GameTicketsLink from "components/Sports/Tickets/GameTicketsLink";
import { Colors, globalStyles } from "constants/styles";
import { StyleSheet, Text, View } from "react-native";
import type { LeagueTicket } from "types/tickets";
import { formatDate } from "utils/common/dateUtils";

type LeagueTicketCardProps = {
  ticket: LeagueTicket;
  isDark: boolean;
};

export default function LeagueTicketCard({
  ticket,
  isDark,
}: LeagueTicketCardProps) {
  const typography = globalStyles(isDark);
  const theme = isDark ? Colors.dark : Colors.light;
  const date = formatDate(ticket.startsAt, false, true);
  const location = [ticket.venue, ticket.city].filter(Boolean).join(" · ");

  return (
    <View style={[styles.card, { backgroundColor: theme.itemBackground }]}>
      <Text style={typography.title}>{ticket.name}</Text>
      <Text style={typography.secondaryText}>{date}</Text>
      {location ? (
        <Text style={typography.secondaryText}>{location}</Text>
      ) : null}
      <GameTicketsLink url={ticket.url} isDark={isDark} />
    </View>
  );
}

const styles = StyleSheet.create({
  card: { gap: 6, borderRadius: 8, padding: 12 },
});

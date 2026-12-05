import Button from "components/Buttons/Button";
import AwardSeasonTableSkeleton from "components/Skeletons/AwardSeasonTableSkeleton";
import { Colors, globalStyles } from "constants/styles";
import { useNavigationBarContentStyle } from "hooks/useNavigationBarContentStyle";
import type { ReactNode } from "react";
import {
  FlatList,
  Image,
  RefreshControl,
  Text,
  View,
  type ImageSourcePropType,
} from "react-native";
import { AwardTableStyles } from "styles/LeagueStyles/AwardTableSyles";

export type AwardEntry = {
  key: string;
  name: string;
  detail?: string | null;
  logo?: ImageSourcePropType;
  value: string;
};

type Props = {
  entries: AwardEntry[];
  title: string;
  nameLabel: string;
  valueLabel: string;
  emptyMessage: string;
  loading: boolean;
  error: string | null;
  isDark: boolean;
  controls: ReactNode;
  refreshing: boolean;
  onRefresh: () => void;
  onRetry: () => void;
};

export default function AwardArchive({
  entries,
  title,
  nameLabel,
  valueLabel,
  emptyMessage,
  loading,
  error,
  isDark,
  controls,
  refreshing,
  onRefresh,
  onRetry,
}: Props) {
  const styles = AwardTableStyles(isDark);
  const typography = globalStyles(isDark);
  const theme = isDark ? Colors.dark : Colors.light;
  const navigationContentStyle = useNavigationBarContentStyle();
  const rows = loading || error ? [] : entries;

  return (
    <FlatList
      accessibilityLabel={title}
      data={rows}
      keyExtractor={(entry) => entry.key}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          tintColor={theme.text}
        />
      }
      contentContainerStyle={navigationContentStyle(styles.content)}
      ListHeaderComponent={
        <>
          {controls}
          {rows.length > 0 ? (
            <View style={styles.listHeading} aria-hidden>
              <Text style={[typography.label, styles.headingLabel]}>
                {nameLabel}
              </Text>
              <Text style={[typography.label, styles.headingLabel]}>
                {valueLabel}
              </Text>
            </View>
          ) : null}
        </>
      }
      ListEmptyComponent={
        loading ? (
          <AwardSeasonTableSkeleton
            isDark={isDark}
            showLogo={nameLabel === "Team"}
          />
        ) : error ? (
          <View style={styles.stateCard}>
            <Text style={typography.errorText}>Couldn’t load awards.</Text>
            <Button isDark={isDark} variant="outline" onPress={onRetry}>
              Try again
            </Button>
          </View>
        ) : (
          <View style={styles.stateCard}>
            <Text style={styles.emptyText}>{emptyMessage}</Text>
          </View>
        )
      }
      renderItem={({ item, index }) => (
        <View
          style={[
            styles.row,
            index === rows.length - 1 ? styles.lastRow : styles.rowDivider,
          ]}
        >
          <View style={styles.rowIdentity}>
            {item.logo ? (
              <Image
                source={item.logo}
                style={styles.logo}
                resizeMode="contain"
                aria-hidden
              />
            ) : null}
            <View style={styles.rowLabel}>
              <Text style={typography.textMedium}>{item.name}</Text>
              {item.detail ? (
                <Text style={typography.secondaryText}>{item.detail}</Text>
              ) : null}
            </View>
          </View>
          <Text
            accessibilityLabel={`${valueLabel}, ${item.value}`}
            style={[typography.textMedium, styles.valueText]}
          >
            {item.value}
          </Text>
        </View>
      )}
    />
  );
}

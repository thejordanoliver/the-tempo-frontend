import {
  mcbbConferences,
  getMCBBConferenceLogo,
  getMCBBConferenceSelectionName,
} from "@/constants/conferences/mcbbConferences";
import {
  cfbConferences,
  getCFBConferenceLogo,
  getCFBConferenceSelectionName,
} from "@/constants/conferences/cfbConferences";
import {
  getWCBBConferenceLogo,
  getWCBBConferenceSelectionName,
  wcbbConferences,
} from "@/constants/conferences/wcbbConferences";
import {
  COLLEGE_CONFERENCES,
  isCollegeConferenceLeague,
  resolveCollegeConference,
  type CollegeConferenceLeague,
} from "constants/conferences/collegeConferences";
import { resolveLeagueConfig } from "constants/leagues";
import { Ionicons } from "@expo/vector-icons";
import {
  BottomSheetBackdrop,
  BottomSheetModal,
  BottomSheetScrollView,
} from "@gorhom/bottom-sheet";
import MCBBLogo from "assets/College_Logos/Conference_Logos/MCBB.png";
import CFBLogo from "assets/College_Logos/Conference_Logos/CFB.png";
import WCBBLogo from "assets/College_Logos/Conference_Logos/WCBB.png";
import { Colors } from "constants/styles";
import { usePreferences } from "contexts/PreferencesContext";

import React, { forwardRef, useImperativeHandle, useMemo, useRef } from "react";
import type { ImageSourcePropType } from "react-native";
import { Image, Pressable, Text, View } from "react-native";
import { ConferenceListModalStyles } from "styles/ModalsStyles/ConferenceListModalStyles";
import { snapPoints } from "utils/ui/modalUtils";

export type ConferenceListModalRef = {
  present: () => void;
  close: () => void;
};

type ConferenceLeague = "cfb" | "mcbb" | "wcbb" | CollegeConferenceLeague;

type ConferenceOption = {
  label: string;
  value: number | string;
  logo?: ImageSourcePropType | string | null;
};

type Props = {
  selectedConference: number | string | null;
  onSelect: (conference: number | string | null) => void;
  onOpen?: () => void;
  onClose?: () => void;
  league: ConferenceLeague;
};

type FBSConference = (typeof cfbConferences)[number] & {
  groupId: number;
};

type MCBBConference = (typeof mcbbConferences)[number] & {
  groupId: number;
};
type WCBBConference = (typeof wcbbConferences)[number] & {
  groupId: number;
};

function isFBSConferenceOption(
  conference: (typeof cfbConferences)[number],
): conference is FBSConference {
  return (
    conference.groupId !== null &&
    (conference.groupId === 80 ||
      conference.parentGroupId === 80 ||
      conference.groupId === 35)
  );
}
function isMCBBConferenceOption(
  conference: (typeof mcbbConferences)[number],
): conference is MCBBConference {
  return conference.groupId !== null;
}

function isWCBBConferenceOption(
  conference: (typeof wcbbConferences)[number],
): conference is WCBBConference {
  return conference.groupId !== null;
}

const ConferenceListModal = forwardRef<ConferenceListModalRef, Props>(
  function ConferenceListModal(
    { selectedConference, onSelect, onOpen, onClose, league },
    ref,
  ) {
    const { resolvedColorScheme } = usePreferences();

    const isDark = resolvedColorScheme === "dark";
    const styles = ConferenceListModalStyles(isDark);

    const modalRef = useRef<BottomSheetModal>(null);

    const isCFB = league === "cfb";
    const isMCBB = league === "mcbb";
    const isWCBB = league === "wcbb";

    useImperativeHandle(ref, () => ({
      present: () => {
        if (!modalRef.current) return;

        // Update the header arrow before the sheet starts opening.
        onOpen?.();
        modalRef.current.present();
      },
      close: () => modalRef.current?.close(),
    }));

    const defaultLeagueLogo = useMemo(() => {
      if (isCFB) {
        return CFBLogo;
      }

      if (isWCBB) {
        return WCBBLogo;
      }

      return isMCBB ? MCBBLogo : resolveLeagueConfig(league)?.logo;
    }, [isCFB, isMCBB, isWCBB, league]);

    const conferences = useMemo<ConferenceOption[]>(() => {
      if (!isCFB && !isMCBB && !isWCBB && isCollegeConferenceLeague(league)) {
        return [
          { label: "Rankings", value: "top25", logo: defaultLeagueLogo },
          ...COLLEGE_CONFERENCES[league].map((conference) => {
            const branding = resolveCollegeConference(
              league,
              conference.groupId,
            );
            return {
              label: conference.shortName,
              value: conference.groupId,
              logo:
                (isDark
                  ? branding?.logoLight || branding?.logo
                  : branding?.logo) ?? defaultLeagueLogo,
            };
          }),
        ];
      }

      if (isCFB) {
        return [
          {
            label: "Top 25",
            value: "top25",
            logo: defaultLeagueLogo,
          },

          ...cfbConferences.filter(isFBSConferenceOption).map((conference) => ({
            label:
              getCFBConferenceSelectionName(conference.groupId) ||
              conference.shortName ||
              conference.name,
            value: conference.groupId,
            logo: getCFBConferenceLogo(conference.groupId, isDark),
          })),
        ];
      }

      if (isMCBB) {
        return [
          {
            label: "Top 25",
            value: "top25",
            logo: defaultLeagueLogo,
          },

          ...mcbbConferences
            .filter(isMCBBConferenceOption)
            .map((conference) => ({
              label:
                getMCBBConferenceSelectionName(conference.groupId) ||
                conference.shortName ||
                conference.name,
              value: conference.groupId,
              logo: getMCBBConferenceLogo(conference.groupId, isDark),
            })),
        ];
      }
      if (isWCBB) {
        return [
          {
            label: "Top 25",
            value: "top25",
            logo: defaultLeagueLogo,
          },

          ...wcbbConferences
            .filter(isWCBBConferenceOption)
            .map((conference) => ({
              label:
                getWCBBConferenceSelectionName(conference.groupId) ||
                conference.shortName ||
                conference.name,
              value: conference.groupId,
              logo: getWCBBConferenceLogo(conference.groupId, isDark),
            })),
        ];
      }

      return [];
    }, [defaultLeagueLogo, isMCBB, isCFB, isDark, isWCBB, league]);

    const fallbackIcon = isCFB
      ? "american-football-outline"
      : "basketball-outline";

    return (
      <BottomSheetModal
        ref={modalRef}
        index={2}
        enableDynamicSizing={false}
        snapPoints={snapPoints}
        onAnimate={(_fromIndex, toIndex) => {
          if (toIndex >= 0) {
            onOpen?.();
          } else {
            onClose?.();
          }
        }}
        onDismiss={onClose}
        backdropComponent={(props) => (
          <BottomSheetBackdrop
            {...props}
            appearsOnIndex={1}
            disappearsOnIndex={-1}
          />
        )}
        backgroundStyle={styles.backgroundStyle}
        handleStyle={styles.handle}
        handleIndicatorStyle={styles.handleIndicator}
      >
        <View style={styles.container}>
          <View style={styles.header}>
            <Text style={styles.title}>Conferences</Text>
          </View>
          <BottomSheetScrollView
            contentContainerStyle={styles.contentContainerStyle}
          >
            {conferences.map((conference) => {
              const isSelected = selectedConference === conference.value;

              return (
                <View
                  key={`${conference.label}-${conference.value}`}
                  style={styles.buttonContainer}
                >
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={conference.label}
                    accessibilityState={{
                      selected: selectedConference === conference.value,
                    }}
                    onPress={() => {
                      onSelect(conference.value);
                      modalRef.current?.close();
                    }}
                    style={({ pressed }) => [
                      styles.button,
                      pressed && styles.buttonPressed,
                    ]}
                  >
                    <View style={styles.buttonWrapper}>
                      {conference.logo ? (
                        <Image
                          source={
                            typeof conference.logo === "string"
                              ? { uri: conference.logo }
                              : conference.logo
                          }
                          style={styles.logo}
                          resizeMode="contain"
                        />
                      ) : (
                        <View style={styles.logoPlaceholder}>
                          <Ionicons
                            name={
                              conference.value === "top25"
                                ? "star"
                                : fallbackIcon
                            }
                            size={18}
                            color={isDark ? Colors.white : Colors.black}
                          />
                        </View>
                      )}

                      <Text style={styles.buttonText}>{conference.label}</Text>
                    </View>

                    <Ionicons
                      name={isSelected ? "checkmark" : "chevron-forward"}
                      size={20}
                      color={isDark ? Colors.white : Colors.black}
                    />
                  </Pressable>
                </View>
              );
            })}
          </BottomSheetScrollView>
        </View>
      </BottomSheetModal>
    );
  },
);

export default ConferenceListModal;

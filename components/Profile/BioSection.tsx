import { Link } from "expo-router";
import React from "react";
import { Pressable, Text, View } from "react-native";
import { normalizeInstagramHandle } from "utils/profile/instagramHandle";
import { profileStyles } from "../../styles/ProfileStyles/ProfileScreenStyles";

type Props = {
  bio?: string | null;
  instagramHandle?: string | null;
  isDark: boolean;
};

export default function BioSection({ bio, instagramHandle, isDark }: Props) {
  const styles = profileStyles(isDark);
  const handle = normalizeInstagramHandle(instagramHandle);

  return (
    <View style={styles.bioContainer}>
      {handle && (
        <Link
          href={`https://www.instagram.com/${handle}/`}
          target="_blank"
          rel="noopener noreferrer"
          asChild
        >
          <Pressable
            accessibilityRole="link"
            accessibilityLabel={`Instagram @${handle}`}
            style={styles.instagramLink}
          >
            <Text style={styles.instagramHandle}>@{handle}</Text>
          </Pressable>
        </Link>
      )}
      <Text style={styles.bioText}>{bio || ""}</Text>
    </View>
  );
}

import type { ImageStyle } from "react-native";
import {
  activeOpacity,
  PLACEHOLDER_AVATAR,
  PLACEHOLDER_BANNER,
} from "@/constants/styles";
import React from "react";
import { Image, TouchableOpacity, View } from "react-native";
import { ProfileBannerProps } from "types/user";
import { profileStyles } from "../../styles/ProfileStyles/ProfileScreenStyles";

export default function ProfileBanner({
  bannerImage,
  profileImage,
  isDark,
  editable = false,
  onPressBanner,
  onPressProfile,
}: ProfileBannerProps) {
  const styles = profileStyles(isDark);
  const hasPhotoActions = Boolean(onPressBanner || onPressProfile);
  const BannerComponent = editable ? TouchableOpacity : View;
  const ProfileComponent = editable ? TouchableOpacity : View;

  return (
    <View
      style={[
        styles.bannerContainer,
        hasPhotoActions && styles.editableBannerContainer,
      ]}
    >
      <BannerComponent
        accessibilityRole={editable ? "button" : undefined}
        accessibilityLabel={editable ? "Change banner photo" : undefined}
        onPress={onPressBanner}
        activeOpacity={activeOpacity}
      >
        <Image
          source={{ uri: bannerImage ?? PLACEHOLDER_BANNER }}
          style={styles.banner as ImageStyle}
        />
      </BannerComponent>

      <View
        style={[
          styles.profilePicWrapper,
          hasPhotoActions && styles.editableProfilePicWrapper,
        ]}
      >
        <ProfileComponent
          accessibilityRole={editable ? "button" : undefined}
          accessibilityLabel={editable ? "Change profile photo" : undefined}
          onPress={onPressProfile}
          activeOpacity={activeOpacity}
          style={styles.profilePicContent}
        >
          <Image
            source={{ uri: profileImage ?? PLACEHOLDER_AVATAR }}
            style={styles.profilePic as ImageStyle}
          />
        </ProfileComponent>
      </View>
    </View>
  );
}

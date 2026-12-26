import { Alert, Linking } from "react-native";

export async function openInstagram(permalink: string) {
  try {
    await Linking.openURL(permalink);
  } catch {
    Alert.alert("Instagram", "Unable to open this Instagram post.");
  }
}

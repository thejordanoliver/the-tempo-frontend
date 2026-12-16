import { usePreferences } from "contexts/PreferencesContext";
import { Link } from "expo-router";
import type { useLoginForm } from "hooks/UserHooks/useLoginForm";
import { useState } from "react";
import { Controller } from "react-hook-form";
import { Text, View } from "react-native";
import {
  PASSWORD_REQUIREMENTS,
  USERNAME_MAX_LENGTH,
} from "schemas/auth/credentialRules";
import { authFormStyles } from "styles/AuthFormStyles";
import {
  AuthCheckbox,
  AuthLink,
  AuthPasswordToggle,
  AuthSubmitButton,
} from "./AuthFormControls";
import AuthFormLayout from "./AuthFormLayout";
import FormInput from "./FormInput";

type SignUpFormProps = ReturnType<typeof useLoginForm>["signUp"] & {
  onSignIn: () => void;
};

export default function SignUpForm({
  control,
  error,
  isSubmitting,
  onSubmit,
  onSignIn,
}: SignUpFormProps) {
  const { resolvedColorScheme } = usePreferences();
  const styles = authFormStyles(resolvedColorScheme === "dark");
  const [passwordVisible, setPasswordVisible] = useState(false);

  return (
    <AuthFormLayout includeTopInset contentContainerStyle={styles.content}>
      <View style={styles.panel}>
        <View style={styles.headingGroup}>
          <Text accessibilityRole="header" style={styles.heading}>
            Create your account
          </Text>
          <Text style={styles.secondary}>
            Follow your teams and leagues on Tempo.
          </Text>
        </View>
        <FormInput
          control={control}
          name="fullName"
          label="Display name"
          placeholder="Enter your display name"
          autoComplete="name"
          textContentType="name"
          maxLength={80}
          editable={!isSubmitting}
          returnKeyType="next"
        />
        <FormInput
          control={control}
          name="username"
          label="Username"
          placeholder="Choose a username"
          normalize={(value) => value.toLowerCase()}
          autoComplete="username-new"
          textContentType="username"
          autoCapitalize="none"
          autoCorrect={false}
          maxLength={USERNAME_MAX_LENGTH}
          editable={!isSubmitting}
          returnKeyType="next"
        />
        <FormInput
          control={control}
          name="email"
          label="Email"
          placeholder="Enter your email"
          keyboardType="email-address"
          autoComplete="email"
          textContentType="emailAddress"
          autoCapitalize="none"
          autoCorrect={false}
          maxLength={254}
          editable={!isSubmitting}
          returnKeyType="next"
        />
        <FormInput
          control={control}
          name="password"
          label="Password"
          placeholder="Create a password"
          helperText={PASSWORD_REQUIREMENTS}
          secureTextEntry={!passwordVisible}
          autoComplete="new-password"
          textContentType="newPassword"
          autoCapitalize="none"
          autoCorrect={false}
          editable={!isSubmitting}
          returnKeyType="done"
          trailing={
            <AuthPasswordToggle
              visible={passwordVisible}
              onPress={() => setPasswordVisible(!passwordVisible)}
              disabled={isSubmitting}
            />
          }
        />
        <Controller
          control={control}
          name="acceptedTerms"
          render={({ field, fieldState }) => (
            <View>
              <View style={styles.row}>
                <AuthCheckbox
                  text="I agree to the"
                  accessibilityLabel="I agree to the Terms and Privacy Policy"
                  checked={field.value}
                  disabled={isSubmitting}
                  onPress={() => field.onChange(!field.value)}
                />
                <Link
                  href="https://thetemposports.com/privacy/"
                  target="_blank"
                  rel="noopener noreferrer"
                  style={styles.link}
                >
                  Terms and Privacy Policy
                </Link>
              </View>
              {!!fieldState.error?.message && (
                <Text accessibilityRole="alert" style={styles.error}>
                  {fieldState.error.message}
                </Text>
              )}
            </View>
          )}
        />
        {!!error && (
          <Text accessibilityRole="alert" style={styles.error}>
            {error}
          </Text>
        )}
        <AuthSubmitButton
          text={isSubmitting ? "Creating account…" : "Create account"}
          onPress={() => void onSubmit()}
          busy={isSubmitting}
        />
        <View style={[styles.row, styles.switchPrompt]}>
          <Text style={styles.secondary}>Already have an account?</Text>
          <AuthLink text="Sign in" onPress={onSignIn} disabled={isSubmitting} />
        </View>
      </View>
    </AuthFormLayout>
  );
}

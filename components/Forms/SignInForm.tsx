import { usePreferences } from "contexts/PreferencesContext";
import type { useLoginForm } from "hooks/UserHooks/useLoginForm";
import { useState } from "react";
import { Controller } from "react-hook-form";
import { Text, View } from "react-native";
import { authFormStyles } from "styles/AuthFormStyles";
import {
  AuthCheckbox,
  AuthLink,
  AuthPasswordToggle,
  AuthSubmitButton,
} from "./AuthFormControls";
import AuthFormLayout from "./AuthFormLayout";
import FormInput from "./FormInput";

type SignInFormProps = ReturnType<typeof useLoginForm>["signIn"] & {
  onForgotPassword: () => void;
  onSignUp: () => void;
};

export default function SignInForm({
  control,
  error,
  clearError,
  isLoading,
  isSubmitting,
  onSubmit,
  onForgotPassword,
  onSignUp,
}: SignInFormProps) {
  const { resolvedColorScheme } = usePreferences();
  const styles = authFormStyles(resolvedColorScheme === "dark");
  const [passwordVisible, setPasswordVisible] = useState(false);
  const disabled = isLoading || isSubmitting;

  return (
    <AuthFormLayout includeTopInset contentContainerStyle={styles.content}>
      <View style={styles.panel}>
        <View style={styles.headingGroup}>
          <Text accessibilityRole="header" style={styles.heading}>
            Welcome back
          </Text>

        </View>
        <FormInput
          control={control}
          name="username"
          label="Username"
          placeholder="Enter your username"
          autoComplete="username"
          textContentType="username"
          autoCapitalize="none"
          autoCorrect={false}
          editable={!disabled}
          onChange={clearError}
          returnKeyType="next"
        />
        <FormInput
          control={control}
          name="password"
          label="Password"
          placeholder="Enter your password"
          autoComplete="current-password"
          textContentType="password"
          autoCapitalize="none"
          autoCorrect={false}
          editable={!disabled}
          secureTextEntry={!passwordVisible}
          onChange={clearError}
          returnKeyType="go"
          onSubmitEditing={() => {
            if (!disabled) void onSubmit();
          }}
          trailing={
            <AuthPasswordToggle
              visible={passwordVisible}
              onPress={() => setPasswordVisible(!passwordVisible)}
              disabled={disabled}
            />
          }
        />
        {!!error && (
          <Text accessibilityRole="alert" style={styles.error}>
            {error}
          </Text>
        )}
        <View style={[styles.row, styles.signInOptions]}>
          <Controller
            control={control}
            name="rememberMe"
            render={({ field }) => (
              <AuthCheckbox
                text="Remember me"
                checked={field.value ?? false}
                disabled={disabled}
                onPress={() => field.onChange(!field.value)}
              />
            )}
          />
          <AuthLink
            text="Forgot password?"
            onPress={onForgotPassword}
            disabled={isSubmitting}
          />
        </View>
        <AuthSubmitButton
          text={isSubmitting ? "Signing in…" : "Sign in"}
          onPress={() => void onSubmit()}
          disabled={isLoading}
          busy={isSubmitting}
        />
        <View style={[styles.row, styles.switchPrompt]}>
          <Text style={styles.secondary}>Don’t have an account?</Text>
          <AuthLink text="Sign up" onPress={onSignUp} disabled={isSubmitting} />
        </View>
      </View>
    </AuthFormLayout>
  );
}

import { usePreferences } from "contexts/PreferencesContext";
import type { useForgotPasswordForm } from "hooks/UserHooks/useForgotPasswordForm";
import { useState } from "react";
import { Text, View } from "react-native";
import { PASSWORD_REQUIREMENTS } from "schemas/auth/credentialRules";
import { authFormStyles } from "styles/AuthFormStyles";
import { ForgotPasswordStyles } from "styles/ForgotPasswordStyles";
import {
  AuthLink,
  AuthPasswordToggle,
  AuthSubmitButton,
} from "./AuthFormControls";
import AuthFormLayout from "./AuthFormLayout";
import FormInput from "./FormInput";

const HEADINGS = {
  email: "Reset password",
  code: "Check your email",
  password: "Choose a new password",
  complete: "Password updated",
};

type ForgotPasswordFormProps = {
  form: ReturnType<typeof useForgotPasswordForm>;
  onBack: () => void;
};

export default function ForgotPasswordForm({
  form,
  onBack,
}: ForgotPasswordFormProps) {
  const { resolvedColorScheme } = usePreferences();
  const isDark = resolvedColorScheme === "dark";
  const styles = authFormStyles(isDark);
  const [showPassword, setShowPassword] = useState(false);
  const { step, isBusy, requestAction, resendCooldown } = form;
  const newPassword = step === "password";
  const inputProps = {
    control: form.control,
    editable: !isBusy,
    onChange: form.clearFeedback,
    autoCapitalize: "none" as const,
    autoCorrect: false,
  };

  return (
    <AuthFormLayout includeTopInset contentContainerStyle={styles.content}>
      <View style={styles.panel}>
        {step !== "complete" && (
          <AuthLink
            text={step === "email" ? "← Back to sign in" : "← Back"}
            onPress={() => {
              if (step === "email") onBack();
              else if (newPassword) {
                setShowPassword(false);
                form.backToCode();
              } else form.changeEmail();
            }}
            disabled={isBusy}
            style={styles.backLink}
          />
        )}
        <View style={styles.headingGroup}>
          <Text accessibilityRole="header" style={styles.heading}>
            {HEADINGS[step]}
          </Text>
          <Text style={styles.secondary}>
            {step === "email" && "Enter the email address you used to sign up."}
            {step === "code" &&
              `If a Tempo account uses ${form.requestedEmail}, we’ll send it a 6-digit code.`}
            {newPassword &&
              "You’ll use this password the next time you sign in."}
            {step === "complete" && "Sign in with your new password."}
          </Text>
        </View>
        {step === "email" && (
          <>
            <FormInput
              {...inputProps}
              name="email"
              label="Email"
              placeholder="Enter your email"
              keyboardType="email-address"
              autoComplete="email"
              textContentType="emailAddress"
              returnKeyType="go"
              onSubmitEditing={() => void form.requestCode()}
            />
            <AuthSubmitButton
              text={
                requestAction === "requesting" ? "Sending…" : "Send reset code"
              }
              onPress={() => void form.requestCode()}
              disabled={isBusy}
              busy={requestAction === "requesting"}
            />
          </>
        )}
        {step === "code" && (
          <>
            <FormInput
              {...inputProps}
              name="code"
              label="Reset code"
              placeholder="000000"
              normalize={(value) => value.replace(/\D/g, "").slice(0, 6)}
              keyboardType="number-pad"
              autoComplete="one-time-code"
              textContentType="oneTimeCode"
              maxLength={6}
              style={styles.codeInput}
              returnKeyType="go"
              onSubmitEditing={() => void form.verifyCode()}
            />
            <AuthSubmitButton
              text={
                requestAction === "verifying" ? "Verifying…" : "Verify code"
              }
              onPress={() => void form.verifyCode()}
              disabled={isBusy}
              busy={requestAction === "verifying"}
            />
            <View style={styles.row}>
              <AuthLink
                text={
                  resendCooldown > 0
                    ? `Resend code in ${resendCooldown}s`
                    : "Resend code"
                }
                onPress={() => void form.requestCode({ isResend: true })}
                disabled={isBusy || resendCooldown > 0}
              />
              <AuthLink
                text="Change email"
                onPress={form.changeEmail}
                disabled={isBusy}
              />
            </View>
          </>
        )}
        {newPassword && (
          <>
            <FormInput
              {...inputProps}
              name="password"
              label="New password"
              helperText={PASSWORD_REQUIREMENTS}
              secureTextEntry={!showPassword}
              autoComplete="new-password"
              textContentType="newPassword"
              returnKeyType="next"
              trailing={
                <AuthPasswordToggle
                  visible={showPassword}
                  onPress={() => setShowPassword(!showPassword)}
                  disabled={isBusy}
                />
              }
            />
            <FormInput
              {...inputProps}
              name="confirmPassword"
              label="Confirm new password"
              secureTextEntry={!showPassword}
              autoComplete="new-password"
              textContentType="newPassword"
              returnKeyType="go"
              onSubmitEditing={() => {
                if (!isBusy) void form.submitPassword();
              }}
            />
            <AuthSubmitButton
              text={form.isSubmitting ? "Updating…" : "Update password"}
              onPress={() => void form.submitPassword()}
              busy={form.isSubmitting}
              disabled={isBusy}
            />
          </>
        )}
        {!!form.globalError && (
          <Text accessibilityRole="alert" style={styles.error}>
            {form.globalError}
          </Text>
        )}
        {!!form.success && (
          <Text
            accessibilityLiveRegion="polite"
            style={ForgotPasswordStyles(isDark).successText}
          >
            {form.success}
          </Text>
        )}
        {step === "complete" && (
          <AuthSubmitButton text="Back to sign in" onPress={onBack} />
        )}
      </View>
    </AuthFormLayout>
  );
}

import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import {
  FORGOT_PASSWORD_CODE_FIELDS,
  FORGOT_PASSWORD_EMAIL_FIELDS,
  forgotPasswordSchema,
  type ForgotPasswordFormValues,
} from "schemas/auth/forgotPasswordSchema";
import {
  forgotPassword,
  resetPassword,
  verifyResetCode,
} from "utils/apiClient";
import { getErrorMessage } from "utils/common/getErrorMessage";

const RESEND_COOLDOWN_SECONDS = 60;

export type ResetStep = "email" | "code" | "password" | "complete";
type RequestAction = "requesting" | "resending" | "verifying" | null;

const INITIAL_VALUES: ForgotPasswordFormValues = {
  email: "",
  code: "",
  password: "",
  confirmPassword: "",
};

export function useForgotPasswordForm() {
  const [step, setStep] = useState<ResetStep>("email");
  const [requestAction, setRequestAction] = useState<RequestAction>(null);
  const [globalError, setGlobalError] = useState("");
  const [success, setSuccess] = useState("");
  const [resendCooldown, setResendCooldown] = useState(0);
  const [requestedEmail, setRequestedEmail] = useState("");

  const {
    clearErrors,
    control,
    formState: { isSubmitting, isValidating },
    getValues,
    handleSubmit,
    reset,
    resetField,
    setError: setFieldError,
    trigger,
  } = useForm<ForgotPasswordFormValues>({
    defaultValues: INITIAL_VALUES,
    mode: "onChange",
    reValidateMode: "onChange",
    resolver: zodResolver(forgotPasswordSchema),
    shouldUnregister: false,
  });

  const isBusy = requestAction !== null || isSubmitting || isValidating;
  const clearFeedback = () => {
    setGlobalError("");
    setSuccess("");
  };

  useEffect(() => {
    if (resendCooldown <= 0) return;

    const interval = setInterval(() => {
      setResendCooldown((seconds) => Math.max(seconds - 1, 0));
    }, 1000);

    return () => clearInterval(interval);
  }, [resendCooldown]);

  const requestCode = async ({ isResend = false } = {}) => {
    if (isBusy || (isResend && resendCooldown > 0)) return;
    clearFeedback();

    const fieldsAreValid = await trigger(FORGOT_PASSWORD_EMAIL_FIELDS, {
      shouldFocus: !isResend,
    });

    if (!fieldsAreValid) return;

    const normalizedEmail = getValues("email").trim().toLowerCase();
    if (normalizedEmail === requestedEmail && resendCooldown > 0) {
      setStep("code");
      return;
    }

    try {
      setRequestAction(isResend ? "resending" : "requesting");
      await forgotPassword(normalizedEmail);
      resetField("code");
      setRequestedEmail(normalizedEmail);
      setStep("code");
      setResendCooldown(RESEND_COOLDOWN_SECONDS);
      if (isResend)
        setSuccess("If an account matches, a new code is on its way.");
    } catch (error: unknown) {
      setGlobalError(
        getErrorMessage(error, "Unable to send reset code. Please try again."),
      );
    } finally {
      setRequestAction(null);
    }
  };

  const verifyCode = async () => {
    if (isBusy) return;
    clearFeedback();

    const fieldsAreValid = await trigger(FORGOT_PASSWORD_CODE_FIELDS, {
      shouldFocus: true,
    });

    if (!fieldsAreValid) return;

    const normalizedEmail = getValues("email").trim().toLowerCase();
    const trimmedCode = getValues("code").trim();

    try {
      setRequestAction("verifying");
      await verifyResetCode(normalizedEmail, trimmedCode);
      setStep("password");
    } catch (error: unknown) {
      const message = getErrorMessage(
        error,
        "Unable to verify the code. Please try again.",
      );

      if (message === "Invalid or expired reset code") {
        setFieldError("code", { type: "server", message });
      } else {
        setGlobalError(message);
      }
    } finally {
      setRequestAction(null);
    }
  };

  const updatePassword = async (values: ForgotPasswordFormValues) => {
    clearFeedback();

    try {
      await resetPassword(values.email, values.code, values.password);
      setStep("complete");
      reset(INITIAL_VALUES);
    } catch (error: unknown) {
      const message = getErrorMessage(
        error,
        "Unable to update password. Please try again.",
      );

      if (message === "Invalid or expired reset code") {
        setFieldError("code", { type: "server", message });
        setStep("code");
        return;
      }

      if (message.startsWith("Password")) {
        setFieldError("password", { type: "server", message });
        return;
      }

      setGlobalError(message);
    }
  };

  return {
    control,
    step,
    requestAction,
    isBusy,
    isSubmitting,
    globalError,
    success,
    requestedEmail,
    resendCooldown,
    requestCode,
    verifyCode,
    submitPassword: handleSubmit(updatePassword),
    clearFeedback,
    changeEmail: () => {
      clearFeedback();
      resetField("code");
      clearErrors("email");
      setStep("email");
    },
    backToCode: () => {
      clearFeedback();
      resetField("password");
      resetField("confirmPassword");
      setStep("code");
    },
  };
}

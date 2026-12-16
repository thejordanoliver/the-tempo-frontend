import { zodResolver } from "@hookform/resolvers/zod";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { REMEMBERED_USERNAME_KEY, useAuth } from "hooks/UserHooks/useAuth";
import { useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { Keyboard } from "react-native";
import { signupSchema, type SignupFormValues } from "schemas/auth/signupSchema";
import { getErrorMessage } from "utils/common/getErrorMessage";
import { z } from "zod";

const signInSchema = z.object({
  username: z.string().trim().toLowerCase().min(1, "Enter your username."),
  password: z.string().min(1, "Enter your password."),
  rememberMe: z.boolean(),
});

type SignInValues = z.infer<typeof signInSchema>;

async function loadSignInDefaults(): Promise<SignInValues> {
  const username = await AsyncStorage.getItem(REMEMBERED_USERNAME_KEY).catch(
    () => null,
  );

  return { username: username ?? "", password: "", rememberMe: !!username };
}

export function useLoginForm() {
  const { login, signup } = useAuth();
  const [signInError, setSignInError] = useState("");
  const [signUpError, setSignUpError] = useState("");
  const requestPending = useRef(false);
  const signIn = useForm<SignInValues>({
    defaultValues: loadSignInDefaults,
    resolver: zodResolver(signInSchema),
  });
  const signUp = useForm<SignupFormValues>({
    defaultValues: {
      fullName: "",
      username: "",
      email: "",
      password: "",
      acceptedTerms: false,
    },
    mode: "onTouched",
    resolver: zodResolver(signupSchema),
  });

  async function submitOnce(submit: () => Promise<void>) {
    if (requestPending.current) return;
    requestPending.current = true;
    try {
      await submit();
    } finally {
      requestPending.current = false;
    }
  }

  const submitSignIn = () =>
    submitOnce(
      signIn.handleSubmit(async ({ username, password, rememberMe }) => {
        setSignInError("");
        Keyboard.dismiss();

        try {
          await login(username, password, rememberMe);
        } catch (error: unknown) {
          setSignInError(
            getErrorMessage(error, "Couldn’t sign in. Please try again."),
          );
        }
      }),
    );

  const submitSignUp = () =>
    submitOnce(
      signUp.handleSubmit(async ({ fullName, username, email, password }) => {
        setSignUpError("");

        const payload = new FormData();
        payload.append("fullName", fullName);
        payload.append("username", username);
        payload.append("email", email);
        payload.append("password", password);
        Keyboard.dismiss();

        try {
          await signup(payload);
        } catch (error: unknown) {
          const message = getErrorMessage(
            error,
            "Your account could not be created. Please try again.",
          );
          if (/^(Full name|Display name)/i.test(message)) {
            signUp.setError("fullName", { type: "server", message });
          } else if (/^Username/i.test(message)) {
            signUp.setError("username", { type: "server", message });
          } else if (/^(A valid email|Email)/i.test(message)) {
            signUp.setError("email", { type: "server", message });
          } else if (/^Password/i.test(message)) {
            signUp.setError("password", { type: "server", message });
          } else {
            setSignUpError(message);
          }
        }
      }),
    );

  return {
    signIn: {
      control: signIn.control,
      error: signInError,
      clearError: () => setSignInError(""),
      isLoading: signIn.formState.isLoading,
      isSubmitting: signIn.formState.isSubmitting,
      onSubmit: submitSignIn,
    },
    signUp: {
      control: signUp.control,
      error: signUpError,
      isSubmitting: signUp.formState.isSubmitting,
      onSubmit: submitSignUp,
    },
  };
}

import SignInForm from "components/Forms/SignInForm";
import SignUpForm from "components/Forms/SignUpForm";
import { useFocusEffect } from "expo-router";
import { useLoginForm } from "hooks/UserHooks/useLoginForm";
import { useScopedRouter } from "hooks/useScopedRouter";
import { useCallback, useState } from "react";
import { BackHandler, Keyboard } from "react-native";

export default function LoginScreen() {
  const router = useScopedRouter();
  const { signIn, signUp } = useLoginForm();
  const [isSigningUp, setIsSigningUp] = useState(false);

  const showSignIn = useCallback(() => {
    Keyboard.dismiss();
    setIsSigningUp(false);
  }, []);

  useFocusEffect(
    useCallback(() => {
      if (!isSigningUp) return;

      const subscription = BackHandler.addEventListener(
        "hardwareBackPress",
        () => {
          if (!signUp.isSubmitting) showSignIn();
          return true;
        },
      );

      return () => subscription.remove();
    }, [isSigningUp, showSignIn, signUp.isSubmitting]),
  );

  if (isSigningUp) return <SignUpForm {...signUp} onSignIn={showSignIn} />;

  return (
    <SignInForm
      {...signIn}
      onForgotPassword={() => {
        Keyboard.dismiss();
        router.push("/forgot-password");
      }}
      onSignUp={() => {
        Keyboard.dismiss();
        setIsSigningUp(true);
      }}
    />
  );
}

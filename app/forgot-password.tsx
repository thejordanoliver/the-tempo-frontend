import ForgotPasswordForm from "components/Forms/ForgotPasswordForm";
import { useForgotPasswordForm } from "hooks/UserHooks/useForgotPasswordForm";
import { useScopedRouter } from "hooks/useScopedRouter";

export default function ForgotPasswordScreen() {
  const router = useScopedRouter();
  const form = useForgotPasswordForm();
  return (
    <ForgotPasswordForm form={form} onBack={() => router.dismissTo("/login")} />
  );
}

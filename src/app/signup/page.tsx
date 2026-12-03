import { isGoogleAuthEnabled } from "@/lib/auth";
import SignupForm from "@/components/auth/signup-form";

export default function SignupPage() {
  return <SignupForm googleEnabled={isGoogleAuthEnabled} />;
}

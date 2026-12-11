"use client";

import dynamic from "next/dynamic";

// Rendered only in the browser: the wizard restores a saved draft from
// localStorage on first render, which the server can't see.
const OnboardingWizard = dynamic(() => import("./wizard"), {
  ssr: false,
  loading: () => <div className="min-h-screen bg-neutral-50" aria-busy="true" />,
});

export default function OnboardingLoader(props: { accountName: string; accountEmail: string; initialTheme?: string }) {
  return <OnboardingWizard {...props} />;
}

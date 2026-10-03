import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { AccountReviewBanner } from "@/components/organizer-dashboard/account-review-banner";
import { PayoutSetupBanner } from "@/components/payouts/payout-setup-banner";
import { HowPayoutsWork } from "@/components/payouts/how-payouts-work";
import { EarningsByEvent } from "@/components/payouts/earnings-by-event";
import { PayoutHistory } from "@/components/payouts/payout-history";
import { StatCards } from "@/components/payouts/stat-cards";
import { PayoutsSkeleton } from "@/components/skeletons/payouts-skeleton";
import { fetchPayouts } from "@/api/payouts";
import { useOrganizerBankStatus, useOrganizerProfile, useOrganizerProfileComplete } from "@/api/organizer";

export default function Payouts() {
  const [showSetupBanner, setShowSetupBanner] = useState(true);
  const { status: organizerStatus, isPayoutReady, isLoading: profileLoading } = useOrganizerProfile();
  const { bankStatus, isLoading: bankStatusLoading } = useOrganizerBankStatus();
  const { isProfileComplete, isLoading: profileCompleteLoading } = useOrganizerProfileComplete();
  const { data, isLoading, isError } = useQuery({
    queryKey: ["payouts"],
    queryFn: fetchPayouts,
  });

  if (isLoading || profileLoading) {
    return <PayoutsSkeleton />;
  }

  if (isError || !data) {
    return (
      <p className="text-center py-12 text-sm text-destructive">
        Something went wrong loading payouts.
      </p>
    );
  }

  const { earningsByEvent, payoutHistory, currency } = data;

  return (
    <div className="space-y-6">
      {/* organizerStatus is already safe here (profileLoading gates the
          whole page above), but bankStatus/isProfileComplete come from
          their own separate queries and default to "not verified yet"
          while in flight — see the same fix in dashboard/overview/index.tsx
          — so this still waits on those two before rendering the banner. */}
      {!bankStatusLoading && !profileCompleteLoading && (
        <AccountReviewBanner status={organizerStatus}
          bankStatus={bankStatus}
          isProfileComplete={isProfileComplete} />
      )}

      <div>
        <p className="text-[13px] font-medium tracking-wide uppercase text-[#0F6E56] dark:text-[#4ADE80] font-space">
          Money
        </p>
        <h1 className="text-[28px] sm:text-3xl font-grotesk font-bold text-foreground mt-1">
          Payouts
        </h1>
        <p className="text-[15px] text-muted-foreground mt-1">
          Track what you've earned per event and when it's landed in your account.
        </p>
      </div>

      {/* Bank-specific nudge, independent of admin approval. Shows as soon
          as the bank account isn't set up yet, including while still
          pending review, so the organizer can get payouts ready ahead of
          approval instead of waiting until after. */}
      {showSetupBanner && !isPayoutReady && (
        <PayoutSetupBanner onDismiss={() => setShowSetupBanner(false)} />
      )}

      <StatCards earnings={earningsByEvent} history={payoutHistory} currency={currency} />

      <HowPayoutsWork />
      <EarningsByEvent earnings={earningsByEvent} currency={currency} />
      <PayoutHistory history={payoutHistory} currency={currency} />
    </div>
  );
}

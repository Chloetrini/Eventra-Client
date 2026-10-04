import { useState, useEffect, useRef } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "react-toastify";
import {
  getSettings,
  updateBankAccount,
  updateNotificationPreferences,
  updateOrganizationProfile,
} from "@/api/organizer-settings";
import { useOrganizerBankStatus, useOrganizerProfileComplete, useOrganizerStatus } from "@/api/organizer";
import { useAuth, type User } from "@/context/auth-context";
import { useUploadAvatar } from "@/hooks/shared/use-profile";
import { UserAvatar } from "@/components/shared/user-avatar";
import { AccountReviewBanner } from "@/components/organizer-dashboard/account-review-banner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Camera, Clock, Landmark, CheckCircle2, Loader2 } from "lucide-react";
import type { BankAccount, OrganizationSettings } from "@/types/settings";
import { Badge } from "@/components/ui/badge";
import { AddBankAccountDialog } from "@/components/payouts/add-bank-account";
import { Switch } from "@/components/ui/switch";
import { CurrencyPreference } from "@/components/profile-settings/currency-preference";

// The Switch primitive (ui/switch.tsx) defaults its checked color to
// --primary (a dark neutral, not brand green) since that token is shared
// with buttons/etc. site-wide — these notification toggles had no
// override at all, so every one of them read as "on = black" instead of
// the brand green used for "on"/positive state elsewhere. base-ui (what
// Switch wraps) stamps data-checked/data-unchecked, not Radix's
// data-state="checked" — same fix as the attendee notification toggles
// (NToggles.tsx) needed.
const GREEN_SWITCH_CLASSNAME =
  "data-checked:bg-[#0F6E56] dark:data-checked:bg-[#4ADE80] data-unchecked:bg-gray-200 dark:data-unchecked:bg-white/10";

export default function Settings() {
  const queryClient = useQueryClient();
  const { status: organizerStatus, isLoading: statusLoading } = useOrganizerStatus();
  const { bankStatus, isLoading: bankStatusLoading } = useOrganizerBankStatus();
  const { isProfileComplete, isLoading: profileCompleteLoading } = useOrganizerProfileComplete();

  const { user, setUser } = useAuth();
  const uploadAvatarMutation = useUploadAvatar();
  const avatarInputRef = useRef<HTMLInputElement>(null);

  const handleAvatarFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      const updatedUser = await uploadAvatarMutation.mutateAsync(file);
      setUser(updatedUser as User);
      toast.success("Organizer photo updated");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not upload photo");
    }
  };

  const { data, isLoading, isError } = useQuery({
    queryKey: ["settings"],
    queryFn: getSettings,
  });

  const [formData, setFormData] = useState<OrganizationSettings | null>(null);
  const [bankDialogOpen, setBankDialogOpen] = useState(false);

  useEffect(() => {
    if (data) setFormData(data);
  }, [data]);

  const invalidateSettings = () =>
    queryClient.invalidateQueries({ queryKey: ["settings"] });

  const saveProfileMutation = useMutation({
    mutationFn: updateOrganizationProfile,
    onSuccess: () => {
      toast.success("Organization profile updated");
      invalidateSettings();
      // Approval status / payout-readiness banners elsewhere read this.
      queryClient.invalidateQueries({ queryKey: ["organizer-status"] });
      queryClient.invalidateQueries({ queryKey: ["organizer-profile"] });
    },
    onError: (error: unknown) => {
      toast.error(error instanceof Error ? error.message : "Could not save your profile");
    },
  });

  const saveBankAccountMutation = useMutation({
    mutationFn: updateBankAccount,
    onSuccess: (_, bankAccount) => {
      toast.success("Bank account saved");
      setFormData((prev) => (prev ? { ...prev, bankAccount } : prev));
      invalidateSettings();
      queryClient.invalidateQueries({ queryKey: ["organizer-status"] });
      queryClient.invalidateQueries({ queryKey: ["organizer-profile"] });
    },
    onError: (error: unknown) => {
      toast.error(
        error instanceof Error ? error.message : "Could not save your bank account"
      );
    },
  });

  const notificationsMutation = useMutation({
    mutationFn: (vars: {
      notifications: OrganizationSettings["notifications"];
      previous: OrganizationSettings;
    }) => updateNotificationPreferences(vars.notifications),
    onError: (error: unknown, variables) => {
      // Roll back the optimistic toggle if the save actually failed.
      setFormData(variables.previous);
      toast.error(
        error instanceof Error ? error.message : "Could not save notification preferences"
      );
    },
  });

  const handleSaveBankAccount = (bankAccount: BankAccount) => {
    saveBankAccountMutation.mutate(bankAccount);
  };

  const handleSaveProfile = () => {
    if (!formData) return;
    saveProfileMutation.mutate({
      organizationName: formData.organizationName,
      city: formData.city,
      publicEmail: formData.publicEmail,
      phone: formData.phone,
    });
  };

  const handleToggleNotification = (
    key: keyof OrganizationSettings["notifications"],
  ) => {
    setFormData((prev) => {
      if (!prev) return prev;
      const next = {
        ...prev,
        notifications: {
          ...prev.notifications,
          [key]: !prev.notifications[key],
        },
      };
      notificationsMutation.mutate({ notifications: next.notifications, previous: prev });
      return next;
    });
  };

  if (isLoading) {
    return (
      <p className="text-center py-12 text-sm text-muted-foreground">
        Loading settings
      </p>
    );
  }

  if (isError || !formData) {
    return (
      <p className="text-center py-12 text-sm text-destructive">
        Something went wrong loading settings.
      </p>
    );
  }

  const isVerified = organizerStatus === "verified";

  return (
    <div className="space-y-6">
      {/* These three profile queries default to "not verified yet" while
          in flight — see the same fix in dashboard/overview/index.tsx —
          so this waits for all three before rendering the banner. */}
      {!statusLoading && !bankStatusLoading && !profileCompleteLoading && (
        <AccountReviewBanner status={organizerStatus}
          bankStatus={bankStatus}
          isProfileComplete={isProfileComplete} />
      )}

      <div>
        <p className="text-[16px] font-medium font-space tracking-wide text-[#0F6E56] dark:text-[#4ADE80]">
          Account
        </p>
        <h1 className="text-[28px] leading-[30px] font-grotesk font-bold text-foreground mt-1">
          Settings
        </h1>
        <p className="text-[15px] text-muted-foreground mt-1">
          Your organization profile, bank account and verification.
        </p>
      </div>

      {/* Under review / Verified notice card */}
      <div className="flex items-start gap-3 min-h-[78px] bg-[#E4F1EB] dark:bg-[#0F6E56]/15 border border-[#E4F1EB] dark:border-[#0F6E56]/30 rounded-[10px] p-[10px]">
        <div className="bg-card p-4 rounded-[6px] shrink-0">
          {isVerified ? (
            <CheckCircle2 className="size-5 text-[#0F6E56] dark:text-[#4ADE80]" />
          ) : (
            <Clock className="size-5 text-[#0F6E56] dark:text-[#4ADE80]" />
          )}
        </div>
        <div>
          <p className="text-[20px] font-bold text-foreground font-grotesk">
            {isVerified ? "Verified" : "Under review"}
          </p>
          <p className="text-[16px] text-muted-foreground mt-1">
            {isVerified
              ? "Your organization is verified. Paid events are now unlocked."
              : "We're checking your details, usually within a day. Free events can go live now."}
          </p>
        </div>
      </div>

      {/* Organization profile */}
      <div className="border border-border rounded-[15px] p-6">
        <h2 className="font-grotesk text-[20px] font-bold leading-[24px] text-foreground mb-2">
          Organization profile
        </h2>

        <div className="flex items-center gap-4 border-t border-border pt-4 pb-1">
          <div className="relative h-16 w-16 shrink-0">
            <UserAvatar
              avatarUrl={user?.avatarUrl}
              name={user?.fullname}
              className="h-16 w-16 text-[20px] font-bold font-grotesk"
            />
            <button
              type="button"
              onClick={() => avatarInputRef.current?.click()}
              disabled={uploadAvatarMutation.isPending}
              title="Change organizer photo"
              className="absolute bottom-0 right-0 h-6 w-6 rounded-full bg-card border border-border flex items-center justify-center text-foreground hover:bg-accent transition-colors disabled:opacity-60"
            >
              {uploadAvatarMutation.isPending ? (
                <Loader2 className="h-3 w-3 animate-spin" />
              ) : (
                <Camera className="h-3 w-3" />
              )}
            </button>
            <input
              ref={avatarInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleAvatarFileChange}
            />
          </div>
          <div>
            <p className="text-sm font-medium text-foreground">Organizer photo</p>
            <p className="text-xs text-muted-foreground">
              Shown next to your organization on event pages instead of your initials.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-border pt-3 mt-3">
          <div>
            <Label htmlFor="organizationName" className="text-[16px] text-foreground font-sans">Organization name</Label>
            <Input
              id="organizationName"
              value={formData.organizationName}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  organizationName: e.target.value,
                })
              }
              className="mt-1"
            />
          </div>

          <div>
            <Label htmlFor="city" className="text-[16px] text-foreground font-sans">City</Label>
            <Input
              id="city"
              value={formData.city}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  city: e.target.value,
                })
              }
              className="mt-1"
            />
          </div>

          <div>
            <Label htmlFor="publicEmail" className="text-[16px] text-foreground font-sans">Public email</Label>
            <Input
              id="publicEmail"
              value={formData.publicEmail}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  publicEmail: e.target.value,
                })
              }
              className="mt-1"
            />
          </div>

          <div>
            <Label htmlFor="phone" className="text-[16px] text-foreground font-sans">Phone</Label>
            <Input
              id="phone"
              value={formData.phone}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  phone: e.target.value,
                })
              }
              className="mt-1"
            />
          </div>
        </div>

        <Button
          onClick={handleSaveProfile}
          disabled={saveProfileMutation.isPending}
          className="bg-[#0F6E56] hover:bg-[#0F6E56]/90 text-white text-[18px] py-[24px] px-[22px] p-6 mt-4 w-full sm:w-auto"
        >
          {saveProfileMutation.isPending ? (
            <>
              <Loader2 className="size-4 animate-spin" /> Saving…
            </>
          ) : (
            "Save changes"
          )}
        </Button>
      </div>

      {/* Currency */}
      <div className="border border-border rounded-lg p-6">
        <h2 className="text-base font-semibold text-foreground mb-4">
          Currency
        </h2>
        <CurrencyPreference
          title="Display currency"
          description="Prices across your dashboard — overview, events, payouts — will show in this currency."
        />
      </div>

      {/* Bank account & payouts */}
      <div className="border border-border rounded-lg p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <h2 className="text-[20px] font-bold font-grotesk text-foreground">
            Bank account & payouts
          </h2>
          <Badge
            className={
              formData.bankAccount
                ? "bg-[#F8F5ED] dark:bg-white/5 text-muted-foreground hover:bg-[#E4F1EB] dark:hover:bg-white/10 text-[12px]"
                : "bg-[#F8F5ED] dark:bg-white/5 text-muted-foreground hover:bg-[#F4DFB6] dark:hover:bg-white/10 text-[12px]"
            }
          >
            {formData.bankAccount ? "VERIFIED" : "NOT ADDED"}
          </Badge>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-border pt-3">
          <div className="flex items-center gap-3">
            <div className="bg-[#F8F5ED] dark:bg-white/5 rounded-lg p-3 shrink-0">
              <Landmark className="size-5 text-muted-foreground" />
            </div>

            <div>
              {formData.bankAccount ? (
                <>
                  <p className="text-sm font-medium text-foreground">
                    {formData.bankAccount.bankName}: {"*".repeat(6)}
                    {formData.bankAccount.accountNumber.slice(-4)}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Holder: {formData.bankAccount.accountHolderName}
                  </p>
                </>
              ) : (
                <>
                  <p className="text-sm font-medium text-foreground">
                    No bank account yet
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Required for paid events & payouts
                  </p>
                </>
              )}
            </div>
          </div>

          <Button
            onClick={() => setBankDialogOpen(true)}
            variant={formData.bankAccount ? "outline" : "default"}
            className={
              formData.bankAccount
                ? "shrink-0"
                : "bg-[#0F6E56] hover:bg-[#0F6E56]/90 font-bold text-[18px] text-white shrink-0 px-[16px] py-[24px]"
            }
          >
            {formData.bankAccount ? "Change" : "Add bank account"}
          </Button>
        </div>

        <AddBankAccountDialog
          open={bankDialogOpen}
          onOpenChange={setBankDialogOpen}
          onSave={handleSaveBankAccount}
        />
      </div>

      {/* Notifications */}
      <div className="border border-border rounded-lg p-6">
        <h2 className="text-base font-semibold text-foreground mb-4">
          Notifications
        </h2>

        <div className="divide-y divide-border">
          <div className="flex items-center justify-between gap-4 py-4">
            <div>
              <p className="text-sm font-medium text-foreground">
                New ticket sales & RSVPs
              </p>
              <p className="text-xs text-muted-foreground">
                Email me when someone buys or reserves
              </p>
            </div>
            <Switch
              checked={formData.notifications.newTicketSales}
              onCheckedChange={() => handleToggleNotification("newTicketSales")}
              className={GREEN_SWITCH_CLASSNAME}
            />
          </div>

          <div className="flex items-center justify-between gap-4 py-4">
            <div>
              <p className="text-sm font-medium text-foreground">
                Daily sales summary
              </p>
              <p className="text-xs text-muted-foreground">
                A recap of each event's performance
              </p>
            </div>
            <Switch
              checked={formData.notifications.dailySalesSummary}
              onCheckedChange={() =>
                handleToggleNotification("dailySalesSummary")
              }
              className={GREEN_SWITCH_CLASSNAME}
            />
          </div>

          <div className="flex items-center justify-between gap-4 py-4">
            <div>
              <p className="text-sm font-medium text-foreground">
                Payout confirmations
              </p>
              <p className="text-xs text-muted-foreground">
                When money lands in your account
              </p>
            </div>
            <Switch
              checked={formData.notifications.payoutConfirmations}
              onCheckedChange={() =>
                handleToggleNotification("payoutConfirmations")
              }
              className={GREEN_SWITCH_CLASSNAME}
            />
          </div>

          <div className="flex items-center justify-between gap-4 py-4">
            <div>
              <p className="text-sm font-medium text-foreground">
                Event approvals
              </p>
              <p className="text-xs text-muted-foreground">
                When an admin approves or rejects an event
              </p>
            </div>

            <Switch
              checked={formData.notifications.eventApprovals}
              onCheckedChange={() => handleToggleNotification("eventApprovals")}
              className={GREEN_SWITCH_CLASSNAME}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

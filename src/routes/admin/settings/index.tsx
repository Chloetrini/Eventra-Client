import { useEffect, useState } from "react"
import { useQueryClient } from "@tanstack/react-query"
import { Plus, DotIcon, Trash2, ShieldAlert } from "lucide-react"
import { toast } from "react-toastify"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils"
import PageWrapper from "@/components/layout/page-wrapper"
import { useAuth } from "@/context/auth-context"
import { useAdminTeam, useDeleteAdmin, useInviteAdmin, useUpdateAdminRole } from "@/hooks/admin/use-admin-team"
import { usePlatformSettings, useUpdatePlatformSettings } from "@/hooks/admin/use-platform-settings"
import type { AdminTier } from "@/types/admin-settings"
import { useUpdateProfile } from "@/hooks/shared/use-profile"
import type { User } from "@/context/auth-context"
import type { CurrencyPreference as CurrencyPreferenceValue } from "@/api/user"

interface ToggleSwitchProps {
  checked: boolean
  onCheckedChange: (checked: boolean) => void
  label: string
}

function ToggleSwitch({ checked, onCheckedChange }: Omit<ToggleSwitchProps, "label">) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onCheckedChange(!checked)}
      className={cn(
        "relative right-0.5 h-6 w-11 shrink-0 rounded-full transition-colors",
        checked ? "bg-emerald-700" : "bg-muted"
      )}
    >
      <span
        className={cn(
          "absolute top-0.5 right-6 size-5 rounded-full bg-white shadow transition-transform",
          checked ? "translate-x-5.5" : "translate-x-0.5"
        )}
      />
    </button>
  )
}

interface NumberStepperProps {
  value: number
  onChange: (value: number) => void
  min?: number
  max?: number
}

const NumberStepper = ({ value, onChange, min = 0, max = 100 }: NumberStepperProps) => {
  const update = (next: number) => {
    onChange(Math.min(max, Math.max(min, next)))
  }

  return (
    <div className="flex h-9 w-24 items-center justify-between rounded-md border border-input bg-transparent px-3 shadow-xs">
      <input
        type="number"
        value={value}
        onChange={e => {
          const num = Number(e.target.value)
          if (!isNaN(num)) update(num)
        }}
        min={min}
        max={max}
        className="w-10 bg-transparent text-sm font-medium outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
      />
      <div className="-mr-1 flex flex-col items-center justify-center">
        <button
          type="button"
          onClick={() => update(value + 1)}
          aria-label="Increase"
          className="p-0.5 text-muted-foreground hover:text-foreground"
        >
          <svg width="8" height="6" viewBox="0 0 8 6" fill="none">
            <path d="M1 5L4 1.5L7 5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        <button
          type="button"
          onClick={() => update(value - 1)}
          aria-label="Decrease"
          className="p-0.5 text-muted-foreground hover:text-foreground"
        >
          <svg width="8" height="6" viewBox="0 0 8 6" fill="none">
            <path d="M1 1L4 4.5L7 1" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </div>
    </div>
  )
}

function initials(name: string) {
  return name
    .split(" ")
    .map(part => part[0])
    .join("")
    .toUpperCase()
}

function InviteAdminDialog() {
  const [open, setOpen] = useState(false)
  const [fullname, setFullname] = useState("")
  const [email, setEmail] = useState("")
  const [adminRole, setAdminRole] = useState<AdminTier>("support")
  const { mutate, isPending } = useInviteAdmin()

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    mutate(
      { fullname, email, adminRole },
      {
        onSuccess: () => {
          toast.success("Invite sent.")
          setOpen(false)
          setFullname("")
          setEmail("")
          setAdminRole("support")
        },
        onError: (err: Error) => {
          toast.error(err.message || "Could not send invite.")
        },
      }
    )
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button size="sm" variant="outline">
            <Plus className="size-4" />
            Invite Admin
          </Button>
        }
      />
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Invite Admin</DialogTitle>
        </DialogHeader>
        <form onSubmit={onSubmit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="invite-fullname">Full name</Label>
            <Input
              id="invite-fullname"
              value={fullname}
              onChange={e => setFullname(e.target.value)}
              required
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="invite-email">Email</Label>
            <Input
              id="invite-email"
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              required
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="invite-role">Role</Label>
            <Select value={adminRole} onValueChange={val => setAdminRole(val as AdminTier)}>
              <SelectTrigger id="invite-role" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="admin">Admin</SelectItem>
                <SelectItem value="support">Support</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <DialogFooter>
            <Button type="submit" disabled={isPending} className="bg-[#0F6E56] text-white hover:bg-[#0F6E56]/90">
              {isPending ? "Sending..." : "Send invite"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

function DeleteAdminDialog({ id, name }: { id: string; name: string }) {
  const [open, setOpen] = useState(false)
  const { mutate, isPending } = useDeleteAdmin()

  const onConfirm = () => {
    mutate(id, {
      onSuccess: () => {
        toast.success(`${name} removed.`)
        setOpen(false)
      },
      onError: (err: Error) => {
        toast.error(err.message || "Could not remove this admin.")
      },
    })
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <button
            type="button"
            aria-label={`Remove ${name}`}
            className="p-1.5 text-muted-foreground hover:text-destructive"
          >
            <Trash2 className="size-4" />
          </button>
        }
      />
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Remove {name}?</DialogTitle>
        </DialogHeader>
        <p className="text-sm text-muted-foreground">
          This permanently removes their admin account and signs them out of any active session. This can't be undone.
        </p>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)} disabled={isPending}>
            Cancel
          </Button>
          <Button variant="destructive" onClick={onConfirm} disabled={isPending}>
            {isPending ? "Removing..." : "Remove admin"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function PlatformSettingsSkeleton() {
  return (
    <PageWrapper className="flex flex-col gap-6 p-[20px]">
      <div className="flex flex-col gap-2">
        <Skeleton className="h-3 w-16" />
        <Skeleton className="h-8 w-32" />
        <Skeleton className="h-4 w-64" />
      </div>

      {/* Commission Rate Skeleton */}
      <Card>
        <CardHeader>
          <Skeleton className="h-5 w-36" />
        </CardHeader>
        <div className="border mx-4" />
        <CardContent className="flex flex-col gap-2 pt-4">
          <Skeleton className="h-3 w-28" />
          <div className="flex items-center gap-2">
            <Skeleton className="h-9 w-24" />
            <Skeleton className="h-9 w-16" />
          </div>
          <Skeleton className="h-3 w-80" />
        </CardContent>
      </Card>

      {/* Platform Configuration Skeleton */}
      <Card>
        <CardHeader>
          <Skeleton className="h-5 w-44" />
        </CardHeader>
        <div className="border mx-4" />
        <CardContent className="flex flex-col gap-6 pt-4">
          <div className="flex flex-col gap-1.5">
            <Skeleton className="h-3 w-20" />
            <Skeleton className="h-9 w-49.75" />
            <Skeleton className="h-3 w-96" />
          </div>

          <div className="flex flex-col gap-1.5">
            <Skeleton className="h-3 w-40" />
            <Skeleton className="h-9 w-49.75" />
          </div>

          <div className="flex items-center justify-between gap-4">
            <div className="flex flex-col gap-1">
              <Skeleton className="h-4 w-36" />
              <Skeleton className="h-3 w-64" />
            </div>
            <Skeleton className="h-6 w-11 rounded-full" />
          </div>

          <div className="flex items-center justify-between gap-4">
            <div className="flex flex-col gap-1">
              <Skeleton className="h-4 w-40" />
              <Skeleton className="h-3 w-56" />
            </div>
            <Skeleton className="h-6 w-11 rounded-full" />
          </div>

          <div className="flex items-center justify-between gap-4">
            <div className="flex flex-col gap-1">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-3 w-48" />
            </div>
            <Skeleton className="h-6 w-11 rounded-full" />
          </div>
        </CardContent>
      </Card>

      {/* Admin, Teams & Roles Skeleton */}
      <Card size="sm">
        <CardHeader className="flex items-center justify-between">
          <Skeleton className="h-5 w-40" />
          <Skeleton className="h-8 w-28" />
        </CardHeader>
        <CardContent className="overflow-x-auto p-0 mx-4">
          <table className="w-full table-fixed">
            <colgroup>
              <col className="w-2/5" />
              <col className="w-2/5" />
              <col className="w-1/6" />
              <col className="w-10" />
            </colgroup>
            <thead>
              <tr className="border-t">
                <th className="px-4 py-2"><Skeleton className="h-3 w-12" /></th>
                <th className="px-4 py-2"><Skeleton className="h-3 w-12" /></th>
                <th className="px-4 py-2"><Skeleton className="h-3 w-10" /></th>
                <th className="px-4 py-2" />
              </tr>
            </thead>
            <tbody>
              {[1, 2, 3].map(i => (
                <tr key={i} className="border-t border-border/50">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2.5">
                      <Skeleton className="size-8 rounded-full" />
                      <Skeleton className="h-4 w-28" />
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <Skeleton className="h-4 w-40" />
                  </td>
                  <td className="px-4 py-3">
                    <Skeleton className="h-8 w-22" />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Skeleton className="size-6 ml-auto" />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </PageWrapper>
  )
}

export default function PlatformSettings() {
  const { user, setUser } = useAuth()
  const isOwner = user?.role === "admin" && (user.adminRole ?? "owner") === "owner"

  const { data: settings, isLoading: isSettingsLoading } = usePlatformSettings()
  const { mutate: updateSettings } = useUpdatePlatformSettings()
  const updateProfileMutation = useUpdateProfile()
  const queryClient = useQueryClient()

  const [platformFee, setPlatformFee] = useState(3)
  const [payoutHold, setPayoutHold] = useState("")

  useEffect(() => {
    if (!settings) return
    setPlatformFee(settings.platformFeePercent)
    setPayoutHold(settings.payoutHold)
  }, [settings])

  const { data: admins = [], isLoading: isAdminsLoading } = useAdminTeam()
  const { mutate: updateRole } = useUpdateAdminRole()

  const saveFee = () => {
    updateSettings(
      { platformFeePercent: platformFee },
      {
        onSuccess: () => toast.success("Platform fee updated."),
        onError: (err: Error) => toast.error(err.message || "Could not save platform fee."),
      }
    )
  }

  const onCurrencyChange = async (val: string) => {
    if (!val || updateProfileMutation.isPending) return
    try {
      const updatedUser = await updateProfileMutation.mutateAsync({
        currencyPreference: val as CurrencyPreferenceValue,
      })
      setUser(updatedUser as User)
      queryClient.invalidateQueries()
      toast.success("Currency updated")
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not update currency")
    }
  }

  const onPayoutHoldChange = (val: string) => {
    setPayoutHold(val)
    updateSettings(
      { payoutHold: val as "3 days" | "5 days" | "7 days" },
      { onError: (err: Error) => toast.error(err.message || "Could not save payout hold.") }
    )
  }

  const onAutoApproveEventsChange = (checked: boolean) => {
    updateSettings(
      { autoApproveEvents: checked },
      { onError: (err: Error) => toast.error(err.message || "Could not save.") }
    )
  }

  const onAutoApprovePromotionsChange = (checked: boolean) => {
    updateSettings(
      { autoApprovePromotions: checked },
      { onError: (err: Error) => toast.error(err.message || "Could not save.") }
    )
  }

  const onMaintenanceModeChange = (checked: boolean) => {
    updateSettings(
      { maintenanceMode: checked },
      { onError: (err: Error) => toast.error(err.message || "Could not save.") }
    )
  }

  // Admin in-app bell notifications for approvals/refunds/reports were
  // always on with no way to turn any of them off — the account already
  // stores a preference per category (adminNotificationPreferences) and
  // the backend already accepts updates to it on this same profile
  // endpoint (see updateProfile, user.controller.ts), but nothing on this
  // page ever rendered a control for it. These three toggles are that
  // missing control, following the same currency-toggle pattern above:
  // save through updateProfileMutation, then push the fresh user back
  // into auth context so the toggle reflects the saved state immediately.
const onAdminNotificationToggle = async (
  key: "approvals" | "refunds" | "reports" | "enquiries",
  checked: boolean
) => {
  if (updateProfileMutation.isPending) return
  try {
    const updatedUser = await updateProfileMutation.mutateAsync({
      adminNotificationPreferences: { [key]: checked },
    })
    setUser(updatedUser as User)
  } catch (err) {
    toast.error(err instanceof Error ? err.message : "Could not update notification setting")
  }
}

  if (!isOwner) {
    return (
      <PageWrapper className="flex flex-col gap-6 p-[20px]">
        <div className="flex flex-col items-center justify-center gap-3 rounded-lg border border-border py-24 text-center">
          <ShieldAlert className="size-8 text-muted-foreground" />
          <p className="text-sm font-medium text-foreground">Owner access only</p>
          <p className="max-w-sm text-xs text-muted-foreground">
            Only the account owner can view and manage platform settings.
          </p>
        </div>
      </PageWrapper>
    )
  }

  if (isSettingsLoading || isAdminsLoading) {
    return <PlatformSettingsSkeleton />
  }

  return (
    <PageWrapper className="flex flex-col gap-6 p-[20px]">
      {/* Page heading */}
      <div className="flex flex-col gap-2">
        <p className="text-xs text-[#0F6E56] dark:text-[#4ADE80]">PLATFORM</p>
        <h1 className="text-2xl font-bold text-foreground">Settings</h1>
        <p className="text-sm text-muted-foreground">
          Commission, platform rules, and admin team.
        </p>
      </div>

      {/* Commission rate */}
      <Card>
        <CardHeader>
          <CardTitle>Commission rate</CardTitle>
        </CardHeader>
        <div className="border mx-4"/>
        <CardContent className="flex flex-col gap-2">
          <label className="text-xs font-medium text-muted-foreground">
            PLATFORM FEE ({platformFee}%)
          </label>
          <div className="flex items-center gap-2">
            <NumberStepper value={platformFee} onChange={setPlatformFee} min={0} max={100} />
            <Button size="sm" onClick={saveFee} className="bg-[#0F6E56] text-white hover:bg-[#0F6E56]/90">
              Save
            </Button>
          </div>
          <p className="text-xs text-muted-foreground">
            Applied to every paid ticket at checkout. Changing this affects new events only.
          </p>
        </CardContent>
      </Card>

      {/* Platform configuration — currency & payout defaults */}
      <Card>
        <CardHeader>
          <CardTitle>Platform Configuration</CardTitle>
        </CardHeader>
        <div className="border mx-4"/>
        <CardContent className="flex flex-col gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-medium text-muted-foreground">CURRENCY</label>
            <Select
              value={user?.currencyPreference ?? ""}
              onValueChange={(val) => onCurrencyChange(val ?? '')}
              disabled={updateProfileMutation.isPending}
            >
              <SelectTrigger className="w-49.75">
                <SelectValue placeholder="Choose your currency"/>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Naira">Naira (₦)</SelectItem>
                <SelectItem value="Dollar">Dollar ($)</SelectItem>
                <SelectItem value="Cedis">Cedis (₵)</SelectItem>
                <SelectItem value="Pound">Pound (£)</SelectItem>
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">
              Changes how prices show on your own dashboard only — not what other admins or organizers see.
            </p>
            {updateProfileMutation.isPending && (
              <p className="text-xs text-muted-foreground">Saving…</p>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-medium text-muted-foreground">
              PAYOUT HOLD AFTER EVENTS
            </label>
            <Select value={payoutHold} onValueChange={(val) => onPayoutHoldChange(val ?? '')}>
              <SelectTrigger className="w-49.75">
                <SelectValue placeholder="Processing"/>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="3 days">3 Days</SelectItem>
                <SelectItem value="5 days">5 Days</SelectItem>
                <SelectItem value="7 days">7 Days</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-bold text-foreground">Auto-approve events</p>
              <p className="text-xs text-muted-foreground">
                Skip manual review and publish events instantly
              </p>
            </div>
            <ToggleSwitch checked={settings?.autoApproveEvents ?? false} onCheckedChange={onAutoApproveEventsChange} />
          </div>

          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm text-foreground font-bold">Auto-approve promotions</p>
              <p className="text-xs text-muted-foreground">
                Publish paid promotions without review
              </p>
            </div>
            <ToggleSwitch checked={settings?.autoApprovePromotions ?? false} onCheckedChange={onAutoApprovePromotionsChange} />
          </div>

          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm text-foreground font-bold">Maintenance mode</p>
              <p className="text-muted-foreground">
                Show a maintenance page to all users
              </p>
            </div>
            <ToggleSwitch checked={settings?.maintenanceMode ?? false} onCheckedChange={onMaintenanceModeChange} />
          </div>
        </CardContent>
      </Card>

      {/* Notifications — the bell-icon in-app notifications you personally
          get as an admin for approvals/refunds/reports. Admins don't get
          emails for these (in-app only, by design), and every other admin
          account on the team sets these independently for themselves —
          this only ever changes your own account's preferences. */}
      <Card>
        <CardHeader>
          <CardTitle>Notifications</CardTitle>
        </CardHeader>
        <div className="border mx-4"/>
        <CardContent className="flex flex-col gap-4 sm:grid-cols-2">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-bold text-foreground">Approvals</p>
              <p className="text-xs text-muted-foreground">
                New organizer, event and promotion approvals waiting on you
              </p>
            </div>
            <ToggleSwitch
              checked={user?.adminNotificationPreferences?.approvals ?? true}
              onCheckedChange={(checked) => onAdminNotificationToggle("approvals", checked)}
            />
          </div>

          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-bold text-foreground">Refunds</p>
              <p className="text-xs text-muted-foreground">
                New refund requests waiting on your review
              </p>
            </div>
            <ToggleSwitch
              checked={user?.adminNotificationPreferences?.refunds ?? true}
              onCheckedChange={(checked) => onAdminNotificationToggle("refunds", checked)}
            />
          </div>

          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-bold text-foreground">Reports</p>
              <p className="text-xs text-muted-foreground">
                Events or organizers flagged/reported by attendees
              </p>
            </div>
            <ToggleSwitch
              checked={user?.adminNotificationPreferences?.reports ?? true}
              onCheckedChange={(checked) => onAdminNotificationToggle("reports", checked)}
            />
          </div>

          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-bold text-foreground">Enquiries</p>
              <p className="text-xs text-muted-foreground">
                New messages submitted through the contact form
              </p>
            </div>
            <ToggleSwitch
              checked={user?.adminNotificationPreferences?.enquiries ?? true}
              onCheckedChange={(checked) => onAdminNotificationToggle("enquiries", checked)}
            />
          </div>
        </CardContent>
      </Card>

      {/* Admin, Teams & Roles */}
      <Card size="sm">
        <CardHeader className="flex items-center justify-between">
          <CardTitle className="font-extrabold text-foreground">Admin, Teams &amp; Roles</CardTitle>
          <InviteAdminDialog />
        </CardHeader>
        <CardContent className="overflow-x-auto p-0 mx-4">
          <table className="w-full table-fixed text-sm">
            <colgroup>
              <col className="w-2/5" />
              <col className="w-2/5" />
              <col className="w-1/6" />
              <col className="w-10" />
            </colgroup>
            <thead>
              <tr className="border-t text-left text-xs text-muted-foreground">
                <th className="px-(--card-spacing) py-2 font-medium">Name</th>
                <th className="px-(--card-spacing) py-2 font-medium">Email</th>
                <th className="px-(--card-spacing) py-2 font-medium">Role</th>
                <th className="px-(--card-spacing) py-2 font-medium" aria-label="Actions" />
              </tr>
            </thead>
            <tbody>
              {admins.map(admin => (
                <tr key={admin.id}>
                  <td className="px-(--card-spacing) py-3">
                    <div className="flex items-center gap-2.5">
                      <Avatar className="size-8">
                        <AvatarFallback className="bg-[#1A1523] text-xs">
                          {initials(admin.name)}
                        </AvatarFallback>
                      </Avatar>
                      <span className="font-medium">{admin.name}</span>
                    </div>
                  </td>
                  <td className="px-(--card-spacing) py-3 text-muted-foreground">
                    {admin.email}
                  </td>
                  <td className="px-(--card-spacing) py-3">
                    {admin.role === "owner" ? (
                      <Badge className="w-22 items-center justify-center gap-1 border-transparent bg-[#E4F1EB] dark:bg-[#0F6E56]/15 text-[#0F6E56] dark:text-[#4ADE80]">
                        <DotIcon className="stroke-9" />
                        OWNER
                      </Badge>
                    ) : (
                      <Select
                        value={admin.role}
                        onValueChange={value =>
                          updateRole(
                            { id: admin.id, adminRole: value as AdminTier },
                            {
                              onError: (err: Error) => toast.error(err.message || "Could not update role."),
                            }
                          )
                        }
                      >
                        <SelectTrigger size="sm" className="w-22">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="admin">Admin</SelectItem>
                          <SelectItem value="support">Support</SelectItem>
                        </SelectContent>
                      </Select>
                    )}
                  </td>
                  <td className="px-(--card-spacing) py-3 text-right">
                    {admin.role !== "owner" && <DeleteAdminDialog id={admin.id} name={admin.name} />}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </PageWrapper>
  )
}

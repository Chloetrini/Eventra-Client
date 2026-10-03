import { useQuery } from "@tanstack/react-query";
import { data, useSearchParams } from "react-router";
import { fetchMyEvents } from "@/api/events";
import type { Event } from "@/types/event";
import { AccountReviewBanner } from "@/components/organizer-dashboard/account-review-banner";
import { EventsHeader } from "@/components/organizer-dashboard/events/events-header";
import { EventsFilterBar } from "@/components/organizer-dashboard/events/events-filter-bar";
import { EventsTable } from "@/components/organizer-dashboard/events/events-table";
import { EventsSkeleton } from "@/components/skeletons/events-skeleton";
import { useEffect, useState } from "react";
import { useOrganizerBankStatus, useOrganizerProfileComplete, useOrganizerStatus } from "@/api/organizer";

const STATUS_MAP: Record<string, Event["status"]> = {
  live: "Live",
  draft: "Draft",
  pending: "Pending",
  "sold-out": "Sold out",
  past: "Past",
  rejected: "Rejected",
  cancelled: "Cancelled",
  postponed: "Postponed",
};

export default function Events() {
  const {
    data,
    isLoading,
    isError,
  } = useQuery({
    queryKey: ["events"],
    queryFn: fetchMyEvents,
  });
  const { status, isLoading: statusLoading } = useOrganizerStatus();
  const { bankStatus, isLoading: bankStatusLoading } = useOrganizerBankStatus();
  const { isProfileComplete, isLoading: profileCompleteLoading } = useOrganizerProfileComplete();
  const [events, setEvents] = useState<Event[]>([])

  useEffect(() => {
    if (data) setEvents(data)
  }, [data])


  const [searchParams] = useSearchParams();
  const activeStatus = searchParams.get("status") ?? "all";
  const searchQuery = searchParams.get("q") ?? "";

  // EventActionsMenu already deletes the event and invalidates the query
  // cache itself — this just drops the row immediately instead of
  // waiting on the next refetch.
  const handleEventDeleted = (eventId: string) => {
    setEvents((prev) => prev.filter((e) => e._id !== eventId));
  };

  const filteredEvents = events?.filter((event) => {
    const matchesStatus =
      activeStatus === "all" || event.status === STATUS_MAP[activeStatus];

    const matchesSearch = event.eventTitle
      .toLowerCase()
      .includes(searchQuery.toLowerCase());

    return matchesStatus && matchesSearch;
  });

  if (isLoading) {
    return <EventsSkeleton />;
  }

  if (isError) {
    return (
      <p className="text-center py-12 text-sm text-destructive">
        Something went wrong loading events.
      </p>
    );
  }

  return (
    <div className="space-y-6">
      {/* These three profile queries default to "not verified yet" while
          in flight — see the same fix in dashboard/overview/index.tsx —
          so this waits for all three before rendering the banner. */}
      {!statusLoading && !bankStatusLoading && !profileCompleteLoading && (
        <AccountReviewBanner
          status={status}
          bankStatus={bankStatus}
          isProfileComplete={isProfileComplete} />
      )}
      <EventsHeader />
      <EventsFilterBar />
      <EventsTable events={filteredEvents} onEventDeleted={handleEventDeleted} />
    </div>
  );
}

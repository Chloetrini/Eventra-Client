import ConfirmatoryMessage from "@/components/tickets/confirmatory-message"
import { TicketCard } from "@/components/tickets/ticket-card"
import { useLocation, useNavigate } from "react-router"
import PaymentBtn from "@/components/shared/pay-method-btn"
import calendar from "@/assets/icons/calendar.png";
import { downloadEventIcs } from "@/lib/calendar";
import PageWrapper from "@/components/layout/page-wrapper";

// Real tier name when we have one (e.g. "VIP"), else "Free" for a free
// RSVP, else a plain "Paid" fallback for the rare case a paid ticket's
// tier name didn't come through.
function ticketLabel(t: { type: 'free' | 'paid'; ticketType?: { name: string } | null }) {
    if (t.type === "free") return "Free";
    return t.ticketType?.name ?? "Paid";
}

const TicketConfirmation = () => {
    const location = useLocation()
    const navigate = useNavigate()

    // Real shape from the RSVP/checkout flow now:
    // { tickets: RealTicket[], event: {...checkout state...}, buyer: {...}, type: 'free' | 'paid' }
    const state = location.state as {
        tickets?: Array<{
            _id: string;
            // Friendly backend-generated ticket id (e.g. "TKT-A1B2C3D4") — the
            // one meant to be shown to attendees, never the raw Mongo _id.
            ticketId: string;
            code: string;
            attendeeName: string;
            attendeeEmail: string;
            type: 'free' | 'paid';
            price: number;
            event?: string;
            // Real tier name the organizer set (e.g. "VIP", "Regular",
            // "Table") — null/absent for free RSVPs, which have no tier.
            ticketType?: { name: string } | null;
        }>;
        event?: {
            eventId: string
            eventName: string
            eventImage: string | null
            eventDateTime: string
            eventVenue: string
            slug: string
        };
        buyer?: { firstName: string; lastName: string; email: string; phoneNumber: string };
        type?: 'free' | 'paid';
        // Set by checkout-callback from getOrderByReference's response —
        // every ticket price above is already converted into this
        // currency. Absent on the free-RSVP path, which is fine: a free
        // ticket is always ₦0/$0 regardless of currency.
        currency?: string;
        // The real, already-converted order total from the same response
        // — see the comment in checkout-callback/index.tsx. Absent on the
        // free-RSVP path, where the total is always 0 anyway.
        amountPaid?: number;
    } | null

    const tickets = state?.tickets ?? []
    const eventInfo = state?.event
    const recipientEmail = state?.buyer?.email ?? "your email"
    const currency = state?.currency ?? "Naira"

    if (!state || tickets.length === 0 || !eventInfo) {
        return (
            <div className='px-4 py-20 text-center'>
                <p className='mb-4 text-muted-foreground'>No ticket to show.</p>
                <button
                    onClick={() => navigate('/explore')}
                    className='text-muted-foreground font-semibold underline'
                >
                    Browse events
                </button>
            </div>
        )
    }

    // Ticket count summary for the confirmation message + calendar/QR display
    const admitsCount = tickets.length

    return (
        <PageWrapper className="p-[20px]">
            <div className='flex justify-center items-center w-full mb-6'>
                <ConfirmatoryMessage
                    _id="1"
                    eventName={eventInfo.eventName}
                    orderID={tickets[0].ticketId ?? tickets[0]._id}
                    eventDateTime={eventInfo.eventDateTime}
                    ticketDetails={[{
                        // Was hardcoded to "Free"/0 regardless of the actual
                        // purchase — every confirmation screen showed "Free"
                        // and ₦0 even for paid tickets. Use the real type/price
                        // that's already sitting in `tickets`, just unused.
                        type: ticketLabel(tickets[0]),
                        unitPrice: tickets.reduce((sum, t) => sum + (t.price ?? 0), 0),
                        quantity: admitsCount,
                    }]}
                    slug={eventInfo.slug}
                    currency={currency}
                    amountPaid={state?.amountPaid}
                />
                
            </div>
            <div className="w-full space-y-6">
                {tickets.map((t) => (
                    <TicketCard
                        key={t._id}
                        ticket={{
                            _id: t._id,
                            eventName: eventInfo.eventName,
                            category: [],
                            eventDateTime: eventInfo.eventDateTime,
                            eventEntrance: "Main entrance",
                            eventVenue: eventInfo.eventVenue,
                            referenceCode: t.code,
                            orderID: t.ticketId ?? t._id,
                            holderName: t.attendeeName,
                            // Same bug as above — was always "Free"/0 no matter
                            // what was actually purchased.
                            ticketDetails: [{ type: ticketLabel(t), unitPrice: t.price ?? 0, quantity: 1 }],
                            qrImageUrl: `https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(t.code)}`,
                            refundPolicy: t.type === "free"
                                ? {
                                    type: "free-cancel",
                                    note: "Free event · cancel anytime to release your spot.",
                                }
                                : {
                                    type: "refundable",
                                    note: "Refunds allowed until 3 days before the event.",
                                },
                        }}
                    />
                ))}
                <p className="mt-5 text-center lg:text-left">A copy has been sent to <span className="font-bold font-grotesk text-lg sm:text-xl break-words">{recipientEmail}</span>. Tickets are also saved to your account.</p>
            </div>
            <div className="flex flex-col sm:flex-row mt-5 mx-5 lg:mx-8 my-8 gap-3 min-[400px]:gap-4 items-center justify-center">
                <div className="flex gap-[27px] min-[400px]:gap-3 sm:gap-7 items-center justify-center">
                    <PaymentBtn
                        icon={calendar}
                        editIcon={"w-[18px] h-[18px]"}
                        text={"Add to calender"}
                        classname="h-[40px] flex-1 sm:w-40 text-xs min-[400px]:text-sm md:w-[343px]"
                        editArrow={"w-[18px] h-[18px]"}
                        onClick={() =>
                            downloadEventIcs({
                                title: eventInfo.eventName,
                                location: eventInfo.eventVenue,
                                start: eventInfo.eventDateTime,
                            })
                        }
                    />
                    <PaymentBtn
                        text={"View my tickets"}
                        classname="h-[40px] flex-1 sm:w-40 bg-[#0A4F41] text-white hover:bg-[#083b31] hover:text-white text-xs min-[400px]:text-sm md:w-[343px]"
                        editArrow={"w-[18px] h-[18px]"}
                        onClick={() => navigate("/tickets")}
                    />
                </div>
            </div>
        </PageWrapper>
    )
}

export default TicketConfirmation

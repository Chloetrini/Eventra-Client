import React from 'react'
import bag from '@/assets/icons/bag.png'
import paystackLogo from '@/assets/brand/paystack-logo.png'
import { FormBox } from '@/components/form/form-box'
import { useForm } from 'react-hook-form'
import { checkoutSchema, type CheckoutFormValues } from '@/lib/schema'
import { zodResolver } from '@hookform/resolvers/zod'
import { Check, ChevronRight } from 'lucide-react'
import PaymentBtn from '@/components/shared/pay-method-btn'
import card from '@/assets/icons/card.png'
import bank from '@/assets/icons/bank.png'
import hashTag from '@/assets/icons/hash.png'
import qrcode from '@/assets/images/qrcode2.png'
import TicketPreview from '@/components/tickets/ticket-preview'
import { useLocation, useNavigate, Link } from 'react-router'
import PageWrapper from '@/components/layout/page-wrapper'
import { toast } from 'react-toastify'
import { useRsvpFreeEvent, useInitializeCheckout } from '@/hooks/events/use-ticket-actions'
import { getExploreUrl } from '@/lib/explore-history'

const Checkout = () => {
    const location = useLocation()
    const navigate = useNavigate()
    const rsvpMutation = useRsvpFreeEvent()
    const checkoutMutation = useInitializeCheckout()
    const isSubmitting = rsvpMutation.isPending || checkoutMutation.isPending

    const ticket = location.state as {
        type?: 'free' | 'paid'
        eventId: string
        eventName: string
        eventImage: string | null
        eventDateTime: string
        eventVenue: string
        ticketDetails: { id: number; type: string; unitPrice: number; quantity: number }[]
        subtotal: number
        serviceFee: number
        total: number
        slug: string
        guests?: number
        // Set by PaidEventTicket (from event.currency — already the
        // viewer's own currency, converted server-side). Absent from the
        // free-RSVP flow's state, which is fine: TicketPreview only shows
        // "Free" there regardless of currency.
        currency?: string
    } | null

    const isFree = ticket?.type === 'free'

    const { register, handleSubmit, formState: { errors } } = useForm<CheckoutFormValues>({
        resolver: zodResolver(checkoutSchema),
        mode: "onChange",
        defaultValues: {
            firstName: '',
            lastName: '',
            email: '',
            phoneNumber: '',
        },
    })

    if (!ticket) {
        return (
            <div className='px-4 py-20 text-center'>
                <p className='mb-4 text-muted-foreground'>No tickets selected yet.</p>
                <button
                    onClick={() => navigate('/explore')}
                    className='text-muted-foreground font-semibold underline'
                >
                    Browse events
                </button>
            </div>
        )
    }

    // FREE FLOW: call rsvpFreeEvent directly, no payment step.
    const handleConfirmRsvp = handleSubmit(async (data) => {
        try {
            const tickets = await rsvpMutation.mutateAsync({
                eventId: ticket.eventId,
                payload: {
                    guests: ticket.guests ?? 1,
                    guestName: `${data.firstName} ${data.lastName}`,
                    guestEmail: data.email,
                    guestPhone: data.phoneNumber,
                },
            })
            toast.success('Reservation confirmed')
            navigate('/payment/ticket-confirmation', {
                state: { tickets, event: ticket, buyer: data, type: 'free' },
            })
        } catch (err) {
            toast.error(err instanceof Error ? err.message : 'Could not complete reservation')
        }
    })

    // PAID FLOW: initialize with backend, redirect to Paystack's hosted page.
    const handlePayNow = handleSubmit(async (data) => {
        try {
            const items = ticket.ticketDetails.map((t) => ({
                ticketTypeId: String(t.id),
                quantity: t.quantity,
            }))
            const result = await checkoutMutation.mutateAsync({
                eventId: ticket.eventId,
                payload: {
                    items,
                    guestName: `${data.firstName} ${data.lastName}`,
                    guestEmail: data.email,
                    guestPhone: data.phoneNumber,
                },
            })
            // Full redirect to Paystack's hosted checkout page.
            window.location.href = result.authorizationUrl
        } catch (err) {
            toast.error(err instanceof Error ? err.message : 'Could not start payment')
        }
    })

    const handleSubmitForm = isFree ? handleConfirmRsvp : handlePayNow

    return (
        <PageWrapper className='p-[20px]'>
            <nav className="flex items-center gap-1 pb-4 text-xs text-muted-foreground mt-3">
                <Link to={getExploreUrl()} className="hover:text-foreground">
                    Explore
                </Link>
                <ChevronRight className="h-3 w-3" />
                <Link to={`/events/${ticket.slug}`} className="hover:text-foreground">
                    {ticket.eventName}
                </Link>
                <ChevronRight className="h-3 w-3" />
                <span className="text-foreground">Checkout</span>
            </nav>
            <div className='flex items-center gap-3 mb-4'>
                <div className='w-14.5 h-14.5 bg-[#E4F1EB] dark:bg-[#0F6E56]/15 rounded-full flex items-center justify-center' >
                    <img src={bag} alt="Shopping Bag" className="w-7.5 h-7.5" />
                </div>
                <div>
                    <h1 className="text-3xl font-bold font-grotesk ">Checkout</h1>
                    <p className="text-muted-foreground font-medium text-sm leading-4">Fill in your details and complete your purchase.</p>
                </div>
            </div>
            <div className='flex flex-col-reverse lg:flex-row lg:justify-between gap-10 lg:gap-8 mt-10'>
                <div className='w-full lg:w-[60%]'>

                    <form onSubmit={handleSubmitForm} noValidate className='flex flex-col gap-7'>

                        <div className='flex items-center gap-2'>
                            <div className='w-7.5 h-7.5 bg-[#0A4F41] rounded-full flex items-center justify-center text-white'>
                                <p>1</p>
                            </div>
                            <h5 className='font-bold text-xl font-grotesk'>Your Details</h5>
                        </div>

                        <div className='flex flex-col gap-7 w-full '>
                            <div className='flex flex-col sm:flex-row gap-5'>
                                <FormBox type="text" placeholder="First name" id="firstName" register={register} errors={errors?.firstName} name="firstName" classname="w-full" borderStyle="checkout" />
                                <FormBox type="text" placeholder="Last name" id="lastName" register={register} errors={errors?.lastName} name="lastName" classname="w-full" borderStyle="checkout" />
                            </div>
                            <FormBox type="email" placeholder="Email address" id="email" register={register} errors={errors?.email} name="email" classname="w-full" borderStyle="checkout" />
                            <FormBox type="text" placeholder="Phone number" id="phoneNumber" register={register} errors={errors?.phoneNumber} name="phoneNumber" classname="w-full" borderStyle="checkout" />
                        </div>

                    </form>

                    {/* Payment section only shown for PAID events */}
                    {!isFree && (
                        <>
                            <div className='flex items-center gap-2 mt-10 lg:mt-20 mb-7'>
                                <div className='w-7.5 h-7.5 bg-[#0A4F41] rounded-full flex items-center justify-center text-white'>
                                    <p>2</p>
                                </div>
                                <h5 className='font-bold text-xl font-grotesk'>Payments</h5>
                            </div>

                            <div className='flex flex-col gap-5'>

                                <div className='w-full min-h-28 bg-[#E4F1EB] dark:bg-[#0F6E56]/15 rounded-[20px] border hover:border-[#0A4F41] dark:hover:border-[#4ADE80] transition flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 sm:px-7 py-4 sm:py-0'>
                                    <div className='flex flex-col md:flex-row items-center gap-3 text-center md:text-start'>
                                        <div>
                                            <img src={paystackLogo} alt="" className='w-32' />
                                        </div>
                                        <div>
                                            <p className='flex flex-col'>
                                                <span className='font-medium'>Pay securely with paystack</span>
                                                <span className='text-sm'>
                                                    Card, bank transfer, USSD, bank & QR - choose how to pay in the next step.
                                                </span>
                                            </p>
                                        </div>
                                    </div>
                                    <div className='w-6 h-6 bg-[#0A4F41] rounded-full flex items-center justify-center shrink-0 self-center'>
                                        <Check color='white' className='w-4' />
                                    </div>
                                </div>

                                <h6 className='font-medium'>Or choose another payment method</h6>

                                <div className='flex flex-wrap gap-3.5'>
                                    <PaymentBtn icon={card} editIcon='w-5 h-5' text="Card" />
                                    <PaymentBtn icon={bank} editIcon='w-5 h-5' text="Bank Transfer" />
                                    <PaymentBtn icon={hashTag} editIcon='w-5 h-5' text="USSD" />
                                    <PaymentBtn icon={qrcode} editIcon='w-5 h-5' text="QR code" />
                                </div>
                            </div>
                        </>
                    )}

                </div>
                <div className='w-full lg:w-[30%] flex justify-center px-2 sm:px-0'>
                    <div className='w-full max-w-md lg:max-w-none'>
                        <TicketPreview
                            ticketCheckout={ticket}
                            currency={ticket.currency}
                            onPay={handleSubmitForm}
                            isSubmitting={isSubmitting}

                        />
                    </div>
                </div>
            </div>
        </PageWrapper>
    )
}

export default Checkout

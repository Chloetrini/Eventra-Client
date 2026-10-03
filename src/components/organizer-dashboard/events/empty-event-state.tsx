import GemImage from "@/assets/images/group-8.png"

export function EventsEmptyState() {
    return (
        <div className="flex flex-col items-center justify-center py-16 text-center">
            <div className="bg-[#E4F1EB] dark:bg-[#0F6E56]/15 rounded-xl p-4 mb-4">
                <img src={GemImage} alt="Gem image" className="size-6" />
            </div>
            <p className="text-base text-foreground ">
                 No Event here
            </p>
            <p className="text-sm mt-1 text-muted-foreground">
                 Nothing  matches this filter yet.
            </p>
        </div>
    )
}
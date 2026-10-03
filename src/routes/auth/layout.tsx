import { Outlet, useLocation } from "react-router";
import authBg from "@/assets/images/auth-hero.png";
import organizerBg from "@/assets/images/auth-organizer.png"
import EventraLogo from "@/assets/brand/eventra-logo.png";
/**
 * Shared shell for every /auth/* route (register, login, forgot-password...).
 * Renders the logo + split-screen frame once; each route's own page
 * (register/index.tsx, login/index.tsx, etc.) fills in via <Outlet />.
 *
 * Organizer auth routes (/auth/organizer/*) flip the image to the other side,
 * swap the hero image, and show the organizer overlay text.
 *
 * Admin auth (login only — there's no self-service admin signup) gets its
 * own frame entirely per Chloe's design: a centered card on a mint-to-white
 * gradient, no split-screen hero image. It's kept as an early return rather
 * than threaded through the grid below so the organizer/attendee frame stays
 * untouched.
 */
export default function AuthLayout() {
  const location = useLocation();
  const isOrganizer = location.pathname.includes("/organizer");
  const isAdmin = location.pathname.includes("/admin");

  if (isAdmin) {
    return (
      <div className="min-h-screen w-full flex flex-col items-center justify-center gap-8 px-4 py-12 bg-gradient-to-b from-[#BBE0CF] to-white dark:from-[#0F6E56]/25 dark:via-background dark:to-background">
        <div className="flex items-center gap-2.5">
          <img src={EventraLogo} className="h-8 w-auto" alt="Eventra" />
          <span className="text-[28px] font-extrabold tracking-[-0.02em] text-foreground">
            Eventra
          </span>
        </div>

        <div className="w-full max-w-[494px] rounded-[24px] border border-white/40 dark:border-border bg-white/70 dark:bg-card/70 backdrop-blur-sm p-6 sm:p-10 shadow-sm">
          <Outlet />
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen overflow-hidden grid lg:grid-cols-2 bg-background">
      {/* ---------- Hero image — fixed in place, never scrolls ---------- */}
      <div
        className={`hidden lg:flex h-screen flex-col justify-center ${
          isOrganizer ? "lg:order-2" : "lg:order-1"
        }`}
      >
        <div className="relative mx-4 rounded-[40px] h-[90%] overflow-hidden">
          <img
            src={isOrganizer ? organizerBg : authBg}
            alt={
              isOrganizer
                ? "Event organizer managing a live event"
                : "Crowd at a live concert with purple stage lighting"
            }
            className="h-full w-full object-cover"
          />

          {/* Organizer overlay text */}
          {isOrganizer && (
            <>
              {/* dark gradient so text stays readable over the image */}
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />

              <div className="absolute bottom-0 left-0 p-8 text-white">
                <p className="text-[#F5A524] text-sm font-semibold tracking-wide mb-3 uppercase">
                  № ORG · SELL WITH EVENTRA
                </p>
                <h2 className="text-3xl font-bold mb-5 leading-tight font-grotesk">
                  Your events,<br />properly run.
                </h2>
                <ul className="space-y-2.5 text-sm font-medium">
                  <li className="flex items-center gap-2.5">
                    <span className="text-[#F5A524] text-xs">◆</span>
                    Sell tickets by card, transfer &amp; USSD
                  </li>
                  <li className="flex items-center gap-2.5">
                    <span className="text-[#F5A524] text-xs">◆</span>
                    Scan guests in at the gate, even offline
                  </li>
                  <li className="flex items-center gap-2.5">
                    <span className="text-[#F5A524] text-xs">◆</span>
                    Get paid a few days after your event
                  </li>
                </ul>
              </div>
            </>
          )}
        </div>
      </div>

      {/* ---------- Logo + page content — the only side that scrolls ---------- */}
      <div
        className={`h-screen overflow-y-auto ${
          isOrganizer ? "lg:order-1" : "lg:order-2"
        }`}
      >
        <div className="min-h-full flex flex-col justify-center px-6 sm:px-16 py-12">
          <div className="w-full max-w-[494px] mx-auto">
            <Outlet />
          </div>
        </div>
      </div>
    </div>
  );
}

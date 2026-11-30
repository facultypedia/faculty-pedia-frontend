"use client";

import { useCallback, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { CalendarCheck } from "lucide-react";
import type { DemoRequestContext } from "./DemoRequestModal";

// The form is only needed after a click, so keep it out of the page bundle.
const DemoRequestModal = dynamic(() => import("./DemoRequestModal"), { ssr: false });

type FreeDemoBannerProps = {
  context: DemoRequestContext;
  title?: string;
  description?: string;
  className?: string;
};

/**
 * "Ask for Free Demo" call-to-action used on educator profiles and live course
 * details pages. Pass the page's educator/course in `context`; the server
 * resolves and stores the full details with the request.
 */
const FreeDemoBanner = ({
  context,
  title = "Not sure yet? Try a free demo class",
  description,
  className = "",
}: FreeDemoBannerProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const [hasOpened, setHasOpened] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const handleOpen = () => {
    setHasOpened(true);
    setIsOpen(true);
  };

  const handleClose = useCallback(() => {
    setIsOpen(false);
    triggerRef.current?.focus();
  }, []);

  if (!context?.educatorId) return null;

  const text =
    description ||
    `Share a few time slots that suit you and our team will arrange a free demo with ${context.educatorName}.`;

  return (
    <>
      <section
        aria-label="Ask for a free demo"
        className={`rounded-2xl border border-blue-100 bg-linear-to-r from-blue-50 via-white to-indigo-50 p-4 shadow-sm dark:border-blue-900/40 dark:from-blue-950/40 dark:via-gray-900 dark:to-indigo-950/40 sm:p-5 ${className}`}
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3 sm:flex-1 sm:items-center">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white shadow-sm">
              <CalendarCheck className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h3 className="text-base font-bold leading-snug text-gray-900 dark:text-gray-100 sm:text-lg">
                {title}
              </h3>
              <p className="mt-0.5 text-xs leading-relaxed text-gray-600 dark:text-gray-400 sm:text-sm">{text}</p>
            </div>
          </div>
          <button
            ref={triggerRef}
            type="button"
            onClick={handleOpen}
            aria-haspopup="dialog"
            className="w-full shrink-0 rounded-full bg-blue-600 px-6 py-2.5 text-sm font-bold text-white shadow-sm transition-all hover:bg-blue-700 hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 sm:w-auto"
          >
            Ask for Free Demo
          </button>
        </div>
      </section>

      {hasOpened && <DemoRequestModal isOpen={isOpen} onClose={handleClose} context={context} />}
    </>
  );
};

export default FreeDemoBanner;

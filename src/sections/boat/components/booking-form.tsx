import { useEffect, useRef, useState } from "react";
import { CalendarDays, ChevronDown, Users } from "lucide-react";

import { DatePopup } from "@/components/generic-filter/date-popup";
import GuestPopup from "@/components/generic-filter/guest-popup";
import { useTranslate } from "@/locales";
import { fDate } from "@/utils/format-time";

export interface BoatGuestSelection {
  adults: number;
  children: number;
  childAges: number[];
}

interface BookingFormProps {
  departureDate: Date;
  guest: BoatGuestSelection;
  onCheckPrice: (params: {
    departureDate: Date;
    guest: BoatGuestSelection;
  }) => void;
}

const BookingForm = ({
  departureDate,
  guest,
  onCheckPrice,
}: BookingFormProps) => {
  const { t } = useTranslate("boat");
  const { t: tFilter } = useTranslate("genericFilter");

  const [draftDate, setDraftDate] = useState<Date>(departureDate);
  const [draftGuest, setDraftGuest] = useState<BoatGuestSelection>(guest);
  const [activePopover, setActivePopover] = useState<"date" | "guest" | null>(
    null,
  );

  const datePopoverRef = useRef<HTMLDivElement>(null);
  const guestPopoverRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setDraftDate(departureDate);
  }, [departureDate]);

  useEffect(() => {
    setDraftGuest(guest);
  }, [guest]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      const isOutsideDate =
        !datePopoverRef.current || !datePopoverRef.current.contains(target);
      const isOutsideGuest =
        !guestPopoverRef.current || !guestPopoverRef.current.contains(target);

      if (isOutsideDate && isOutsideGuest) {
        setActivePopover(null);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    setActivePopover(null);
    onCheckPrice({
      departureDate: draftDate,
      guest: draftGuest,
    });
  };

  return (
    <div className="w-full lg:w-[350px]">
      <div className="sticky top-32 rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
        <h2 className="mb-6 text-2xl font-bold text-[#2566b0]">
          {t("bookBoat")}
        </h2>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Departure date */}
          <div className="relative" ref={datePopoverRef}>
            <label className="mb-1 block text-sm font-semibold text-slate-700">
              {t("departureDate")} <span className="text-red-500">*</span>
            </label>

            <button
              type="button"
              onClick={() =>
                setActivePopover((prev) => (prev === "date" ? null : "date"))
              }
              className="flex w-full cursor-pointer items-center justify-between rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-left text-sm outline-none transition focus:border-[#2566b0] focus:ring-2 focus:ring-[#2566b0]/20"
            >
              <span className="font-medium text-slate-800">
                {fDate(draftDate)}
              </span>
              <CalendarDays size={16} className="shrink-0 text-[#2566b0]" />
            </button>

            {activePopover === "date" && (
              <div className="absolute left-0 top-full z-50 mt-1.5">
                <DatePopup
                  isOpen
                  compact
                  value={draftDate}
                  onApply={(selectedDate) => {
                    if (selectedDate) {
                      setDraftDate(selectedDate);
                    }
                    setActivePopover(null);
                  }}
                />
              </div>
            )}
          </div>

          {/* Guests */}
          <div className="relative" ref={guestPopoverRef}>
            <label className="mb-1 block text-sm font-semibold text-slate-700">
              {tFilter("guest")}
            </label>

            <button
              type="button"
              onClick={() =>
                setActivePopover((prev) => (prev === "guest" ? null : "guest"))
              }
              className="flex w-full cursor-pointer items-center justify-between rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-left text-sm outline-none transition focus:border-[#2566b0] focus:ring-2 focus:ring-[#2566b0]/20"
            >
              <span className="flex items-center gap-2 font-medium text-slate-800">
                <Users size={16} className="shrink-0 text-[#2566b0]" />
                {draftGuest.adults} {tFilter("adult")} - {draftGuest.children}{" "}
                {tFilter("child")}
              </span>
              <ChevronDown size={16} className="shrink-0 text-slate-400" />
            </button>

            {activePopover === "guest" && (
              <div className="absolute right-0 top-full z-50 mt-1.5">
                <GuestPopup
                  isOpen
                  value={draftGuest}
                  onDone={(nextGuest) => {
                    setDraftGuest(nextGuest);
                    setActivePopover(null);
                  }}
                />
              </div>
            )}
          </div>

          {/* <button
            type="submit"
            className="w-full cursor-pointer rounded-xl bg-[#2566b0] py-3 font-bold text-white shadow-lg transition-all hover:bg-[#1e5492] active:scale-[0.98]"
          >
            {t("checkPrice")}
          </button> */}
        </form>
      </div>
    </div>
  );
};

export default BookingForm;

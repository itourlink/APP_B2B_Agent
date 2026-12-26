import { useEffect, useRef, useState } from "react";
import { CalendarDays, ChevronDown, ShoppingBag, Trash2, Users } from "lucide-react";

import { DatePopup } from "@/components/generic-filter/date-popup";
import GuestPopup from "@/components/generic-filter/guest-popup";
import { useTranslate } from "@/locales";
import { fCurrency } from "@/utils/format-number";
import { fDate } from "@/utils/format-time";

import {
  getMealTypeKey,
  getStartOfToday,
  type RestaurantGuestSelection,
} from "../utils/restaurant-utils";
import type { SelectedMenuItem } from "./restaurant-booking-popup";

interface RestaurantBookingFormProps {
  bookingDate: Date;
  guest: RestaurantGuestSelection;
  onChangeDate: (date: Date) => void;
  onChangeGuest: (guest: RestaurantGuestSelection) => void;
  selectedItems: SelectedMenuItem[];
  onRemoveItem: (key: string) => void;
  onBook: () => void;
  canBook: boolean;
  getCurrencyLabel: (currencyId: number | null) => string | undefined;
}

const RestaurantBookingForm = ({
  bookingDate,
  guest,
  onChangeDate,
  onChangeGuest,
  selectedItems,
  onRemoveItem,
  onBook,
  canBook,
  getCurrencyLabel,
}: RestaurantBookingFormProps) => {
  const { t } = useTranslate("restaurant");
  const { t: tFilter } = useTranslate("genericFilter");

  const [activePopover, setActivePopover] = useState<"date" | "guest" | null>(
    null,
  );
  const datePopoverRef = useRef<HTMLDivElement>(null);
  const guestPopoverRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      const isOutsideDate =
        !datePopoverRef.current || !datePopoverRef.current.contains(target);
      const isOutsideGuest =
        !guestPopoverRef.current || !guestPopoverRef.current.contains(target);
      if (isOutsideDate && isOutsideGuest) setActivePopover(null);
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const currencyLabel = getCurrencyLabel(
    selectedItems[0]?.row.currencyId ?? null,
  );
  const totalPrice = selectedItems.reduce(
    (sum, { row, quantity }) => sum + row.unitPrice * quantity,
    0,
  );

  return (
    <div className="w-full lg:w-[350px]">
      <div className="sticky top-32 rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
        <h2 className="mb-6 text-2xl font-bold text-[#2566b0]">
          {t("bookMenu")}
        </h2>

        <div className="space-y-4">
          {/* Booking date */}
          <div className="relative" ref={datePopoverRef}>
            <label className="mb-1 block text-sm font-semibold text-slate-700">
              {t("bookingDate")} <span className="text-red-500">*</span>
            </label>
            <button
              type="button"
              onClick={() =>
                setActivePopover((prev) => (prev === "date" ? null : "date"))
              }
              className="flex w-full cursor-pointer items-center justify-between rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-left text-sm outline-none transition focus:border-[#2566b0] focus:ring-2 focus:ring-[#2566b0]/20"
            >
              <span className="font-medium text-slate-800">
                {fDate(bookingDate)}
              </span>
              <CalendarDays size={16} className="shrink-0 text-[#2566b0]" />
            </button>

            {activePopover === "date" && (
              <div className="absolute left-0 top-full z-50 mt-1.5">
                <DatePopup
                  isOpen
                  compact
                  value={bookingDate}
                  onApply={(selectedDate) => {
                    if (selectedDate && selectedDate >= getStartOfToday()) {
                      onChangeDate(selectedDate);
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
                {guest.adults} {tFilter("adult")} - {guest.children}{" "}
                {tFilter("child")}
              </span>
              <ChevronDown size={16} className="shrink-0 text-slate-400" />
            </button>

            {activePopover === "guest" && (
              <div className="absolute right-0 top-full z-50 mt-1.5">
                <GuestPopup
                  isOpen
                  value={guest}
                  onDone={(nextGuest) => {
                    onChangeGuest(nextGuest);
                    setActivePopover(null);
                  }}
                />
              </div>
            )}
          </div>

          {/* Selected menus */}
          <div className="border-t border-slate-100 pt-4">
            <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-700">
              <ShoppingBag size={16} className="text-[#2566b0]" />
              {t("selectedMenus")} ({selectedItems.length})
            </div>

            {selectedItems.length === 0 ? (
              <p className="rounded-lg bg-slate-50 px-3 py-3 text-xs italic text-slate-500">
                {t("selectMenuHint")}
              </p>
            ) : (
              <ul className="max-h-60 space-y-2 overflow-y-auto pr-1">
                {selectedItems.map(({ row, quantity }) => {
                  const mealKey = getMealTypeKey(row.mealTypeId);
                  return (
                    <li
                      key={row.key}
                      className="flex items-start justify-between gap-2 rounded-lg border border-slate-100 bg-slate-50 px-3 py-2 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-slate-800">
                          {row.menuName}
                        </p>
                        <p className="text-slate-500">
                          {mealKey ? t(mealKey) : row.mealTypeId} × {quantity}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <span className="font-semibold text-slate-700">
                          {fCurrency(
                            row.unitPrice * quantity,
                            getCurrencyLabel(row.currencyId),
                          )}
                        </span>
                        <button
                          type="button"
                          onClick={() => onRemoveItem(row.key)}
                          title={t("remove")}
                          className="cursor-pointer text-slate-400 hover:text-red-500"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {selectedItems.length > 0 && (
            <div className="flex items-center justify-between border-t border-slate-100 pt-4">
              <span className="text-sm font-semibold text-slate-700">
                {t("grandTotal")}
              </span>
              <span className="text-xl font-bold text-[#2566b0]">
                {fCurrency(totalPrice, currencyLabel)}
              </span>
            </div>
          )}

          <button
            type="button"
            onClick={onBook}
            disabled={!canBook}
            className="w-full cursor-pointer rounded-xl bg-[#2566b0] py-3 font-bold text-white shadow-lg transition-all hover:bg-[#1e5492] active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-slate-300 disabled:shadow-none"
          >
            {t("bookNow")}
          </button>
        </div>
      </div>
    </div>
  );
};

export default RestaurantBookingForm;

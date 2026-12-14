import { useEffect, useRef, useState } from "react";
import { format } from "date-fns";
import { CalendarDays, X } from "lucide-react";
import { DatePopup } from "@/components/generic-filter/date-popup";
import { useTranslate } from "@/locales";

const BookingForm = () => {
  const { t } = useTranslate("boat");
  const [departureDate, setDepartureDate] = useState<Date | null>(null);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const datePickerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        datePickerRef.current &&
        !datePickerRef.current.contains(event.target as Node)
      ) {
        setShowDatePicker(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <div>
      <div className="w-full lg:w-[350px]">
        <div className="sticky top-32 bg-white p-6 rounded-2xl border border-slate-200 shadow-xl">
          <h2 className="text-[#2566b0] text-2xl font-bold mb-6">
            {" "}
            {t("bookBoat")}
          </h2>

          <form className="space-y-4">
            <div className="relative" ref={datePickerRef}>
              <label className="block text-sm font-semibold mb-1">
                {t("departureDate")} <span className="text-red-500">*</span>
              </label>
              <button
                type="button"
                onClick={() => setShowDatePicker((prev) => !prev)}
                className="w-full border border-slate-300 rounded-lg px-3 py-2 flex items-center justify-between text-left bg-white cursor-pointer focus:ring-2 focus:ring-[#2566b0] focus:border-transparent outline-none"
              >
                <span className={departureDate ? "text-slate-800" : "text-slate-400"}>
                  {departureDate ? format(departureDate, "dd/MM/yyyy") : "dd/mm/yyyy"}
                </span>

                <div className="flex items-center gap-1.5 text-slate-400">
                  {departureDate && (
                    <span
                      role="button"
                      tabIndex={0}
                      onClick={(e) => {
                        e.stopPropagation();
                        setDepartureDate(null);
                      }}
                      className="hover:text-slate-600"
                    >
                      <X size={14} />
                    </span>
                  )}
                  <CalendarDays size={16} />
                </div>
              </button>

              {showDatePicker && (
                <div className="absolute left-0 top-full z-50 mt-1">
                  <DatePopup
                    isOpen={showDatePicker}
                    value={departureDate}
                    compact
                    onApply={(date) => {
                      setDepartureDate(date);
                      setShowDatePicker(false);
                    }}
                  />
                </div>
              )}
            </div>

            <div>
              <select className="w-full border border-slate-300 rounded-lg px-3 py-2 outline-none">
                <option>{t("adultChildOption1")}</option>
                <option>{t("adultChildOption2")}</option>
              </select>
            </div>

            <button className="w-full bg-[#2566b0] hover:bg-[#1e5492] text-white font-bold py-3 rounded-xl transition-all shadow-lg active:scale-[0.98]">
               {t("checkPrice")}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default BookingForm;

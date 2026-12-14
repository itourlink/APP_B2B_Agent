import { useEffect, useRef, useState } from "react";
import { CalendarDays } from "lucide-react";
import { DatePopup } from "@/components/generic-filter/date-popup";

interface IDateProps {
  startTime: number;
  endTime: number;
  onStartTime: (value: number) => void;
  onEndTime: (value: number) => void;
  className?: string;
  labelFrom?: string;
  labelTo?: string;
}

const MIN_FILTER_DATE = new Date(1900, 0, 1);

export function DateRangePicker({
  startTime,
  endTime,
  onStartTime,
  onEndTime,
  className = "bg-white",
  labelFrom = "Từ ngày",
  labelTo = "Đến ngày",
}: IDateProps) {
  const [fromDate, setFromDate] = useState<Date | null>(
    startTime ? new Date(startTime) : null
  );
  const [toDate, setToDate] = useState<Date | null>(
    endTime ? new Date(endTime) : null
  );
  const [openPicker, setOpenPicker] = useState<"from" | "to" | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setFromDate(startTime ? new Date(startTime) : null);
    setToDate(endTime ? new Date(endTime) : null);
  }, [startTime, endTime]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpenPicker(null);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const formatDate = (date: Date | null) => {
    if (!date) return "";
    const d = date;
    const day = String(d.getDate()).padStart(2, "0");
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const year = d.getFullYear();
    return `${day}-${month}-${year}`;
  };

  return (
    <div ref={containerRef} className="rounded-lg shadow-sm">
      <div
        className={`${className} flex flex-row items-center justify-between gap-2 px-4 py-2`}
      >
        {/* From */}
        <div className="relative">
          <div
            onClick={() => setOpenPicker((prev) => (prev === "from" ? null : "from"))}
            className="relative cursor-pointer"
          >
            <input
              className={`border-none w-35.5 rounded-md focus:outline-none cursor-pointer ${!fromDate ? "text-gray-400" : "text-black"
                }`}
              value={fromDate ? formatDate(fromDate) : labelFrom}
              readOnly
            />
            <span className="absolute right-0 top-1/2 -translate-y-1/2 pointer-events-none">
              <CalendarDays size={18} color={!fromDate ? "#9ca3af" : "black"} />
            </span>
          </div>

          {openPicker === "from" && (
            <div className="absolute left-0 top-full z-50 mt-2">
              <DatePopup
                isOpen
                value={fromDate}
                minDate={MIN_FILTER_DATE}
                maxDate={toDate ?? undefined}
                compact
                onApply={(date) => {
                  setFromDate(date);
                  if (date) onStartTime(date.getTime());
                  setOpenPicker(null);
                }}
              />
            </div>
          )}
        </div>

        <span className="mx-1 flex-shrink-0">
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <path
              d="M6 3.33203L10 7.9987L6 12.6654"
              stroke="#838384"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </span>

        {/* To */}
        <div className="relative">
          <div
            onClick={() => setOpenPicker((prev) => (prev === "to" ? null : "to"))}
            className="relative cursor-pointer"
          >
            <input
              className={`border-none w-35.5 rounded-md focus:outline-none cursor-pointer ${!toDate ? "text-gray-400" : "text-black"
                }`}
              value={toDate ? formatDate(toDate) : labelTo}
              readOnly
            />
            <span className="absolute right-0 top-1/2 -translate-y-1/2 pointer-events-none">
              <CalendarDays size={18} color={!toDate ? "#9ca3af" : "black"} />
            </span>
          </div>

          {openPicker === "to" && (
            <div className="absolute right-0 top-full z-50 mt-2">
              <DatePopup
                isOpen
                value={toDate}
                minDate={fromDate ?? MIN_FILTER_DATE}
                compact
                onApply={(date) => {
                  setToDate(date);
                  if (date) {
                    const d = new Date(date);
                    d.setUTCHours(23, 59, 59, 999);
                    onEndTime(d.getTime());
                  }
                  setOpenPicker(null);
                }}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
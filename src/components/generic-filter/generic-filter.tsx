import { useEffect, useRef, useState } from "react";
import { Search, SearchIcon, Users, Badge, X, Calendar } from "lucide-react";
import { format } from "date-fns";
import { fDate } from "@/utils/format-time";
import StarIcon from "@/assets/icons/star-icon";
import GuestPopup from "./guest-popup";
import DateRangePopup from "./date-range-popup";
import TypeSelect, { type Option } from "./type-select";
import GuestRoomPopup from "./guess-room-popup";
import TourTypeSelect from "./tour-type-select";
import { useTranslate } from "@/locales";
import { DatePopup } from "./date-popup";

type FilterItem =
    | {
        type: "search"; key: string; placeholder?: string; label?: string; renderDropdown?: (args: {
            value: string;
            close: () => void;
        }) => React.ReactNode
    }
    | { type: "guest"; key: string; label?: string }
    | { type: "guestRoom"; key: string; label?: string; isRoomDetail?: boolean }
    | { type: "dateRange"; keyStart: string; keyEnd: string; label?: string; allowSameDay?: boolean; }
    | { type: "date"; key: string; label?: string }
    | { type: "select"; key: string; label?: string; options: Option[] }
    | { type: "toggle"; key: string; label?: string }
    | { type: "tourType"; key: string; label?: string; mainOptions: Option[]; getSubOptions: (val: any) => Option[] }

interface Props {
    filters: FilterItem[];
    values: Record<string, any>;
    onChange: (key: string, value: any) => void;
    onSearch: () => void;

    searchResult?: any[];
    isLoading?: boolean;
    onSelectSearch?: (val: string) => void;
}

export const GenericFilter = ({
    filters,
    values,
    onChange,
    onSearch,
}: Props) => {
    const { t } = useTranslate("genericFilter")
    const barRef = useRef<HTMLDivElement>(null);
    const guestRef = useRef<HTMLDivElement>(null);
    const dateRef = useRef<HTMLDivElement>(null);
    const dateOneRef = useRef<HTMLDivElement>(null);
    const locadesRef = useRef<HTMLDivElement>(null);
    const searchInputRef = useRef<HTMLInputElement>(null);
    const lastScrollYRef = useRef(0);

    const [isBarVisible, setIsBarVisible] = useState(true);
    const [active, setActive] = useState<
        "guest" | "guestRoom" | "date" | "dateOne" | "locades" | "search" | null
    >(null);

    useEffect(() => {
        lastScrollYRef.current = window.scrollY;

        const handleScroll = () => {
            const currentY = window.scrollY;
            const delta = currentY - lastScrollYRef.current;

            const barEl = barRef.current;
            if (!barEl) {
                lastScrollYRef.current = currentY;
                return;
            }

            const stickyEl = barEl.closest(".sticky") as HTMLElement | null;
            const stickyTop = stickyEl
                ? parseFloat(getComputedStyle(stickyEl).top) || 120
                : 120;
            const isTouchingHeader = barEl.getBoundingClientRect().top <= stickyTop + 2;

            if (!isTouchingHeader) {
                setIsBarVisible(true);
            } else if (delta > 0) {
                setIsBarVisible(false);
                setActive(null);
            } else if (delta < -6) {
                setIsBarVisible(true);
            }

            lastScrollYRef.current = currentY;
        };

        window.addEventListener("scroll", handleScroll, { passive: true });
        return () => window.removeEventListener("scroll", handleScroll);
    }, []);

    useEffect(() => {
        const handleClickOutside = (e: MouseEvent) => {
            const target = e.target as Node;

            if (
                guestRef.current &&
                !guestRef.current.contains(target) &&
                (!dateRef.current || !dateRef.current.contains(target)) &&
                (!dateOneRef.current || !dateOneRef.current.contains(target)) &&
                (!locadesRef.current || !locadesRef.current.contains(target))
            ) {
                setActive(null);
            }
        };

        document.addEventListener("click", handleClickOutside);
        return () =>
            document.removeEventListener("click", handleClickOutside);
    }, []);

    const renderItem = (item: FilterItem) => {
        switch (item.type) {
            case "toggle":
                return (
                    <div
                        onClick={() => onChange(item.key, !values[item.key])}
                        className="flex items-center gap-2.5 px-2.5 py-1.5 rounded-xl hover:bg-slate-100/80 transition cursor-pointer shrink-0"
                    >
                        <StarIcon currentColor="#6b7280" />

                        <div className="text-xs font-semibold text-slate-700 whitespace-nowrap">
                            {item.label || t("toggle")}
                        </div>

                        <div
                            className={`flex items-center w-9 h-5 rounded-full transition-colors ${values[item.key] ? "bg-[#2566b0]" : "bg-slate-300"
                                }`}
                        >
                            <div
                                className={`w-4 h-4 bg-white rounded-full shadow transition-transform ${values[item.key]
                                    ? "translate-x-[18px]"
                                    : "translate-x-[2px]"
                                    }`}
                            />
                        </div>
                    </div>
                );

            case "search":
                return (
                    <div ref={locadesRef} className="relative flex items-center gap-2.5 px-2.5 py-1 rounded-xl hover:bg-slate-100/80 focus-within:bg-blue-50/50 transition min-w-[240px] max-w-[320px] flex-1">
                        <Search size={16} className="text-[#2566b0] shrink-0" />

                        <div className="min-w-0 flex-1">
                            <div className="text-[11px] font-medium text-slate-400 leading-tight">{item.label ?? t("search")}</div>

                            <div className="flex items-center gap-1">
                                <input
                                    ref={searchInputRef}
                                    value={values[item.key] || ""}
                                    title={values[item.key] || ""}
                                    onChange={(e) => {
                                        const val = e.target.value;
                                        onChange(item.key, val);

                                        setActive(val ? "search" : null);
                                    }}

                                    onKeyDown={(e) => {
                                        if (e.key === "Enter") {
                                            e.preventDefault();
                                            setActive(null);
                                            onSearch();
                                        }
                                    }}
                                    placeholder={item.placeholder}
                                    className="w-full bg-transparent text-xs font-semibold text-slate-800 placeholder:text-slate-400 placeholder:font-normal outline-0 truncate"
                                />

                                {values[item.key] && (
                                    <button
                                        type="button"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            onChange(item.key, "");
                                            setActive(null);
                                            searchInputRef.current?.focus();
                                        }}
                                        className="p-0.5 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-200/70 transition cursor-pointer shrink-0"
                                        aria-label="Clear"
                                    >
                                        <X size={13} />
                                    </button>
                                )}
                            </div>
                        </div>

                        {active === "search" && (
                            <div className="absolute left-0 top-full mt-2.5 z-50">
                                {item.renderDropdown?.({
                                    value: values[item.key],
                                    close: () => {
                                        setActive(null);

                                        setTimeout(() => {
                                            searchInputRef.current?.focus();
                                        }, 0);
                                    },
                                })}
                            </div>
                        )}
                    </div>
                );


            case "guest":
                return (
                    <div ref={guestRef} className="relative shrink-0">
                        <button
                            type="button"
                            onClick={() =>
                                setActive(active === "guest" ? null : "guest")
                            }
                            className="flex items-center gap-2.5 px-2.5 py-1 rounded-xl hover:bg-slate-100/80 transition cursor-pointer text-left"
                        >
                            <Users size={16} className="text-slate-500 shrink-0" />
                            <div>
                                <div className="text-[11px] font-medium text-slate-400 leading-tight">
                                    {item.label || t("guest")}
                                </div>
                                <div className="text-xs font-semibold text-slate-700 whitespace-nowrap">
                                    {values[item.key]?.adults || 1} {t("adult")} - {values[item.key]?.children || 0} {t("child")}
                                </div>
                            </div>
                        </button>

                        {active === "guest" && (
                            <div className="absolute left-0 top-full mt-2.5 z-50">
                                <GuestPopup
                                    isOpen
                                    value={values[item.key]}
                                    onDone={(val) => {
                                        onChange(item.key, val);
                                        setActive(null);
                                    }}
                                />
                            </div>
                        )}
                    </div>
                );

            case "guestRoom":
                const val = values[item.key] || {
                    rooms: 1,
                    adults: 1,
                    children: 0,
                    childAges: [],
                    roomTypes: {
                        sgl: 0,
                        dbl: 1,
                        twn: 0,
                        tpl: 0,
                    },
                };

                return (
                    <div ref={guestRef} className="relative shrink-0">
                        <button
                            type="button"
                            onClick={() =>
                                setActive(active === "guestRoom" ? null : "guestRoom")
                            }
                            className="flex items-center gap-2.5 px-2.5 py-1 rounded-xl hover:bg-slate-100/80 transition cursor-pointer text-left"
                        >
                            <Users size={16} className="text-slate-500 shrink-0" />
                            <div>
                                <div className="text-[11px] font-medium text-slate-400 leading-tight">
                                    {item.label || t("guestAndRoom")}
                                </div>

                                <div className="text-xs font-semibold text-slate-700 whitespace-nowrap">
                                    {val.rooms} {t("room")} • {val.adults} {t("adult")}
                                    {val.children > 0 ? ` • ${val.children} ${t("child")}` : ""}
                                </div>
                            </div>
                        </button>

                        {active === "guestRoom" && (
                            <div className="absolute left-0 top-full mt-2.5 z-50">
                                <GuestRoomPopup
                                    isOpen
                                    isRoomDetail={item.isRoomDetail ?? false}
                                    value={val}
                                    onDone={(newVal) => {
                                        onChange(item.key, newVal);
                                        setActive(null);
                                    }}
                                />
                            </div>
                        )}
                    </div>
                );
            case "dateRange":
                return (
                    <div ref={dateRef} className="relative shrink-0">
                        <button
                            type="button"
                            onClick={() =>
                                setActive(active === "date" ? null : "date")
                            }
                            className="px-2.5 py-1 rounded-xl hover:bg-slate-100/80 transition cursor-pointer text-left"
                        >
                            <div className="text-[11px] font-medium text-slate-400 leading-tight">
                                {item.label || t("dateRange")}
                            </div>
                            <div className="text-xs font-semibold text-slate-700 whitespace-nowrap">
                                {values[item.keyStart] && values[item.keyEnd]
                                    ? `${format(values[item.keyStart], "dd/MM")} - ${format(
                                        values[item.keyEnd],
                                        "dd/MM"
                                    )}`
                                    : t("selectDate")}
                            </div>
                        </button>

                        {active === "date" && (
                            <div className="absolute left-0 top-full mt-2.5 z-50">
                                <DateRangePopup
                                    isOpen
                                    allowSameDay={item.allowSameDay}
                                    value={{
                                        startDate: values[item.keyStart],
                                        endDate: values[item.keyEnd],
                                    }}
                                    onApply={(val) => {
                                        onChange(item.keyStart, val.startDate);
                                        onChange(item.keyEnd, val.endDate);
                                        setActive(null);
                                    }}
                                />
                            </div>
                        )}
                    </div>
                );

            case "date":
                return (
                    <div ref={dateOneRef} className="relative shrink-0">
                        <button
                            type="button"
                            onClick={() =>
                                setActive(active === "dateOne" ? null : "dateOne")
                            }
                            className="flex items-center gap-2.5 px-2.5 py-1 rounded-xl hover:bg-slate-100/80 transition cursor-pointer text-left"
                        >
                            <Calendar size={16} className="text-[#2566b0] shrink-0" />
                            <div>
                                <div className="text-[11px] font-medium text-slate-400 leading-tight">
                                    {item.label || t("date")}
                                </div>
                                <div className="text-xs font-semibold text-slate-700 whitespace-nowrap">
                                    {values[item.key]
                                        ? fDate(values[item.key])
                                        : t("selectDate")}
                                </div>
                            </div>
                        </button>

                        {active === "dateOne" && (
                            <div className="absolute left-0 top-full mt-2.5 z-50">
                                <DatePopup
                                    isOpen
                                    value={values[item.key]}
                                    onApply={(val) => {
                                        if (!val) return;
                                        onChange(item.key, val);
                                        setActive(null);
                                    }}
                                />
                            </div>
                        )}
                    </div>
                );

            case "select":
                return (
                    <div className="flex items-center gap-2 px-2.5 py-1 rounded-xl hover:bg-slate-100/80 transition shrink-0">
                        <Badge size={16} className="text-slate-500 shrink-0" />
                        <div>
                            <div className="text-[11px] font-medium text-slate-400 leading-tight mb-0.5">
                                {item.label || t("select")}
                            </div>

                            <TypeSelect
                                value={values[item.key]}
                                options={item.options}
                                onChange={(val) => onChange(item.key, val)}
                            />
                        </div>
                    </div>
                );

            case "tourType":
                return (
                    <div className="px-2.5 py-1 rounded-xl hover:bg-slate-100/80 transition shrink-0">
                        <div className="text-[11px] font-medium text-slate-400 leading-tight mb-0.5">
                            {item.label || t("tourType")}
                        </div>
                        <TourTypeSelect
                            value={values[item.key] || { mainType: "all", subType: "all" }}
                            mainOptions={item.mainOptions}
                            getSubOptions={item.getSubOptions}
                            onChange={(newVal) => onChange(item.key, newVal)}
                        />
                    </div>
                );
            default:
                return null;
        }
    };

    return (
        <div ref={barRef} className="w-full">
            <div
                className={`w-full flex justify-center px-4 transition-all duration-300 ease-out ${isBarVisible
                    ? "translate-y-0 opacity-100"
                    : "-translate-y-6 opacity-0 pointer-events-none"
                    }`}
            >
                <div className="bg-white backdrop-blur-md rounded-2xl shadow-[0_10px_30px_-8px_rgba(15,23,42,0.18)] border border-slate-200/90 px-2.5 py-3 flex flex-wrap lg:flex-nowrap gap-1.5 items-center max-w-full">


                    {filters
                        .filter((item) => {
                            // bật Tour Series => ẩn Tour Type
                            if (
                                item.type === "tourType" &&
                                values.isTourSeries
                            ) {
                                return false;
                            }

                            return true;
                        })
                        .map((item, i, arr) => (
                            <div key={i} className="flex items-center gap-1.5">
                                {renderItem(item)}

                                {i !== arr.length - 1 && (
                                    <div className="hidden lg:block h-8 w-px bg-slate-200 shrink-0" />
                                )}
                            </div>
                        ))}

                    <button
                        type="button"
                        onClick={onSearch}
                        className="cursor-pointer flex items-center justify-center gap-2 px-5 py-3 bg-[#2566b0] hover:bg-[#1b4e8c] active:scale-[0.98] text-white text-xs font-semibold rounded-xl shadow-sm transition shrink-0"
                    >
                        <SearchIcon size={15} />
                        {t("search")}
                    </button>
                </div>
            </div>
        </div>
    );
};
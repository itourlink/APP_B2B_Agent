import { useEffect, useMemo, useRef, useState } from "react";
import { format, isValid, parseISO } from "date-fns";
import { CalendarDays, ChevronDown, Search, X } from "lucide-react";
import { twMerge } from "tailwind-merge";
import { DatePopup } from "@/components/generic-filter/date-popup";

interface TravellerFormProps {
    t: any;
    travellerForm: any;
    setTravellerForm: any;
    travellerErrors: any;
    setTravellerErrors: any;

    isOpenCountry: boolean;
    setIsOpenCountry: any;

    countrySearch: string;
    setCountrySearch: any;

    filteredCountries: any[];
    selectedCountry: any;

    getFlagClass: (flag: string) => string;

    TITLES_OPTIONS: any[];
}

const PaymentFormBooking = ({
    t,
    travellerForm,
    setTravellerForm,
    travellerErrors,
    setTravellerErrors,

    isOpenCountry,
    setIsOpenCountry,

    countrySearch,
    setCountrySearch,

    filteredCountries,
    selectedCountry,

    getFlagClass,

    TITLES_OPTIONS,
}: TravellerFormProps) => {

    const clearError = (field: string) => {
        if (travellerErrors[field]) {
            setTravellerErrors((prev: any) => ({
                ...prev,
                [field]: "",
            }));
        }
    };


    const renderError = (message?: string) => {
        if (!message) return null;

        return (
            <div className="text-red-500 text-[10px] mt-1.5 flex items-center gap-1">
                <svg
                    className="w-3.5 h-3.5 shrink-0 text-red-500"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                >
                    <circle cx="12" cy="12" r="10" />
                    <line x1="15" y1="9" x2="9" y2="15" />
                    <line x1="9" y1="9" x2="15" y2="15" />
                </svg>

                <span>{message}</span>
            </div>
        );
    };


    const handleChange = (field: string, value: any) => {
        setTravellerForm((prev: any) => ({
            ...prev,
            [field]: value,
        }));

        clearError(field);
    };


    const [isOpenBirthDate, setIsOpenBirthDate] = useState(false);
    const birthDateRef = useRef<HTMLDivElement>(null);

    const maxAdultBirthDate = useMemo(() => {
        const d = new Date();
        d.setFullYear(d.getFullYear() - 18);
        d.setHours(23, 59, 59, 999);
        return d;
    }, []);

    const minBirthDate = useMemo(() => new Date(1900, 0, 1), []);

    const parsedBirthDate = useMemo(() => {
        if (!travellerForm.dtmPassengerBirthday) return null;
        const parsed = parseISO(travellerForm.dtmPassengerBirthday);
        return isValid(parsed) ? parsed : null;
    }, [travellerForm.dtmPassengerBirthday]);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (
                birthDateRef.current &&
                !birthDateRef.current.contains(event.target as Node)
            ) {
                setIsOpenBirthDate(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    return (
        <div className="mt-4 p-4 border-t border-gray-200">

            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-xs">


                {/* Title */}
                <div>
                    <label className="block text-gray-700 font-medium mb-1">
                        {t("title")} <span className="text-red-500">*</span>
                    </label>

                    <select
                        value={travellerForm.intSaluteID}
                        onChange={(e) => handleChange(
                            "intSaluteID",
                            e.target.value
                        )}
                        className={twMerge(
                            "w-full border rounded px-3 py-2 outline-none bg-white",
                            travellerErrors.intSaluteID
                                ? "border-red-500"
                                : "border-gray-300"
                        )}
                    >
                        {TITLES_OPTIONS.map((item) => (
                            <option
                                key={item.value}
                                value={item.value}
                            >
                                {item.label}
                            </option>
                        ))}
                    </select>

                    {renderError(travellerErrors.intSaluteID)}
                </div>



                {/* First name */}
                <div>
                    <label className="block text-gray-700 font-medium mb-1">
                        {t("firstName")}
                        <span className="text-red-500">*</span>
                    </label>

                    <input
                        value={travellerForm.strPassengerFirstName}
                        onChange={(e) =>
                            handleChange(
                                "strPassengerFirstName",
                                e.target.value
                            )
                        }
                        placeholder={t("enterFirstName")}
                        className={twMerge(
                            "w-full border rounded px-3 py-2 outline-none",
                            travellerErrors.strPassengerFirstName
                                ? "border-red-500"
                                : "border-gray-300"
                        )}
                    />

                    {renderError(
                        travellerErrors.strPassengerFirstName
                    )}
                </div>



                {/* Last name */}
                <div>
                    <label className="block text-gray-700 font-medium mb-1">
                        {t("lastName")}
                        <span className="text-red-500">*</span>
                    </label>

                    <input
                        value={travellerForm.strPassengerLastName}
                        onChange={(e) =>
                            handleChange(
                                "strPassengerLastName",
                                e.target.value
                            )
                        }
                        placeholder={t("enterLastName")}
                        className={twMerge(
                            "w-full border rounded px-3 py-2 outline-none",
                            travellerErrors.strPassengerLastName
                                ? "border-red-500"
                                : "border-gray-300"
                        )}
                    />

                    {renderError(
                        travellerErrors.strPassengerLastName
                    )}
                </div>



                {/* Nationality */}
                <div
                    className="relative"
                    onClick={(e) => e.stopPropagation()}
                >

                    <label className="block text-gray-700 font-medium mb-1">
                        {t("nationality")}
                        <span className="text-red-500">*</span>
                    </label>


                    <div
                        onClick={() => setIsOpenCountry(!isOpenCountry)}
                        className={twMerge(
                            "w-full border rounded px-3 py-2 bg-white cursor-pointer flex justify-between items-center transition-colors hover:border-gray-400",
                            travellerErrors.strCountryGUID
                                ? "border-red-500"
                                : isOpenCountry
                                    ? "border-blue-500 ring-1 ring-blue-100"
                                    : "border-gray-300"
                        )}
                    >

                        <div className="flex items-center gap-2 min-w-0">

                            {
                                selectedCountry?.flag &&
                                <span
                                    className={twMerge(
                                        getFlagClass(selectedCountry.flag),
                                        "rounded-sm shrink-0"
                                    )}
                                />
                            }


                            <span className={twMerge("truncate", !selectedCountry?.label && "text-gray-400")}>
                                {
                                    selectedCountry?.label
                                    || t("selectCountry")
                                }
                            </span>

                        </div>


                        <ChevronDown
                            size={15}
                            className={twMerge(
                                "shrink-0 text-gray-400 transition-transform duration-150",
                                isOpenCountry && "rotate-180 text-blue-500"
                            )}
                        />

                    </div>



                    {
                        isOpenCountry &&
                        <div className="absolute z-50 mt-1.5 w-full bg-white border border-gray-200 rounded-lg shadow-lg overflow-hidden">

                            <div className="p-2 border-b border-gray-100 bg-gray-50/70">
                                <div className="relative flex items-center">
                                    <Search size={13} className="absolute left-2.5 text-gray-400 pointer-events-none" />
                                    <input
                                        autoFocus
                                        value={countrySearch}
                                        onChange={(e) =>
                                            setCountrySearch(e.target.value)
                                        }
                                        placeholder={t("search")}
                                        className="w-full bg-white border border-gray-200 rounded-md pl-7 pr-2.5 py-1.5 text-xs text-gray-700 placeholder:text-gray-400 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-100 transition-colors"
                                    />
                                </div>
                            </div>


                            <div className="max-h-56 overflow-y-auto py-1">

                                {
                                    filteredCountries.length
                                        ?
                                        filteredCountries.map((item) => {
                                            const isSelected = item.value === travellerForm.strCountryGUID;
                                            return (
                                                <div
                                                    key={item.value}
                                                    onClick={() => {
                                                        handleChange(
                                                            "strCountryGUID",
                                                            item.value
                                                        );

                                                        setCountrySearch("");
                                                        setIsOpenCountry(false);
                                                    }}
                                                    className={twMerge(
                                                        "px-3 py-2 flex items-center gap-2.5 cursor-pointer transition-colors",
                                                        isSelected
                                                            ? "bg-blue-50 text-blue-700 font-medium"
                                                            : "text-gray-700 hover:bg-gray-50"
                                                    )}
                                                >

                                                    {
                                                        item.flag &&
                                                        <span
                                                            className={twMerge(
                                                                getFlagClass(item.flag),
                                                                "rounded-sm shrink-0"
                                                            )}
                                                        />
                                                    }

                                                    <span className="truncate">{item.label}</span>

                                                </div>
                                            );
                                        })
                                        :
                                        <div className="px-3 py-4 text-center text-gray-400">
                                            {t("countryNotFound")}
                                        </div>
                                }

                            </div>

                        </div>
                    }


                    {renderError(
                        travellerErrors.strCountryGUID
                    )}

                </div>



                {/* Age */}
                <div>
                    <label className="block text-gray-700 font-medium mb-1">
                        {t("age")} <span className="text-red-500">*</span>
                    </label>

                    <select
                        value="3"
                        disabled
                        className="w-full border border-gray-300 rounded px-3 py-2 bg-gray-100 text-gray-600 cursor-not-allowed outline-none"
                    >
                        <option value="3">{t("adult")}</option>
                    </select>
                </div>

                {/* Date of Birth */}
                <div className="relative" ref={birthDateRef}>
                    <label className="block text-gray-700 font-medium mb-1">
                        {t("dateOfBirth")}
                    </label>

                    <button
                        type="button"
                        onClick={() => {
                            setIsOpenCountry(false);
                            setIsOpenBirthDate((prev) => !prev);
                        }}
                        className={twMerge(
                            "w-full border rounded px-3 py-2 bg-white cursor-pointer flex items-center justify-between text-left",
                            travellerErrors.dtmPassengerBirthday
                                ? "border-red-500"
                                : "border-gray-300"
                        )}
                    >
                        <span className={parsedBirthDate ? "text-gray-800" : "text-gray-400"}>
                            {parsedBirthDate ? format(parsedBirthDate, "dd/MM/yyyy") : "dd/mm/yyyy"}
                        </span>

                        <div className="flex items-center gap-1.5 text-gray-400">
                            {parsedBirthDate && (
                                <span
                                    role="button"
                                    tabIndex={0}
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        handleChange("dtmPassengerBirthday", "");
                                    }}
                                    className="hover:text-gray-600"
                                >
                                    <X size={14} />
                                </span>
                            )}
                            <CalendarDays size={15} />
                        </div>
                    </button>

                    {isOpenBirthDate && (
                        <div className="absolute left-0 top-full z-50 mt-1">
                            <DatePopup
                                isOpen={isOpenBirthDate}
                                value={parsedBirthDate}
                                minDate={minBirthDate}
                                maxDate={maxAdultBirthDate}
                                compact
                                onApply={(date) => {
                                    handleChange(
                                        "dtmPassengerBirthday",
                                        date ? format(date, "yyyy-MM-dd") : ""
                                    );
                                    setIsOpenBirthDate(false);
                                }}
                            />
                        </div>
                    )}

                    {renderError(travellerErrors.dtmPassengerBirthday)}
                </div>

                {/* Email & Phone */}
                {
                    [
                        {
                            key: "strPassengerEmail",
                            label: "email",
                            type: "email"
                        },
                        {
                            key: "strPassengerPhone",
                            label: "phoneNumber",
                            type: "text"
                        }
                    ].map((item) => (
                        <div key={item.key}>

                            <label className="block text-gray-700 font-medium mb-1">
                                {t(item.label)}
                            </label>

                            <input
                                type={item.type}
                                value={travellerForm[item.key]}
                                onChange={(e) =>
                                    handleChange(
                                        item.key,
                                        e.target.value
                                    )
                                }
                                className={twMerge(
                                    "w-full border rounded px-3 py-2",
                                    travellerErrors[item.key]
                                        ? "border-red-500"
                                        : "border-gray-300"
                                )}
                            />

                            {renderError(
                                travellerErrors[item.key]
                            )}

                        </div>
                    ))
                }


            </div>



            {/* Remark */}
            <div className="mt-4 text-xs">

                <textarea
                    value={travellerForm.strPassengerRemark}
                    onChange={(e) =>
                        setTravellerForm((prev: any) => ({
                            ...prev,
                            strPassengerRemark: e.target.value
                        }))
                    }
                    placeholder={t("note")}
                    rows={3}
                    className="w-full border border-gray-300 rounded p-3 resize-none"
                />

            </div>

        </div>
    );
};


export default PaymentFormBooking;
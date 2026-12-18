import { useState } from "react";
import { useLocation } from "react-router-dom";
import { useTranslate } from "@/locales";
import { useRouter } from "@/routes/hooks/use-router";
import { paths } from "@/routes/paths";
import { getUrlImage } from "@/utils/format-image";
import { fCurrency } from "@/utils/format-number";
import { isValidValue } from "@/utils/utilts";
import { Building2, MapPin, Star } from "lucide-react";
import imgDefault from "@/assets/images/default-image.jpg";
import { useListCurrency } from "@/components/currency/useListCurrency";
import { useSupplierLocation } from "@/hooks/useSupplierLocation";

type Props = {
    hotel: any;
    hotelLoading?: boolean;
    rooms?: any[];
    roomDetails?: any[];
};

export const HotelCard = ({
    hotel,
    hotelLoading,
    rooms = [],
    roomDetails = [],
}: Props) => {
    const { t } = useTranslate("hotel");
    const { selectedCurrency } = useListCurrency();
    const router = useRouter();
    const location = useLocation();
    const company = new URLSearchParams(location.search).get("company") || "";

    const [qtyByRoom, setQtyByRoom] = useState<Record<string, number>>({});
    const displayLocation = useSupplierLocation(hotel);

    const handleGoDetail = () => {
        router.pushQuery(
            paths.shop.hotel.detail,
            {
                company,
                hotelId: hotel?.strSupplierGUID,
            },
            { item: hotel },
        );
    };

    const imageSrc =
        hotel?.strSupplierImage === "" ||
        (typeof hotel?.strSupplierImage === "object" &&
            hotel?.strSupplierImage !== null &&
            Object.keys(hotel?.strSupplierImage).length === 0)
            ? imgDefault
            : getUrlImage(isValidValue(hotel?.strSupplierImage));

    // Deduplicate allotment rooms by room name
    const uniqueRooms = Array.from(
        new Map(rooms.map((r: any) => [r?.strItemTypeGUID || r?.strItemTypeName, r])).values(),
    );

    // Allotment list view with inline room availability table
    if (uniqueRooms.length > 0) {
        return (
            <div className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm hover:shadow-md transition-all">
                <div className="flex flex-col md:flex-row gap-5">
                    <div
                        onClick={handleGoDetail}
                        className="w-full md:w-60 h-40 rounded-xl overflow-hidden shrink-0 cursor-pointer"
                    >
                        <img
                            src={imageSrc}
                            alt={isValidValue(hotel?.strSupplierName)}
                            className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                        />
                    </div>

                    <div className="flex-1 flex flex-col justify-between">
                        <div>
                            <button
                                type="button"
                                onClick={handleGoDetail}
                                className="text-left text-gray-900 font-bold text-lg uppercase hover:text-[#2563eb] transition cursor-pointer"
                            >
                                {isValidValue(hotel?.strSupplierName)}
                            </button>

                            <div className="flex items-center gap-2 mt-1.5 text-sm text-gray-600">
                                <Building2 size={14} className="text-gray-400 shrink-0" />
                                <span>{t("hotel")}</span>
                                <div className="flex items-center ml-1">
                                    {[...Array(5)].map((_, i) => (
                                        <Star
                                            key={i}
                                            size={14}
                                            className={
                                                i < Number(isValidValue(hotel?.intEasiaCateID))
                                                    ? "fill-orange-400 text-orange-400"
                                                    : "text-gray-300"
                                            }
                                        />
                                    ))}
                                </div>
                            </div>

                            <div className="flex items-start gap-2 mt-1.5 text-sm text-gray-600">
                                <MapPin size={14} className="text-gray-400 mt-0.5 shrink-0" />
                                <span>{displayLocation}</span>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="mt-4 overflow-x-auto rounded-lg border border-slate-200">
                    <table className="w-full text-sm">
                        <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                            <tr>
                                <th className="px-3 py-2 text-left w-12">{t("no")}</th>
                                <th className="px-3 py-2 text-left">{t("roomName")}</th>
                                <th className="px-3 py-2 text-left">{t("roomType")}</th>
                                <th className="px-3 py-2 text-left w-32">{t("quantity")}</th>
                                <th className="px-3 py-2 text-right w-40">{t("unitPrice")}</th>
                                <th className="px-3 py-2 text-center w-28">{t("actions")}</th>
                            </tr>
                        </thead>
                        <tbody>
                            {uniqueRooms.map((room: any, idx: number) => {
                                const guid = room?.strItemTypeGUID || String(idx);
                                const details = roomDetails.filter(
                                    (d: any) =>
                                        (d?.strItemTypeGUID || "").toUpperCase() ===
                                        (room?.strItemTypeGUID || "").toUpperCase(),
                                );
                                const avail = Number(room?.dblNoOfItem) || 0;
                                const qty = qtyByRoom[guid] || 0;
                                const unitPrice = Number(room?.dblPriceFrom) || 0;
                                return (
                                    <tr
                                        key={guid}
                                        className="border-b border-slate-100 last:border-b-0"
                                    >
                                        <td className="px-3 py-2.5 text-slate-500">
                                            {idx + 1}
                                        </td>
                                        <td className="px-3 py-2.5 font-medium text-slate-800">
                                            {room?.strItemTypeName || "N/A"}
                                        </td>
                                        <td className="px-3 py-2.5">
                                            <select className="rounded border border-slate-300 px-2 py-1 text-xs bg-white">
                                                {details.length > 0 ? (
                                                    details.map((d: any) => (
                                                        <option
                                                            key={d.strItemTypeDetailGUID}
                                                            value={d.strItemTypeDetailGUID}
                                                        >
                                                            {d.strSglDblName || "N/A"}
                                                        </option>
                                                    ))
                                                ) : (
                                                    <option value="">N/A</option>
                                                )}
                                            </select>
                                        </td>
                                        <td className="px-3 py-2.5">
                                            <input
                                                type="number"
                                                min={0}
                                                max={avail}
                                                value={qty}
                                                onChange={(e) => {
                                                    const v = Math.min(
                                                        avail,
                                                        Math.max(0, parseInt(e.target.value, 10) || 0),
                                                    );
                                                    setQtyByRoom((prev) => ({
                                                        ...prev,
                                                        [guid]: v,
                                                    }));
                                                }}
                                                className="w-16 rounded border border-slate-300 px-2 py-1 text-xs"
                                            />
                                            <span className="block text-[11px] text-slate-400 mt-0.5">
                                                ({t("available")}: {avail})
                                            </span>
                                        </td>
                                        <td className="px-3 py-2.5 text-right">
                                            <div className="font-semibold text-[#2563eb]">
                                                {fCurrency(unitPrice, selectedCurrency?.label)}
                                            </div>
                                            {qty > 0 && (
                                                <div className="text-xs text-slate-500">
                                                    = {fCurrency(qty * unitPrice, selectedCurrency?.label)}
                                                </div>
                                            )}
                                        </td>
                                        <td className="px-3 py-2.5 text-center">
                                            <button
                                                type="button"
                                                onClick={handleGoDetail}
                                                className="cursor-pointer rounded bg-[#2563eb] hover:bg-[#1d4ed8] px-3 py-1.5 text-xs font-medium text-white transition"
                                            >
                                                {t("bookNow")}
                                            </button>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            </div>
        );
    }

    return (
        <div className="bg-white border border-gray-200 rounded-xl overflow-hidden shadow-sm hover:shadow-md transition-all duration-300 flex flex-col h-full group">
            <div className="relative h-44 overflow-hidden">
                <img
                    src={imageSrc}
                    alt={isValidValue(hotel?.strSupplierName)}
                    className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                />
            </div>

            <div className="p-4 flex flex-col flex-grow">
                <h3
                    title={isValidValue(hotel?.strSupplierName)}
                    className="text-gray-800 font-bold text-[15px] leading-6 uppercase mb-4 h-12 line-clamp-2"
                >
                    {isValidValue(hotel?.strSupplierName)}
                </h3>

                <div className="space-y-2.5 mb-4 text-[13px] text-gray-600">
                    <div className="flex items-center gap-2">
                        <Building2 size={14} className="text-gray-400 shrink-0" />
                        <span>{t("hotel")}</span>
                        <div className="flex items-center ml-1">
                            {[...Array(5)].map((_, i) => (
                                <Star
                                    key={i}
                                    size={14}
                                    className={
                                        i < Number(isValidValue(hotel?.intEasiaCateID))
                                            ? "fill-orange-400 text-orange-400"
                                            : "text-gray-300"
                                    }
                                />
                            ))}
                        </div>
                    </div>

                    <div className="flex items-start gap-2">
                        <MapPin size={14} className="text-gray-400 mt-0.5 shrink-0" />
                        <span className="line-clamp-3 leading-relaxed">
                            {displayLocation}
                        </span>
                    </div>
                </div>

                <div className="mb-4 relative">
                    <div className="absolute inset-0 flex items-center" aria-hidden="true">
                        <div className="w-full border-t border-gray-100" />
                    </div>
                </div>

                <div className="mt-auto flex items-end justify-between">
                    <div>
                        <p className="text-[11px] text-gray-500 mb-0.5">
                            {t("priceFrom")}
                        </p>

                        <p className="text-[#2563eb] font-bold text-xl leading-none">
                            {hotelLoading ? (
                                <span className="inline-block h-6 w-24 rounded bg-gray-200 animate-pulse" />
                            ) : (
                                fCurrency(
                                    hotel?.dblPriceFrom,
                                    selectedCurrency?.label,
                                )
                            )}
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={handleGoDetail}
                        className="cursor-pointer text-[#2563eb] border border-blue-200 hover:border-[#2563eb] hover:bg-blue-50 px-3 py-1.5 rounded-lg text-xs font-medium transition-all"
                    >
                        {t("viewDetail")}
                    </button>
                </div>
            </div>
        </div>
    );
};

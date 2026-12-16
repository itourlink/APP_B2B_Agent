import { useEffect, useRef, useState } from "react";
import {
    Anchor,
    LayoutGrid,
    List,
    MapPin,
    Star,
} from "lucide-react";
import { useLocation } from "react-router-dom";

import imgDefault from "@/assets/images/default-image.jpg";
import Pagination from "@/components/pagination/pagination";
import { useListBoat } from "@/hooks/actions/useBoat";
import { useRouter } from "@/routes/hooks/use-router";
import { paths } from "@/routes/paths";
import { getUrlImage } from "@/utils/format-image";
import { fCurrency } from "@/utils/format-number";
import { isValidValue } from "@/utils/utilts";
import { useListCurrency } from "@/components/currency/useListCurrency";
import { useTranslate } from "@/locales";

const getBoatImageSrc = (img?: unknown) =>
    typeof img === "string" && isValidValue(img) !== "---"
        ? getUrlImage(img)
        : imgDefault;

const formatBoatPrice = (price: unknown, currencyLabel?: string) => {
    if (price === null || price === undefined || price === "") return "N/A";
    const num = Number(price);
    if (Number.isNaN(num) || num <= 0) return "N/A";
    return fCurrency(num, currencyLabel);
};

const BoatCardSkeleton = () => {
    return (
        <div className="animate-pulse overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
            <div className="h-44 bg-gray-200" />

            <div className="p-4">
                <div className="mb-3 h-4 w-3/4 rounded bg-gray-200" />
                <div className="mb-2 h-3 w-1/2 rounded bg-gray-200" />
                <div className="mb-4 h-3 w-full rounded bg-gray-200" />
                <div className="h-8 w-1/3 rounded bg-gray-200" />
            </div>
        </div>
    );
};

 export const BoatError = () => {
  const { t } = useTranslate("boat");

  return (
    <div className="py-20 text-center text-red-500">
      {t("cannotLoadCruiseList")}
    </div>
  );
};



export const BoatCard = ({ boat }: any) => {
    const router = useRouter();
    const location = useLocation();
    const searchParams = new URLSearchParams(location.search);
    const company = searchParams.get("company") || "";
    const boatSearchState = searchParams.get("boatSearchState") || "";
    const { selectedCurrency } = useListCurrency();
    const { t } = useTranslate("boat");

    const openDetail = () =>
        router.pushQuery(
            paths.shop.boat.detail,
            {
                ...(company ? { company } : {}),
                ...(boat?.strSupplierGUID ? { boatId: boat.strSupplierGUID } : {}),
                ...(boatSearchState ? { boatSearchState } : {}),
            },
            { item: boat },
        );

    const priceDisplay = formatBoatPrice(boat?.dblPriceFrom, selectedCurrency?.label);

    return (
        <div className="group flex h-full flex-col overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm transition-all duration-300 hover:shadow-md">
            {/* IMAGE */}
            <div
                onClick={openDetail}
                className="relative h-44 cursor-pointer overflow-hidden bg-gray-100"
            >
                <img
                    src={getBoatImageSrc(boat?.strSupplierImage)}
                    alt={isValidValue(boat?.strSupplierName)}
                    onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = imgDefault;
                    }}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
                />
            </div>

            {/* CONTENT */}
            <div className="flex flex-grow flex-col p-4">
                <h3
                    onClick={openDetail}
                    title={isValidValue(boat?.strSupplierName)}
                    className="mb-4 line-clamp-2 h-12 cursor-pointer text-[15px] font-bold uppercase leading-tight text-gray-800 hover:text-[#2566b0]"
                >
                    {isValidValue(boat?.strSupplierName)}
                </h3>

                <div className="mb-4 space-y-2.5 text-[13px] text-gray-600">
                    <div className="flex items-center gap-2">
                        <Anchor
                            size={14}
                            className="shrink-0 text-gray-400"
                        />

                        <span>{t("cruise")}</span>

                        <div className="ml-1 flex items-center">
                            {[...Array(5)].map((_, i) => (
                                <Star
                                    key={i}
                                    size={14}
                                    className={
                                        i < (Number(boat?.intEasiaCateID) || 0)
                                            ? "fill-orange-400 text-orange-400"
                                            : "text-gray-300"
                                    }
                                />
                            ))}
                        </div>
                    </div>

                    <div className="flex items-start gap-2">
                        <MapPin
                            size={14}
                            className="mt-0.5 shrink-0 text-gray-400"
                        />

                        <span className="line-clamp-2 leading-relaxed">
                            {isValidValue(boat?.strSupplierAddr)}
                        </span>
                    </div>
                </div>

                {/* DIVIDER */}
                <div className="relative mb-4">
                    <div className="absolute inset-0 flex items-center">
                        <div className="w-full border-t border-gray-100"></div>
                    </div>
                </div>

                {/* FOOTER */}
                <div className="mt-auto flex items-end justify-between">
                    <div>
                        <p className="mb-0.5 text-[11px] text-gray-500">
                            {t("priceFrom")}
                        </p>

                        <p
                            className={`text-xl font-bold leading-none ${
                                priceDisplay === "N/A"
                                    ? "text-gray-400"
                                    : "text-[#2563eb]"
                            }`}
                        >
                            {priceDisplay}
                        </p>
                    </div>

                    <button
                        onClick={openDetail}
                        className="cursor-pointer rounded-lg border border-blue-200 px-3 py-1.5 text-xs font-medium text-[#2566b0] transition-all hover:border-blue-600 hover:bg-blue-50"
                    >
                        {t("viewDetails")}
                    </button>
                </div>
            </div>
        </div>
    );
};

export const BoatCardList = ({ boat }: any) => {
    const { t } = useTranslate("boat");
    const router = useRouter();
    const location = useLocation();
    const searchParams = new URLSearchParams(location.search);
    const company = searchParams.get("company") || "";
    const boatSearchState = searchParams.get("boatSearchState") || "";
    const { selectedCurrency } = useListCurrency();

    const openDetail = () =>
        router.pushQuery(
            paths.shop.boat.detail,
            {
                ...(company ? { company } : {}),
                ...(boat?.strSupplierGUID ? { boatId: boat.strSupplierGUID } : {}),
                ...(boatSearchState ? { boatSearchState } : {}),
            },
            { item: boat },
        );

    const priceDisplay = formatBoatPrice(boat?.dblPriceFrom, selectedCurrency?.label);

    return (
        <div className="group flex flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm transition-all duration-300 hover:shadow-md sm:flex-row">
            {/* IMAGE */}
            <div
                onClick={openDetail}
                className="h-[180px] w-full shrink-0 cursor-pointer overflow-hidden bg-gray-100 sm:w-[270px]"
            >
                <img
                    src={getBoatImageSrc(boat?.strSupplierImage)}
                    alt={isValidValue(boat?.strSupplierName)}
                    onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = imgDefault;
                    }}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
            </div>

            {/* CONTENT */}
            <div className="flex flex-1 items-stretch justify-between p-5">
                {/* LEFT */}
                <div className="flex flex-1 flex-col">
                    {/* TITLE */}
                    <h3
                        onClick={openDetail}
                        className="mb-3 cursor-pointer text-[18px] font-bold uppercase leading-tight text-[#0f172a] hover:text-[#2566b0]"
                    >
                        {isValidValue(boat?.strSupplierName)}
                    </h3>

                    {/* TYPE */}
                    <div className="mb-3 flex items-center gap-2 text-[14px] text-gray-600">
                        <Anchor
                            size={15}
                            className="shrink-0 text-gray-400"
                        />

                        <span>{t("cruise")}</span>
                    </div>

                    {/* ADDRESS */}
                    <div className="flex items-start gap-2 text-[14px] text-gray-600">
                        <MapPin
                            size={15}
                            className="mt-0.5 shrink-0 text-gray-400"
                        />

                        <span className="leading-relaxed">
                            {isValidValue(boat?.strSupplierAddr)}
                        </span>
                    </div>

                    {/* PRICE */}
                    <div className="mt-auto pt-5">
                        <p className="mb-1 text-[13px] text-gray-500">
                            {t("priceFrom")}
                        </p>

                        <p
                            className={`text-[32px] font-bold leading-none ${
                                priceDisplay === "N/A"
                                    ? "text-gray-400"
                                    : "text-[#2563eb]"
                            }`}
                        >
                            {priceDisplay}
                        </p>
                    </div>
                </div>

                {/* RIGHT */}
                <div className="ml-6 flex min-w-[140px] flex-col items-end justify-between">
                    {/* STAR */}
                    <div className="flex items-center">
                        {[...Array(5)].map((_, i) => (
                            <Star
                                key={i}
                                size={16}
                                className={
                                    i < (Number(boat?.intEasiaCateID) || 0)
                                        ? "fill-orange-400 text-orange-400"
                                        : "text-gray-300"
                                }
                            />
                        ))}
                    </div>

                    {/* BUTTON */}
                    <button
                        onClick={openDetail}
                        className="cursor-pointer rounded-xl bg-[#2563eb] px-6 py-3 text-sm font-semibold text-white transition-all hover:bg-[#1d4ed8]"
                    >
                        {t("viewDetails")}
                    </button>
                </div>
            </div>
        </div>
    );
};

const BoatList = () => {
    const { t } = useTranslate("boat");
    const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(12);
    const listRef = useRef<HTMLElement>(null);

    const [filters, setFilters] = useState({
        page: 1,
        pageSize: 12,
        tblsReturn: "[0]",
    });

    useEffect(() => {
        setFilters((prev) => ({
            ...prev,
            page,
            pageSize,
        }));
    }, [page, pageSize]);

    const { boatData, totalRecords, totalPages, boatLoading, boatError } =
        useListBoat(filters);

    const boatDT = boatData?.[0] ?? [];

    const handlePageChange = (newPage: number) => {
        setPage(newPage);
        listRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    };

    return (
        <section ref={listRef} className="mx-auto max-w-7xl bg-white p-8">
            {/* HEADER */}
            <div className="mb-8 flex items-center justify-between">
                <h2 className="text-2xl font-bold text-gray-800">
                   {t("featuredCruises")}
                </h2>

                <div className="flex items-center gap-3 rounded-lg border border-gray-200 bg-gray-50 p-1">
                    <span className="ml-2 text-[12px] text-gray-500">
                      {t("displayMode")}
                    </span>

                    <div className="flex gap-1">
                        <button
                            onClick={() => setViewMode("grid")}
                            className={`cursor-pointer rounded-md p-1.5 transition-all ${viewMode === "grid"
                                ? "bg-[#2566b0] text-white shadow-sm"
                                : "text-gray-400 hover:bg-gray-200"
                                }`}
                        >
                            <LayoutGrid size={16} />
                        </button>

                        <button
                            onClick={() => setViewMode("list")}
                            className={`cursor-pointer rounded-md p-1.5 transition-all ${viewMode === "list"
                                ? "bg-[#2566b0] text-white shadow-sm"
                                : "text-gray-400 hover:bg-gray-200"
                                }`}
                        >
                            <List size={16} />
                        </button>
                    </div>
                </div>
            </div>

            {/* LOADING */}
            {boatLoading && (
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
                    {[...Array(8)].map((_, i) => (
                        <BoatCardSkeleton key={i} />
                    ))}
                </div>
            )}

            {/* ERROR */}
            {boatError && <BoatError />}

            {/* DATA */}
            {!boatLoading && !boatError && (
                <div
                    className={
                        viewMode === "grid"
                            ? "grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4"
                            : "flex flex-col gap-4"
                    }
                >
                    {boatDT.length > 0 ? (
                        boatDT.map((boat: any) =>
                            viewMode === "grid" ? (
                                <BoatCard
                                    key={boat?.strSupplierGUID}
                                    boat={boat}
                                />
                            ) : (
                                <BoatCardList
                                    key={boat?.strSupplierGUID}
                                    boat={boat}
                                />
                            )
                        )
                    ) : (
                        <div className="col-span-full py-10 text-center text-gray-500">
                           {t("noData")}
                        </div>
                    )}
                </div>
            )}

            {!boatLoading && !boatError && totalRecords > 0 && (
                <div className="mt-8">
                    <Pagination
                        currentPage={page}
                        totalPages={totalPages || 1}
                        totalRecords={totalRecords}
                        recordsPerPage={pageSize}
                        onPageChange={handlePageChange}
                        onRecordsPerPageChange={(size) => {
                            setPageSize(size);
                            setPage(1);
                        }}
                    />
                </div>
            )}
        </section>
    );
};

export default BoatList;
import { useListHotel } from '@/hooks/actions/useHotel';
import { useRouter } from '@/routes/hooks/use-router';
import { paths } from '@/routes/paths';
import { getUrlImage } from '@/utils/format-image';
import { fCurrency } from '@/utils/format-number';
import { isValidValue } from '@/utils/utilts';
import { Building2, MapPin, Star, LayoutGrid, List } from 'lucide-react';
import { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import imgDefault from "@/assets/images/default-image.jpg"
import { useListCurrency } from '@/components/currency/useListCurrency';
import { useSupplierLocation } from '@/hooks/useSupplierLocation';
import Pagination from '@/components/pagination/pagination';

const HotelList = () => {
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(12);

    const [filters, setFilters] = useState({
        page: 1,
        pageSize: 12,
        strSupplierGUID: null,
        tblsReturn: "[0]",
    });

    useEffect(() => {
        setFilters((prev) => ({
            ...prev,
            page,
            pageSize,
        }));
    }, [page, pageSize]);

    const { t } = useTranslation("hotel")

    const { hotelData, totalRecords, totalPages, hotelLoading, hotelError } =
        useListHotel(filters);

    const [viewMode, setViewMode] = useState<"grid" | "list">("grid");

    return (
        <div className="max-w-7xl mx-auto p-6 bg-white min-h-screen">
            <div className="flex justify-between items-center mb-8">
                <h2 className="text-2xl font-bold text-gray-800">
                    {t("featuredHotels")}
                </h2>

                <div className="flex items-center gap-3 bg-gray-50 p-1 rounded-lg border border-gray-200">
                    <span className="text-[12px] text-gray-500 ml-2">
                        {t("displayMode")}
                    </span>

                    <div className="flex gap-1">
                        <button
                            onClick={() => setViewMode("grid")}
                            className={`cursor-pointer p-1.5 rounded-md transition-all ${viewMode === "grid"
                                ? "bg-[#2566b0] text-white shadow-sm"
                                : "text-gray-400 hover:bg-gray-200"
                                }`}
                        >
                            <LayoutGrid size={16} />
                        </button>

                        <button
                            onClick={() => setViewMode("list")}
                            className={`cursor-pointer p-1.5 rounded-md transition-all ${viewMode === "list"
                                ? "bg-[#2566b0] text-white shadow-sm"
                                : "text-gray-400 hover:bg-gray-200"
                                }`}
                        >
                            <List size={16} />
                        </button>
                    </div>
                </div>
            </div>

            {hotelLoading && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                    {[...Array(8)].map((_, i) => (
                        <HotelCardSkeleton key={i} />
                    ))}
                </div>
            )}

            {hotelError && <HotelError />}

            {!hotelLoading && !hotelError && (
                <div
                    className={
                        viewMode === "grid"
                            ? "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5"
                            : "flex flex-col gap-4"
                    }
                >
                    {hotelData?.map((hotel: any) => (
                        <HotelItem
                            key={isValidValue(hotel?.strSupplierGUID)}
                            hotel={hotel}
                            viewMode={viewMode}
                            hotelLoading={hotelLoading}
                        />
                    ))}
                </div>
            )}

            {!hotelLoading && !hotelError && hotelData?.length > 0 && (
                <div className="mt-8 border-t border-gray-100 pt-6">
                    <Pagination
                        currentPage={page}
                        totalPages={totalPages || 1}
                        totalRecords={totalRecords}
                        recordsPerPage={pageSize}
                        onPageChange={setPage}
                        onRecordsPerPageChange={setPageSize}
                    />
                </div>
            )}
        </div>
    );
};

export default HotelList;

const HotelCardSkeleton = () => (
    <div className="bg-white border border-gray-200 rounded-xl overflow-hidden p-4 animate-pulse">
        <div className="h-44 bg-gray-200 rounded mb-4" />
        <div className="h-4 bg-gray-200 rounded w-3/4 mb-2" />
        <div className="h-3 bg-gray-200 rounded w-1/2 mb-4" />
        <div className="h-3 bg-gray-200 rounded w-full mb-2" />
        <div className="h-3 bg-gray-200 rounded w-5/6 mb-4" />

        <div className="flex justify-between items-center">
            <div className="h-6 bg-gray-200 rounded w-1/3" />
            <div className="h-6 bg-gray-200 rounded w-1/4" />
        </div>
    </div>
);

const HotelError = () => {
    const { t } = useTranslation("hotel");

    return (
        <div className="text-center py-20 text-red-500">
            {t("loadHotelListFailed")}
        </div>
    );
};


type HotelItemProps = {
    hotel: any;
    viewMode: "grid" | "list";
    hotelLoading: boolean
};

const HotelItem = ({ hotel, viewMode, hotelLoading }: HotelItemProps) => {
    const router = useRouter();
    const location = useLocation();
    const company = new URLSearchParams(location.search).get("company") || "";
    const { t } = useTranslation("hotel");
    const { selectedCurrency } = useListCurrency();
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

    const isGrid = viewMode === "grid";

    const imageSrc =
        hotel?.strSupplierImage === "" ||
            (typeof hotel?.strSupplierImage === "object" &&
                hotel?.strSupplierImage !== null &&
                Object.keys(hotel?.strSupplierImage).length === 0)
            ? imgDefault
            : getUrlImage(isValidValue(hotel?.strSupplierImage));


    const price = fCurrency(
        hotel?.dblPriceFrom,
        selectedCurrency?.label
    );

    const isPriceNA = price === "N/A";
    return (
        <div
            className={
                isGrid
                    ? "bg-white border border-gray-200 rounded-xl overflow-hidden shadow-sm hover:shadow-md transition-all duration-300 flex flex-col h-full group"
                    : "bg-white border border-gray-200 rounded-xl overflow-hidden shadow-sm hover:shadow-md transition-all duration-300 flex h-48 group"
            }
        >
            {/* Image */}
            <div
                className={
                    isGrid
                        ? "relative h-44 overflow-hidden"
                        : "relative w-72 overflow-hidden shrink-0"
                }
            >
                <img
                    src={imageSrc}
                    alt={isValidValue(hotel?.strSupplierName)}
                    onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = imgDefault;
                    }}
                    className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                />
            </div>

            {/* Content */}
            <div
                className={
                    isGrid
                        ? "p-4 flex flex-col flex-grow"
                        : "p-5 flex flex-col flex-grow justify-between"
                }
            >
                <div>
                    {isGrid ? (
                        <h3
                            title={isValidValue(hotel?.strSupplierName)}
                            className="text-gray-800 font-bold text-[15px] leading-6 uppercase mb-4 h-12 line-clamp-2"
                        >
                            {isValidValue(hotel?.strSupplierName)}
                        </h3>
                    ) : (
                        <div className="flex justify-between items-start mb-2">
                            <h3 className="text-gray-800 font-bold text-lg leading-tight uppercase line-clamp-1">
                                {isValidValue(hotel?.strSupplierName)}
                            </h3>

                            <div className="flex items-center">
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
                    )}

                    <div
                        className={
                            isGrid
                                ? "space-y-2.5 mb-4 text-[13px] text-gray-600"
                                : "space-y-2 text-[14px] text-gray-600"
                        }
                    >
                        <div className="flex items-center gap-2">
                            <Building2
                                size={isGrid ? 14 : 16}
                                className="text-gray-400 shrink-0"
                            />

                            <span>{t("hotel")}</span>

                            {isGrid && (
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
                            )}
                        </div>

                        <div className="flex items-start gap-2">
                            <MapPin
                                size={isGrid ? 14 : 16}
                                className="text-gray-400 mt-0.5 shrink-0"
                            />

                            <span
                                className={
                                    isGrid
                                        ? "line-clamp-3 leading-relaxed"
                                        : "line-clamp-2 leading-relaxed"
                                }
                            >
                                {displayLocation}
                            </span>
                        </div>
                    </div>

                    {isGrid && (
                        <div className="mb-4 relative">
                            <div
                                className="absolute inset-0 flex items-center"
                                aria-hidden="true"
                            >
                                <div className="w-full border-t border-gray-100" />
                            </div>
                        </div>
                    )}
                </div>

                    {isValidValue(hotel?.strComTypeName) && (
                        <div className="mb-3">
                            <span className="inline-block rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 text-[11px] font-medium text-amber-700">
                                {hotel.strComTypeName}
                            </span>
                        </div>
                    )}

                    <div
                        className={
                            isGrid
                                ? "mt-auto flex items-end justify-between"
                                : "flex items-end justify-between pt-4 border-t border-gray-50"
                        }
                    >
                        <div>
                            <p className="text-[11px] text-gray-500 mb-0.5">
                                {t("priceFrom")}
                            </p>

                            <p
                                className={
                                    isPriceNA
                                        ? "font-medium text-slate-400 italic"
                                        : isGrid
                                            ? "text-[#2563eb] font-bold text-xl leading-none"
                                            : "text-[#2563eb] font-bold text-2xl leading-none"
                                }
                            >
                                {hotelLoading ? (
                                    <div className="h-6 w-24 rounded bg-gray-200 animate-pulse" />
                                ) : (
                                    price
                                )}
                            </p>
                        </div>

                        <button
                            onClick={handleGoDetail}
                            className={
                                isGrid
                                    ? "cursor-pointer text-[#2563eb] border border-blue-200 hover:border-[#2563eb] hover:bg-blue-50 px-3 py-1.5 rounded-lg text-xs font-medium transition-all"
                                    : "cursor-pointer bg-[#2563eb] text-white hover:bg-[#1d4ed8] px-6 py-2.5 rounded-lg text-sm font-semibold transition-all shadow-sm hover:shadow-md"
                            }
                        >
                            {t("viewDetail")}
                        </button>
                    </div>
            </div>
        </div>
    );
};
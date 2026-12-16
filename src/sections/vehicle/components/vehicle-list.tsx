import { useEffect, useRef, useState } from "react";
import { CarFront, LayoutGrid, List, MapPin, Star } from "lucide-react";
import { useLocation } from "react-router-dom";

import imgDefault from "@/assets/images/default-image.jpg";
import { useListCurrency } from "@/components/currency/useListCurrency";
import Pagination from "@/components/pagination/pagination";
import { useListVehicle } from "@/hooks/actions/useVehicle";
import { useTranslate } from "@/locales";
import { useRouter } from "@/routes/hooks/use-router";
import { paths } from "@/routes/paths";
import { getUrlImage } from "@/utils/format-image";
import { fCurrency } from "@/utils/format-number";
import { isValidValue } from "@/utils/utilts";

const getVehicleImageSrc = (img?: unknown) =>
  typeof img === "string" && isValidValue(img) !== "---"
    ? getUrlImage(img)
    : imgDefault;

const formatVehiclePrice = (price: unknown, currencyLabel?: string) => {
  if (price === null || price === undefined || price === "") return "N/A";
  const amount = Number(price);
  if (Number.isNaN(amount) || amount <= 0) return "N/A";
  return fCurrency(amount, currencyLabel);
};

const VehicleCardSkeleton = () => (
  <div className="animate-pulse overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
    <div className="h-52 bg-gray-200" />
    <div className="p-4">
      <div className="mb-3 h-4 w-3/4 rounded bg-gray-200" />
      <div className="mb-2 h-3 w-1/2 rounded bg-gray-200" />
      <div className="mb-4 h-3 w-full rounded bg-gray-200" />
      <div className="h-8 w-1/3 rounded bg-gray-200" />
    </div>
  </div>
);

export const VehicleCardGrid = ({ vehicle }: { vehicle: any }) => {
  const router = useRouter();
  const location = useLocation();
  const { t } = useTranslate("vehicle");
  const { selectedCurrency } = useListCurrency();

  const searchParams = new URLSearchParams(location.search);
  const company = searchParams.get("company") || "";
  const vehicleSearchState = searchParams.get("vehicleSearchState") || "";
  const supplierGUID = vehicle?.strSupplierGUID || vehicle?.strVehicleGUID;

  const openDetail = () =>
    router.pushQuery(
      paths.shop.vehicle.detail,
      {
        ...(company ? { company } : {}),
        ...(supplierGUID ? { vehicleId: supplierGUID } : {}),
        ...(vehicleSearchState ? { vehicleSearchState } : {}),
      },
      { item: vehicle },
    );

  const priceDisplay = formatVehiclePrice(
    vehicle?.dblPriceFrom,
    selectedCurrency?.label,
  );

  return (
    <div className="group flex h-full flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm transition-all duration-300 hover:shadow-md">
      {/* IMAGE */}
      <div
        onClick={openDetail}
        className="relative h-52 cursor-pointer overflow-hidden bg-gray-100"
      >
        <img
          src={getVehicleImageSrc(vehicle?.strSupplierImage)}
          alt={isValidValue(vehicle?.strSupplierName)}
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
          title={isValidValue(vehicle?.strSupplierName)}
          className="mb-3 line-clamp-2 min-h-[48px] cursor-pointer text-[15px] font-bold uppercase leading-tight text-[#0f172a] hover:text-[#2566b0]"
        >
          {isValidValue(vehicle?.strSupplierName)}
        </h3>

        {/* STAR */}
        <div className="mb-3 flex items-center gap-0.5">
          {[...Array(5)].map((_, i) => (
            <Star
              key={i}
              size={14}
              className={
                i < (Number(vehicle?.intEasiaCateID) || 0)
                  ? "fill-orange-400 text-orange-400"
                  : "text-gray-300"
              }
            />
          ))}
        </div>

        {/* TYPE */}
        <div className="mb-2 flex items-center gap-2 text-[13px] text-gray-600">
          <CarFront size={14} className="shrink-0 text-gray-400" />
          <span>{t("vehicle")}</span>
        </div>

        {/* ADDRESS */}
        <div className="mb-4 flex items-start gap-2 text-[13px] text-gray-600">
          <MapPin size={14} className="mt-0.5 shrink-0 text-gray-400" />
          <span className="line-clamp-2 leading-relaxed">
            {isValidValue(vehicle?.strSupplierAddr)}
          </span>
        </div>

        {/* FOOTER */}
        <div className="mt-auto flex items-end justify-between border-t border-gray-100 pt-4">
          <div>
            <p className="mb-1 text-[11px] text-gray-500">{t("priceFrom")}</p>
            <p
              className={`text-xl font-bold leading-none ${
                priceDisplay === "N/A" ? "text-gray-400" : "text-[#2563eb]"
              }`}
            >
              {priceDisplay}
            </p>
          </div>

          <button
            type="button"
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

export const VehicleCardList = ({ vehicle }: { vehicle: any }) => {
  const router = useRouter();
  const location = useLocation();
  const { t } = useTranslate("vehicle");
  const { selectedCurrency } = useListCurrency();

  const searchParams = new URLSearchParams(location.search);
  const company = searchParams.get("company") || "";
  const vehicleSearchState = searchParams.get("vehicleSearchState") || "";
  const supplierGUID = vehicle?.strSupplierGUID || vehicle?.strVehicleGUID;

  const openDetail = () =>
    router.pushQuery(
      paths.shop.vehicle.detail,
      {
        ...(company ? { company } : {}),
        ...(supplierGUID ? { vehicleId: supplierGUID } : {}),
        ...(vehicleSearchState ? { vehicleSearchState } : {}),
      },
      { item: vehicle },
    );

  const priceDisplay = formatVehiclePrice(
    vehicle?.dblPriceFrom,
    selectedCurrency?.label,
  );

  return (
    <div className="group flex flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm transition-all duration-300 hover:shadow-md sm:flex-row">
      {/* IMAGE */}
      <div
        onClick={openDetail}
        className="h-[190px] w-full shrink-0 cursor-pointer overflow-hidden bg-gray-100 sm:w-[270px]"
      >
        <img
          src={getVehicleImageSrc(vehicle?.strSupplierImage)}
          alt={isValidValue(vehicle?.strSupplierName)}
          onError={(e) => {
            e.currentTarget.onerror = null;
            e.currentTarget.src = imgDefault;
          }}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
      </div>

      {/* CONTENT */}
      <div className="flex flex-1 items-stretch justify-between p-5">
        <div className="flex flex-1 flex-col">
          <h3
            onClick={openDetail}
            className="mb-3 cursor-pointer text-[18px] font-bold uppercase leading-tight text-[#0f172a] hover:text-[#2566b0]"
          >
            {isValidValue(vehicle?.strSupplierName)}
          </h3>

          <div className="mb-3 flex items-center gap-2 text-[14px] text-gray-600">
            <CarFront size={15} className="shrink-0 text-gray-400" />
            <span>{t("vehicle")}</span>
          </div>

          <div className="flex items-start gap-2 text-[14px] text-gray-600">
            <MapPin size={15} className="mt-0.5 shrink-0 text-gray-400" />
            <span className="leading-relaxed">
              {isValidValue(vehicle?.strSupplierAddr)}
            </span>
          </div>

          <div className="mt-auto pt-5">
            <p className="mb-1 text-[13px] text-gray-500">{t("priceFrom")}</p>
            <p
              className={`text-[32px] font-bold leading-none ${
                priceDisplay === "N/A" ? "text-gray-400" : "text-[#2563eb]"
              }`}
            >
              {priceDisplay}
            </p>
          </div>
        </div>

        <div className="ml-6 flex min-w-[140px] flex-col items-end justify-between">
          <div className="flex items-center">
            {[...Array(5)].map((_, i) => (
              <Star
                key={i}
                size={16}
                className={
                  i < (Number(vehicle?.intEasiaCateID) || 0)
                    ? "fill-orange-400 text-orange-400"
                    : "text-gray-300"
                }
              />
            ))}
          </div>

          <button
            type="button"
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

export const VehicleItineraryCard = ({
  itinerary,
  priceList = [],
}: {
  itinerary: any;
  priceList?: any[];
}) => {
  const router = useRouter();
  const location = useLocation();
  const { t } = useTranslate("vehicle");
  const { selectedCurrency } = useListCurrency();

  const searchParams = new URLSearchParams(location.search);
  const company = searchParams.get("company") || "";
  const vehicleSearchState = searchParams.get("vehicleSearchState") || "";
  const supplierGUID = itinerary?.strSupplierGUID;

  const matchedCarPrices = (priceList || []).filter(
    (priceItem: any) =>
      (priceItem?.strRefSupplierMappingPriceGUID || "").toLowerCase() ===
      (itinerary?.strSupplierMappingPriceGUID || "").toLowerCase(),
  );

  const lowestPrice = matchedCarPrices.reduce((min: number | null, item: any) => {
    const val = Number(item?.dblPrice ?? item?.dblUnitPrice);
    if (Number.isNaN(val) || val <= 0) return min;
    return min === null ? val : Math.min(min, val);
  }, null as number | null);

  const fallbackPrice = lowestPrice ?? itinerary?.dblPriceFrom ?? itinerary?.dblPrice;
  const priceDisplay = formatVehiclePrice(fallbackPrice, selectedCurrency?.label);

  const openDetail = () =>
    router.pushQuery(
      paths.shop.vehicle.detail,
      {
        ...(company ? { company } : {}),
        ...(supplierGUID ? { vehicleId: supplierGUID } : {}),
        ...(vehicleSearchState ? { vehicleSearchState } : {}),
      },
      { item: itinerary },
    );

  return (
    <div className="flex flex-col justify-between gap-4 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm transition-all duration-300 hover:shadow-md sm:flex-row sm:items-center">
      <div className="min-w-0 flex-1 space-y-2">
        <h3
          onClick={openDetail}
          className="cursor-pointer text-[17px] font-bold text-[#0f172a] hover:text-[#2566b0]"
        >
          {isValidValue(itinerary?.strItineraryName)}
        </h3>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-gray-600">
          <span className="inline-flex items-center gap-1.5 font-medium">
            <CarFront size={15} className="shrink-0 text-[#2566b0]" />
            {isValidValue(itinerary?.strSupplierName)}
          </span>
          {Number(itinerary?.intDuration) > 0 && (
            <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-[#2566b0]">
              {t("days", { count: Number(itinerary.intDuration) })}
            </span>
          )}
        </div>

        {matchedCarPrices.length > 0 && (
          <div className="flex flex-wrap gap-1.5 pt-1">
            {matchedCarPrices.slice(0, 5).map((car: any, idx: number) => (
              <span
                key={car?.strItemTypeGUID || idx}
                className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs text-slate-600"
              >
                {isValidValue(car?.strItemTypeName)}
              </span>
            ))}
          </div>
        )}
      </div>

      <div className="flex shrink-0 items-center justify-between gap-4 sm:flex-col sm:items-end">
        <div className="text-left sm:text-right">
          <p className="text-xs text-gray-500">{t("priceFrom")}</p>
          <p
            className={`text-2xl font-bold leading-tight ${
              priceDisplay === "N/A" ? "text-gray-400" : "text-[#2563eb]"
            }`}
          >
            {priceDisplay}
          </p>
        </div>

        <button
          type="button"
          onClick={openDetail}
          className="cursor-pointer rounded-xl bg-[#2563eb] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#1d4ed8]"
        >
          {t("viewDetails")}
        </button>
      </div>
    </div>
  );
};

const VehicleList = () => {
  const { t } = useTranslate("vehicle");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(12);
  const listRef = useRef<HTMLElement>(null);

  const [filters, setFilters] = useState({
    page: 1,
    pageSize: 12,
  });

  useEffect(() => {
    setFilters({ page, pageSize });
  }, [page, pageSize]);

  const { vehicleData, totalRecords, totalPages, vehicleLoading, vehicleError } =
    useListVehicle(filters);

  const handlePageChange = (newPage: number) => {
    setPage(newPage);
    listRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <section ref={listRef} className="mx-auto max-w-7xl bg-white p-6">
      {/* HEADER */}
      <div className="mb-8 flex items-center justify-between">
        <h2 className="text-2xl font-bold text-gray-800">
          {t("exploreTransport")}
        </h2>

        <div className="flex items-center gap-3 rounded-lg border border-gray-200 bg-white p-1.5 shadow-sm">
          <span className="ml-2 text-sm text-gray-500">
            {t("displayMode")}
          </span>

          <button
            type="button"
            onClick={() => setViewMode("grid")}
            className={`cursor-pointer rounded-md p-1.5 transition-all ${
              viewMode === "grid"
                ? "bg-blue-600 text-white shadow-sm"
                : "text-gray-400 hover:bg-gray-100"
            }`}
          >
            <LayoutGrid size={18} />
          </button>

          <button
            type="button"
            onClick={() => setViewMode("list")}
            className={`cursor-pointer rounded-md p-1.5 transition-all ${
              viewMode === "list"
                ? "bg-blue-600 text-white shadow-sm"
                : "text-gray-400 hover:bg-gray-100"
            }`}
          >
            <List size={18} />
          </button>
        </div>
      </div>

      {/* LOADING */}
      {vehicleLoading && (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <VehicleCardSkeleton key={idx} />
          ))}
        </div>
      )}

      {/* ERROR */}
      {vehicleError && (
        <div className="py-16 text-center text-red-500">{t("noData")}</div>
      )}

      {/* CONTENT */}
      {!vehicleLoading && !vehicleError && (
        <>
          {vehicleData.length > 0 ? (
            <div
              className={
                viewMode === "grid"
                  ? "grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3"
                  : "flex flex-col gap-5"
              }
            >
              {vehicleData.map((vehicle: any) =>
                viewMode === "grid" ? (
                  <VehicleCardGrid
                    key={vehicle?.strVehicleGUID || vehicle?.strSupplierGUID}
                    vehicle={vehicle}
                  />
                ) : (
                  <VehicleCardList
                    key={vehicle?.strVehicleGUID || vehicle?.strSupplierGUID}
                    vehicle={vehicle}
                  />
                ),
              )}
            </div>
          ) : (
            <div className="py-16 text-center text-gray-500">{t("noData")}</div>
          )}

          {totalRecords > 0 && (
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
        </>
      )}
    </section>
  );
};

export default VehicleList;

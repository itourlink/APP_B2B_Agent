import { useMemo, useRef, useState } from "react";
import { LayoutGrid, List, MapPin, Star, UtensilsCrossed, X } from "lucide-react";
import { useLocation } from "react-router-dom";

import imgDefault from "@/assets/images/default-image.jpg";
import { useListCurrency } from "@/components/currency/useListCurrency";
import Pagination from "@/components/pagination/pagination";
import { useListRestaurant } from "@/hooks/actions/useRestaurant";
import { useTranslate } from "@/locales";
import { useRouter } from "@/routes/hooks/use-router";
import { paths } from "@/routes/paths";
import { getUrlImage } from "@/utils/format-image";
import { isValidValue } from "@/utils/utilts";

import {
  RESTAURANT_SEARCH_PARAM,
  formatPriceOrNA,
  parseSearchState,
} from "../utils/restaurant-utils";

const getImageSrc = (img?: unknown) =>
  typeof img === "string" && isValidValue(img) !== "---"
    ? getUrlImage(img)
    : imgDefault;

const StarRating = ({ value, size = 14 }: { value: unknown; size?: number }) => (
  <div className="flex items-center">
    {[...Array(5)].map((_, i) => (
      <Star
        key={i}
        size={size}
        className={
          i < (Number(value) || 0)
            ? "fill-orange-400 text-orange-400"
            : "text-gray-300"
        }
      />
    ))}
  </div>
);

const useOpenDetail = (restaurant: any) => {
  const router = useRouter();
  const location = useLocation();
  const searchParams = new URLSearchParams(location.search);
  const company = searchParams.get("company") || "";
  const searchState = searchParams.get(RESTAURANT_SEARCH_PARAM) || "";

  return () =>
    router.pushQuery(
      paths.shop.restaurant.detail,
      {
        ...(company ? { company } : {}),
        ...(restaurant?.strSupplierGUID
          ? { restaurantId: restaurant.strSupplierGUID }
          : {}),
        ...(searchState ? { [RESTAURANT_SEARCH_PARAM]: searchState } : {}),
      },
      { item: restaurant },
    );
};

/* ─────────────────────────────────────────────────────────── */
/* GRID CARD */
/* ─────────────────────────────────────────────────────────── */

export const RestaurantCardGrid = ({ restaurant }: { restaurant: any }) => {
  const { t } = useTranslate("restaurant");
  const { selectedCurrency } = useListCurrency();
  const openDetail = useOpenDetail(restaurant);
  const priceDisplay = formatPriceOrNA(
    restaurant?.dblPriceFrom,
    selectedCurrency?.label,
  );

  return (
    <div className="group flex h-full flex-col overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm transition-all duration-300 hover:shadow-md">
      <div
        onClick={openDetail}
        className="relative h-44 cursor-pointer overflow-hidden bg-gray-100"
      >
        <img
          src={getImageSrc(restaurant?.strSupplierImage)}
          alt={isValidValue(restaurant?.strSupplierName)}
          onError={(e) => {
            e.currentTarget.onerror = null;
            e.currentTarget.src = imgDefault;
          }}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
        />
      </div>

      <div className="flex flex-grow flex-col p-4">
        <h3
          onClick={openDetail}
          title={isValidValue(restaurant?.strSupplierName)}
          className="mb-4 line-clamp-2 h-12 cursor-pointer text-[15px] font-bold uppercase leading-tight text-gray-800 hover:text-[#2566b0]"
        >
          {isValidValue(restaurant?.strSupplierName)}
        </h3>

        <div className="mb-4 space-y-2.5 text-[13px] text-gray-600">
          <div className="flex items-center gap-2">
            <UtensilsCrossed size={14} className="shrink-0 text-gray-400" />
            <span>{t("restaurant")}</span>
            <div className="ml-1">
              <StarRating value={restaurant?.intEasiaCateID} />
            </div>
          </div>

          <div className="flex items-start gap-2">
            <MapPin size={14} className="mt-0.5 shrink-0 text-gray-400" />
            <span className="line-clamp-2 leading-relaxed">
              {isValidValue(restaurant?.strSupplierAddr) !== "---"
                ? restaurant.strSupplierAddr
                : t("updating")}
            </span>
          </div>
        </div>

        <div className="mt-auto flex items-end justify-between border-t border-gray-100 pt-4">
          <div>
            <p className="mb-0.5 text-[11px] text-gray-500">{t("priceFrom")}</p>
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

/* ─────────────────────────────────────────────────────────── */
/* LIST CARD */
/* ─────────────────────────────────────────────────────────── */

export const RestaurantCardList = ({ restaurant }: { restaurant: any }) => {
  const { t } = useTranslate("restaurant");
  const { selectedCurrency } = useListCurrency();
  const openDetail = useOpenDetail(restaurant);
  const priceDisplay = formatPriceOrNA(
    restaurant?.dblPriceFrom,
    selectedCurrency?.label,
  );

  return (
    <div className="group flex flex-col overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm transition-all duration-300 hover:shadow-md md:flex-row">
      <div
        onClick={openDetail}
        className="h-52 w-full shrink-0 cursor-pointer overflow-hidden bg-gray-100 md:h-auto md:min-h-[190px] md:w-[300px]"
      >
        <img
          src={getImageSrc(restaurant?.strSupplierImage)}
          alt={isValidValue(restaurant?.strSupplierName)}
          onError={(e) => {
            e.currentTarget.onerror = null;
            e.currentTarget.src = imgDefault;
          }}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
      </div>

      <div className="flex flex-1 flex-col justify-between gap-4 p-5 md:flex-row">
        <div className="flex flex-1 flex-col">
          <h3
            onClick={openDetail}
            className="mb-3 cursor-pointer text-lg font-bold uppercase leading-tight text-gray-800 hover:text-[#2566b0]"
          >
            {isValidValue(restaurant?.strSupplierName)}
          </h3>

          <div className="mb-3 flex items-center gap-2 text-sm text-gray-600">
            <UtensilsCrossed size={15} className="shrink-0 text-gray-400" />
            <span>{t("restaurant")}</span>
            <div className="ml-1">
              <StarRating value={restaurant?.intEasiaCateID} />
            </div>
          </div>

          <div className="flex items-start gap-2 text-sm text-gray-600">
            <MapPin size={15} className="mt-0.5 shrink-0 text-gray-400" />
            <span className="leading-relaxed">
              {isValidValue(restaurant?.strSupplierAddr) !== "---"
                ? restaurant.strSupplierAddr
                : t("updating")}
            </span>
          </div>
        </div>

        <div className="flex min-w-[180px] flex-col items-start justify-between gap-4 md:items-end">
          <div className="md:text-right">
            <p className="mb-1 text-xs text-gray-500">{t("priceFrom")}</p>
            <p
              className={`text-2xl font-bold leading-none ${
                priceDisplay === "N/A" ? "text-gray-400" : "text-[#2563eb]"
              }`}
            >
              {priceDisplay}
            </p>
          </div>

          <button
            type="button"
            onClick={openDetail}
            className="cursor-pointer rounded-lg bg-[#2566b0] px-5 py-2.5 text-sm font-semibold text-white transition-all hover:bg-[#1e5492]"
          >
            {t("viewDetails")}
          </button>
        </div>
      </div>
    </div>
  );
};

/* ─────────────────────────────────────────────────────────── */
/* SKELETON */
/* ─────────────────────────────────────────────────────────── */

const RestaurantSkeleton = () => (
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

/* ─────────────────────────────────────────────────────────── */
/* MAIN */
/* ─────────────────────────────────────────────────────────── */

export const RestaurantList = () => {
  const { t } = useTranslate("restaurant");
  const router = useRouter();
  const location = useLocation();
  const listRef = useRef<HTMLElement>(null);

  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [pageSize, setPageSize] = useState(12);

  const searchState = useMemo(
    () => parseSearchState(location.search),
    [location.search],
  );
  const hasSearch = Boolean(searchState.locationCode || searchState.supplierName);

  // The page is tied to the search criteria: new criteria start at page 1
  const searchSignature = `${searchState.locationCode ?? ""}|${searchState.supplierName ?? ""}`;
  const [pageState, setPageState] = useState({ signature: searchSignature, page: 1 });
  const page = pageState.signature === searchSignature ? pageState.page : 1;
  const setPage = (nextPage: number) =>
    setPageState({ signature: searchSignature, page: nextPage });

  const {
    restaurantData,
    totalRecords,
    totalPages,
    restaurantLoading,
    restaurantError,
  } = useListRestaurant({
    page,
    pageSize,
    strFilterLocationCode: searchState.locationCode,
    strFilterSupplierName: searchState.supplierName,
    dtmDateStart: searchState.date,
    tblsReturn: "[0]",
  });

  const handlePageChange = (newPage: number) => {
    setPage(newPage);
    listRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const clearSearch = () => {
    const company = new URLSearchParams(location.search).get("company") || "";
    router.pushQuery(
      paths.shop.restaurant.list,
      company ? { company } : undefined,
    );
  };

  return (
    <section ref={listRef} className="mx-auto max-w-7xl bg-white p-8">
      {/* HEADER */}
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">
            {hasSearch ? t("searchResults") : t("exploreRestaurants")}
          </h2>

          {hasSearch && (
            <div className="mt-2 flex items-center gap-2 text-sm text-gray-500">
              <span>
                {t("resultsFor")}{" "}
                <strong className="text-gray-700">
                  "{searchState.keyword}"
                </strong>
                {!restaurantLoading && ` (${totalRecords})`}
              </span>
              <button
                type="button"
                onClick={clearSearch}
                className="flex cursor-pointer items-center gap-1 rounded-full border border-gray-200 px-2 py-0.5 text-xs text-gray-600 hover:bg-gray-50"
              >
                <X size={12} />
                {t("clearSearch")}
              </button>
            </div>
          )}
        </div>

        <div className="flex items-center gap-3 rounded-lg border border-gray-200 bg-gray-50 p-1">
          <span className="ml-2 text-[12px] text-gray-500">
            {t("displayMode")}
          </span>
          <div className="flex gap-1">
            <button
              type="button"
              onClick={() => setViewMode("grid")}
              className={`cursor-pointer rounded-md p-1.5 transition-all ${
                viewMode === "grid"
                  ? "bg-[#2566b0] text-white shadow-sm"
                  : "text-gray-400 hover:bg-gray-200"
              }`}
            >
              <LayoutGrid size={16} />
            </button>
            <button
              type="button"
              onClick={() => setViewMode("list")}
              className={`cursor-pointer rounded-md p-1.5 transition-all ${
                viewMode === "list"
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
      {restaurantLoading && (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {[...Array(8)].map((_, i) => (
            <RestaurantSkeleton key={i} />
          ))}
        </div>
      )}

      {/* ERROR */}
      {!restaurantLoading && restaurantError && (
        <div className="py-20 text-center text-red-500">
          {t("cannotLoadRestaurantList")}
        </div>
      )}

      {/* DATA */}
      {!restaurantLoading && !restaurantError && (
        <div
          className={
            viewMode === "grid"
              ? "grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4"
              : "flex flex-col gap-4"
          }
        >
          {restaurantData.length > 0 ? (
            restaurantData.map((restaurant: any, index: number) =>
              viewMode === "grid" ? (
                <RestaurantCardGrid
                  key={restaurant?.strSupplierGUID || index}
                  restaurant={restaurant}
                />
              ) : (
                <RestaurantCardList
                  key={restaurant?.strSupplierGUID || index}
                  restaurant={restaurant}
                />
              ),
            )
          ) : (
            <div className="col-span-full py-16 text-center">
              <h3 className="text-lg font-semibold text-gray-700">
                {t("noRestaurants")}
              </h3>
              <p className="mt-1 text-sm text-gray-500">
                {t("noMatchingData")}
              </p>
            </div>
          )}
        </div>
      )}

      {!restaurantLoading && !restaurantError && totalRecords > 0 && (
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

export default RestaurantList;

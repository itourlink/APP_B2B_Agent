import { useEffect, useRef, useState } from "react";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Filter,
  LayoutGrid,
  List,
  MapPin,
  RefreshCcw,
  Star,
  X,
} from "lucide-react";
import { format } from "date-fns";
import ReactSlider from "react-slider";

import imgDefault from "@/assets/images/default-image.jpg";
import { useListCurrency } from "@/components/currency/useListCurrency";
import { DatePopup } from "@/components/generic-filter/date-popup";
import { useListGuideFee } from "@/hooks/actions/useGuideFee";
import { useListSQLData } from "@/hooks/actions/useSql";
import { useTranslate } from "@/locales";
import { useRouter } from "@/routes/hooks/use-router";
import { paths } from "@/routes/paths";
import { getUrlImage } from "@/utils/format-image";
import { fCurrency } from "@/utils/format-number";
import { GuideFeeSearch } from "./guide-fee-search";

const formatPriceFrom = (price: unknown, currency?: string) =>
  Number(price) > 0 ? fCurrency(Number(price), currency) : "N/A";

const getGuidePriceFrom = (guide: any) =>
  Number(guide?.dblPriceFrom) > 0
    ? guide.dblPriceFrom
    : guide?.dblMaxPriceFrom;

const useNavigateToGuideDetail = () => {
  const router = useRouter();
  return (guide: any) => {
    const company = new URLSearchParams(window.location.search).get("company");
    router.pushQuery(
      paths.shop.guide.detail,
      {
        ...(company ? { company } : {}),
        ...(guide?.strSupplierGUID
          ? { supplierGuid: guide.strSupplierGUID }
          : {}),
      },
      { item: guide },
    );
  };
};

/* ───────────────────────────────────────── */
/* GRID CARD */
/* ───────────────────────────────────────── */

export const GuideCardGrid = ({ guide }: { guide: any }) => {
  const navigateToDetail = useNavigateToGuideDetail();
  const { t } = useTranslate("guide");
  const { selectedCurrency } = useListCurrency();

  const handleNavigate = () => {
    navigateToDetail(guide);
  };

  return (
    <div className="group flex h-full flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm transition-all duration-300 hover:shadow-md">
      {/* IMAGE */}
      <div
        onClick={handleNavigate}
        className="relative h-52 cursor-pointer overflow-hidden bg-gray-100"
      >
        <img
          src={
            guide?.strSupplierImage
              ? getUrlImage(guide.strSupplierImage)
              : imgDefault
          }
          alt={guide?.strSupplierName || "Guide fee"}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
        />
      </div>

      {/* CONTENT */}
      <div className="flex flex-grow flex-col p-4">
        <h3
          onClick={handleNavigate}
          className="mb-3 line-clamp-2 min-h-[48px] cursor-pointer text-[15px] font-bold uppercase leading-tight text-[#0f172a] transition-colors hover:text-[#2566b0]"
        >
          {guide?.strSupplierName || "---"}
        </h3>

        {/* STAR */}
        <div className="mb-3 flex items-center gap-0.5">
          {[...Array(5)].map((_, i) => (
            <Star
              key={i}
              size={14}
              className={
                i < (guide?.intEasiaCateID || 0)
                  ? "fill-orange-400 text-orange-400"
                  : "text-gray-300"
              }
            />
          ))}
        </div>

        {/* ADDRESS */}
        <div className="mb-4 flex items-start gap-2 text-[13px] text-gray-600">
          <MapPin size={14} className="mt-0.5 shrink-0 text-gray-400" />
          <span className="line-clamp-2 leading-relaxed">
            {guide?.strSupplierAddr || t("updating")}
          </span>
        </div>

        {/* TAG */}
        <div className="mb-4">
          <span className="rounded-full bg-blue-50 px-3 py-1 text-[11px] font-medium text-blue-700">
            {guide?.tag || t("guideFee")}
          </span>
        </div>

        {/* FOOTER */}
        <div className="mt-auto flex items-end justify-between border-t border-gray-100 pt-4">
          <div>
            <p className="mb-1 text-[11px] text-gray-500">{t("priceFrom")}</p>
            <p className="text-xl font-bold leading-none text-[#2563eb]">
              {formatPriceFrom(getGuidePriceFrom(guide), selectedCurrency?.label)}
            </p>
          </div>

          <button
            type="button"
            onClick={handleNavigate}
            className="cursor-pointer rounded-lg border border-blue-200 px-3 py-1.5 text-xs font-medium text-[#2566b0] transition-all hover:border-blue-600 hover:bg-blue-50"
          >
            {t("viewDetails")}
          </button>
        </div>
      </div>
    </div>
  );
};

/* ───────────────────────────────────────── */
/* LIST CARD */
/* ───────────────────────────────────────── */

export const GuideCardList = ({ guide }: { guide: any }) => {
  const navigateToDetail = useNavigateToGuideDetail();
  const { t } = useTranslate("guide");
  const { selectedCurrency } = useListCurrency();

  const handleNavigate = () => {
    navigateToDetail(guide);
  };

  return (
    <div className="group flex flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm transition-all duration-300 hover:shadow-md md:flex-row">
      {/* IMAGE */}
      <div
        onClick={handleNavigate}
        className="h-[210px] w-full shrink-0 cursor-pointer overflow-hidden bg-gray-100 md:w-[320px]"
      >
        <img
          src={
            guide?.strSupplierImage
              ? getUrlImage(guide.strSupplierImage)
              : imgDefault
          }
          alt={guide?.strSupplierName || "Guide fee"}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
      </div>

      {/* CONTENT */}
      <div className="flex flex-1 flex-col justify-between gap-4 p-5 md:flex-row md:items-stretch">
        <div className="flex flex-1 flex-col">
          <h3
            onClick={handleNavigate}
            className="mb-3 cursor-pointer text-[20px] font-bold uppercase leading-tight text-[#0f172a] transition-colors hover:text-[#2566b0]"
          >
            {guide?.strSupplierName || "---"}
          </h3>

          <div className="flex items-start gap-2 text-[14px] text-gray-600">
            <MapPin size={15} className="mt-0.5 shrink-0 text-gray-400" />
            <span className="leading-relaxed">
              {guide?.strSupplierAddr || t("updating")}
            </span>
          </div>

          <div className="mt-4">
            <span className="rounded-full bg-blue-50 px-3 py-1 text-[11px] font-medium text-blue-700">
              {guide?.tag || t("guideFee")}
            </span>
          </div>

          <div className="mt-auto pt-5">
            <p className="mb-1 text-[13px] text-gray-500">{t("priceFrom")}</p>
            <p className="text-[32px] font-bold leading-none text-[#2563eb] md:text-[38px]">
              {formatPriceFrom(getGuidePriceFrom(guide), selectedCurrency?.label)}
            </p>
          </div>
        </div>

        <div className="flex min-w-[180px] flex-row items-center justify-between md:ml-6 md:flex-col md:items-end">
          <div className="flex items-center">
            {[...Array(5)].map((_, i) => (
              <Star
                key={i}
                size={16}
                className={
                  i < (guide?.intEasiaCateID || 0)
                    ? "fill-orange-400 text-orange-400"
                    : "text-gray-300"
                }
              />
            ))}
          </div>

          <button
            type="button"
            onClick={handleNavigate}
            className="cursor-pointer rounded-xl bg-[#2563eb] px-6 py-3 text-sm font-semibold text-white transition-all hover:bg-[#1d4ed8]"
          >
            {t("viewDetails")}
          </button>
        </div>
      </div>
    </div>
  );
};

/* ───────────────────────────────────────── */
/* MAIN */
/* ───────────────────────────────────────── */

const GuideFeeList = () => {
  const { t } = useTranslate("guide");
  const navigateToDetail = useNavigateToGuideDetail();
  const { selectedCurrency } = useListCurrency();

  const [page, setPage] = useState(1);
  const pageSize = 12;
  const [viewMode, setViewMode] = useState<"list" | "grid">("grid");

  // Filter states (matching legacy module-src-rtl GetTabSupplier)
  const [draftSupplierName, setDraftSupplierName] = useState("");
  const [draftDateStart, setDraftDateStart] = useState<Date | null>(null);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const datePickerRef = useRef<HTMLDivElement>(null);

  const [draftStarIds, setDraftStarIds] = useState<string[]>([]);
  const [priceBounds, setPriceBounds] = useState<[number, number]>([0, 0]);
  const [draftPriceRange, setDraftPriceRange] = useState<[number, number]>([
    0, 0,
  ]);

  const [appliedFilters, setAppliedFilters] = useState<{
    strFilterSupplierName: string | null;
    strListEasiaCateID: string | null;
    strPriceFromRange: string | null;
    dtmDateStart: string | null;
  }>({
    strFilterSupplierName: null,
    strListEasiaCateID: null,
    strPriceFromRange: null,
    dtmDateStart: null,
  });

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

  // Star rating options from CM37 (same SQL config as legacy module-src-rtl.js)
  const { ctData: starOptionsRaw = [] } = useListSQLData({
    strTableName: "CM37",
    strFeildSelect: "CM37_EasiaCateID AS intID,CM37_EasiaCateName AS strName",
    strWhere: "WHERE IsActive = 1 AND IsHotel = 1",
  });
  const starOptions: { intID: number; strName: string }[] = Array.isArray(
    starOptionsRaw?.[0],
  )
    ? starOptionsRaw[0]
    : starOptionsRaw;

  const {
    guideFeeData: guideData = [],
    totalPages,
    guideFeeLoading,
  } = useListGuideFee({
    page,
    pageSize,
    strFilterSupplierName: appliedFilters.strFilterSupplierName,
    strListEasiaCateID: appliedFilters.strListEasiaCateID,
    strPriceFromRange: appliedFilters.strPriceFromRange,
    dtmDateStart: appliedFilters.dtmDateStart,
  });

  // Update price slider max from API response
  useEffect(() => {
    const apiMax = Number(guideData?.[0]?.dblMaxPriceFrom ?? 0);
    if (apiMax > 0 && priceBounds[1] === 0) {
      setPriceBounds([0, apiMax]);
      setDraftPriceRange([0, apiMax]);
    }
  }, [guideData, priceBounds]);

  // Legacy auto-redirect when list has exactly 1 supplier (module-home.js)
  useEffect(() => {
    const hasActiveFilter = Boolean(
      appliedFilters.strFilterSupplierName ||
        appliedFilters.strListEasiaCateID ||
        appliedFilters.strPriceFromRange ||
        appliedFilters.dtmDateStart,
    );
    if (guideFeeLoading || hasActiveFilter || page !== 1) return;
    if (guideData.length === 1 && guideData[0]?.strSupplierGUID) {
      if (!sessionStorage.getItem("chkOneVal_GuideFee")) {
        sessionStorage.setItem("chkOneVal_GuideFee", "true");
        navigateToDetail(guideData[0]);
      }
    }
  }, [guideData, guideFeeLoading, appliedFilters, page, navigateToDetail]);

  const handleToggleStar = (id: string) => {
    setDraftStarIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const handleApplyFilters = () => {
    setPage(1);
    const hasPriceChange =
      priceBounds[1] > 0 &&
      (draftPriceRange[0] > priceBounds[0] ||
        draftPriceRange[1] < priceBounds[1]);

    setAppliedFilters({
      strFilterSupplierName: draftSupplierName.trim() || null,
      strListEasiaCateID: draftStarIds.length ? draftStarIds.join(",") : null,
      strPriceFromRange: hasPriceChange
        ? `${draftPriceRange[0]},${draftPriceRange[1]}`
        : null,
      dtmDateStart: draftDateStart
        ? format(draftDateStart, "yyyy-MM-dd")
        : null,
    });
  };

  const handleResetFilters = () => {
    setPage(1);
    setDraftSupplierName("");
    setDraftDateStart(null);
    setDraftStarIds([]);
    setDraftPriceRange([priceBounds[0], priceBounds[1]]);
    setAppliedFilters({
      strFilterSupplierName: null,
      strListEasiaCateID: null,
      strPriceFromRange: null,
      dtmDateStart: null,
    });
  };

  return (
    <section className="mx-auto min-h-screen max-w-7xl bg-gray-50 p-6">
      {/* SEARCH BAR */}
      <div className="mb-8">
        <GuideFeeSearch />
      </div>

      {/* HEADER */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <h2 className="text-2xl font-bold text-gray-800">{t("guideFee")}</h2>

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
              aria-label="Grid view"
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
              aria-label="List view"
            >
              <List size={16} />
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* LEFT FILTER SIDEBAR */}
        <aside className="lg:col-span-3">
          <div className="space-y-5 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
            {/* SUPPLIER NAME */}
            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-700">
                {t("supplierName")}
              </label>
              <input
                value={draftSupplierName}
                onChange={(e) => setDraftSupplierName(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleApplyFilters()}
                placeholder={t("supplierName")}
                className="h-[38px] w-full rounded-lg border border-gray-300 px-3 text-sm focus:border-[#2566b0] focus:outline-none"
              />
            </div>

            {/* START DATE */}
            <div className="relative" ref={datePickerRef}>
              <label className="mb-1.5 block text-sm font-medium text-gray-700">
                {t("departureDate")}
              </label>
              <button
                type="button"
                onClick={() => setShowDatePicker((prev) => !prev)}
                className="flex h-[38px] w-full cursor-pointer items-center justify-between rounded-lg border border-gray-300 bg-white px-3 text-left text-sm"
              >
                <span
                  className={draftDateStart ? "text-gray-800" : "text-gray-400"}
                >
                  {draftDateStart
                    ? format(draftDateStart, "dd/MM/yyyy")
                    : "dd/mm/yyyy"}
                </span>
                <div className="flex items-center gap-1.5 text-gray-400">
                  {draftDateStart && (
                    <span
                      role="button"
                      tabIndex={0}
                      onClick={(e) => {
                        e.stopPropagation();
                        setDraftDateStart(null);
                      }}
                      className="hover:text-gray-600"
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
                    value={draftDateStart}
                    compact
                    onApply={(date) => {
                      setDraftDateStart(date);
                      setShowDatePicker(false);
                    }}
                  />
                </div>
              )}
            </div>

            {/* STAR RATING (CM37) */}
            {starOptions.length > 0 && (
              <div>
                <p className="mb-2 text-sm font-medium text-gray-700">
                  {t("starRating")}
                </p>
                <div className="space-y-1.5">
                  {starOptions.map((opt) => {
                    const idStr = String(opt.intID);
                    return (
                      <label
                        key={idStr}
                        className="flex cursor-pointer items-center gap-2 text-sm text-gray-600"
                      >
                        <input
                          type="checkbox"
                          checked={draftStarIds.includes(idStr)}
                          onChange={() => handleToggleStar(idStr)}
                          className="rounded border-gray-300 text-[#2566b0]"
                        />
                        <span>{opt.strName}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            )}

            {/* PRICE RANGE */}
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">
                {t("price")}
              </label>
              <ReactSlider
                className="relative flex h-5 w-full items-center"
                thumbClassName="h-4 w-4 cursor-pointer rounded-full border-2 border-[#2566b0] bg-white shadow focus:outline-none"
                trackClassName="h-1.5 rounded-full bg-gray-200"
                min={priceBounds[0]}
                max={Math.max(priceBounds[1], 1)}
                value={draftPriceRange}
                disabled={priceBounds[1] <= 0}
                onChange={(val: number | readonly number[]) =>
                  setDraftPriceRange(val as [number, number])
                }
              />
              <div className="mt-1 flex justify-between text-xs text-gray-600">
                <span>
                  {fCurrency(draftPriceRange[0], selectedCurrency?.label)}
                </span>
                <span>
                  {fCurrency(draftPriceRange[1], selectedCurrency?.label)}
                </span>
              </div>
            </div>

            {/* ACTIONS */}
            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={handleApplyFilters}
                className="flex flex-1 cursor-pointer items-center justify-center gap-1 rounded-lg bg-[#1b4998] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#163d80]"
              >
                <Filter className="h-4 w-4" />
                {t("filter")}
              </button>
              <button
                type="button"
                onClick={handleResetFilters}
                className="flex cursor-pointer items-center justify-center gap-1 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-700 hover:bg-gray-50"
                title={t("reset")}
              >
                <RefreshCcw className="h-4 w-4" />
              </button>
            </div>
          </div>
        </aside>

        {/* RIGHT RESULTS */}
        <div className="lg:col-span-9">
          {guideFeeLoading ? (
            <div
              className={
                viewMode === "grid"
                  ? "grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3"
                  : "flex flex-col gap-5"
              }
            >
              {[...Array(6)].map((_, idx) => (
                <div
                  key={idx}
                  className="h-80 animate-pulse rounded-2xl border border-gray-200 bg-white"
                />
              ))}
            </div>
          ) : guideData.length === 0 ? (
            <div className="rounded-2xl border border-gray-200 bg-white p-12 text-center text-gray-500">
              {t("noData")}
            </div>
          ) : (
            <div
              className={
                viewMode === "grid"
                  ? "grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3"
                  : "flex flex-col gap-5"
              }
            >
              {guideData.map((guide: any) =>
                viewMode === "grid" ? (
                  <GuideCardGrid key={guide?.strSupplierGUID} guide={guide} />
                ) : (
                  <GuideCardList key={guide?.strSupplierGUID} guide={guide} />
                ),
              )}
            </div>
          )}

          {/* PAGINATION */}
          {totalPages > 1 && (
            <div className="mt-8 flex items-center justify-center gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="flex cursor-pointer items-center gap-1 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-700 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronLeft size={16} />
              </button>

              <span className="px-3 text-sm font-medium text-gray-700">
                {page} / {totalPages}
              </span>

              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="flex cursor-pointer items-center gap-1 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-700 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};

export default GuideFeeList;

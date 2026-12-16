import { useEffect, useMemo, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Filter,
  Home,
  MapPin,
  RotateCcw,
  Star,
  ZoomIn,
} from "lucide-react";
import { Link, useLocation } from "react-router-dom";

import imgDefault from "@/assets/images/default-image.jpg";
import { useListCurrency } from "@/components/currency/useListCurrency";
import PanelPopup from "@/components/popup/panel-popup";
import { TableCore, type ColumnDef } from "@/components/table/table-core";
import {
  useListBoat,
  useListImage,
  useListMappingPrice,
} from "@/hooks/actions/useBoat";
import { useTranslate } from "@/locales";
import { paths } from "@/routes/paths";
import { getUrlImage } from "@/utils/format-image";
import { fCurrency } from "@/utils/format-number";
import { isValidValue } from "@/utils/utilts";

import BoatRequestPopup from "./boat-request-popup";
import BookingForm, { type BoatGuestSelection } from "./booking-form";

const getStartOfToday = () => {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
};

const parseInitialSearchState = (
  searchString: string,
): { departureDate: Date; guest: BoatGuestSelection } => {
  const defaultState = {
    departureDate: new Date(),
    guest: { adults: 1, children: 0, childAges: [] },
  };

  const rawState = new URLSearchParams(searchString).get("boatSearchState");
  if (!rawState) return defaultState;

  try {
    const parsed = JSON.parse(rawState);
    const rawDate = parsed?.filters?.start || parsed?.draftFilters?.dtmDateStart;
    const parsedDate = rawDate ? new Date(rawDate) : null;
    const departureDate =
      parsedDate &&
      !Number.isNaN(parsedDate.getTime()) &&
      parsedDate >= getStartOfToday()
        ? parsedDate
        : new Date();

    const savedGuest = parsed?.filters?.guest || parsed?.filters?.guestRoom;
    const guest: BoatGuestSelection = {
      adults: Number(savedGuest?.adults || parsed?.draftFilters?.intNoAdult) || 1,
      children:
        Number(savedGuest?.children) ||
        (Array.isArray(parsed?.draftFilters?.arrChildren)
          ? parsed.draftFilters.arrChildren.length
          : 0),
      childAges: Array.isArray(savedGuest?.childAges)
        ? savedGuest.childAges
        : Array.isArray(parsed?.draftFilters?.arrChildren)
          ? parsed.draftFilters.arrChildren
          : [],
    };

    return { departureDate, guest };
  } catch {
    return defaultState;
  }
};

const getRowKey = (row: any, index: number) =>
  String(row?.strSupplierMappingPriceGUID || row?.No || index);

const formatPriceOrNA = (value: unknown, currencyLabel?: string) => {
  if (value === null || value === undefined || value === "") return "N/A";
  const amount = Number(value);
  if (Number.isNaN(amount) || amount <= 0) return "N/A";
  return fCurrency(amount, currencyLabel);
};

const BoatDetail = () => {
  const { t } = useTranslate("boat");
  const { selectedCurrency } = useListCurrency();
  const location = useLocation();

  const routeItem = (location.state as any)?.item;
  const searchParams = new URLSearchParams(location.search);
  const companyUrl = searchParams.get("company") || "";
  const boatId =
    routeItem?.strSupplierGUID || searchParams.get("boatId") || undefined;

  const initialSearch = useMemo(
    () => parseInitialSearchState(location.search),
    [location.search],
  );

  // Booking search criteria
  const [departureDate, setDepartureDate] = useState<Date>(
    initialSearch.departureDate,
  );
  const [guest, setGuest] = useState<BoatGuestSelection>(initialSearch.guest);

  // Supplier host & itinerary filter
  const [selectedHostGUID, setSelectedHostGUID] = useState<string>("");
  const [itineraryInput, setItineraryInput] = useState("");
  const [appliedItineraryFilter, setAppliedItineraryFilter] = useState("");

  // Table row quantities & request modal
  const [rowQuantities, setRowQuantities] = useState<Record<string, number>>(
    {},
  );
  const [requestTarget, setRequestTarget] = useState<{
    row: any;
    quantity: number;
  } | null>(null);

  // Fetch boat detail + supplier hosts
  const { boatData, boatLoading, boatError } = useListBoat(
    {
      page: 1,
      pageSize: 1,
      strSupplierGUID: boatId,
      dtmDateStart: departureDate,
      tblsReturn: "[0][1]",
    },
    Boolean(boatId),
  );

  const { imgData, imgLoading, imgError } = useListImage({
    strSupplierGUID: boatId,
  });

  const boat = boatData?.[0]?.[0] ?? null;
  const supplierHosts: any[] = boatData?.[1] ?? [];

  // Default to the first supplier host once loaded
  useEffect(() => {
    if (!selectedHostGUID && supplierHosts.length > 0) {
      setSelectedHostGUID(supplierHosts[0]?.strCompanyOwnerGUID || "");
    }
  }, [selectedHostGUID, supplierHosts]);

  const activeHost = useMemo(
    () =>
      supplierHosts.find(
        (host) =>
          (host?.strCompanyOwnerGUID || "").toUpperCase() ===
          selectedHostGUID.toUpperCase(),
      ) ??
      supplierHosts[0] ??
      null,
    [supplierHosts, selectedHostGUID],
  );

  const totalPax = guest.adults + guest.children;

  // Fetch itinerary mapping prices
  const { mpData, mpLoading } = useListMappingPrice(
    {
      strSupplierGUID: boatId,
      strCompanyOwnerGUID: activeHost?.strCompanyOwnerGUID || null,
      strPriceLevelGUID: activeHost?.strPriceLevelGUID || null,
      dtmDateStart: departureDate,
      strFilterItineraryName: appliedItineraryFilter || null,
      intTotalPax: totalPax,
      tblsReturn: "[0][1]",
    },
    Boolean(boatId),
  );

  // Build deduplicated image gallery with fallback
  const galleryImages = useMemo(() => {
    const urls: string[] = [];

    if (
      typeof boat?.strSupplierImage === "string" &&
      isValidValue(boat.strSupplierImage) !== "---"
    ) {
      urls.push(getUrlImage(boat.strSupplierImage));
    }

    (imgData || []).forEach((img: any) => {
      const link = img?.strSupplierImageFileLink;
      if (typeof link === "string" && isValidValue(link) !== "---") {
        const fullUrl = getUrlImage(link);
        if (!urls.includes(fullUrl)) {
          urls.push(fullUrl);
        }
      }
    });

    return urls.length > 0 ? urls : [imgDefault];
  }, [boat?.strSupplierImage, imgData]);

  const [activeImageUrl, setActiveImageUrl] = useState<string>(imgDefault);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  useEffect(() => {
    setActiveImageUrl(galleryImages[0]);
  }, [galleryImages]);

  useEffect(() => {
    if (galleryImages.length <= 1 || lightboxIndex !== null) return;

    const timer = setInterval(() => {
      setActiveImageUrl((current) => {
        const currentIndex = galleryImages.indexOf(current);
        const nextIndex =
          currentIndex === -1 ? 0 : (currentIndex + 1) % galleryImages.length;
        return galleryImages[nextIndex];
      });
    }, 4000);

    return () => clearInterval(timer);
  }, [galleryImages, lightboxIndex]);

  useEffect(() => {
    if (lightboxIndex === null || galleryImages.length <= 1) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "ArrowLeft") {
        setLightboxIndex((prev) =>
          prev === null
            ? null
            : (prev - 1 + galleryImages.length) % galleryImages.length,
        );
      } else if (event.key === "ArrowRight") {
        setLightboxIndex((prev) =>
          prev === null ? null : (prev + 1) % galleryImages.length,
        );
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [lightboxIndex, galleryImages.length]);

  const activeImageIndex = Math.max(0, galleryImages.indexOf(activeImageUrl));

  const getQuantity = (rowKey: string) => rowQuantities[rowKey] ?? 1;

  const updateRowQuantity = (rowKey: string, delta: number) => {
    setRowQuantities((prev) => {
      const current = prev[rowKey] ?? 1;
      return {
        ...prev,
        [rowKey]: Math.max(0, current + delta),
      };
    });
  };

  const handleApplyItineraryFilter = () => {
    setAppliedItineraryFilter(itineraryInput.trim());
  };

  const handleResetItineraryFilter = () => {
    setItineraryInput("");
    setAppliedItineraryFilter("");
  };

  if (imgLoading || (boatLoading && !boat)) {
    return <BoatDetailSkeleton />;
  }

  if (imgError || boatError) {
    return <BoatDetailError />;
  }

  const descriptionHtml =
    typeof boat?.strDescription === "string" && boat.strDescription.trim()
      ? boat.strDescription
      : "";

  const colDefs: ColumnDef<any>[] = [
    {
      field: "No",
      headerName: t("serialNumber"),
      render: (value) => (
        <span className="font-medium text-gray-400">{value}</span>
      ),
    },
    {
      field: "strBoatName",
      headerName: t("shipName"),
      render: (value) => <span>{isValidValue(value)}</span>,
    },
    {
      field: "strItineraryName",
      headerName: t("itineraryName"),
      render: (value) => <span>{isValidValue(value)}</span>,
    },
    {
      field: "strBoatPriceTypeName",
      headerName: t("boatType"),
      render: (value, row) => (
        <div>
          <span>{isValidValue(value)}</span>
          {Number(row?.intBoatPriceTypeID) === 3 &&
            isValidValue(row?.strCabinName) !== "---" && (
              <div className="mt-0.5 text-xs text-slate-500">
                (Cabin: {row.strCabinName})
              </div>
            )}
        </div>
      ),
    },
    {
      field: "intQuantity",
      headerName: t("quantity"),
      render: (_, row, rowIndex) => {
        const rowKey = getRowKey(row, rowIndex);
        const quantity = getQuantity(rowKey);
        const hasAllotment = isValidValue(row?.strItemTypeGUID) !== "---";
        const availableCount = Number(row?.intAllotmentRemain) || 0;

        return (
          <div className="flex flex-col items-center gap-1">
            <div className="flex h-8 items-center overflow-hidden rounded border border-slate-300">
              <button
                type="button"
                onClick={() => updateRowQuantity(rowKey, -1)}
                className="h-full cursor-pointer border-r border-slate-300 bg-slate-100 px-2.5 text-slate-600 hover:bg-slate-200"
              >
                -
              </button>
              <span className="w-10 text-center text-sm font-medium text-slate-800">
                {quantity}
              </span>
              <button
                type="button"
                onClick={() => updateRowQuantity(rowKey, 1)}
                className="h-full cursor-pointer border-l border-slate-300 bg-slate-100 px-2.5 text-slate-600 hover:bg-slate-200"
              >
                +
              </button>
            </div>
            {hasAllotment && (
              <span className="text-[11px] italic text-slate-500">
                ({t("availableQuantity", { count: availableCount })})
              </span>
            )}
          </div>
        );
      },
    },
    {
      field: "dblPrice",
      headerName: t("unitPrice"),
      render: (value) => (
        <span className="font-normal">
          {formatPriceOrNA(value, selectedCurrency?.label)}
        </span>
      ),
    },
    {
      field: "dblTotalPrice",
      headerName: t("totalPrice"),
      render: (_, row, rowIndex) => {
        const quantity = getQuantity(getRowKey(row, rowIndex));
        const unitPrice = Number(row?.dblPrice) || 0;
        const total = unitPrice * quantity;

        return (
          <span className="font-semibold text-slate-800">
            {total > 0 ? fCurrency(total, selectedCurrency?.label) : "N/A"}
          </span>
        );
      },
    },
    {
      field: "action",
      headerName: t("action"),
      render: (_, row, rowIndex) => {
        const quantity = getQuantity(getRowKey(row, rowIndex));
        if (quantity <= 0) return null;

        return (
          <div className="flex min-w-[110px] justify-center">
            <button
              type="button"
              onClick={() => setRequestTarget({ row, quantity })}
              className="cursor-pointer rounded-lg border border-[#2566b0]/40 px-3 py-2 text-xs font-medium text-[#2566b0] transition-all duration-200 hover:border-[#2566b0] hover:bg-blue-50 active:scale-95"
            >
              {t("sendRequest")}
            </button>
          </div>
        );
      },
    },
  ];

  return (
    <section className="min-h-screen bg-slate-50 px-6 py-10 text-slate-700">
      <div className="mx-auto max-w-7xl">
        {/* Breadcrumb */}
        <div className="mb-6">
          <nav className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-500 shadow-sm">
            <Link
              to={`${paths.shop.boat.list}${companyUrl ? `?company=${companyUrl}` : ""}`}
              className="flex items-center text-slate-400 transition-colors hover:text-[#2566b0]"
            >
              <Home size={20} />
            </Link>
            <span className="text-slate-400">&gt;</span>
            <span className="line-clamp-1 font-medium text-slate-600">
              {isValidValue(boat?.strSupplierName) !== "---"
                ? boat.strSupplierName
                : t("boatDetail")}
            </span>
          </nav>
        </div>

        <div className="flex flex-col gap-8 lg:flex-row">
          {/* LEFT: Gallery, Info & Itinerary Table */}
          <div className="min-w-0 flex-1 space-y-6">
            {/* Main Image */}
            <div
              onClick={() => setLightboxIndex(activeImageIndex)}
              className="group relative aspect-[16/9] cursor-zoom-in overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 shadow-md"
            >
              <img
                src={activeImageUrl}
                alt={t("mainBoatImage")}
                onError={(e) => {
                  e.currentTarget.onerror = null;
                  e.currentTarget.src = imgDefault;
                }}
                className="h-full w-full object-cover transition-all duration-500 group-hover:scale-[1.02]"
              />
              <div className="absolute right-3 top-3 flex items-center gap-1.5 rounded-full bg-black/55 px-3 py-1.5 text-xs font-medium text-white backdrop-blur-xs transition group-hover:bg-black/75">
                <ZoomIn size={14} />
                <span>
                  {activeImageIndex + 1} / {galleryImages.length}
                </span>
              </div>
            </div>

            {/* Thumbnails */}
            {galleryImages.length > 1 && (
              <div className="grid grid-cols-4 gap-3 md:grid-cols-6">
                {galleryImages.map((imgUrl, index) => (
                  <button
                    key={index}
                    type="button"
                    onClick={() => setActiveImageUrl(imgUrl)}
                    className={`aspect-[4/3] cursor-pointer overflow-hidden rounded-lg border-2 transition-all ${
                      activeImageUrl === imgUrl
                        ? "border-[#2566b0]"
                        : "border-transparent opacity-70 hover:opacity-100"
                    }`}
                  >
                    <img
                      src={imgUrl}
                      alt={`${t("mainBoatImage")} ${index + 1}`}
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = imgDefault;
                      }}
                      className="h-full w-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}

            {/* Supplier Info */}
            <div className="mt-8 space-y-2">
              <h1 className="text-3xl font-bold uppercase text-slate-800">
                {isValidValue(boat?.strSupplierName)}
              </h1>

              <div className="flex items-center gap-1">
                {[...Array(5)].map((_, i) => (
                  <Star
                    key={i}
                    size={15}
                    className={
                      i < (Number(boat?.intEasiaCateID) || 0)
                        ? "fill-orange-400 text-orange-400"
                        : "text-gray-300"
                    }
                  />
                ))}
              </div>

              <div className="flex items-center gap-2 text-sm text-slate-500">
                <MapPin size={16} className="shrink-0 text-slate-400" />
                <span>{isValidValue(boat?.strSupplierAddr)}</span>
              </div>
            </div>

            {/* Description */}
            <div className="mt-6 border-t border-slate-200 pt-6">
              <h3 className="mb-2 text-lg font-bold text-slate-800">
                {t("description")}:
              </h3>
              {descriptionHtml ? (
                <div
                  className="prose prose-sm max-w-none text-slate-600"
                  dangerouslySetInnerHTML={{ __html: descriptionHtml }}
                />
              ) : (
                <p className="text-sm italic text-slate-400">{t("noData")}</p>
              )}
            </div>

            {/* Select Itinerary */}
            <div className="mt-10 space-y-6">
              <h2 className="text-2xl font-bold text-slate-800">
                {t("selectItinerary")}
              </h2>

              {/* Supplier Host Selector */}
              {supplierHosts.length > 0 && (
                <div className="space-y-2">
                  <label className="text-sm font-bold text-slate-700">
                    {t("selectSupplier")}
                  </label>

                  <select
                    value={activeHost?.strCompanyOwnerGUID || ""}
                    onChange={(e) => setSelectedHostGUID(e.target.value)}
                    className="w-full rounded-md border border-slate-200 bg-white p-2.5 text-sm outline-none focus:ring-1 focus:ring-[#2566b0]"
                  >
                    {supplierHosts.map((host, index) => (
                      <option
                        key={host?.strCompanyOwnerGUID || index}
                        value={host?.strCompanyOwnerGUID || ""}
                      >
                        {host?.strCompanyName} ({t("priceFrom")}:{" "}
                        {formatPriceOrNA(
                          host?.dblPriceFrom,
                          selectedCurrency?.label,
                        )}
                        )
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Itinerary Filter */}
              <div className="flex flex-wrap items-end gap-3">
                <div className="min-w-[200px] flex-1 space-y-2">
                  <label className="text-sm font-bold text-slate-700">
                    {t("itineraryName")}
                  </label>
                  <input
                    type="text"
                    value={itineraryInput}
                    placeholder={t("itineraryPlaceholder")}
                    onChange={(e) => setItineraryInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleApplyItineraryFilter();
                      }
                    }}
                    className="w-full rounded-md border border-slate-200 bg-white p-2 text-sm shadow-sm outline-none focus:border-[#2566b0]"
                  />
                </div>

                <button
                  type="button"
                  onClick={handleApplyItineraryFilter}
                  className="flex cursor-pointer items-center gap-2 rounded bg-[#0056b3] px-4 py-2 text-sm font-medium text-white transition-all hover:bg-blue-700"
                >
                  <Filter size={16} />
                  {t("filter")}
                </button>

                <button
                  type="button"
                  onClick={handleResetItineraryFilter}
                  title={t("reset")}
                  className="cursor-pointer rounded border border-slate-200 bg-white p-2 text-slate-600 transition-all hover:bg-slate-50"
                >
                  <RotateCcw size={18} />
                </button>
              </div>

              {/* Itinerary Price Table */}
              <TableCore
                rowData={mpData ?? []}
                columnDefs={colDefs}
                loading={mpLoading}
              />
            </div>
          </div>

          {/* RIGHT: Check Price Form */}
          <div className="relative">
            <BookingForm
              departureDate={departureDate}
              guest={guest}
              onCheckPrice={({ departureDate: nextDate, guest: nextGuest }) => {
                setDepartureDate(nextDate);
                setGuest(nextGuest);
              }}
            />
          </div>
        </div>
      </div>

      {/* Image Preview Popup (compact medium modal matching legacy GetPopUp_ViewImage) */}
      <PanelPopup
        open={lightboxIndex !== null}
        onClose={() => setLightboxIndex(null)}
        title={
          isValidValue(boat?.strSupplierName) !== "---"
            ? boat.strSupplierName
            : t("boatDetail")
        }
        className="w-[720px] max-w-[92vw]"
        headerActions={
          lightboxIndex !== null ? (
            <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold tabular-nums text-slate-600">
              {lightboxIndex + 1} / {galleryImages.length}
            </span>
          ) : null
        }
      >
        {lightboxIndex !== null && (
          <div className="space-y-3">
            <div className="relative flex items-center justify-center overflow-hidden rounded-xl bg-slate-50">
              <img
                src={galleryImages[lightboxIndex]}
                alt={`${t("mainBoatImage")} ${lightboxIndex + 1}`}
                onError={(e) => {
                  e.currentTarget.onerror = null;
                  e.currentTarget.src = imgDefault;
                }}
                className="max-h-[58vh] w-full rounded-xl object-contain"
              />

              {galleryImages.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      setLightboxIndex(
                        (lightboxIndex - 1 + galleryImages.length) %
                          galleryImages.length,
                      )
                    }
                    className="absolute left-2.5 top-1/2 flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-black/50 text-white transition hover:bg-black/75"
                    aria-label="Previous image"
                  >
                    <ChevronLeft size={20} />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setLightboxIndex(
                        (lightboxIndex + 1) % galleryImages.length,
                      )
                    }
                    className="absolute right-2.5 top-1/2 flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-black/50 text-white transition hover:bg-black/75"
                    aria-label="Next image"
                  >
                    <ChevronRight size={20} />
                  </button>
                </>
              )}
            </div>

            {galleryImages.length > 1 && (
              <div className="flex justify-center gap-2 overflow-x-auto pb-1">
                {galleryImages.map((imgUrl, index) => (
                  <button
                    key={index}
                    type="button"
                    onClick={() => setLightboxIndex(index)}
                    className={`h-14 w-20 shrink-0 cursor-pointer overflow-hidden rounded-lg border-2 transition ${
                      lightboxIndex === index
                        ? "border-[#2566b0] opacity-100"
                        : "border-transparent opacity-60 hover:opacity-100"
                    }`}
                  >
                    <img
                      src={imgUrl}
                      alt={`${t("mainBoatImage")} ${index + 1}`}
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = imgDefault;
                      }}
                      className="h-full w-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </PanelPopup>

      {/* Send Booking Request Popup */}
      <BoatRequestPopup
        open={Boolean(requestTarget)}
        onClose={() => setRequestTarget(null)}
        supplierGUID={boatId || ""}
        companyOwnerGUID={activeHost?.strCompanyOwnerGUID || null}
        companyOwnerName={activeHost?.strCompanyName || ""}
        priceLevelGUID={activeHost?.strPriceLevelGUID || null}
        selectedItinerary={requestTarget?.row ?? null}
        quantity={requestTarget?.quantity ?? 1}
        departureDate={departureDate}
        guest={guest}
      />
    </section>
  );
};

export default BoatDetail;

const BoatDetailSkeleton = () => (
  <section className="min-h-screen animate-pulse bg-slate-50 px-6 py-10">
    <div className="mx-auto flex max-w-7xl flex-col gap-8 lg:flex-row">
      <div className="flex-1 space-y-6">
        <div className="aspect-[16/9] rounded-2xl bg-slate-200" />
        <div className="grid grid-cols-4 gap-3 md:grid-cols-6">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="aspect-[4/3] rounded-lg bg-slate-200" />
          ))}
        </div>
        <div className="space-y-2">
          <div className="h-6 w-1/2 rounded bg-slate-200" />
          <div className="h-4 w-1/4 rounded bg-slate-200" />
          <div className="h-4 w-1/3 rounded bg-slate-200" />
        </div>
        <div className="h-24 rounded bg-slate-200" />
        <div className="h-40 rounded bg-slate-200" />
      </div>
      <div className="h-[400px] w-full rounded-2xl bg-slate-200 lg:w-[350px]" />
    </div>
  </section>
);

const BoatDetailError = () => {
  const { t } = useTranslate("boat");
  return (
    <div className="py-20 text-center text-red-500">
      {t("unableToLoadData")}
    </div>
  );
};

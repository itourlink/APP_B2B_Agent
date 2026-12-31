import { useEffect, useMemo, useRef, useState } from "react";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Filter,
  Home,
  Minus,
  Plus,
  RefreshCcw,
  Star,
  Users,
  X,
} from "lucide-react";
import { format } from "date-fns";
import DOMPurify from "dompurify";
import ReactSlider from "react-slider";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";

import imgDefault from "@/assets/images/default-image.jpg";
import { useListCurrency } from "@/components/currency/useListCurrency";
import { useCurrency } from "@/components/currency/useCurrency";
import { DatePopup } from "@/components/generic-filter/date-popup";
import GuestPopup from "@/components/generic-filter/guest-popup";
import PanelPopup from "@/components/popup/panel-popup";
import { TableCore, type ColumnDef } from "@/components/table/table-core";
import { QUERY_KEYS } from "@/hooks/actions/query-keys";
import { useUser } from "@/hooks/actions/useAuth";
import {
  addSaleRequestFromB2B,
  fetchGetEmailSendRequestBookingByAgent,
  fetchGetSendEmail,
} from "@/hooks/actions/useBooking";
import { useComboboxByCode } from "@/hooks/actions/useComboBox";
import {
  useDetailFlight,
  useListFlightImage,
  useListMappingPrice,
} from "@/hooks/actions/useFilght";
import {
  addBookingRequestForTransport,
  addOrderBookingForTransport,
} from "@/hooks/actions/useVehicle";
import { useTranslate } from "@/locales";
import { paths } from "@/routes/paths";
import { getUrlImage } from "@/utils/format-image";
import { fCurrency } from "@/utils/format-number";
import { useToastStore } from "@/zustand/useToastStore";

interface SelectedFlightItem {
  key: string;
  strSupplierMappingPriceGUID: string;
  strItemTypeGUID: string;
  strSupplierName: string;
  strItemTypeName: string;
  dtmDateStart: string;
  quantity: number;
  unitPrice: number;
  unitComPrice: number;
  priceCurrencyId: number | null;
}

const toPositiveNumber = (value: unknown): number => {
  const num = Number(value);
  return Number.isFinite(num) && num > 0 ? num : 0;
};

const toGuidString = (value: unknown): string =>
  typeof value === "string" ? value.trim() : "";

const getUnitPrice = (row: any): number => {
  const candidates = [
    row?.dblUnitPrice,
    row?.dblPrice,
    row?.dblPrice1,
    row?.dblPriceFrom,
    row?.dblPriceTo,
  ];
  for (const val of candidates) {
    const num = toPositiveNumber(val);
    if (num > 0) return num;
  }
  return 0;
};

const getUnitComPrice = (row: any): number => {
  const candidates = [
    row?.dblUnitComPrice,
    row?.dblComPrice,
    row?.dblComPrice1,
  ];
  for (const val of candidates) {
    const num = toPositiveNumber(val);
    if (num > 0) return num;
  }
  return 0;
};

const toBusinessDateIso = (date: Date) => format(date, "yyyy-MM-dd");

const FlightDetail = () => {
  const { t, currentLang } = useTranslate("flight");
  const langId =
    currentLang?.value === "vi" ? 1 : currentLang?.value === "ru" ? 3 : 2;
  const { selectedCurrency, currencyData } = useListCurrency();
  const { currencyId } = useCurrency();
  const { user } = useUser();
  const showToast = useToastStore((s) => s.showToast);
  const queryClient = useQueryClient();

  const location = useLocation();
  const [searchParams] = useSearchParams();
  const companyUrl = searchParams.get("company") || "";
  const supplierGuid =
    searchParams.get("supplierGuid") ||
    location?.state?.item?.strSupplierGUID ||
    "";

  // Existing order booking lock (matching legacy coreLoadPage.viewOrderBooking)
  const orderDetailFromState = location?.state?.orderDetail || null;
  const activeOrderBookingGUID: string | null =
    searchParams.get("orderBookingGuid") ||
    orderDetailFromState?.strOrderBookingGUID ||
    null;
  const isGuestLocked = Boolean(activeOrderBookingGUID);

  const initialDate = (() => {
    const rawDate = searchParams.get("date");
    if (!rawDate) return new Date();
    const parsed = new Date(rawDate);
    return Number.isNaN(parsed.getTime()) ? new Date() : parsed;
  })();

  const initialGuests = (() => {
    const adultsParam =
      orderDetailFromState?.intAdults ?? Number(searchParams.get("adults") || 1);
    const childAgesRaw =
      orderDetailFromState?.arrChildren ??
      (searchParams.get("childAges")
        ? searchParams
            .get("childAges")!
            .split(",")
            .map((v) => Number(v.trim()))
            .filter((n) => !Number.isNaN(n) && n > 0)
        : []);
    const childAges: number[] = Array.isArray(childAgesRaw) ? childAgesRaw : [];
    return {
      adults: Number(adultsParam) > 0 ? Number(adultsParam) : 1,
      children: childAges.length,
      childAges,
    };
  })();

  const { fdData } = useDetailFlight({
    page: 1,
    pageSize: 1,
    strSupplierGUID: supplierGuid || null,
  });

  const flight = fdData?.[0]?.[0] ?? location?.state?.item ?? null;
  const companyList: any[] = fdData?.[1] ?? [];

  // Country (185) / City (186) breadcrumbs matching legacy layout-breadcrumb.js
  const { data: countryOptions = [] } = useComboboxByCode(
    flight?.strLocationCode ? "185" : undefined,
  );
  const { data: cityOptions = [] } = useComboboxByCode(
    flight?.strLocationCode ? "186" : undefined,
  );

  const locationBreadcrumbs = useMemo(() => {
    const loc: string = flight?.strLocationCode || "";
    if (!loc) return [];
    const items: { code: string; label: string }[] = [];
    countryOptions.forEach((c) => {
      if (c.value && loc.includes(c.value)) {
        items.push({ code: c.value, label: c.label });
      }
    });
    cityOptions.forEach((c) => {
      if (c.value && loc.includes(c.value)) {
        items.push({ code: c.value, label: c.label });
      }
    });
    return items;
  }, [flight?.strLocationCode, countryOptions, cityOptions]);

  const { imgData = [] } = useListFlightImage({
    strSupplierGUID: supplierGuid || null,
  });

  const galleryImages = useMemo(() => {
    const list: string[] = [];
    if (flight?.strSupplierImage) {
      list.push(flight.strSupplierImage);
    }
    imgData.forEach((img: any) => {
      const link = img?.strSupplierImageFileLink;
      if (link && !list.includes(link)) {
        list.push(link);
      }
    });
    return list;
  }, [flight?.strSupplierImage, imgData]);

  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [imageModalOpen, setImageModalOpen] = useState(false);

  // Selected company owner
  const [selectedCompanyOwnerGUID, setSelectedCompanyOwnerGUID] = useState("");
  const [selectedPriceLevelGUID, setSelectedPriceLevelGUID] = useState("");

  useEffect(() => {
    if (!companyList.length) return;
    const stillExists = companyList.some(
      (c) => c?.strCompanyOwnerGUID === selectedCompanyOwnerGUID,
    );
    if (!selectedCompanyOwnerGUID || !stillExists) {
      setSelectedCompanyOwnerGUID(companyList[0]?.strCompanyOwnerGUID || "");
      setSelectedPriceLevelGUID(companyList[0]?.strPriceLevelGUID || "");
    }
  }, [companyList, selectedCompanyOwnerGUID]);

  // Booking date & guests
  const [departureDate, setDepartureDate] = useState<Date | null>(initialDate);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const datePickerRef = useRef<HTMLDivElement>(null);

  const [guests, setGuests] = useState(initialGuests);
  const [showGuestPopup, setShowGuestPopup] = useState(false);
  const guestPickerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        datePickerRef.current &&
        !datePickerRef.current.contains(event.target as Node)
      ) {
        setShowDatePicker(false);
      }
      if (
        guestPickerRef.current &&
        !guestPickerRef.current.contains(event.target as Node)
      ) {
        setShowGuestPopup(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Filters for mapping price table
  const [draftFlightName, setDraftFlightName] = useState("");
  const [appliedFlightName, setAppliedFlightName] = useState("");
  const [durationBounds, setDurationBounds] = useState<[number, number]>([0, 0]);
  const [draftDurationRange, setDraftDurationRange] = useState<[number, number]>([
    0, 0,
  ]);
  const [appliedDurationRange, setAppliedDurationRange] = useState<string | null>(
    null,
  );
  const [priceBounds, setPriceBounds] = useState<[number, number]>([0, 0]);
  const [draftPriceRange, setDraftPriceRange] = useState<[number, number]>([
    0, 0,
  ]);
  const [appliedPriceRange, setAppliedPriceRange] = useState<string | null>(
    null,
  );
  const [page, setPage] = useState(1);

  const totalPax = guests.adults + guests.children;
  const dtmDateStartIso = departureDate
    ? toBusinessDateIso(departureDate)
    : null;

  const { mpData, mpLoading, totalPages } = useListMappingPrice({
    page,
    pageSize: 10,
    strSupplierGUID: supplierGuid || null,
    strCompanyOwnerGUID: selectedCompanyOwnerGUID || null,
    strPriceLevelGUID: selectedPriceLevelGUID || null,
    dtmDateStart: dtmDateStartIso,
    strFilterItemTypeName: appliedFlightName.trim() || null,
    intTotalPax: totalPax,
    strDurationRange: appliedDurationRange,
    strPriceRange: appliedPriceRange,
    tblsReturn: "[0][1][2]",
    enabled: Boolean(supplierGuid && selectedCompanyOwnerGUID),
  });

  useEffect(() => {
    const maxDurationFromApi = Number(mpData?.[0]?.dblMaxDuration ?? 0);
    if (maxDurationFromApi > 0 && durationBounds[1] === 0) {
      setDurationBounds([0, maxDurationFromApi]);
      setDraftDurationRange([0, maxDurationFromApi]);
    }
    const maxFromApi = Number(mpData?.[0]?.dblMaxPriceTo ?? 0);
    if (maxFromApi > 0 && priceBounds[1] === 0) {
      setPriceBounds([0, maxFromApi]);
      setDraftPriceRange([0, maxFromApi]);
    }
  }, [mpData, durationBounds, priceBounds]);

  // Selected items in booking panel
  const [selectedItems, setSelectedItems] = useState<SelectedFlightItem[]>([]);
  const [submitting, setSubmitting] = useState(false);

  // Send request popup
  const [requestModalOpen, setRequestModalOpen] = useState(false);
  const [requestNote, setRequestNote] = useState("");

  // Currency the price-table rows are in (the API converts them to the selected currency)
  const getRowCurrencyId = (row: any): number | null => {
    const value = Number(row?.intCurrencyView);
    return Number.isFinite(value) && value > 0 ? value : (currencyId ?? null);
  };
  const currencyLabelOf = (id?: number | null) =>
    (id ? currencyData.find((c) => Number(c.value) === id)?.label : undefined) ??
    selectedCurrency?.label;

  const handleSelectFlightRow = (row: any) => {
    if (!dtmDateStartIso) {
      showToast("error", t("selectDateFirst"));
      return;
    }

    const mappingGuid = toGuidString(row?.strSupplierMappingPriceGUID);
    const itemTypeGuid = toGuidString(row?.strItemTypeGUID);
    const itemKey = `${mappingGuid}_${itemTypeGuid}_${dtmDateStartIso}`;

    setSelectedItems((prev) => {
      const idx = prev.findIndex((i) => i.key === itemKey);
      if (idx >= 0) {
        return prev.map((item, i) =>
          i === idx ? { ...item, quantity: item.quantity + 1 } : item,
        );
      }
      return [
        ...prev,
        {
          key: itemKey,
          strSupplierMappingPriceGUID: mappingGuid,
          strItemTypeGUID: itemTypeGuid,
          strSupplierName:
            typeof row?.strSupplierName === "string"
              ? row.strSupplierName
              : flight?.strSupplierName || "",
          strItemTypeName:
            typeof row?.strItemTypeName === "string"
              ? row.strItemTypeName
              : typeof row?.strItineraryName === "string"
                ? row.strItineraryName
                : "",
          dtmDateStart: dtmDateStartIso,
          quantity: 1,
          unitPrice: getUnitPrice(row),
          unitComPrice: getUnitComPrice(row),
          priceCurrencyId: getRowCurrencyId(row),
        },
      ];
    });
  };

  const handleUpdateQty = (key: string, delta: number) => {
    setSelectedItems((prev) =>
      prev
        .map((item) =>
          item.key === key
            ? { ...item, quantity: item.quantity + delta }
            : item,
        )
        .filter((item) => item.quantity > 0),
    );
  };

  const handleRemoveItem = (key: string) => {
    setSelectedItems((prev) => prev.filter((item) => item.key !== key));
  };

  // Selected items priced from the price table currently loaded, so the booking box follows the
  // selected currency. An item that is not in the loaded table (another page or filter) keeps the
  // price it was selected with, shown in that price's own currency and left out of the totals.
  const rowsCurrencyId = mpData?.length ? getRowCurrencyId(mpData[0]) : null;
  const pricedItems: SelectedFlightItem[] = selectedItems.map((item) => {
    if (mpLoading || !rowsCurrencyId || item.priceCurrencyId === rowsCurrencyId) return item;
    const row = (mpData || []).find(
      (r: any) =>
        String(r?.strSupplierMappingPriceGUID || "").toUpperCase() ===
        item.strSupplierMappingPriceGUID.toUpperCase(),
    );
    if (!row) return item;
    return {
      ...item,
      unitPrice: getUnitPrice(row),
      unitComPrice: getUnitComPrice(row),
      priceCurrencyId: rowsCurrencyId,
    };
  });
  const isInSelectedCurrency = (item: SelectedFlightItem) =>
    !item.priceCurrencyId || item.priceCurrencyId === currencyId;
  const hasOtherCurrencyItems = pricedItems.some((item) => !isInSelectedCurrency(item));

  const totals = pricedItems.reduce(
    (acc, item) => ({
      tickets: acc.tickets + item.quantity,
      price: isInSelectedCurrency(item) ? acc.price + item.quantity * item.unitPrice : acc.price,
      commission: isInSelectedCurrency(item)
        ? acc.commission + item.quantity * item.unitComPrice
        : acc.commission,
    }),
    { tickets: 0, price: 0, commission: 0 },
  );

  const buildMappingPriceString = () =>
    selectedItems
      .map(
        (item) =>
          `${item.strSupplierMappingPriceGUID}!${item.strItemTypeGUID}!${item.quantity}!${item.dtmDateStart}#`,
      )
      .join("");

  const handleAddToCart = async () => {
    if (!dtmDateStartIso) {
      showToast("error", t("selectDateFirst"));
      return;
    }
    if (selectedItems.length === 0) {
      showToast("error", t("selectItemFirst"));
      return;
    }
    try {
      setSubmitting(true);
      const childAgesParam =
        guests.childAges.length > 0 ? `${guests.childAges.join(",")},` : "";
      await addOrderBookingForTransport({
        strUserGUID: user?.strUserGUID,
        strSupplierGUID: supplierGuid,
        strCompanyPartnerGUID: user?.strCompanyGUID,
        strCompanyOwnerGUID: selectedCompanyOwnerGUID || null,
        strOrderBookingGUID: activeOrderBookingGUID,
        intAdult: guests.adults,
        strListChildAge: childAgesParam,
        strListSupplierMappingPriceGUID: buildMappingPriceString(),
        dtmDateStart: dtmDateStartIso,
      });
      await queryClient.invalidateQueries({
        queryKey: [QUERY_KEYS.CART.LIST_CART],
      });
      setSelectedItems([]);
      showToast("success", t("addToCartSuccess"));
    } catch {
      showToast("error", t("addToCartError"));
    } finally {
      setSubmitting(false);
    }
  };

  const handleSendRequest = async () => {
    if (!dtmDateStartIso) {
      showToast("error", t("selectDateFirst"));
      return;
    }
    if (selectedItems.length === 0) {
      showToast("error", t("selectItemFirst"));
      return;
    }
    try {
      setSubmitting(true);
      const childAgesParam =
        guests.childAges.length > 0 ? `${guests.childAges.join(",")},` : "";
      const res = await addBookingRequestForTransport({
        strUserGUID: user?.strUserGUID,
        strSupplierGUID: supplierGuid,
        strCompanyPartnerGUID: user?.strCompanyGUID,
        strCompanyOwnerGUID: selectedCompanyOwnerGUID || null,
        intAdult: guests.adults,
        strListChildAge: childAgesParam,
        strListSupplierMappingPriceGUID: buildMappingPriceString(),
        dtmDateStart: dtmDateStartIso,
        strBookingRequestDescription: requestNote.trim(),
        intCurrencyView: currencyId ?? null,
      });

      const createdObj = res?.[0]?.[0];
      if (createdObj?.strBookingRequestGUID) {
        try {
          const emailData = await fetchGetEmailSendRequestBookingByAgent({
            strUserGUID: user?.strUserGUID,
            strBookingRequestGUID: createdObj.strBookingRequestGUID,
            intLangID: langId,
          });
          const emailObj = emailData?.[0]?.[0];
          if (emailObj?.strEmailSendTo) {
            await fetchGetSendEmail({
              strEmailsSendTo: emailObj.strEmailSendTo,
              strEmailsCC: emailObj.strEmailCC || null,
              strEmailTemplateSubject: emailObj.strSubject || "",
              IsBodyHtml: 1,
              strEmailTemplateContent: emailObj.strContent || "",
            });
          }
        } catch {
          // Do not fail request if email notification fails
        }

        if (createdObj?.IsTMSConnected) {
          try {
            await addSaleRequestFromB2B({
              ...createdObj,
              strCompanyGUID:
                createdObj.strCompanyOwnerGUID || selectedCompanyOwnerGUID,
            });
          } catch {
            // Do not fail request if TMS sync fails
          }
        }
      }

      setRequestNote("");
      setRequestModalOpen(false);
      setSelectedItems([]);
      showToast("success", t("sendRequestSuccess"));
    } catch {
      showToast("error", t("sendRequestError"));
    } finally {
      setSubmitting(false);
    }
  };

  const handleApplyFilter = () => {
    setPage(1);
    setAppliedFlightName(draftFlightName);
    if (
      durationBounds[1] > 0 &&
      (draftDurationRange[0] > durationBounds[0] ||
        draftDurationRange[1] < durationBounds[1])
    ) {
      setAppliedDurationRange(
        `${draftDurationRange[0]},${draftDurationRange[1]}`,
      );
    } else {
      setAppliedDurationRange(null);
    }
    if (
      priceBounds[1] > 0 &&
      (draftPriceRange[0] > priceBounds[0] ||
        draftPriceRange[1] < priceBounds[1])
    ) {
      setAppliedPriceRange(`${draftPriceRange[0]},${draftPriceRange[1]}`);
    } else {
      setAppliedPriceRange(null);
    }
  };

  const handleResetFilter = () => {
    setPage(1);
    setDraftFlightName("");
    setAppliedFlightName("");
    setDraftDurationRange([durationBounds[0], durationBounds[1]]);
    setAppliedDurationRange(null);
    setDraftPriceRange([priceBounds[0], priceBounds[1]]);
    setAppliedPriceRange(null);
  };

  const colDefs: ColumnDef<any>[] = [
    {
      field: "No",
      headerName: t("serialNumber"),
      render: (_value: any, _row: any, idx?: number) => (
        <span className="font-medium text-gray-500">
          {(page - 1) * 10 + (idx ?? 0) + 1}
        </span>
      ),
    },
    {
      field: "strSupplierName",
      headerName: t("supplierName"),
      render: (value: any) => (
        <span className="font-medium text-gray-800">{value || "---"}</span>
      ),
    },
    {
      field: "strSupplierMappingPriceGUID",
      headerName: t("action"),
      render: (_value: any, row: any) => (
        <button
          type="button"
          onClick={() => handleSelectFlightRow(row)}
          className="cursor-pointer rounded-md bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-emerald-700"
        >
          {t("select")}
        </button>
      ),
    },
  ];

  const mainImageSrc = galleryImages[activeImageIndex]
    ? getUrlImage(galleryImages[activeImageIndex])
    : imgDefault;

  const listBackUrl = companyUrl
    ? `${paths.shop.flight.list}?company=${encodeURIComponent(companyUrl)}`
    : paths.shop.flight.list;

  return (
    <div className="min-h-screen bg-[#f4f6f8]">
      {/* BREADCRUMB */}
      <div className="mx-auto max-w-[1400px] px-6 py-6">
        <nav className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-500 shadow-sm">
          <Link
            to={listBackUrl}
            className="flex items-center text-slate-400 transition-colors hover:text-[#2566b0]"
          >
            <Home size={20} />
          </Link>
          <span className="text-slate-400">&gt;</span>
          <Link
            to={listBackUrl}
            className="transition-colors hover:text-[#2566b0]"
          >
            {t("featuredFlights")}
          </Link>
          {locationBreadcrumbs.map((crumb) => {
            const crumbSearchState = JSON.stringify({
              strFilterLocationCode: crumb.code,
              draftFilters: {
                strFilterLocationCode: crumb.code,
                strFilterDestinationName: crumb.label,
              },
            });
            const crumbParams = new URLSearchParams();
            if (companyUrl) crumbParams.set("company", companyUrl);
            crumbParams.set("type", "flight");
            crumbParams.set("flightSearchState", crumbSearchState);
            return (
              <span key={crumb.code} className="flex items-center gap-2">
                <span className="text-slate-400">&gt;</span>
                <Link
                  to={`${paths.shop.search}?${crumbParams.toString()}`}
                  className="transition-colors hover:text-[#2566b0]"
                >
                  {crumb.label}
                </Link>
              </span>
            );
          })}
          <span className="text-slate-400">&gt;</span>
          <span className="line-clamp-1 font-medium text-slate-600">
            {flight?.strSupplierName || t("flightDetail")}
          </span>
        </nav>
      </div>

      <div className="mx-auto flex max-w-[1400px] flex-col gap-8 px-6 pb-10 pt-2 lg:flex-row">
        {/* LEFT */}
        <div className="min-w-0 flex-1 space-y-8">
          {/* SUPPLIER INFO */}
          <div className="flex flex-col gap-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs md:flex-row">
            <div className="w-full shrink-0 md:w-[280px]">
              <button
                type="button"
                onClick={() => galleryImages.length > 0 && setImageModalOpen(true)}
                className="block h-[200px] w-full cursor-pointer overflow-hidden rounded-md bg-gray-100"
                title={t("viewImage")}
              >
                <img
                  src={mainImageSrc}
                  alt={flight?.strSupplierName || "flight"}
                  className="h-full w-full object-cover"
                />
              </button>

              {galleryImages.length > 1 && (
                <div className="mt-2 grid grid-cols-5 gap-1">
                  {galleryImages.slice(0, 5).map((img, idx) => (
                    <button
                      key={`${img}-${idx}`}
                      type="button"
                      onClick={() => setActiveImageIndex(idx)}
                      className={`h-12 cursor-pointer overflow-hidden rounded border-2 transition-opacity ${
                        idx === activeImageIndex
                          ? "border-[#2566b0] opacity-100"
                          : "border-transparent opacity-60 hover:opacity-100"
                      }`}
                    >
                      <img
                        src={getUrlImage(img)}
                        alt={`flight-${idx + 1}`}
                        className="h-full w-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="flex flex-col justify-start">
              <h1 className="text-[26px] font-semibold uppercase leading-tight text-gray-800">
                {flight?.strSupplierName || "---"}
              </h1>

              <div className="mt-2 flex items-center gap-0.5">
                {[...Array(5)].map((_, i) => (
                  <Star
                    key={i}
                    className={`h-4 w-4 ${
                      i < (flight?.intEasiaCateID || 0)
                        ? "fill-yellow-400 text-yellow-400"
                        : "text-gray-300"
                    }`}
                  />
                ))}
              </div>

              <div className="mt-3 space-y-2 text-sm text-gray-700">
                <p>
                  <span className="font-semibold">{t("address")}: </span>
                  {flight?.strSupplierAddr || t("updating")}
                </p>

                <div>
                  <p className="font-semibold">{t("description")}:</p>
                  {typeof flight?.strDescription === "string" &&
                  flight.strDescription.trim() ? (
                    <div
                      className="leading-relaxed"
                      dangerouslySetInnerHTML={{
                        __html: DOMPurify.sanitize(flight.strDescription),
                      }}
                    />
                  ) : (
                    <p className="italic text-gray-500">{t("noData")}</p>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* SELECT ITINERARY / PRICING */}
          <div className="space-y-4">
            <h2 className="text-xl font-semibold text-gray-800">
              {t("selectItinerary")}
            </h2>

            {/* COMPANY SELECTOR CARD */}
            <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
              <label className="mb-2 block text-sm font-medium text-gray-700">
                {t("selectSupplier")}
              </label>
              <select
                value={selectedCompanyOwnerGUID}
                onChange={(e) => {
                  const nextGuid = e.target.value;
                  const match = companyList.find(
                    (c) => c?.strCompanyOwnerGUID === nextGuid,
                  );
                  setSelectedCompanyOwnerGUID(nextGuid);
                  setSelectedPriceLevelGUID(match?.strPriceLevelGUID || "");
                  setPage(1);
                  setDurationBounds([0, 0]);
                  setDraftDurationRange([0, 0]);
                  setAppliedDurationRange(null);
                  setPriceBounds([0, 0]);
                  setDraftPriceRange([0, 0]);
                  setAppliedPriceRange(null);
                }}
                className="h-[42px] w-full rounded-md border border-gray-300 px-3 text-sm focus:border-[#2566b0] focus:outline-none"
              >
                {companyList.map((company: any, index: number) => (
                  <option
                    key={company.strCompanyOwnerGUID || index}
                    value={company.strCompanyOwnerGUID}
                  >
                    {company.strCompanyName} ({t("priceFrom")}:{" "}
                    {fCurrency(
                      company.dblPriceFrom?.value ?? company.dblPriceFrom ?? 0,
                      selectedCurrency?.label,
                    )}
                    /{t("perTicket")})
                  </option>
                ))}
              </select>
            </div>

            {/* FILTER + TABLE CARD */}
            <div className="space-y-5 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
              <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-gray-700">
                    {t("flightName")}
                  </label>
                  <input
                    value={draftFlightName}
                    onChange={(e) => setDraftFlightName(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleApplyFilter()}
                    placeholder={t("flightName")}
                    className="h-[38px] w-full rounded border border-gray-300 px-3 text-sm focus:border-[#2566b0] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-700">
                    {t("duration")}
                  </label>
                  <ReactSlider
                    className="relative flex h-5 w-full items-center"
                    thumbClassName="h-4 w-4 cursor-pointer rounded-full border-2 border-[#2566b0] bg-white shadow focus:outline-none"
                    trackClassName="h-1.5 rounded-full bg-gray-200"
                    min={durationBounds[0]}
                    max={Math.max(durationBounds[1], 1)}
                    value={draftDurationRange}
                    disabled={durationBounds[1] <= 0}
                    onChange={(val: number | readonly number[]) =>
                      setDraftDurationRange(val as [number, number])
                    }
                  />
                  <div className="mt-1 flex justify-between text-xs text-gray-600">
                    <span>{t("days", { count: draftDurationRange[0] })}</span>
                    <span>{t("days", { count: draftDurationRange[1] })}</span>
                  </div>
                </div>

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
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleApplyFilter}
                  className="flex cursor-pointer items-center gap-1.5 rounded bg-[#1b4998] px-4 py-1.5 text-sm font-medium text-white transition-colors hover:bg-[#163d80]"
                >
                  <Filter className="h-4 w-4" />
                  {t("filter")}
                </button>

                <button
                  type="button"
                  onClick={handleResetFilter}
                  className="flex cursor-pointer items-center justify-center rounded border border-gray-300 bg-white p-2 text-gray-700 hover:bg-gray-50"
                  title={t("reset")}
                  aria-label={t("reset")}
                >
                  <RefreshCcw className="h-4 w-4" />
                </button>
              </div>

              <div className="overflow-hidden rounded-xl [&_thead]:bg-[#1b4998] [&_thead_th]:text-white">
                <TableCore
                  rowData={mpData ?? []}
                  columnDefs={colDefs}
                  loading={mpLoading}
                />
              </div>

              {totalPages > 1 && (
                <div className="flex items-center justify-center gap-2 pt-2">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="cursor-pointer rounded-lg border border-gray-200 bg-white p-2 text-gray-700 disabled:cursor-not-allowed disabled:opacity-40"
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
                    className="cursor-pointer rounded-lg border border-gray-200 bg-white p-2 text-gray-700 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <ChevronRight size={16} />
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* RIGHT: BOOKING PANEL */}
        <div className="h-fit w-full lg:sticky lg:top-[120px] lg:w-[340px]">
          <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-lg">
            <h2 className="mb-4 text-lg font-semibold text-[#2566b0]">
              {t("bookFlight")}
            </h2>

            <div className="space-y-4">
              {/* DEPARTURE DATE */}
              <div className="relative" ref={datePickerRef}>
                <label className="text-sm font-medium text-gray-700">
                  {t("departureDate")} <span className="text-red-500">*</span>
                </label>
                <button
                  type="button"
                  onClick={() => setShowDatePicker((prev) => !prev)}
                  className="mt-1 flex w-full cursor-pointer items-center justify-between rounded border border-gray-300 bg-white px-3 py-2 text-left text-sm"
                >
                  <span
                    className={departureDate ? "text-gray-800" : "text-gray-400"}
                  >
                    {departureDate
                      ? format(departureDate, "dd/MM/yyyy")
                      : "dd/mm/yyyy"}
                  </span>
                  <div className="flex items-center gap-1.5 text-gray-400">
                    {departureDate && (
                      <span
                        role="button"
                        tabIndex={0}
                        onClick={(e) => {
                          e.stopPropagation();
                          setDepartureDate(null);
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
                      value={departureDate}
                      compact
                      onApply={(date) => {
                        setDepartureDate(date);
                        setShowDatePicker(false);
                      }}
                    />
                  </div>
                )}
              </div>

              {/* GUESTS */}
              <div className="relative" ref={guestPickerRef}>
                <button
                  type="button"
                  disabled={isGuestLocked}
                  onClick={() =>
                    !isGuestLocked && setShowGuestPopup((prev) => !prev)
                  }
                  className={`flex w-full items-center justify-between rounded border border-gray-300 bg-white px-3 py-2 text-sm text-gray-700 ${
                    isGuestLocked
                      ? "cursor-not-allowed bg-gray-50 opacity-75"
                      : "cursor-pointer"
                  }`}
                >
                  <span>
                    {guests.adults} {t("adults")} - {guests.children}{" "}
                    {t("children")}
                  </span>
                  <Users size={16} className="text-gray-400" />
                </button>
                {isGuestLocked && (
                  <p className="mt-1 text-xs text-red-500">
                    {t("bookingGuestLocked")}
                  </p>
                )}
                {!isGuestLocked && (
                  <div className="absolute left-0 top-full z-50 mt-1">
                    <GuestPopup
                      isOpen={showGuestPopup}
                      value={guests}
                      onDone={(val) => {
                        setGuests(val);
                        setShowGuestPopup(false);
                      }}
                    />
                  </div>
                )}
              </div>

              {/* SELECTED ITEMS */}
              {selectedItems.length > 0 && (
                <div className="space-y-3 border-t border-gray-200 pt-4">
                  <p className="text-xs font-semibold uppercase text-gray-500">
                    {t("selectedItems")}
                  </p>

                  {pricedItems.map((item) => (
                    <div
                      key={item.key}
                      className="rounded-lg border border-gray-200 bg-gray-50 p-3 text-xs"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-semibold text-gray-800">
                            {item.strItemTypeName || item.strSupplierName}
                          </p>
                          <p className="text-gray-500">
                            {item.dtmDateStart} ·{" "}
                            {fCurrency(item.unitPrice, currencyLabelOf(item.priceCurrencyId))}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveItem(item.key)}
                          className="cursor-pointer text-gray-400 hover:text-red-500"
                        >
                          <X size={14} />
                        </button>
                      </div>

                      <div className="mt-2 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleUpdateQty(item.key, -1)}
                            className="cursor-pointer rounded border border-gray-300 bg-white p-1 hover:bg-gray-100"
                          >
                            <Minus size={12} />
                          </button>
                          <span className="min-w-[20px] text-center font-semibold">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleUpdateQty(item.key, 1)}
                            className="cursor-pointer rounded border border-gray-300 bg-white p-1 hover:bg-gray-100"
                          >
                            <Plus size={12} />
                          </button>
                        </div>

                        <span className="font-semibold text-[#2563eb]">
                          {fCurrency(
                            item.quantity * item.unitPrice,
                            currencyLabelOf(item.priceCurrencyId),
                          )}
                        </span>
                      </div>
                    </div>
                  ))}

                  <div className="space-y-1 border-t border-gray-200 pt-3 text-sm">
                    <div className="flex justify-between text-orange-600">
                      <span>{t("totalTickets")}:</span>
                      <span className="font-semibold">{totals.tickets}</span>
                    </div>
                    <div className="flex justify-between text-base font-bold text-[#1076FC]">
                      <span>{t("totalPrice")}:</span>
                      <span>
                        {fCurrency(totals.price, selectedCurrency?.label)}
                      </span>
                    </div>
                    {hasOtherCurrencyItems && !mpLoading && (
                      <div className="text-xs text-amber-600">
                        {t("selectedOtherCurrencyHint")}
                      </div>
                    )}
                    {totals.commission > 0 && (
                      <div className="flex justify-between text-xs text-gray-500">
                        <span>{t("totalCommission")}:</span>
                        <span>
                          {fCurrency(totals.commission, selectedCurrency?.label)}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="space-y-2 pt-2">
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={handleAddToCart}
                      className="w-full cursor-pointer rounded-full bg-[#257EF8] py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1d4ed8] disabled:opacity-50"
                    >
                      {t("addToCart")}
                    </button>
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => setRequestModalOpen(true)}
                      className="w-full cursor-pointer rounded-full border border-gray-300 bg-white py-2.5 text-sm font-semibold text-gray-700 transition-colors hover:bg-gray-50 disabled:opacity-50"
                    >
                      {t("sendRequest")}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* IMAGE VIEWER POPUP */}
      <PanelPopup
        open={imageModalOpen}
        onClose={() => setImageModalOpen(false)}
        title={t("viewImage")}
        className="max-w-3xl"
      >
        <div className="relative flex flex-col items-center gap-4">
          <div className="relative flex max-h-[65vh] w-full items-center justify-center bg-gray-100">
            <img
              src={mainImageSrc}
              alt={flight?.strSupplierName || "flight"}
              className="max-h-[65vh] max-w-full object-contain"
            />
            {galleryImages.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() =>
                    setActiveImageIndex((prev) =>
                      prev === 0 ? galleryImages.length - 1 : prev - 1,
                    )
                  }
                  className="absolute left-2 cursor-pointer rounded-full bg-white/80 p-2 shadow hover:bg-white"
                  aria-label={t("prev")}
                >
                  <ChevronLeft size={20} />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setActiveImageIndex((prev) =>
                      prev === galleryImages.length - 1 ? 0 : prev + 1,
                    )
                  }
                  className="absolute right-2 cursor-pointer rounded-full bg-white/80 p-2 shadow hover:bg-white"
                  aria-label={t("next")}
                >
                  <ChevronRight size={20} />
                </button>
              </>
            )}
          </div>
        </div>
      </PanelPopup>

      {/* SEND REQUEST POPUP */}
      <PanelPopup
        open={requestModalOpen}
        onClose={() => setRequestModalOpen(false)}
        title={t("sendRequest")}
        className="max-w-lg"
        footer={
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setRequestModalOpen(false)}
              className="cursor-pointer rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
            >
              {t("cancel")}
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={handleSendRequest}
              className="cursor-pointer rounded-lg bg-[#257EF8] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1d4ed8] disabled:opacity-50"
            >
              {t("submit")}
            </button>
          </div>
        }
      >
        <div className="space-y-4">
          <div className="space-y-2">
            {pricedItems.map((item) => (
              <div
                key={item.key}
                className="flex items-center justify-between rounded-lg border border-gray-200 p-2.5 text-sm"
              >
                <div>
                  <p className="font-medium text-gray-800">
                    {item.strItemTypeName || item.strSupplierName}
                  </p>
                  <p className="text-xs text-gray-500">
                    {item.dtmDateStart} · x{item.quantity}
                  </p>
                </div>
                <span className="font-semibold text-[#2563eb]">
                  {fCurrency(
                    item.quantity * item.unitPrice,
                    currencyLabelOf(item.priceCurrencyId),
                  )}
                </span>
              </div>
            ))}
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              {t("requestNote")}
            </label>
            <textarea
              rows={4}
              value={requestNote}
              onChange={(e) => setRequestNote(e.target.value)}
              placeholder={t("requestNotePlaceholder")}
              className="w-full rounded-lg border border-gray-300 p-3 text-sm focus:border-[#2566b0] focus:outline-none"
            />
          </div>
        </div>
      </PanelPopup>
    </div>
  );
};

export default FlightDetail;

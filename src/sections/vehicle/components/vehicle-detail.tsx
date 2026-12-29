import { useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import {
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Filter,
  Home,
  MapPin,
  RefreshCcw,
  Search,
  ShoppingCart,
  Star,
  Users,
  X,
  ZoomIn,
} from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import ReactSlider from "react-slider";

import imgDefault from "@/assets/images/default-image.jpg";
import { useListCurrency } from "@/components/currency/useListCurrency";
import { useCurrency } from "@/components/currency/useCurrency";
import { DatePopup } from "@/components/generic-filter/date-popup";
import GuestPopup from "@/components/generic-filter/guest-popup";
import Pagination from "@/components/pagination/pagination";
import PanelPopup from "@/components/popup/panel-popup";
import { TableCore, type ColumnDef } from "@/components/table/table-core";
import { QUERY_KEYS } from "@/hooks/actions/query-keys";
import { useUser } from "@/hooks/actions/useAuth";
import { useComboboxByCode } from "@/hooks/actions/useComboBox";
import {
  addOrderBookingForTransport,
  useDetailVehicle,
  useListVehicleMappingPrice,
  useVehicleImages,
} from "@/hooks/actions/useVehicle";
import { useTranslate } from "@/locales";
import { paths } from "@/routes/paths";
import { getUrlImage } from "@/utils/format-image";
import { fCurrency } from "@/utils/format-number";
import { fDate, toBusinessDateIso } from "@/utils/format-time";
import { isValidValue } from "@/utils/utilts";
import { useToastStore } from "@/zustand/useToastStore";

import VehicleRequestPopup, {
  buildTransportMappingListParam,
  cleanNullableString,
  type SelectedVehicleBookingItem,
  type VehicleGuestSelection,
} from "./vehicle-request-popup";

const getStartOfToday = () => {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
};

const formatDateInputValue = (date: Date) => format(date, "yyyy-MM-dd");

const parseDateInputValue = (value: string, fallback: Date): Date => {
  const [year, month, day] = value.split("-").map(Number);
  if (!year || !month || !day) return fallback;
  const parsed = new Date(year, month - 1, day);
  return Number.isNaN(parsed.getTime()) ? fallback : parsed;
};

const parseInitialVehicleSearch = (
  searchString: string,
): { departureDate: Date; guest: VehicleGuestSelection } => {
  const defaultState = {
    departureDate: new Date(),
    guest: { adults: 1, children: 0, childAges: [] },
  };

  const raw = new URLSearchParams(searchString).get("vehicleSearchState");
  if (!raw) return defaultState;

  try {
    const parsed = JSON.parse(raw);
    const rawDate = parsed?.filters?.start || parsed?.draftFilters?.dtmDateStart;
    const parsedDate = rawDate ? new Date(rawDate) : null;
    const departureDate =
      parsedDate &&
      !Number.isNaN(parsedDate.getTime()) &&
      parsedDate >= getStartOfToday()
        ? parsedDate
        : new Date();

    const savedGuest = parsed?.filters?.guest;
    return {
      departureDate,
      guest: {
        adults:
          Number(savedGuest?.adults || parsed?.draftFilters?.intNoAdult) || 1,
        children: Number(savedGuest?.children) || 0,
        childAges: Array.isArray(savedGuest?.childAges)
          ? savedGuest.childAges
          : [],
      },
    };
  } catch {
    return defaultState;
  }
};

const formatPriceOrNA = (value: unknown, currencyLabel?: string) => {
  if (value === null || value === undefined || value === "") return "N/A";
  const amount = Number(value);
  if (Number.isNaN(amount) || amount <= 0) return "N/A";
  return fCurrency(amount, currencyLabel);
};

interface RowDraftState {
  dateStr: string;
  quantity: number;
  selectedItemTypeGUID: string;
}

const VehicleDetail = () => {
  const { t } = useTranslate("vehicle");
  const { t: tFilter } = useTranslate("genericFilter");
  const { selectedCurrency, currencyData } = useListCurrency();
  const { currencyId } = useCurrency();
  const { user } = useUser();
  const { showToast } = useToastStore();
  const queryClient = useQueryClient();
  const location = useLocation();

  const routeItem = (location.state as any)?.item;
  const searchParams = new URLSearchParams(location.search);
  const companyUrl = searchParams.get("company") || "";
  const vehicleId =
    routeItem?.strSupplierGUID || searchParams.get("vehicleId") || undefined;

  const initialSearch = useMemo(
    () => parseInitialVehicleSearch(location.search),
    [location.search],
  );

  // Right sidebar search criteria
  const [departureDate, setDepartureDate] = useState<Date>(
    initialSearch.departureDate,
  );
  const [guest, setGuest] = useState<VehicleGuestSelection>(
    initialSearch.guest,
  );
  const [activePopover, setActivePopover] = useState<"date" | "guest" | null>(
    null,
  );
  const datePopoverRef = useRef<HTMLDivElement>(null);
  const guestPopoverRef = useRef<HTMLDivElement>(null);

  // Supplier host & table filters
  const [selectedHostGUID, setSelectedHostGUID] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [itineraryInput, setItineraryInput] = useState("");
  const [durationRange, setDurationRange] = useState<[number, number]>([0, 3]);
  const [priceRange, setPriceRange] = useState<[number, number]>([0, 0]);
  const [selectedCarTypeIds, setSelectedCarTypeIds] = useState<string[]>([]);
  const [showCarTypes, setShowCarTypes] = useState(false);

  const [appliedFilters, setAppliedFilters] = useState({
    strFilterItineraryName: "",
    strDurationRange: null as string | null,
    strPriceRange: null as string | null,
    strListCarTypeID: null as string | null,
  });

  // Table row drafts, selected booking list, gallery & request popup
  const [rowDrafts, setRowDrafts] = useState<Record<string, RowDraftState>>({});
  const [selectedItems, setSelectedItems] = useState<
    SelectedVehicleBookingItem[]
  >([]);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [showRequestPopup, setShowRequestPopup] = useState(false);

  // Close date/guest popovers on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      const isOutsideDate =
        !datePopoverRef.current || !datePopoverRef.current.contains(target);
      const isOutsideGuest =
        !guestPopoverRef.current || !guestPopoverRef.current.contains(target);
      if (isOutsideDate && isOutsideGuest) {
        setActivePopover(null);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // API: Detail + Images + Car Types combobox ("020")
  const { vdData, dvdLoading, dvdError } = useDetailVehicle(
    {
      page: 1,
      pageSize: 1,
      strSupplierGUID: vehicleId,
    },
    Boolean(vehicleId),
  );

  const { imgData } = useVehicleImages(vehicleId);
  const { data: carTypeOptions = [] } = useComboboxByCode("020");

  const vehicle = vdData?.[0]?.[0] ?? null;
  const supplierHosts: any[] = vdData?.[1] ?? [];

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

  // API: Itinerary & Car Price Table
  const {
    mpData,
    mpPriceList,
    totalRecords,
    totalPages,
    mpLoading,
  } = useListVehicleMappingPrice(
    {
      page,
      pageSize,
      strSupplierGUID: vehicleId,
      strCompanyOwnerGUID: activeHost?.strCompanyOwnerGUID || null,
      strPriceLevelGUID: activeHost?.strPriceLevelGUID || null,
      dtmDateStart: departureDate,
      strFilterItineraryName: appliedFilters.strFilterItineraryName || null,
      strDurationRange: appliedFilters.strDurationRange,
      strPriceRange: appliedFilters.strPriceRange,
      strListCarTypeID: appliedFilters.strListCarTypeID,
      tblsReturn: "[0][1][2]",
    },
    Boolean(vehicleId),
  );

  // Track max duration & max price from API response
  const [maxDuration, setMaxDuration] = useState(3);
  const [maxPrice, setMaxPrice] = useState(0);

  useEffect(() => {
    const apiMaxDuration = Number(mpData?.[0]?.dblMaxDuration);
    const apiMaxPrice = Number(mpData?.[0]?.dblMaxPriceTo);

    if (apiMaxDuration > 0 && maxDuration === 3) {
      const ceiling = Math.ceil(apiMaxDuration);
      setMaxDuration(ceiling);
      setDurationRange([0, ceiling]);
    }
    if (apiMaxPrice > 0 && maxPrice === 0) {
      const ceiling = Math.ceil(apiMaxPrice);
      setMaxPrice(ceiling);
      setPriceRange([0, ceiling]);
    }
  }, [mpData, maxDuration, maxPrice]);

  // Build deduplicated gallery
  const galleryImages = useMemo(() => {
    const urls: string[] = [];
    if (
      typeof vehicle?.strSupplierImage === "string" &&
      isValidValue(vehicle.strSupplierImage) !== "---"
    ) {
      urls.push(getUrlImage(vehicle.strSupplierImage));
    }
    (imgData || []).forEach((img: any) => {
      const link = img?.strSupplierImageFileLink;
      if (typeof link === "string" && isValidValue(link) !== "---") {
        const fullUrl = getUrlImage(link);
        if (!urls.includes(fullUrl)) urls.push(fullUrl);
      }
    });
    return urls.length > 0 ? urls : [imgDefault];
  }, [vehicle?.strSupplierImage, imgData]);

  const [activeImageUrl, setActiveImageUrl] = useState<string>(imgDefault);
  useEffect(() => {
    setActiveImageUrl(galleryImages[0]);
  }, [galleryImages]);

  // Group car price options by row strSupplierMappingPriceGUID
  const priceOptionsByRow = useMemo(() => {
    const map = new Map<string, any[]>();
    (mpPriceList || []).forEach((priceItem: any) => {
      const refId = (
        priceItem?.strRefSupplierMappingPriceGUID || ""
      ).toLowerCase();
      if (!refId) return;
      const existing = map.get(refId) ?? [];
      existing.push(priceItem);
      map.set(refId, existing);
    });
    return map;
  }, [mpPriceList]);

  const getRowPriceOptions = (row: any) =>
    priceOptionsByRow.get(
      (row?.strSupplierMappingPriceGUID || "").toLowerCase(),
    ) ?? [];

  const getRowDraft = (row: any, rowKey: string): RowDraftState => {
    const options = getRowPriceOptions(row);
    const existing = rowDrafts[rowKey];
    const defaultItemTypeGUID = options[0]?.strItemTypeGUID || "";

    if (!existing) {
      return {
        dateStr: formatDateInputValue(departureDate),
        quantity: 1,
        selectedItemTypeGUID: defaultItemTypeGUID,
      };
    }

    const isOptionValid = options.some(
      (opt) => opt.strItemTypeGUID === existing.selectedItemTypeGUID,
    );

    return {
      ...existing,
      selectedItemTypeGUID: isOptionValid
        ? existing.selectedItemTypeGUID
        : defaultItemTypeGUID,
    };
  };

  const updateRowDraft = (
    row: any,
    rowKey: string,
    patch: Partial<RowDraftState>,
  ) => {
    setRowDrafts((prev) => ({
      ...prev,
      [rowKey]: {
        ...getRowDraft(row, rowKey),
        ...patch,
      },
    }));
  };

  // Currency the price-table rows are in (the API converts them to the selected currency)
  const getRowCurrencyId = (row: any): number | null => {
    const value = Number(row?.intCurrencyView);
    return Number.isFinite(value) && value > 0 ? value : currencyId;
  };
  const currencyLabelOf = (id?: number | null) =>
    (id ? currencyData.find((c) => Number(c.value) === id)?.label : undefined) ??
    selectedCurrency?.label;

  const handleSelectRow = (row: any, rowKey: string) => {
    const draft = getRowDraft(row, rowKey);
    if (draft.quantity <= 0) return;

    const options = getRowPriceOptions(row);
    const chosenCar =
      options.find(
        (opt) =>
          (opt?.strItemTypeGUID || "").toUpperCase() ===
          draft.selectedItemTypeGUID.toUpperCase(),
      ) ?? options[0];

    const itemDate = parseDateInputValue(draft.dateStr, departureDate);
    const unitPrice = Number(chosenCar?.dblPrice ?? row?.dblPrice) || 0;
    const unitComPrice = Number(chosenCar?.dblComPrice ?? row?.dblComPrice) || 0;
    const itemTypeGUID = chosenCar?.strItemTypeGUID || "";
    const itemTypeName =
      isValidValue(chosenCar?.strItemTypeName) !== "---"
        ? chosenCar.strItemTypeName
        : t("vehicle");
    const mappingGUID =
      chosenCar?.strSupplierMappingPriceGUID ||
      row?.strSupplierMappingPriceGUID ||
      "";
    const itineraryGUID = row?.strItineraryGUID || rowKey;

    const uniqueKey = `${itineraryGUID}_${draft.dateStr}_${itemTypeGUID}`;

    setSelectedItems((prev) => {
      const existingIndex = prev.findIndex((item) => item.key === uniqueKey);
      if (existingIndex >= 0) {
        return prev.map((item, idx) =>
          idx === existingIndex
            ? { ...item, intQuantity: item.intQuantity + draft.quantity }
            : item,
        );
      }

      return [
        ...prev,
        {
          key: uniqueKey,
          strItineraryGUID: itineraryGUID,
          strItineraryName: isValidValue(row?.strItineraryName),
          strSupplierMappingPriceGUID: mappingGUID,
          strItemTypeGUID: itemTypeGUID,
          strItemTypeName: itemTypeName,
          dtmDateStart: itemDate,
          intQuantity: draft.quantity,
          dblUnitPrice: unitPrice,
          dblUnitComPrice: unitComPrice,
          intPriceCurrencyID: getRowCurrencyId(row),
        },
      ];
    });
  };

  const handleRemoveSelectedItem = (key: string) => {
    setSelectedItems((prev) => prev.filter((item) => item.key !== key));
  };

  // Add to Cart mutation
  const { mutateAsync: addToCartApi, isPending: isAddingToCart } = useMutation({
    mutationFn: addOrderBookingForTransport,
  });

  const handleAddToCart = async () => {
    if (!selectedItems.length || !vehicleId) return;

    try {
      const childAgesParam =
        guest.childAges.length > 0 ? `${guest.childAges.join(",")},` : "";

      await addToCartApi({
        strUserGUID: cleanNullableString(user?.strUserGUID) ?? undefined,
        strSupplierGUID: cleanNullableString(vehicleId) ?? "",
        strCompanyPartnerGUID:
          cleanNullableString(user?.strCompanyGUID) ?? undefined,
        strCompanyOwnerGUID: cleanNullableString(
          activeHost?.strCompanyOwnerGUID,
        ),
        strOrderBookingGUID: null,
        intAdult: guest.adults,
        strListChildAge: childAgesParam,
        strListSupplierMappingPriceGUID:
          buildTransportMappingListParam(selectedItems),
        dtmDateStart: toBusinessDateIso(departureDate) ?? null,
      });

      queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.CART.LIST_CART] });
      showToast("success", t("addToCartSuccess"));
      setSelectedItems([]);
    } catch {
      showToast("error", t("unableToLoadData"));
    }
  };

  // Filter actions
  const handleApplyFilters = () => {
    setPage(1);
    setAppliedFilters({
      strFilterItineraryName: itineraryInput.trim(),
      strDurationRange:
        durationRange[0] > 0 || durationRange[1] < maxDuration
          ? `${durationRange[0]},${durationRange[1]}`
          : null,
      strPriceRange:
        maxPrice > 0 && (priceRange[0] > 0 || priceRange[1] < maxPrice)
          ? `${priceRange[0]},${priceRange[1]}`
          : null,
      strListCarTypeID:
        selectedCarTypeIds.length > 0 ? selectedCarTypeIds.join(",") : null,
    });
  };

  const handleResetFilters = () => {
    setPage(1);
    setItineraryInput("");
    setDurationRange([0, maxDuration]);
    setPriceRange([0, maxPrice]);
    setSelectedCarTypeIds([]);
    setAppliedFilters({
      strFilterItineraryName: "",
      strDurationRange: null,
      strPriceRange: null,
      strListCarTypeID: null,
    });
  };

  const toggleCarType = (carTypeId: string) => {
    setSelectedCarTypeIds((prev) =>
      prev.includes(carTypeId)
        ? prev.filter((id) => id !== carTypeId)
        : [...prev, carTypeId],
    );
  };

  // Selected cars priced from the price table currently loaded, so the "Đặt xe" box follows the
  // selected currency. A car that is not in the loaded table (another page or filter) keeps the
  // price it was selected with, shown in that price's own currency.
  const rowsCurrencyId = mpData?.length ? getRowCurrencyId(mpData[0]) : null;
  const pricedSelectedItems: SelectedVehicleBookingItem[] = selectedItems.map(
    (item) => {
      if (mpLoading || !rowsCurrencyId || item.intPriceCurrencyID === rowsCurrencyId)
        return item;
      const itemKey = (item.strItineraryGUID || "").toUpperCase();
      const row = (mpData || []).find(
        (r: any) =>
          (r?.strItineraryGUID || r?.strSupplierMappingPriceGUID || "").toUpperCase() ===
          itemKey,
      );
      if (!row) return item;
      const car = item.strItemTypeGUID
        ? getRowPriceOptions(row).find(
            (opt) =>
              (opt?.strItemTypeGUID || "").toUpperCase() ===
              item.strItemTypeGUID.toUpperCase(),
          )
        : undefined;
      return {
        ...item,
        dblUnitPrice: Number(car?.dblPrice ?? row?.dblPrice) || 0,
        dblUnitComPrice: Number(car?.dblComPrice ?? row?.dblComPrice) || 0,
        intPriceCurrencyID: rowsCurrencyId,
      };
    },
  );
  const isInSelectedCurrency = (item: SelectedVehicleBookingItem) =>
    !item.intPriceCurrencyID || item.intPriceCurrencyID === currencyId;
  const hasOtherCurrencyItems = pricedSelectedItems.some(
    (item) => !isInSelectedCurrency(item),
  );

  // Totals for right sidebar
  const totalSelectedVehicles = selectedItems.reduce(
    (sum, item) => sum + item.intQuantity,
    0,
  );
  const totalSelectedPrice = pricedSelectedItems.reduce(
    (sum, item) =>
      isInSelectedCurrency(item) ? sum + item.intQuantity * item.dblUnitPrice : sum,
    0,
  );
  const totalSelectedCommission = pricedSelectedItems.reduce(
    (sum, item) =>
      isInSelectedCurrency(item) ? sum + item.intQuantity * item.dblUnitComPrice : sum,
    0,
  );

  const todayMinDateStr = formatDateInputValue(new Date());

  const colDefs: ColumnDef<any>[] = [
    {
      field: "No",
      headerName: t("serialNumber"),
      render: (value) => (
        <span className="text-sm text-slate-600">{value ?? "-"}</span>
      ),
    },
    {
      field: "strItineraryName",
      headerName: t("itineraryName"),
      render: (value) => (
        <div className="max-w-[220px] text-sm font-medium leading-5 text-slate-800">
          {isValidValue(value)}
        </div>
      ),
    },
    {
      field: "dtmDateStart",
      headerName: t("startDate"),
      render: (_, row, rowIndex) => {
        const rowKey = String(
          row?.strSupplierMappingPriceGUID || row?.No || rowIndex,
        );
        const draft = getRowDraft(row, rowKey);
        return (
          <input
            type="date"
            min={todayMinDateStr}
            value={draft.dateStr}
            onChange={(e) =>
              updateRowDraft(row, rowKey, { dateStr: e.target.value })
            }
            className="h-9 w-[135px] rounded border border-slate-300 bg-white px-2 text-xs text-slate-700 outline-none focus:border-[#2566b0]"
          />
        );
      },
    },
    {
      field: "intQuantity",
      headerName: t("quantity"),
      render: (_, row, rowIndex) => {
        const rowKey = String(
          row?.strSupplierMappingPriceGUID || row?.No || rowIndex,
        );
        const draft = getRowDraft(row, rowKey);
        return (
          <input
            type="number"
            min={1}
            max={999}
            value={draft.quantity}
            onChange={(e) => {
              const nextQty = Math.max(0, Number(e.target.value) || 0);
              updateRowDraft(row, rowKey, { quantity: nextQty });
            }}
            className="h-9 w-[64px] rounded border border-slate-300 bg-white px-2 text-center text-sm text-slate-700 outline-none focus:border-[#2566b0]"
          />
        );
      },
    },
    {
      field: "strItemTypeGUID",
      headerName: t("selectVehicle"),
      render: (_, row, rowIndex) => {
        const rowKey = String(
          row?.strSupplierMappingPriceGUID || row?.No || rowIndex,
        );
        const options = getRowPriceOptions(row);
        const draft = getRowDraft(row, rowKey);

        return (
          <select
            value={draft.selectedItemTypeGUID}
            onChange={(e) =>
              updateRowDraft(row, rowKey, {
                selectedItemTypeGUID: e.target.value,
              })
            }
            className="h-9 w-[160px] rounded border border-slate-300 bg-white px-2 text-xs text-slate-700 outline-none focus:border-[#2566b0]"
          >
            {options.length > 0 ? (
              options.map((car: any) => (
                <option key={car.strItemTypeGUID} value={car.strItemTypeGUID}>
                  {isValidValue(car.strItemTypeName)}
                </option>
              ))
            ) : (
              <option value="">---</option>
            )}
          </select>
        );
      },
    },
    {
      field: "dblPrice",
      headerName: t("unitPrice"),
      render: (_, row, rowIndex) => {
        const rowKey = String(
          row?.strSupplierMappingPriceGUID || row?.No || rowIndex,
        );
        const options = getRowPriceOptions(row);
        const draft = getRowDraft(row, rowKey);
        const chosenCar =
          options.find(
            (opt) => opt.strItemTypeGUID === draft.selectedItemTypeGUID,
          ) ?? options[0];
        const unitPrice = chosenCar?.dblPrice ?? row?.dblPrice;

        return (
          <div className="whitespace-nowrap text-sm text-slate-700">
            {formatPriceOrNA(unitPrice, selectedCurrency?.label)}
          </div>
        );
      },
    },
    {
      field: "dblTotalPrice",
      headerName: t("totalPrice"),
      render: (_, row, rowIndex) => {
        const rowKey = String(
          row?.strSupplierMappingPriceGUID || row?.No || rowIndex,
        );
        const options = getRowPriceOptions(row);
        const draft = getRowDraft(row, rowKey);
        const chosenCar =
          options.find(
            (opt) => opt.strItemTypeGUID === draft.selectedItemTypeGUID,
          ) ?? options[0];
        const unitPrice = Number(chosenCar?.dblPrice ?? row?.dblPrice) || 0;
        const total = unitPrice * draft.quantity;

        return (
          <div className="whitespace-nowrap text-sm font-semibold text-slate-800">
            {total > 0 ? fCurrency(total, selectedCurrency?.label) : "N/A"}
          </div>
        );
      },
    },
    {
      field: "action",
      headerName: t("action"),
      render: (_, row, rowIndex) => {
        const rowKey = String(
          row?.strSupplierMappingPriceGUID || row?.No || rowIndex,
        );
        const draft = getRowDraft(row, rowKey);

        return (
          <button
            type="button"
            disabled={draft.quantity <= 0}
            onClick={() => handleSelectRow(row, rowKey)}
            className="h-9 min-w-[68px] cursor-pointer rounded bg-[#16a34a] px-3 text-xs font-semibold text-white transition hover:bg-[#15803d] disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
          >
            {t("select")}
          </button>
        );
      },
    },
  ];

  if (dvdLoading && !vehicle) {
    return (
      <section className="min-h-screen animate-pulse bg-slate-50 px-6 py-10">
        <div className="mx-auto max-w-7xl space-y-6">
          <div className="h-12 rounded-xl bg-slate-200" />
          <div className="flex flex-col gap-8 lg:flex-row">
            <div className="flex-1 space-y-4">
              <div className="h-56 rounded-2xl bg-slate-200" />
              <div className="h-80 rounded-2xl bg-slate-200" />
            </div>
            <div className="h-80 w-full rounded-2xl bg-slate-200 lg:w-[330px]" />
          </div>
        </div>
      </section>
    );
  }

  if (dvdError) {
    return (
      <div className="py-20 text-center text-red-500">
        {t("unableToLoadData")}
      </div>
    );
  }

  const descriptionHtml =
    typeof vehicle?.strDescription === "string" && vehicle.strDescription.trim()
      ? vehicle.strDescription
      : typeof vehicle?.strRemark === "string" && vehicle.strRemark.trim()
        ? vehicle.strRemark
        : "";

  const activeImageIndex = Math.max(0, galleryImages.indexOf(activeImageUrl));
  const priceStep = maxPrice > 100000 ? 100000 : 1;

  return (
    <section className="min-h-screen bg-slate-50 px-6 py-10 text-slate-700">
      <div className="mx-auto max-w-7xl">
        {/* Breadcrumb */}
        <div className="mb-6">
          <nav className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-500 shadow-sm">
            <Link
              to={`${paths.shop.vehicle.list}${companyUrl ? `?company=${companyUrl}` : ""}`}
              className="flex items-center text-slate-400 transition-colors hover:text-[#2566b0]"
            >
              <Home size={20} />
            </Link>
            <span className="text-slate-400">&gt;</span>
            <span className="line-clamp-1 font-medium text-slate-600">
              {isValidValue(vehicle?.strSupplierName) !== "---"
                ? vehicle.strSupplierName
                : t("vehicleDetail")}
            </span>
          </nav>
        </div>

        <div className="flex flex-col items-start gap-8 lg:flex-row">
          {/* LEFT: Info, Gallery & Itinerary Table */}
          <div className="min-w-0 flex-1 space-y-8">
            {/* Supplier Header + Gallery */}
            <div className="flex flex-col gap-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row">
              <div className="w-full shrink-0 space-y-2 sm:w-72">
                <div
                  onClick={() => setLightboxIndex(activeImageIndex)}
                  className="group relative h-48 w-full cursor-zoom-in overflow-hidden rounded-xl bg-slate-100"
                >
                  <img
                    src={activeImageUrl}
                    alt={isValidValue(vehicle?.strSupplierName)}
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = imgDefault;
                    }}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                  <div className="absolute right-2 top-2 flex items-center gap-1 rounded-full bg-black/55 px-2.5 py-1 text-[11px] font-medium text-white">
                    <ZoomIn size={12} />
                    <span>
                      {activeImageIndex + 1}/{galleryImages.length}
                    </span>
                  </div>
                </div>

                {galleryImages.length > 1 && (
                  <div className="flex gap-2 overflow-x-auto pb-1">
                    {galleryImages.map((imgUrl, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setActiveImageUrl(imgUrl)}
                        className={`h-12 w-16 shrink-0 cursor-pointer overflow-hidden rounded-lg border-2 ${
                          activeImageUrl === imgUrl
                            ? "border-[#2566b0]"
                            : "border-transparent opacity-65 hover:opacity-100"
                        }`}
                      >
                        <img
                          src={imgUrl}
                          alt=""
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

              <div className="flex flex-1 flex-col pt-1">
                <h1 className="text-2xl font-bold uppercase tracking-wide text-slate-800">
                  {isValidValue(vehicle?.strSupplierName)}
                </h1>

                <div className="mb-3 mt-2 flex items-center gap-1">
                  {[...Array(5)].map((_, i) => (
                    <Star
                      key={i}
                      size={15}
                      className={
                        i < (Number(vehicle?.intEasiaCateID) || 0)
                          ? "fill-orange-400 text-orange-400"
                          : "text-gray-300"
                      }
                    />
                  ))}
                </div>

                <div className="mb-2 flex items-start gap-2 text-sm text-slate-600">
                  <MapPin size={15} className="mt-0.5 shrink-0 text-slate-400" />
                  <span>{isValidValue(vehicle?.strSupplierAddr)}</span>
                </div>

                <div className="mt-2 border-t border-slate-100 pt-2">
                  <p className="text-sm font-semibold text-slate-700">
                    {t("description")}:
                  </p>
                  {descriptionHtml ? (
                    <div
                      className="prose prose-sm mt-1 max-w-none text-slate-600"
                      dangerouslySetInnerHTML={{ __html: descriptionHtml }}
                    />
                  ) : (
                    <p className="mt-1 text-sm italic text-slate-400">
                      {t("noData")}
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Select Itinerary & Filters */}
            <div className="space-y-4">
              <h2 className="text-xl font-bold text-slate-800">
                {t("selectItinerary")}
              </h2>

              <div className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                {/* Supplier Host */}
                {supplierHosts.length > 0 && (
                  <div>
                    <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                      {t("selectSupplier")}
                    </label>
                    <select
                      value={activeHost?.strCompanyOwnerGUID || ""}
                      onChange={(e) => {
                        setSelectedHostGUID(e.target.value);
                        setPage(1);
                      }}
                      className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-700 outline-none focus:border-[#2566b0]"
                    >
                      {supplierHosts.map((host, idx) => (
                        <option
                          key={host?.strCompanyOwnerGUID || idx}
                          value={host?.strCompanyOwnerGUID || ""}
                        >
                          {host?.strCompanyName} ({t("priceFrom")}:{" "}
                          {formatPriceOrNA(
                            host?.dblPriceFrom,
                            selectedCurrency?.label,
                          )}
                          /{t("perVehicle")})
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {/* Main Filter Row */}
                <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
                  <div>
                    <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                      {t("itineraryName")}
                    </label>
                    <input
                      type="text"
                      value={itineraryInput}
                      onChange={(e) => setItineraryInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          handleApplyFilters();
                        }
                      }}
                      className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-[#2566b0]"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-semibold text-slate-700">
                      {t("duration")}
                    </label>
                    <ReactSlider
                      className="h-2 w-full"
                      thumbClassName="-top-1.5 h-5 w-5 cursor-pointer rounded-full border border-slate-300 bg-[#2566b0] shadow-xs"
                      trackClassName="h-2 rounded"
                      min={0}
                      max={Math.max(1, maxDuration)}
                      step={1}
                      value={durationRange}
                      onChange={(val: any) =>
                        setDurationRange(val as [number, number])
                      }
                      renderTrack={(props: any, state: any) => {
                        const { key, ...rest } = props;
                        return (
                          <div
                            key={key}
                            {...rest}
                            className={`h-2 rounded ${
                              state.index === 1 ? "bg-[#2566b0]" : "bg-slate-200"
                            }`}
                          />
                        );
                      }}
                    />
                    <div className="mt-3 flex justify-between text-xs text-slate-600">
                      <span>{t("days", { count: durationRange[0] })}</span>
                      <span>{t("days", { count: durationRange[1] })}</span>
                    </div>
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-semibold text-slate-700">
                      {t("price")}
                    </label>
                    <ReactSlider
                      className="h-2 w-full"
                      thumbClassName="-top-1.5 h-5 w-5 cursor-pointer rounded-full border border-slate-300 bg-[#2566b0] shadow-xs"
                      trackClassName="h-2 rounded"
                      min={0}
                      max={Math.max(1, maxPrice)}
                      step={priceStep}
                      value={priceRange}
                      onChange={(val: any) => setPriceRange(val as [number, number])}
                      renderTrack={(props: any, state: any) => {
                        const { key, ...rest } = props;
                        return (
                          <div
                            key={key}
                            {...rest}
                            className={`h-2 rounded ${
                              state.index === 1 ? "bg-[#2566b0]" : "bg-slate-200"
                            }`}
                          />
                        );
                      }}
                    />
                    <div className="mt-3 flex justify-between text-xs text-slate-600">
                      <span>
                        {fCurrency(priceRange[0], selectedCurrency?.label)}
                      </span>
                      <span>
                        {fCurrency(priceRange[1], selectedCurrency?.label)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Filter Buttons */}
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleApplyFilters}
                    className="flex h-9 cursor-pointer items-center gap-1.5 rounded-lg bg-[#0b56a8] px-4 text-sm font-medium text-white transition hover:bg-blue-800"
                  >
                    <Filter className="h-4 w-4" />
                    {t("filter")}
                  </button>

                  <button
                    type="button"
                    onClick={handleResetFilters}
                    title={t("reset")}
                    className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-600 transition hover:bg-slate-50"
                  >
                    <RefreshCcw className="h-4 w-4" />
                  </button>

                  {carTypeOptions.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setShowCarTypes((prev) => !prev)}
                      className="flex h-9 cursor-pointer items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 text-xs font-medium text-[#2566b0] transition hover:bg-blue-50"
                    >
                      <Search className="h-3.5 w-3.5" />
                      <span>{t("carType")}</span>
                      <ChevronDown
                        className={`h-4 w-4 transition-transform ${
                          showCarTypes ? "rotate-180" : ""
                        }`}
                      />
                    </button>
                  )}
                </div>

                {/* Collapsible Car Type Filter (Combo "020") */}
                {showCarTypes && carTypeOptions.length > 0 && (
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                    <div className="flex flex-wrap gap-3">
                      {carTypeOptions.map((option) => (
                        <label
                          key={option.value}
                          className="inline-flex cursor-pointer items-center gap-1.5 text-xs text-slate-700"
                        >
                          <input
                            type="checkbox"
                            checked={selectedCarTypeIds.includes(option.value)}
                            onChange={() => toggleCarType(option.value)}
                            className="h-4 w-4 rounded accent-[#2566b0]"
                          />
                          <span>{option.label}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                )}

                {/* Itinerary Price Table */}
                <TableCore
                  rowData={mpData ?? []}
                  columnDefs={colDefs}
                  loading={mpLoading}
                />

                {totalRecords > 0 && (
                  <Pagination
                    currentPage={page}
                    totalPages={totalPages || 1}
                    totalRecords={totalRecords}
                    recordsPerPage={pageSize}
                    onPageChange={setPage}
                    onRecordsPerPageChange={(size) => {
                      setPageSize(size);
                      setPage(1);
                    }}
                  />
                )}
              </div>
            </div>
          </div>

          {/* RIGHT: Booking Criteria & Selected Vehicles Summary */}
          <div className="sticky top-28 w-full shrink-0 lg:w-[340px]">
            <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-md">
              <h2 className="text-xl font-bold text-[#2566b0]">
                {t("bookVehicle")}
              </h2>

              {/* Departure Date */}
              <div className="relative" ref={datePopoverRef}>
                <label className="mb-1 block text-sm font-semibold text-slate-700">
                  {t("departureDate")} <span className="text-red-500">*</span>
                </label>
                <button
                  type="button"
                  onClick={() =>
                    setActivePopover((prev) =>
                      prev === "date" ? null : "date",
                    )
                  }
                  className="flex w-full cursor-pointer items-center justify-between rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-left text-sm outline-none focus:border-[#2566b0]"
                >
                  <span className="font-medium text-slate-800">
                    {fDate(departureDate)}
                  </span>
                  <CalendarDays size={16} className="text-[#2566b0]" />
                </button>

                {activePopover === "date" && (
                  <div className="absolute left-0 top-full z-50 mt-1.5">
                    <DatePopup
                      isOpen
                      compact
                      value={departureDate}
                      onApply={(date) => {
                        if (date) setDepartureDate(date);
                        setActivePopover(null);
                      }}
                    />
                  </div>
                )}
              </div>

              {/* Guests */}
              <div className="relative" ref={guestPopoverRef}>
                <label className="mb-1 block text-sm font-semibold text-slate-700">
                  {tFilter("guest")}
                </label>
                <button
                  type="button"
                  onClick={() =>
                    setActivePopover((prev) =>
                      prev === "guest" ? null : "guest",
                    )
                  }
                  className="flex w-full cursor-pointer items-center justify-between rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-left text-sm outline-none focus:border-[#2566b0]"
                >
                  <span className="flex items-center gap-2 font-medium text-slate-800">
                    <Users size={16} className="text-[#2566b0]" />
                    {guest.adults} {tFilter("adult")} - {guest.children}{" "}
                    {tFilter("child")}
                  </span>
                  <ChevronDown size={16} className="text-slate-400" />
                </button>

                {activePopover === "guest" && (
                  <div className="absolute right-0 top-full z-50 mt-1.5">
                    <GuestPopup
                      isOpen
                      value={guest}
                      onDone={(nextGuest) => {
                        setGuest(nextGuest);
                        setActivePopover(null);
                      }}
                    />
                  </div>
                )}
              </div>

              {/* Selected Booking Items */}
              {selectedItems.length > 0 && (
                <div className="space-y-3 border-t-2 border-slate-200 pt-4">
                  <div className="max-h-60 space-y-2.5 overflow-y-auto pr-1">
                    {pricedSelectedItems.map((item) => (
                      <div
                        key={item.key}
                        className="relative rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs"
                      >
                        <button
                          type="button"
                          onClick={() => handleRemoveSelectedItem(item.key)}
                          className="absolute right-2 top-2 cursor-pointer text-slate-400 hover:text-red-500"
                          aria-label="Remove"
                        >
                          <X size={14} />
                        </button>
                        <div className="pr-5 font-semibold text-slate-800">
                          {item.strItineraryName} - {item.strItemTypeName}
                        </div>
                        <div className="mt-1 text-slate-500">
                          {fDate(item.dtmDateStart)} &bull; {item.intQuantity} x{" "}
                          {fCurrency(
                            item.dblUnitPrice,
                            currencyLabelOf(item.intPriceCurrencyID),
                          )}
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Summary Totals */}
                  <div className="space-y-1 border-t border-slate-200 pt-3 text-sm">
                    <div className="text-orange-500">
                      {t("totalVehicles")}:{" "}
                      <span className="font-bold">{totalSelectedVehicles}</span>
                    </div>
                    <div className="text-lg font-bold text-[#2563eb]">
                      {t("totalPrice")}:{" "}
                      {fCurrency(totalSelectedPrice, selectedCurrency?.label)}
                    </div>
                    {hasOtherCurrencyItems && !mpLoading && (
                      <div className="text-xs text-amber-600">
                        {t("selectedCarsOtherCurrencyHint")}
                      </div>
                    )}
                    <div className="text-xs text-slate-500">
                      ({t("totalCommission")}:{" "}
                      {fCurrency(
                        totalSelectedCommission,
                        selectedCurrency?.label,
                      )}
                      )
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="space-y-2 pt-1">
                    <button
                      type="button"
                      disabled={isAddingToCart}
                      onClick={handleAddToCart}
                      className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#2566b0] py-2.5 text-sm font-semibold text-white transition hover:bg-[#1e5492] disabled:opacity-50"
                    >
                      <ShoppingCart size={16} />
                      {isAddingToCart ? "..." : t("addToCart")}
                    </button>

                    <button
                      type="button"
                      onClick={() => setShowRequestPopup(true)}
                      className="w-full cursor-pointer rounded-full border border-slate-300 bg-white py-2.5 text-sm font-semibold text-slate-700 transition hover:border-[#2566b0] hover:text-[#2566b0]"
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

      {/* Image Preview Popup */}
      <PanelPopup
        open={lightboxIndex !== null}
        onClose={() => setLightboxIndex(null)}
        title={
          isValidValue(vehicle?.strSupplierName) !== "---"
            ? vehicle.strSupplierName
            : t("vehicleDetail")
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
                alt=""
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
                    className="absolute left-2.5 top-1/2 flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-black/50 text-white hover:bg-black/75"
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
                    className="absolute right-2.5 top-1/2 flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-black/50 text-white hover:bg-black/75"
                  >
                    <ChevronRight size={20} />
                  </button>
                </>
              )}
            </div>
          </div>
        )}
      </PanelPopup>

      {/* Send Request Popup */}
      <VehicleRequestPopup
        open={showRequestPopup}
        onClose={() => setShowRequestPopup(false)}
        onSubmitted={() => setSelectedItems([])}
        supplierGUID={vehicleId || ""}
        companyOwnerGUID={activeHost?.strCompanyOwnerGUID || null}
        selectedItems={pricedSelectedItems}
        departureDate={departureDate}
        guest={guest}
      />
    </section>
  );
};

export default VehicleDetail;

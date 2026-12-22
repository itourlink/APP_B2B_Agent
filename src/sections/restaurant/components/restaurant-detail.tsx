import { useEffect, useMemo, useRef, useState } from "react";
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Filter,
  Home,
  RotateCcw,
  Star,
} from "lucide-react";
import { format } from "date-fns";
import ReactSlider from "react-slider";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import DOMPurify from "dompurify";

import imgDefault from "@/assets/images/default-image.jpg";
import { useListCurrency } from "@/components/currency/useListCurrency";
import { DatePopup } from "@/components/generic-filter/date-popup";
import GuestPopup from "@/components/generic-filter/guest-popup";
import PanelPopup from "@/components/popup/panel-popup";
import { TableCore, type ColumnDef } from "@/components/table/table-core";
import { QUERY_KEYS } from "@/hooks/actions/query-keys";
import { useUser } from "@/hooks/actions/useAuth";
import { useListCompanyOwner } from "@/hooks/actions/useCompanyOwner";
import {
  addOrderBookingForRestaurant,
  useDetailRestaurant,
  useListImage,
  useListRestaurantMappingPrice,
} from "@/hooks/actions/useRestaurant";
import { useListSQLData } from "@/hooks/actions/useSql";
import { useTranslate } from "@/locales";
import { paths } from "@/routes/paths";
import { getUrlImage } from "@/utils/format-image";
import { fCurrency } from "@/utils/format-number";
import { useToastStore } from "@/zustand/useToastStore";
import { RestaurantSearch } from "./restaurant-search";

const toBusinessDateIso = (date: Date) => format(date, "yyyy-MM-dd");

interface MealTypeOption {
  intID: number;
  strName: string;
}

const getPriceSuffixByMealId = (mealId: number) =>
  mealId !== 1 ? String(mealId - 1) : "";

const getRowAvailableMeals = (
  row: any,
  mealTypes: MealTypeOption[]
): MealTypeOption[] => {
  const rawIds = typeof row?.strListLinkID === "string" ? row.strListLinkID : "";
  if (!rawIds.trim()) return [];
  const idTokens = rawIds
    .split(/[,;|#\s]+/)
    .map((s: string) => s.trim())
    .filter(Boolean);
  return mealTypes.filter((m) => idTokens.includes(String(m.intID)));
};

const isRowEnabledForBooking = (row: any) =>
  row?.IsEnableInput === undefined
    ? true
    : row?.IsEnableInput === true || row?.IsEnableInput === 1;

const isQuantityInPaxRange = (row: any, qty: number) => {
  if (!Number.isFinite(qty) || qty <= 0) return false;
  const paxFrom = Number(row?.intPaxFrom ?? 0);
  const paxTo = Number(row?.intPaxTo ?? 0);
  if (paxFrom > 0 && qty < paxFrom) return false;
  if (paxTo > 0 && qty > paxTo) return false;
  return true;
};

const RestaurantDetail = () => {
  const { t } = useTranslate("restaurant");
  const { user } = useUser();
  const { coData } = useListCompanyOwner();
  const { selectedCurrency } = useListCurrency();
  const { showToast } = useToastStore();
  const queryClient = useQueryClient();

  const location = useLocation();
  const [searchParams] = useSearchParams();
  const item = location?.state?.item;
  const companyUrl = searchParams.get("company") || "";
  const restaurantId =
    searchParams.get("restaurantId") || item?.strSupplierGUID || "";

  const searchSnapshot = useMemo(() => {
    const raw = searchParams.get("restaurantSearchState");
    if (!raw) return null;
    try {
      return JSON.parse(raw);
    } catch {
      return null;
    }
  }, [searchParams]);

  const initialDateParam = searchParams.get("date");
  const initialAdultsParam =
    Number(searchParams.get("adults")) ||
    Number(searchSnapshot?.filters?.guestRoom?.adults) ||
    1;
  const initialChildAges: number[] = Array.isArray(
    searchSnapshot?.filters?.guestRoom?.childAges
  )
    ? searchSnapshot.filters.guestRoom.childAges
    : [];

  const [bookingDate, setBookingDate] = useState<Date | null>(() => {
    if (initialDateParam) {
      const parsed = new Date(initialDateParam);
      if (!isNaN(parsed.getTime())) return parsed;
    }
    return new Date();
  });
  const [adults, setAdults] = useState<number>(initialAdultsParam);
  const [childAges, setChildAges] = useState<number[]>(initialChildAges);

  useEffect(() => {
    setAdults(initialAdultsParam);
    setChildAges(initialChildAges);
    if (initialDateParam) {
      const parsed = new Date(initialDateParam);
      if (!isNaN(parsed.getTime())) setBookingDate(parsed);
    }
  }, [initialDateParam, initialAdultsParam, JSON.stringify(initialChildAges)]);

  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showGuestPicker, setShowGuestPicker] = useState(false);
  const datePickerRef = useRef<HTMLDivElement>(null);
  const guestPickerRef = useRef<HTMLDivElement>(null);

  // Filter panel states (matches legacy layout)
  const [showSearchPanel, setShowSearchPanel] = useState(true);
  const [draftMenuName, setDraftMenuName] = useState("");
  const [draftDishName, setDraftDishName] = useState("");
  const [draftMealTypeId, setDraftMealTypeId] = useState("");
  const [priceRange, setPriceRange] = useState<[number, number]>([0, 0]);
  const [maxPrice, setMaxPrice] = useState<number>(0);

  const [appliedFilters, setAppliedFilters] = useState<{
    strFilterItemTypeName: string | null;
    strFilterDishName: string | null;
    strListMealTypeID: string | null;
    strPriceRange: string | null;
  }>({
    strFilterItemTypeName: null,
    strFilterDishName: null,
    strListMealTypeID: null,
    strPriceRange: null,
  });

  const [selectedCompany, setSelectedCompany] = useState<any>(null);
  const [isBooking, setIsBooking] = useState(false);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [previewImage, setPreviewImage] = useState<string | null>(null);

  // Per-row selection: checked, quantity & selected meal type ID
  const [rowSelections, setRowSelections] = useState<
    Record<string, { checked: boolean; quantity: number; mealTypeId: number }>
  >({});

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (datePickerRef.current && !datePickerRef.current.contains(target)) {
        setShowDatePicker(false);
      }
      if (guestPickerRef.current && !guestPickerRef.current.contains(target)) {
        setShowGuestPicker(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const dtmDateStart = useMemo(
    () => (bookingDate ? toBusinessDateIso(bookingDate) : null),
    [bookingDate]
  );

  // Meal types from MC11 (matches legacy module-detail.js)
  const { ctData: mealTypeRaw } = useListSQLData({
    strTableName: "MC11",
    strFeildSelect: "MC11_MealTypeID AS intID,MC11_MealTypeName AS strName",
    strWhere: "WHERE IsActive = 1 ORDER BY MC11_Order",
  });

  const mealTypes: MealTypeOption[] = useMemo(() => {
    const arr = Array.isArray(mealTypeRaw?.[0])
      ? mealTypeRaw[0]
      : Array.isArray(mealTypeRaw)
        ? mealTypeRaw
        : [];
    return arr
      .filter((m: any) => m?.intID != null && m?.strName)
      .map((m: any) => ({
        intID: Number(m.intID),
        strName: String(m.strName),
      }));
  }, [mealTypeRaw]);

  // Detail info
  const { rdlData } = useDetailRestaurant({
    page: 1,
    pageSize: 1,
    strSupplierGUID: restaurantId,
    dtmDateStart,
  });

  const restaurant = rdlData?.[0]?.[0] || item;
  const companyList: any[] = Array.isArray(rdlData?.[1]) ? rdlData[1] : [];

  useEffect(() => {
    if (companyList.length > 0 && !selectedCompany) {
      setSelectedCompany(companyList[0]);
    }
  }, [companyList, selectedCompany]);

  // Images (uses strSupplierImageFileLink to match legacy)
  const { imgData } = useListImage({
    page: null,
    pageSize: null,
    strSupplierGUID: restaurantId,
  });

  const galleryImages = useMemo(() => {
    const list: string[] = [];
    if (
      typeof restaurant?.strSupplierImage === "string" &&
      restaurant.strSupplierImage.trim()
    ) {
      list.push(getUrlImage(restaurant.strSupplierImage));
    }
    if (Array.isArray(imgData)) {
      imgData.forEach((img: any) => {
        const fileLink = img?.strSupplierImageFileLink;
        if (typeof fileLink === "string" && fileLink.trim()) {
          const url = getUrlImage(fileLink);
          if (!list.includes(url)) list.push(url);
        }
      });
    }
    return list;
  }, [restaurant?.strSupplierImage, imgData]);

  // Menu & mapping price
  const { mpData, mpLoading } = useListRestaurantMappingPrice({
    page: 1,
    pageSize: 50,
    strSupplierGUID: restaurantId,
    strCompanyOwnerGUID:
      selectedCompany?.strCompanyOwnerGUID || coData?.strCompanyGUID || null,
    strPriceLevelGUID:
      selectedCompany?.strPriceLevelGUID || coData?.strPriceLevelGUID || null,
    dtmDateStart,
    strFilterItemTypeName: appliedFilters.strFilterItemTypeName,
    strFilterDishName: appliedFilters.strFilterDishName,
    strListMealTypeID: appliedFilters.strListMealTypeID,
    strPriceRange: appliedFilters.strPriceRange,
    intTotalPax: adults + childAges.length,
  });

  // Sync maxPrice from API response (matches legacy dblMaxPriceTo)
  useEffect(() => {
    const apiMax = Number(mpData?.[0]?.dblMaxPriceTo || 0);
    if (apiMax > 0 && apiMax !== maxPrice) {
      setMaxPrice(apiMax);
      setPriceRange([0, apiMax]);
    }
  }, [mpData, maxPrice]);

  const handleApplyFilter = () => {
    const isPriceChanged =
      maxPrice > 0 && (priceRange[0] > 0 || priceRange[1] < maxPrice);
    setAppliedFilters({
      strFilterItemTypeName: draftMenuName.trim() || null,
      strFilterDishName: draftDishName.trim() || null,
      strListMealTypeID: draftMealTypeId || null,
      strPriceRange: isPriceChanged
        ? `${priceRange[0]},${priceRange[1]}`
        : null,
    });
  };

  const handleResetFilter = () => {
    setDraftMenuName("");
    setDraftDishName("");
    setDraftMealTypeId("");
    setPriceRange([0, maxPrice]);
    setAppliedFilters({
      strFilterItemTypeName: null,
      strFilterDishName: null,
      strListMealTypeID: null,
      strPriceRange: null,
    });
  };

  const getRowSelection = (row: any) => {
    const key = row?.strSupplierMappingPriceGUID || "";
    const existing = rowSelections[key];
    const availableMeals = getRowAvailableMeals(row, mealTypes);
    const defaultMealId = availableMeals[0]?.intID ?? 1;

    return {
      checked: existing?.checked ?? false,
      quantity: existing?.quantity ?? 0,
      mealTypeId:
        existing?.mealTypeId &&
        (availableMeals.length === 0 ||
          availableMeals.some((m) => m.intID === existing.mealTypeId))
          ? existing.mealTypeId
          : defaultMealId,
      availableMeals,
    };
  };

  const getRowPricing = (row: any, mealTypeId: number, qty: number) => {
    const suffix = getPriceSuffixByMealId(mealTypeId);
    const rawUnitPrice =
      suffix === "" ? row?.dblPrice : row?.[`dblPrice${suffix}`];
    const rawUnitComPrice =
      suffix === "" ? row?.dblComPrice : row?.[`dblComPrice${suffix}`];
    const unitPrice = Number(rawUnitPrice ?? 0);
    const unitComPrice = Number(rawUnitComPrice ?? 0);
    const isEnabled = isRowEnabledForBooking(row);
    const isValid = isEnabled && isQuantityInPaxRange(row, qty);
    return {
      unitPrice,
      unitComPrice,
      totalPrice: isValid ? unitPrice * qty : 0,
      totalComPrice: isValid ? unitComPrice * qty : 0,
      isEnabled,
      isValid,
    };
  };

  const updateRowSelection = (
    rowKey: string,
    patch: Partial<{ checked: boolean; quantity: number; mealTypeId: number }>
  ) => {
    setRowSelections((prev) => ({
      ...prev,
      [rowKey]: {
        checked: prev[rowKey]?.checked ?? false,
        quantity: prev[rowKey]?.quantity ?? 0,
        mealTypeId: prev[rowKey]?.mealTypeId ?? 1,
        ...patch,
      },
    }));
  };

  // Summary of all valid selected menus (matches legacy GetTotalPriceAll)
  const bookingSummary = useMemo(() => {
    let totalPax = 0;
    let totalPrice = 0;
    let totalCommission = 0;
    let hasInvalidRow = false;
    const selectedItems: Array<{
      row: any;
      quantity: number;
      mealTypeId: number;
    }> = [];

    (Array.isArray(mpData) ? mpData : []).forEach((row: any) => {
      const sel = getRowSelection(row);
      const pricing = getRowPricing(row, sel.mealTypeId, sel.quantity);
      if (sel.quantity > 0 && !pricing.isValid) {
        hasInvalidRow = true;
      }
      if (pricing.isValid) {
        totalPax += sel.quantity;
        totalPrice += pricing.totalPrice;
        totalCommission += pricing.totalComPrice;
        selectedItems.push({
          row,
          quantity: sel.quantity,
          mealTypeId: sel.mealTypeId,
        });
      }
    });

    return { totalPax, totalPrice, totalCommission, hasInvalidRow, selectedItems };
  }, [mpData, rowSelections, mealTypes]);

  const handleBookSelectedMenus = async () => {
    if (!user?.strUserGUID || !user?.strCompanyGUID) {
      showToast("error", t("errorOccurred"));
      return;
    }
    const ownerGUID =
      selectedCompany?.strCompanyOwnerGUID || coData?.strCompanyGUID;
    if (!ownerGUID || bookingSummary.selectedItems.length === 0) {
      showToast("error", t("errorOccurred"));
      return;
    }

    // Legacy format: mappingGUID!itemTypeGUID!mealTypeID!quantity#
    const strListSupplierMappingPriceGUID = bookingSummary.selectedItems
      .map(
        ({ row, quantity, mealTypeId }) =>
          `${row.strSupplierMappingPriceGUID}!${row.strItemTypeGUID ?? ""}!${mealTypeId}!${quantity}#`
      )
      .join("");

    // Legacy format: <child>age</child>
    const xmlNoOfChild = childAges
      .map((age) => `<child>${age}</child>`)
      .join("");

    try {
      setIsBooking(true);
      const res = await addOrderBookingForRestaurant({
        strUserGUID: user.strUserGUID,
        strSupplierGUID: restaurantId,
        strCompanyPartnerGUID: user.strCompanyGUID,
        strCompanyOwnerGUID: ownerGUID,
        strOrderBookingGUID: null,
        intAdult: adults,
        xmlNoOfChild: xmlNoOfChild || null,
        strListSupplierMappingPriceGUID,
        dtmDateStart: dtmDateStart || toBusinessDateIso(new Date()),
      });

      const orderGuid =
        res?.[0]?.[0]?.strOrderBookingGUID ?? res?.strOrderBookingGUID;
      if (!orderGuid) {
        showToast("error", t("bookMenuFailed"));
        return;
      }

      showToast("success", t("bookMenuSuccess"));
      setRowSelections({});
      queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.USER.LIST_CART] });
    } catch {
      showToast("error", t("bookMenuFailed"));
    } finally {
      setIsBooking(false);
    }
  };

  const colDefs: ColumnDef<any>[] = [
    {
      field: "select",
      headerName: "",
      render: (_val: any, row: any) => {
        const rowKey = row?.strSupplierMappingPriceGUID || "";
        const sel = getRowSelection(row);
        const isEnabled = isRowEnabledForBooking(row);
        return (
          <input
            type="checkbox"
            checked={sel.checked || sel.quantity > 0}
            disabled={!isEnabled}
            onChange={(e) => {
              const checked = e.target.checked;
              const totalGuests = Math.max(1, adults + childAges.length);
              updateRowSelection(rowKey, {
                checked,
                quantity: checked
                  ? sel.quantity > 0
                    ? sel.quantity
                    : totalGuests
                  : 0,
                mealTypeId: sel.mealTypeId,
              });
            }}
            className="h-4 w-4 rounded border-slate-300 text-[#2566b0] cursor-pointer disabled:cursor-not-allowed"
          />
        );
      },
    },
    {
      field: "No",
      headerName: t("serialNumber"),
      render: (_val: any, _row: any, index?: number) => (
        <span className="text-slate-600 font-medium">{(index ?? 0) + 1}</span>
      ),
    },
    {
      field: "strItemTypeName",
      headerName: t("menu"),
      render: (value: any, row: any) => {
        const paxFrom = Number(row?.intPaxFrom ?? 0);
        const paxTo = Number(row?.intPaxTo ?? 0);
        return (
          <div>
            <div className="font-semibold text-slate-800">
              {value || row?.strDishName || "---"}
            </div>
            {(paxFrom > 0 || paxTo > 0) && (
              <div className="text-xs text-slate-500 mt-0.5">
                {paxFrom} - {paxTo > 0 ? paxTo : "∞"} pax
              </div>
            )}
          </div>
        );
      },
    },
    {
      field: "intQuantity",
      headerName: t("quantity"),
      render: (_val: any, row: any) => {
        const rowKey = row?.strSupplierMappingPriceGUID || "";
        const sel = getRowSelection(row);
        const isEnabled = isRowEnabledForBooking(row);
        const paxFrom = Number(row?.intPaxFrom ?? 0);
        const paxTo = Number(row?.intPaxTo ?? 0);
        const outOfRange =
          sel.quantity > 0 && !isQuantityInPaxRange(row, sel.quantity);

        return (
          <div>
            <input
              type="number"
              min={0}
              max={paxTo > 0 ? paxTo : 999}
              disabled={!isEnabled}
              value={sel.quantity}
              onChange={(e) => {
                const nextQty = Math.max(0, Number(e.target.value) || 0);
                updateRowSelection(rowKey, {
                  checked: nextQty > 0,
                  quantity: nextQty,
                  mealTypeId: sel.mealTypeId,
                });
              }}
              className={`w-20 rounded border px-2 py-1 text-sm focus:outline-none disabled:bg-slate-100 disabled:text-slate-400 disabled:cursor-not-allowed ${
                outOfRange
                  ? "border-red-400 text-red-600"
                  : "border-slate-300 focus:border-[#2566b0]"
              }`}
            />
            {outOfRange && (
              <div className="text-[11px] text-red-500 mt-0.5">
                {paxFrom}–{paxTo > 0 ? paxTo : "∞"}
              </div>
            )}
          </div>
        );
      },
    },
    {
      field: "intMealTypeID",
      headerName: t("meal"),
      render: (_val: any, row: any) => {
        const rowKey = row?.strSupplierMappingPriceGUID || "";
        const sel = getRowSelection(row);
        const isEnabled = isRowEnabledForBooking(row);
        if (sel.availableMeals.length === 0) {
          return <span className="text-slate-400">---</span>;
        }
        return (
          <select
            value={sel.mealTypeId}
            disabled={!isEnabled}
            onChange={(e) =>
              updateRowSelection(rowKey, {
                quantity: sel.quantity,
                mealTypeId: Number(e.target.value),
              })
            }
            className="rounded border border-slate-300 px-2 py-1.5 text-sm bg-white focus:outline-none focus:border-[#2566b0] disabled:bg-slate-100 disabled:text-slate-400 disabled:cursor-not-allowed min-w-[130px]"
          >
            {sel.availableMeals.map((m) => (
              <option key={m.intID} value={m.intID}>
                {m.strName}
              </option>
            ))}
          </select>
        );
      },
    },
    {
      field: "dblPrice",
      headerName: t("unitPrice"),
      render: (_val: any, row: any) => {
        const sel = getRowSelection(row);
        const { unitPrice } = getRowPricing(row, sel.mealTypeId, sel.quantity);
        return (
          <span className="font-semibold text-slate-700">
            {unitPrice > 0
              ? fCurrency(unitPrice, selectedCurrency?.label)
              : "N/A"}
          </span>
        );
      },
    },
    {
      field: "dblTotalPrice",
      headerName: t("totalPrice"),
      render: (_val: any, row: any) => {
        const sel = getRowSelection(row);
        const { totalPrice, isValid } = getRowPricing(
          row,
          sel.mealTypeId,
          sel.quantity
        );
        if (sel.quantity > 0 && !isValid) {
          return <span className="text-slate-400">N/A</span>;
        }
        return (
          <span className="font-bold text-[#2566b0]">
            {totalPrice > 0
              ? fCurrency(totalPrice, selectedCurrency?.label)
              : "N/A"}
          </span>
        );
      },
    },
  ];

  const mainImage = galleryImages[activeImageIndex] || galleryImages[0] || imgDefault;

  return (
    <section className="min-h-screen bg-[#f5f7f8] text-slate-700 pb-12">
      {/* TOP SEARCH BAR */}
      <div className="bg-white border-b border-slate-200 py-4 px-4">
        <div className="max-w-7xl mx-auto">
          <RestaurantSearch initialRestaurant={restaurant} />
        </div>
      </div>

      {/* BREADCRUMB */}
      <div className="bg-[#f0f3f6] border-b border-slate-200 py-2.5 px-4">
        <nav className="max-w-7xl mx-auto flex items-center gap-2 text-xs text-slate-500">
          <Link
            to={`${paths.shop.restaurant.list}?company=${companyUrl}`}
            className="flex items-center text-slate-400 hover:text-[#2566b0] transition-colors"
          >
            <Home size={15} />
          </Link>
          <span>&gt;</span>
          <Link
            to={`${paths.shop.restaurant.list}?company=${companyUrl}`}
            className="hover:text-[#2566b0] transition-colors"
          >
            {t("restaurant")}
          </Link>
          <span>&gt;</span>
          <span className="text-slate-700 font-medium uppercase line-clamp-1">
            {restaurant?.strSupplierName || t("restaurantDetail")}
          </span>
        </nav>
      </div>

      {/* MAIN 2-COLUMN CONTENT (matches legacy layout) */}
      <div className="max-w-7xl mx-auto px-4 pt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN */}
        <div className="lg:col-span-9 space-y-6">
          {/* RESTAURANT INFO */}
          <div className="flex flex-col md:flex-row gap-5">
            {/* IMAGE & THUMBNAILS */}
            <div className="w-full md:w-[270px] shrink-0">
              <div
                onClick={() => setPreviewImage(mainImage)}
                className="w-full h-[180px] bg-slate-200 overflow-hidden cursor-pointer"
              >
                <img
                  src={mainImage}
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).src = imgDefault;
                  }}
                  alt={restaurant?.strSupplierName}
                  className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                />
              </div>

              {galleryImages.length > 0 && (
                <div className="flex gap-1 overflow-x-auto bg-white pt-1">
                  {galleryImages.map((imgUrl, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setActiveImageIndex(idx)}
                      className={`w-[52px] h-[48px] shrink-0 overflow-hidden cursor-pointer transition-opacity ${
                        idx === activeImageIndex
                          ? "opacity-100 ring-2 ring-[#2566b0] ring-inset"
                          : "opacity-60 hover:opacity-100"
                      }`}
                    >
                      <img
                        src={imgUrl}
                        onError={(e) => {
                          (e.currentTarget as HTMLImageElement).src = imgDefault;
                        }}
                        alt=""
                        className="w-full h-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* TEXT INFO */}
            <div className="flex-1 space-y-1.5">
              <h1 className="text-2xl font-bold text-slate-900 uppercase leading-tight">
                {restaurant?.strSupplierName || "---"}
              </h1>

              <div className="flex items-center gap-0.5 py-0.5">
                {[...Array(5)].map((_, i) => (
                  <Star
                    key={i}
                    size={14}
                    className={
                      i < (restaurant?.intEasiaCateID || 0)
                        ? "fill-[#f1ce09] text-[#f1ce09]"
                        : "text-slate-300"
                    }
                  />
                ))}
              </div>

              <p className="text-sm text-slate-700">
                <span className="font-semibold">{t("address")}: </span>
                {typeof restaurant?.strSupplierAddr === "string" &&
                restaurant.strSupplierAddr.trim()
                  ? restaurant.strSupplierAddr
                  : t("noAddress")}
              </p>

              <div className="text-sm text-slate-700 pt-1">
                <p className="font-semibold">{t("description")}:</p>
                {typeof restaurant?.strDescription === "string" &&
                restaurant.strDescription.trim() ? (
                  <div
                    className="leading-relaxed"
                    dangerouslySetInnerHTML={{
                      __html: DOMPurify.sanitize(restaurant.strDescription),
                    }}
                  />
                ) : (
                  <p className="italic text-slate-500">{t("noDescription")}</p>
                )}
              </div>
            </div>
          </div>

          {/* SECTION TITLE: CHỌN MENU */}
          <h2 className="text-xl font-bold text-slate-800 pt-2">
            {t("selectMenu")}
          </h2>

          {/* SUPPLIER SELECTOR */}
          <div className="bg-white rounded-md border border-slate-200 p-4 shadow-xs">
            <label className="block text-sm font-medium text-slate-700 mb-2">
              {t("selectSupplier")}
            </label>
            <select
              value={selectedCompany?.strCompanyOwnerGUID || ""}
              onChange={(e) => {
                const found = companyList.find(
                  (c) => c.strCompanyOwnerGUID === e.target.value
                );
                if (found) setSelectedCompany(found);
              }}
              className="w-full rounded border border-slate-300 px-3 py-2 text-sm bg-white focus:outline-none focus:border-[#2566b0]"
            >
              {companyList.length > 0 ? (
                companyList.map((c: any) => (
                  <option
                    key={c.strCompanyOwnerGUID}
                    value={c.strCompanyOwnerGUID}
                  >
                    {c.strCompanyOwnerName || c.strCompanyName}
                  </option>
                ))
              ) : (
                <option value={coData?.strCompanyGUID || ""}>
                  {coData?.strCompanyName || "---"}
                </option>
              )}
            </select>
          </div>

          {/* FILTER & MENU TABLE CARD */}
          <div className="bg-white rounded-md border border-slate-200 p-4 shadow-xs space-y-4">
            {/* TOGGLE SEARCH */}
            <button
              type="button"
              onClick={() => setShowSearchPanel((prev) => !prev)}
              className="inline-flex items-center gap-1.5 text-sm text-[#2566b0] hover:underline cursor-pointer"
            >
              {showSearchPanel ? (
                <>
                  <ChevronUp size={16} />
                  <span>{t("hideSearch")}</span>
                </>
              ) : (
                <>
                  <ChevronDown size={16} />
                  <span>{t("showSearch")}</span>
                </>
              )}
            </button>

            {showSearchPanel && (
              <div className="border border-slate-200 rounded-md p-4 space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {/* TÊN MENU */}
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      {t("menuName")}
                    </label>
                    <input
                      type="text"
                      value={draftMenuName}
                      onChange={(e) => setDraftMenuName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") handleApplyFilter();
                      }}
                      className="w-full rounded border border-slate-300 px-3 py-1.5 text-sm focus:outline-none focus:border-[#2566b0]"
                    />
                  </div>

                  {/* TÊN MÓN ĂN */}
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      {t("dishName")}
                    </label>
                    <input
                      type="text"
                      value={draftDishName}
                      onChange={(e) => setDraftDishName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") handleApplyFilter();
                      }}
                      className="w-full rounded border border-slate-300 px-3 py-1.5 text-sm focus:outline-none focus:border-[#2566b0]"
                    />
                  </div>

                  {/* BỮA ĂN */}
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      {t("meal")}
                    </label>
                    <select
                      value={draftMealTypeId}
                      onChange={(e) => setDraftMealTypeId(e.target.value)}
                      className="w-full rounded border border-slate-300 px-3 py-1.5 text-sm bg-white focus:outline-none focus:border-[#2566b0]"
                    >
                      <option value="">{t("selectPlaceholder")}</option>
                      {mealTypes.map((m) => (
                        <option key={m.intID} value={String(m.intID)}>
                          {m.strName}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* PRICE SLIDER */}
                <div className="max-w-xs space-y-2">
                  <label className="block text-sm font-medium text-slate-700">
                    {t("price")}
                  </label>
                  <ReactSlider
                    className="h-2 w-full"
                    thumbClassName="-top-1.5 h-5 w-5 cursor-pointer rounded-full border border-slate-300 bg-white shadow-xs"
                    trackClassName="h-1.5 rounded bg-slate-200"
                    min={0}
                    max={Math.max(1, maxPrice)}
                    step={maxPrice > 1000 ? 1000 : 1}
                    value={priceRange}
                    onChange={(val: any) =>
                      setPriceRange(val as [number, number])
                    }
                  />
                  <div className="flex justify-between text-xs text-slate-600 pt-1">
                    <span>
                      {fCurrency(priceRange[0], selectedCurrency?.label)}
                    </span>
                    <span>
                      {fCurrency(priceRange[1], selectedCurrency?.label)}
                    </span>
                  </div>
                </div>

                {/* FILTER ACTIONS */}
                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={handleApplyFilter}
                    className="inline-flex items-center gap-1.5 rounded bg-[#0d5cab] px-4 py-1.5 text-sm font-medium text-white hover:bg-[#094a8a] cursor-pointer"
                  >
                    <Filter size={14} />
                    {t("filter")}
                  </button>
                  <button
                    type="button"
                    onClick={handleResetFilter}
                    className="inline-flex items-center gap-1.5 rounded border border-slate-300 bg-white px-4 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    <RotateCcw size={14} />
                    {t("resetFilter")}
                  </button>
                </div>
              </div>
            )}

            {/* MENU TABLE */}
            <TableCore
              columnDefs={colDefs}
              rowData={mpData}
              loading={mpLoading}
            />
          </div>
        </div>

        {/* RIGHT COLUMN: STICKY BOOKING CARD (matches legacy pnSupPrice) */}
        <div className="lg:col-span-3 lg:sticky lg:top-24">
          <div className="bg-white rounded-2xl p-5 shadow-[0_0_18px_-7px_rgba(0,0,0,0.25)] space-y-4">
            <h3 className="text-xl font-bold text-[#257EF8]">
              {t("bookMenu")}
            </h3>

            {/* NGÀY * */}
            <div className="relative" ref={datePickerRef}>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                {t("dateLabel")} <span className="text-red-500">*</span>
              </label>
              <button
                type="button"
                onClick={() => {
                  setShowDatePicker((prev) => !prev);
                  setShowGuestPicker(false);
                }}
                className="w-full text-left rounded border border-slate-300 px-3 py-2 text-sm bg-white hover:border-[#2566b0] cursor-pointer"
              >
                {bookingDate ? format(bookingDate, "dd/MM/yyyy") : "---"}
              </button>
              {showDatePicker && (
                <div className="absolute right-0 top-full mt-2 z-40">
                  <DatePopup
                    isOpen={showDatePicker}
                    value={bookingDate}
                    minDate={new Date()}
                    onApply={(nextDate: Date | null) => {
                      setBookingDate(nextDate);
                      setShowDatePicker(false);
                    }}
                  />
                </div>
              )}
            </div>

            {/* KHÁCH (ADULTS + CHILDREN) */}
            <div className="relative" ref={guestPickerRef}>
              <button
                type="button"
                onClick={() => {
                  setShowGuestPicker((prev) => !prev);
                  setShowDatePicker(false);
                }}
                className="w-full flex items-center justify-between rounded border border-slate-300 px-3 py-2 text-sm bg-white hover:border-[#2566b0] cursor-pointer"
              >
                <span>
                  {adults} {t("adultShort")} - {childAges.length}{" "}
                  {t("childShort")}
                </span>
                <ChevronDown size={16} className="text-slate-500" />
              </button>
              <div className="absolute right-0 top-full mt-2 z-40">
                <GuestPopup
                  isOpen={showGuestPicker}
                  value={{
                    adults,
                    children: childAges.length,
                    childAges,
                  }}
                  onDone={(val) => {
                    setAdults(val.adults);
                    setChildAges(val.childAges);
                    setShowGuestPicker(false);
                  }}
                />
              </div>
            </div>

            {/* PRICE SUMMARY & BOOK BUTTON (shown when valid items selected) */}
            {bookingSummary.totalPrice > 0 && (
              <div className="pt-2 border-t border-slate-100 space-y-2">
                <div className="text-sm text-[#F7904D]">
                  {t("totalPax")}:{" "}
                  <span className="font-bold">{bookingSummary.totalPax}</span>
                </div>
                <div className="text-lg font-bold text-[#1076FC]">
                  {t("totalPrice")}:{" "}
                  {fCurrency(
                    bookingSummary.totalPrice,
                    selectedCurrency?.label
                  )}
                </div>
                <div className="text-xs text-slate-600">
                  ({t("totalCommission")}:{" "}
                  {fCurrency(
                    bookingSummary.totalCommission,
                    selectedCurrency?.label
                  )}
                  )
                </div>
                <button
                  type="button"
                  onClick={handleBookSelectedMenus}
                  disabled={isBooking || bookingSummary.hasInvalidRow}
                  className="w-full rounded-full bg-[#257EF8] py-2 text-sm font-semibold text-white hover:bg-[#1a68d6] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer transition-colors"
                >
                  {isBooking ? t("bookingProcessing") : t("bookMenu")}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* IMAGE PREVIEW POPUP */}
      <PanelPopup
        open={Boolean(previewImage)}
        onClose={() => setPreviewImage(null)}
        title={restaurant?.strSupplierName || t("restaurantDetail")}
      >
        {previewImage && (
          <div className="relative flex items-center justify-center bg-black/5 rounded-lg overflow-hidden">
            {galleryImages.length > 1 && (
              <button
                type="button"
                onClick={() => {
                  const prevIdx =
                    activeImageIndex > 0
                      ? activeImageIndex - 1
                      : galleryImages.length - 1;
                  setActiveImageIndex(prevIdx);
                  setPreviewImage(galleryImages[prevIdx]);
                }}
                className="absolute left-3 rounded-full bg-white/80 p-2 text-slate-700 shadow hover:bg-white cursor-pointer"
              >
                <ChevronLeft size={20} />
              </button>
            )}
            <img
              src={previewImage}
              alt="preview"
              className="max-h-[75vh] w-auto object-contain"
            />
            {galleryImages.length > 1 && (
              <button
                type="button"
                onClick={() => {
                  const nextIdx =
                    activeImageIndex < galleryImages.length - 1
                      ? activeImageIndex + 1
                      : 0;
                  setActiveImageIndex(nextIdx);
                  setPreviewImage(galleryImages[nextIdx]);
                }}
                className="absolute right-3 rounded-full bg-white/80 p-2 text-slate-700 shadow hover:bg-white cursor-pointer"
              >
                <ChevronRight size={20} />
              </button>
            )}
          </div>
        )}
      </PanelPopup>
    </section>
  );
};

export default RestaurantDetail;

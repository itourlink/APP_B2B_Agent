import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Eye,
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
  useListImageRestaurant,
  useListMappingPriceRestaurant,
  useListRestaurant,
} from "@/hooks/actions/useRestaurant";
import { useTranslate } from "@/locales";
import { paths } from "@/routes/paths";
import { getUrlImage } from "@/utils/format-image";
import { isValidValue } from "@/utils/utilts";

import {
  MEAL_TYPES,
  RESTAURANT_SEARCH_PARAM,
  expandMenuRows,
  formatPriceOrNA,
  getMealTypeKey,
  parseSearchState,
  type RestaurantGuestSelection,
  type RestaurantMenuRow,
} from "../utils/restaurant-utils";
import RestaurantBookingForm from "./restaurant-booking-form";
import RestaurantBookingPopup, {
  type SelectedMenuItem,
} from "./restaurant-booking-popup";
import RestaurantMenuPopup from "./restaurant-menu-popup";

// Virtual columns rendered by the table (not present on the data rows)
type MenuTableRow = RestaurantMenuRow & {
  no?: number;
  quantity?: number;
  totalPrice?: number;
};

const RestaurantDetailContent = () => {
  const { t } = useTranslate("restaurant");
  const { currencyData, selectedCurrency } = useListCurrency();
  const location = useLocation();

  const routeItem = (location.state as any)?.item;
  const searchParams = new URLSearchParams(location.search);
  const companyUrl = searchParams.get("company") || "";
  const searchStateParam = searchParams.get(RESTAURANT_SEARCH_PARAM) || "";
  const restaurantId: string | undefined =
    searchParams.get("restaurantId") || routeItem?.strSupplierGUID || undefined;

  // ─── Booking criteria (seeded from the search bar state) ────
  const [bookingDate, setBookingDate] = useState<Date>(
    () => parseSearchState(location.search).date,
  );
  const [guest, setGuest] = useState<RestaurantGuestSelection>(
    () => parseSearchState(location.search).guest,
  );
  const totalPax = guest.adults + guest.children;

  // ─── Supplier host & menu filters ──────────────────────────
  const [selectedHostGUID, setSelectedHostGUID] = useState("");
  const [menuNameInput, setMenuNameInput] = useState("");
  const [dishNameInput, setDishNameInput] = useState("");
  const [mealFilterInput, setMealFilterInput] = useState<number | null>(null);
  const [appliedFilters, setAppliedFilters] = useState({
    menuName: "",
    dishName: "",
    meal: null as number | null,
  });

  // ─── Selection ─────────────────────────────────────────────
  const [selectedKeys, setSelectedKeys] = useState<string[]>([]);
  // Quantities edited by the user; they reset when the pax count changes
  const [rowQuantities, setRowQuantities] = useState<{
    pax: number;
    values: Record<string, number>;
  }>({ pax: 0, values: {} });
  const [menuPopupRow, setMenuPopupRow] = useState<RestaurantMenuRow | null>(
    null,
  );
  const [bookingOpen, setBookingOpen] = useState(false);

  // ─── Data ──────────────────────────────────────────────────
  const {
    restaurantData,
    supplierHosts,
    restaurantLoading,
    restaurantError,
  } = useListRestaurant(
    {
      page: 1,
      pageSize: 1,
      strSupplierGUID: restaurantId,
      dtmDateStart: bookingDate,
      tblsReturn: "[0][1]",
    },
    Boolean(restaurantId),
  );
  const restaurant = restaurantData?.[0] ?? null;

  const { imgData } = useListImageRestaurant({ strSupplierGUID: restaurantId });

  // Falls back to the first supplier host until the user picks one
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

  const { mpData, mpLoading, mpError } = useListMappingPriceRestaurant(
    {
      strSupplierGUID: restaurantId,
      strCompanyOwnerGUID: activeHost?.strCompanyOwnerGUID || null,
      strPriceLevelGUID: activeHost?.strPriceLevelGUID || null,
      dtmDateStart: bookingDate,
      strFilterItemTypeName: appliedFilters.menuName || null,
      strFilterDishName: appliedFilters.dishName || null,
      intTotalPax: totalPax,
    },
    Boolean(restaurantId) && Boolean(activeHost?.strCompanyOwnerGUID),
  );

  const menuRows = useMemo(
    () => expandMenuRows(mpData, appliedFilters.meal),
    [mpData, appliedFilters.meal],
  );

  const getCurrencyLabel = useCallback(
    (currencyId: number | null) =>
      (currencyId !== null
        ? currencyData.find((c) => Number(c.value) === currencyId)?.label
        : undefined) ?? selectedCurrency?.label,
    [currencyData, selectedCurrency?.label],
  );

  const quantityValues =
    rowQuantities.pax === totalPax ? rowQuantities.values : null;

  const getQuantity = (key: string) => quantityValues?.[key] ?? totalPax;

  const updateQuantity = (key: string, delta: number) =>
    setRowQuantities((prev) => {
      const values = prev.pax === totalPax ? prev.values : {};
      return {
        pax: totalPax,
        values: {
          ...values,
          [key]: Math.max(1, (values[key] ?? totalPax) + delta),
        },
      };
    });

  const toggleRow = (key: string) =>
    setSelectedKeys((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key],
    );

  const selectedItems: SelectedMenuItem[] = useMemo(
    () =>
      selectedKeys
        .map((key) => menuRows.find((row) => row.key === key))
        .filter((row): row is RestaurantMenuRow => Boolean(row))
        .map((row) => ({
          row,
          quantity: quantityValues?.[row.key] ?? totalPax,
        })),
    [selectedKeys, menuRows, quantityValues, totalPax],
  );

  // Rows no longer listed (host / date / pax / filter changed) stay out of the
  // booking because selectedItems only keeps keys present in menuRows.
  const isSelected = (key: string) => selectedKeys.includes(key);

  const allSelected =
    menuRows.length > 0 && menuRows.every((row) => isSelected(row.key));

  const toggleAll = () =>
    setSelectedKeys(allSelected ? [] : menuRows.map((row) => row.key));

  const handleApplyFilter = () =>
    setAppliedFilters({
      menuName: menuNameInput.trim(),
      dishName: dishNameInput.trim(),
      meal: mealFilterInput,
    });

  const handleResetFilter = () => {
    setMenuNameInput("");
    setDishNameInput("");
    setMealFilterInput(null);
    setAppliedFilters({ menuName: "", dishName: "", meal: null });
  };

  // ─── Gallery ───────────────────────────────────────────────
  const supplierImage = restaurant?.strSupplierImage;
  const galleryImages = useMemo(() => {
    const urls: string[] = [];
    if (
      typeof supplierImage === "string" &&
      isValidValue(supplierImage) !== "---"
    ) {
      urls.push(getUrlImage(supplierImage));
    }
    imgData.forEach((img: any) => {
      const link = img?.strSupplierImageFileLink;
      if (typeof link === "string" && isValidValue(link) !== "---") {
        const fullUrl = getUrlImage(link);
        if (!urls.includes(fullUrl)) urls.push(fullUrl);
      }
    });
    return urls.length > 0 ? urls : [imgDefault];
  }, [supplierImage, imgData]);

  const [imageIndex, setActiveImageIndex] = useState(0);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  // Clamp when the gallery shrinks (e.g. images still loading)
  const activeImageIndex = imageIndex < galleryImages.length ? imageIndex : 0;

  useEffect(() => {
    if (galleryImages.length <= 1 || lightboxIndex !== null) return;
    const timer = setInterval(
      () => setActiveImageIndex((i) => (i + 1) % galleryImages.length),
      4000,
    );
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

  // ─── Render guards ─────────────────────────────────────────
  const backToListUrl = `${paths.shop.restaurant.list}?${new URLSearchParams({
    ...(companyUrl ? { company: companyUrl } : {}),
    ...(searchStateParam ? { [RESTAURANT_SEARCH_PARAM]: searchStateParam } : {}),
  }).toString()}`;

  if (!restaurantId) {
    return <RestaurantDetailMessage message={t("restaurantNotFound")} />;
  }

  if (restaurantLoading && !restaurant) {
    return <RestaurantDetailSkeleton />;
  }

  if (restaurantError) {
    return <RestaurantDetailMessage message={t("unableToLoadData")} isError />;
  }

  if (!restaurant) {
    return <RestaurantDetailMessage message={t("restaurantNotFound")} />;
  }

  const restaurantName =
    isValidValue(restaurant?.strSupplierName) !== "---"
      ? restaurant.strSupplierName
      : t("restaurantDetail");

  const descriptionHtml =
    typeof restaurant?.strDescription === "string" &&
    restaurant.strDescription.trim()
      ? restaurant.strDescription
      : "";

  const colDefs: ColumnDef<MenuTableRow>[] = [
    {
      field: "key",
      headerName: "",
      width: 44,
      render: (_, row) => (
        <input
          type="checkbox"
          checked={isSelected(row.key)}
          onChange={() => toggleRow(row.key)}
          className="h-4 w-4 cursor-pointer accent-[#2566b0]"
        />
      ),
    },
    {
      field: "no",
      headerName: t("serialNumber"),
      render: (_, __, rowIndex) => (
        <span className="font-medium text-gray-400">{rowIndex + 1}</span>
      ),
    },
    {
      field: "menuName",
      headerName: t("menu"),
      render: (_, row) => (
        <div className="flex flex-col items-start gap-1">
          <span className="font-semibold text-slate-800">{row.menuName}</span>
          <button
            type="button"
            onClick={() => setMenuPopupRow(row)}
            className="flex cursor-pointer items-center gap-1 text-xs font-medium text-[#2566b0] hover:underline"
          >
            <Eye size={13} />
            {t("viewDishes")}
          </button>
        </div>
      ),
    },
    {
      field: "mealTypeId",
      headerName: t("meal"),
      render: (_, row) => {
        const mealKey = getMealTypeKey(row.mealTypeId);
        return (
          <span className="rounded-full bg-orange-50 px-2.5 py-0.5 text-xs font-medium text-orange-700">
            {mealKey ? t(mealKey) : row.mealTypeId}
          </span>
        );
      },
    },
    {
      field: "quantity",
      headerName: t("quantity"),
      render: (_, row) => {
        const quantity = getQuantity(row.key);
        return (
          <div className="flex h-8 w-fit items-center overflow-hidden rounded border border-slate-300">
            <button
              type="button"
              onClick={() => updateQuantity(row.key, -1)}
              disabled={quantity <= 1}
              className="h-full cursor-pointer border-r border-slate-300 bg-slate-100 px-2.5 text-slate-600 hover:bg-slate-200 disabled:cursor-not-allowed disabled:opacity-40"
            >
              -
            </button>
            <span className="w-10 text-center text-sm font-medium text-slate-800">
              {quantity}
            </span>
            <button
              type="button"
              onClick={() => updateQuantity(row.key, 1)}
              className="h-full cursor-pointer border-l border-slate-300 bg-slate-100 px-2.5 text-slate-600 hover:bg-slate-200"
            >
              +
            </button>
          </div>
        );
      },
    },
    {
      field: "unitPrice",
      headerName: t("unitPrice"),
      render: (_, row) => (
        <span>{formatPriceOrNA(row.unitPrice, getCurrencyLabel(row.currencyId))}</span>
      ),
    },
    {
      field: "totalPrice",
      headerName: t("totalPrice"),
      render: (_, row) => (
        <span className="font-semibold text-slate-800">
          {formatPriceOrNA(
            row.unitPrice * getQuantity(row.key),
            getCurrencyLabel(row.currencyId),
          )}
        </span>
      ),
    },
  ];

  return (
    <section className="min-h-screen bg-slate-50 px-6 py-10 text-slate-700">
      <div className="mx-auto max-w-7xl">
        {/* Breadcrumb */}
        <div className="mb-6">
          <nav className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-500 shadow-sm">
            <Link
              to={backToListUrl}
              className="flex items-center text-slate-400 transition-colors hover:text-[#2566b0]"
            >
              <Home size={20} />
            </Link>
            <span className="text-slate-400">&gt;</span>
            <Link
              to={backToListUrl}
              className="transition-colors hover:text-[#2566b0]"
            >
              {t("restaurant")}
            </Link>
            <span className="text-slate-400">&gt;</span>
            <span className="line-clamp-1 font-medium text-slate-600">
              {restaurantName}
            </span>
          </nav>
        </div>

        <div className="flex flex-col gap-8 lg:flex-row">
          {/* LEFT */}
          <div className="min-w-0 flex-1 space-y-6">
            {/* Main image */}
            <div
              onClick={() => setLightboxIndex(activeImageIndex)}
              className="group relative aspect-[16/9] cursor-zoom-in overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 shadow-md"
            >
              <img
                src={galleryImages[activeImageIndex] ?? imgDefault}
                alt={restaurantName}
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
                    key={imgUrl}
                    type="button"
                    onClick={() => setActiveImageIndex(index)}
                    className={`aspect-[4/3] cursor-pointer overflow-hidden rounded-lg border-2 transition-all ${
                      activeImageIndex === index
                        ? "border-[#2566b0]"
                        : "border-transparent opacity-70 hover:opacity-100"
                    }`}
                  >
                    <img
                      src={imgUrl}
                      alt={`${restaurantName} ${index + 1}`}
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

            {/* Info */}
            <div className="mt-8 space-y-2">
              <h1 className="text-3xl font-bold uppercase text-slate-800">
                {restaurantName}
              </h1>
              <div className="flex items-center gap-1">
                {[...Array(5)].map((_, i) => (
                  <Star
                    key={i}
                    size={15}
                    className={
                      i < (Number(restaurant?.intEasiaCateID) || 0)
                        ? "fill-orange-400 text-orange-400"
                        : "text-gray-300"
                    }
                  />
                ))}
              </div>
              <div className="flex items-center gap-2 text-sm text-slate-500">
                <MapPin size={16} className="shrink-0 text-slate-400" />
                <span>
                  {isValidValue(restaurant?.strSupplierAddr) !== "---"
                    ? restaurant.strSupplierAddr
                    : t("noAddress")}
                </span>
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
                <p className="text-sm italic text-slate-400">
                  {t("noDescription")}
                </p>
              )}
            </div>

            {/* Select menu */}
            <div className="mt-10 space-y-6">
              <h2 className="text-2xl font-bold text-slate-800">
                {t("selectMenu")}
              </h2>

              {supplierHosts.length > 0 && (
                <div className="space-y-2">
                  <label className="text-sm font-bold text-slate-700">
                    {t("selectSupplier")}
                  </label>
                  <select
                    value={activeHost?.strCompanyOwnerGUID || ""}
                    onChange={(e) => {
                      setSelectedHostGUID(e.target.value);
                      setSelectedKeys([]);
                    }}
                    className="w-full rounded-md border border-slate-200 bg-white p-2.5 text-sm outline-none focus:ring-1 focus:ring-[#2566b0]"
                  >
                    {supplierHosts.map((host, index) => (
                      <option
                        key={host?.strCompanyOwnerGUID || index}
                        value={host?.strCompanyOwnerGUID || ""}
                      >
                        {host?.strCompanyName} ({t("priceFrom")}:{" "}
                        {formatPriceOrNA(host?.dblPriceFrom, selectedCurrency?.label)})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Filters */}
              <div className="grid grid-cols-1 items-end gap-3 md:grid-cols-[1fr_1fr_160px_auto]">
                <div className="space-y-2">
                  <label className="text-sm font-bold text-slate-700">
                    {t("menuName")}
                  </label>
                  <input
                    type="text"
                    value={menuNameInput}
                    placeholder={t("searchMenu")}
                    onChange={(e) => setMenuNameInput(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleApplyFilter()}
                    className="w-full rounded-md border border-slate-200 bg-white p-2 text-sm shadow-sm outline-none focus:border-[#2566b0]"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-bold text-slate-700">
                    {t("dishName")}
                  </label>
                  <input
                    type="text"
                    value={dishNameInput}
                    placeholder={t("searchDish")}
                    onChange={(e) => setDishNameInput(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleApplyFilter()}
                    className="w-full rounded-md border border-slate-200 bg-white p-2 text-sm shadow-sm outline-none focus:border-[#2566b0]"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-bold text-slate-700">
                    {t("meal")}
                  </label>
                  <select
                    value={mealFilterInput ?? ""}
                    onChange={(e) =>
                      setMealFilterInput(e.target.value ? Number(e.target.value) : null)
                    }
                    className="w-full rounded-md border border-slate-200 bg-white p-2 text-sm shadow-sm outline-none focus:border-[#2566b0]"
                  >
                    <option value="">{t("allMeals")}</option>
                    {MEAL_TYPES.map((meal) => (
                      <option key={meal.id} value={meal.id}>
                        {t(meal.key)}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={handleApplyFilter}
                    className="flex cursor-pointer items-center gap-2 rounded bg-[#0056b3] px-4 py-2 text-sm font-medium text-white transition-all hover:bg-blue-700"
                  >
                    <Filter size={16} />
                    {t("filter")}
                  </button>
                  <button
                    type="button"
                    onClick={handleResetFilter}
                    title={t("reset")}
                    className="cursor-pointer rounded border border-slate-200 bg-white p-2 text-slate-600 transition-all hover:bg-slate-50"
                  >
                    <RotateCcw size={18} />
                  </button>
                </div>
              </div>

              {/* Menu table */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <label className="flex cursor-pointer items-center gap-2 text-slate-600">
                    <input
                      type="checkbox"
                      checked={allSelected}
                      onChange={toggleAll}
                      disabled={menuRows.length === 0}
                      className="h-4 w-4 cursor-pointer accent-[#2566b0]"
                    />
                    {t("selectAll")}
                  </label>
                  <span className="text-xs italic text-slate-500">
                    {t("priceNote", { count: totalPax })}
                  </span>
                </div>

                {mpError ? (
                  <div className="rounded-lg border border-red-100 bg-red-50 py-8 text-center text-sm text-red-500">
                    {t("unableToLoadData")}
                  </div>
                ) : (
                  <TableCore
                    rowData={menuRows}
                    columnDefs={colDefs}
                    loading={mpLoading}
                  />
                )}
              </div>
            </div>
          </div>

          {/* RIGHT */}
          <div className="relative">
            <RestaurantBookingForm
              bookingDate={bookingDate}
              guest={guest}
              onChangeDate={setBookingDate}
              onChangeGuest={setGuest}
              selectedItems={selectedItems}
              onRemoveItem={(key) =>
                setSelectedKeys((prev) => prev.filter((k) => k !== key))
              }
              onBook={() => setBookingOpen(true)}
              canBook={selectedItems.length > 0 && Boolean(activeHost)}
              getCurrencyLabel={getCurrencyLabel}
            />
          </div>
        </div>
      </div>

      {/* Image lightbox */}
      <PanelPopup
        open={lightboxIndex !== null}
        onClose={() => setLightboxIndex(null)}
        title={restaurantName}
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
          <div className="relative flex items-center justify-center overflow-hidden rounded-xl bg-slate-50">
            <img
              src={galleryImages[lightboxIndex]}
              alt={`${restaurantName} ${lightboxIndex + 1}`}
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
                    setLightboxIndex((lightboxIndex + 1) % galleryImages.length)
                  }
                  className="absolute right-2.5 top-1/2 flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-black/50 text-white transition hover:bg-black/75"
                  aria-label="Next image"
                >
                  <ChevronRight size={20} />
                </button>
              </>
            )}
          </div>
        )}
      </PanelPopup>

      {/* Dishes of a menu */}
      <RestaurantMenuPopup
        open={Boolean(menuPopupRow)}
        onClose={() => setMenuPopupRow(null)}
        itemTypeGUID={menuPopupRow?.itemTypeGUID ?? null}
        menuName={menuPopupRow?.menuName ?? ""}
      />

      {/* Booking confirmation */}
      <RestaurantBookingPopup
        open={bookingOpen}
        onClose={() => setBookingOpen(false)}
        onSuccess={() => {
          setSelectedKeys([]);
          setRowQuantities({ pax: 0, values: {} });
        }}
        supplierGUID={restaurantId}
        restaurantName={restaurantName}
        companyOwnerGUID={activeHost?.strCompanyOwnerGUID || null}
        companyOwnerName={activeHost?.strCompanyName || ""}
        priceLevelGUID={activeHost?.strPriceLevelGUID || null}
        bookingDate={bookingDate}
        guest={guest}
        items={selectedItems}
        getCurrencyLabel={getCurrencyLabel}
      />
    </section>
  );
};

/** Remount when navigating between restaurants so all local state resets */
const RestaurantDetail = () => {
  const location = useLocation();
  const restaurantId =
    new URLSearchParams(location.search).get("restaurantId") ||
    (location.state as any)?.item?.strSupplierGUID ||
    "";
  return <RestaurantDetailContent key={restaurantId} />;
};

export default RestaurantDetail;

const RestaurantDetailSkeleton = () => (
  <section className="min-h-screen animate-pulse bg-slate-50 px-6 py-10">
    <div className="mx-auto flex max-w-7xl flex-col gap-8 lg:flex-row">
      <div className="flex-1 space-y-6">
        <div className="aspect-[16/9] rounded-2xl bg-slate-200" />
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

const RestaurantDetailMessage = ({
  message,
  isError = false,
}: {
  message: string;
  isError?: boolean;
}) => (
  <div
    className={`py-20 text-center ${isError ? "text-red-500" : "text-slate-500"}`}
  >
    {message}
  </div>
);

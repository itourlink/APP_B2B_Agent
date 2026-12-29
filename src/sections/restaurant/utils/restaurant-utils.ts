import { fCurrency } from "@/utils/format-number";

/** Meal types (MC11): 1 = Breakfast, 2 = Lunch, 3 = Dinner */
export const MEAL_TYPES = [
  { id: 1, key: "mealBreakfast" },
  { id: 2, key: "mealLunch" },
  { id: 3, key: "mealDinner" },
] as const;

export const getMealTypeKey = (mealTypeId: number) =>
  MEAL_TYPES.find((meal) => meal.id === mealTypeId)?.key;

export interface RestaurantGuestSelection {
  adults: number;
  children: number;
  childAges: number[];
}

export interface RestaurantSearchState {
  keyword: string;
  locationCode: string | null;
  supplierName: string | null;
  date: Date;
  guest: RestaurantGuestSelection;
}

/** URL query param that carries the search state between list and detail */
export const RESTAURANT_SEARCH_PARAM = "restaurantSearchState";

export const getStartOfToday = () => {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
};

export const DEFAULT_GUEST: RestaurantGuestSelection = {
  adults: 1,
  children: 0,
  childAges: [],
};

export const createDefaultSearchState = (): RestaurantSearchState => ({
  keyword: "",
  locationCode: null,
  supplierName: null,
  date: new Date(),
  guest: { ...DEFAULT_GUEST },
});

export const serializeSearchState = (state: RestaurantSearchState) =>
  JSON.stringify({
    keyword: state.keyword,
    locationCode: state.locationCode,
    supplierName: state.supplierName,
    date: state.date.toISOString(),
    guest: state.guest,
  });

export const parseSearchState = (search: string): RestaurantSearchState => {
  const defaults = createDefaultSearchState();
  const raw = new URLSearchParams(search).get(RESTAURANT_SEARCH_PARAM);
  if (!raw) return defaults;

  try {
    const parsed = JSON.parse(raw);
    const parsedDate = parsed?.date ? new Date(parsed.date) : null;
    const date =
      parsedDate &&
      !Number.isNaN(parsedDate.getTime()) &&
      parsedDate >= getStartOfToday()
        ? parsedDate
        : defaults.date;

    const childAges: number[] = Array.isArray(parsed?.guest?.childAges)
      ? parsed.guest.childAges.map(Number).filter((age: number) => age >= 0)
      : [];

    return {
      keyword: typeof parsed?.keyword === "string" ? parsed.keyword : "",
      locationCode: parsed?.locationCode || null,
      supplierName: parsed?.supplierName || null,
      date,
      guest: {
        adults: Math.max(1, Number(parsed?.guest?.adults) || 1),
        children: childAges.length,
        childAges,
      },
    };
  } catch {
    return defaults;
  }
};

/** Child ages as expected by SPBR_* procedures: "5,8," ("" when none) */
export const buildChildAgeList = (childAges: number[]) =>
  childAges.length > 0 ? `${childAges.join(",")},` : "";

// ─────────────────────────────────────────────────────────────
// Menu price rows
// ─────────────────────────────────────────────────────────────

export interface RestaurantMenuRow {
  key: string;
  mappingPriceGUID: string;
  itemTypeGUID: string;
  menuName: string;
  mealTypeId: number;
  unitPrice: number;
  unitCommission: number;
  currencyId: number | null;
  raw: any;
}

const toNumber = (value: unknown) => {
  const num = Number(value);
  return Number.isFinite(num) ? num : 0;
};

const toCurrencyId = (value: unknown) => {
  if (value === null || value === undefined || value === "") return null;
  const num = Number(value);
  return Number.isFinite(num) ? num : null;
};

/** Breakfast -> dblPrice, Lunch -> dblPrice1, Dinner -> dblPrice2 ... */
export const getPriceForMeal = (row: any, mealTypeId: number) =>
  toNumber(mealTypeId <= 1 ? row?.dblPrice : row?.[`dblPrice${mealTypeId - 1}`]);

export const getCommissionForMeal = (row: any, mealTypeId: number) =>
  toNumber(
    mealTypeId <= 1 ? row?.dblComPrice : row?.[`dblComPrice${mealTypeId - 1}`],
  );

const parseMealTypeIds = (row: any): number[] => {
  const ids = String(row?.strListLinkID ?? "")
    .split(",")
    .map((id) => Number(id.trim()))
    .filter((id) => Number.isInteger(id) && id > 0);

  if (ids.length > 0) return Array.from(new Set(ids));

  // No meal type linked: fall back to every meal that has a price
  return MEAL_TYPES.map((meal) => meal.id).filter(
    (id) => getPriceForMeal(row, id) > 0,
  );
};

/** Expand each mapping price row into one row per available meal type */
export const expandMenuRows = (
  rows: any[],
  mealFilter?: number | null,
): RestaurantMenuRow[] =>
  rows.flatMap((row) => {
    const mappingPriceGUID = row?.strSupplierMappingPriceGUID;
    if (!mappingPriceGUID) return [];

    return parseMealTypeIds(row)
      .filter((mealTypeId) => !mealFilter || mealTypeId === mealFilter)
      .map((mealTypeId) => ({
        key: `${mappingPriceGUID}_${mealTypeId}`,
        mappingPriceGUID,
        itemTypeGUID: row?.strItemTypeGUID ?? "",
        menuName: row?.strItemTypeName ?? "---",
        mealTypeId,
        unitPrice: getPriceForMeal(row, mealTypeId),
        unitCommission: getCommissionForMeal(row, mealTypeId),
        // Prices come converted to intCurrencyView (the selected currency);
        // fall back to the price row's own currency when the API does not send it.
        currencyId: toCurrencyId(row?.intCurrencyView ?? row?.intCurrencyID),
        raw: row,
      }));
  });

export const buildServiceListParam = (
  items: { row: RestaurantMenuRow; quantity: number }[],
) =>
  items
    .map(
      ({ row, quantity }) =>
        `${row.mappingPriceGUID}!${row.itemTypeGUID}!${row.mealTypeId}!${quantity}#`,
    )
    .join("");

export const formatPriceOrNA = (value: unknown, currencyLabel?: string) => {
  if (value === null || value === undefined || value === "") return "N/A";
  const amount = Number(value);
  if (Number.isNaN(amount) || amount <= 0) return "N/A";
  return fCurrency(amount, currencyLabel);
};

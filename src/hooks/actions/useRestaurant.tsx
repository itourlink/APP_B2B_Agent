import apiClient from "@/axios";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useUser } from "./useAuth";
import { useListCompanyOwner } from "./useCompanyOwner";
import { QUERY_KEYS } from "./query-keys";
import { useCurrency } from "@/components/currency/useCurrency";
import { toBusinessDateIso } from "@/utils/format-time";

/** Restaurant category ID (SP02_CateID) */
export const RESTAURANT_CATE_ID = 2;

const formatDateParam = (value?: string | Date | null): string | null => {
  if (value === null) return null;
  if (value === undefined) return toBusinessDateIso(new Date()) ?? null;
  if (value instanceof Date) return toBusinessDateIso(value) ?? null;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime())
    ? value
    : (toBusinessDateIso(parsed) ?? value);
};

// ─────────────────────────────────────────────────────────────
// LIST / DETAIL (supplier/GetListSupplierByAgent)
//   [0]: restaurants, [1]: supplier hosts (company owners)
// ─────────────────────────────────────────────────────────────

const fetchListRestaurant = async (body: any) => {
  const res = await apiClient.post("supplier/GetListSupplierByAgent", body);
  return res.data;
};

export interface RestaurantListFilters {
  page?: number;
  pageSize?: number;
  strSupplierGUID?: string | null;
  strFilterSupplierName?: string | null;
  strFilterLocationCode?: string | null;
  strPriceFromRange?: string | null;
  dtmDateStart?: string | Date | null;
  strListEasiaCateID?: string | null;
  strOrder?: string | null;
  tblsReturn?: string;
  enabled?: boolean;
}

export const useListRestaurant = (
  filters?: RestaurantListFilters,
  enabled = true,
) => {
  const { user } = useUser();
  const { coData } = useListCompanyOwner();
  const { currencyId } = useCurrency();

  const page = filters?.page ?? 1;
  const pageSize = filters?.pageSize ?? 12;
  const normalizedDateStart = formatDateParam(filters?.dtmDateStart);

  const query = useQuery({
    queryKey: [
      QUERY_KEYS.RESTAURANT.LIST_RESTAURANT,
      filters,
      normalizedDateStart,
      user?.strCompanyGUID,
      coData?.strCompanyGUID,
      currencyId,
    ],
    queryFn: () =>
      fetchListRestaurant({
        strUserGUID: user?.strUserGUID,
        strCompanyPartnerGUID: user?.strCompanyGUID,
        strCompanyOwnerGUID: coData?.strCompanyGUID,
        intCurrencyID: currencyId,
        strSupplierGUID: filters?.strSupplierGUID || null,
        strFilterSupplierName: filters?.strFilterSupplierName || null,
        strFilterLocationCode: filters?.strFilterLocationCode || null,
        strPriceFromRange: filters?.strPriceFromRange || null,
        dtmDateStart: normalizedDateStart,
        intCateID: RESTAURANT_CATE_ID,
        strListEasiaCateID: filters?.strListEasiaCateID || null,
        intCurPage: page,
        intPageSize: pageSize,
        strOrder: filters?.strOrder || null,
        tblsReturn: filters?.tblsReturn || "[0]",
      }),
    enabled: enabled && (filters?.enabled ?? true) && !!user && !!coData,
    placeholderData: keepPreviousData,
  });

  const listData = query.data ?? [];
  const totalRecords = listData?.[0]?.[0]?.intTotalRecords || 0;
  const totalPages = pageSize ? Math.ceil(totalRecords / pageSize) : 0;

  return {
    restaurantData: (listData?.[0] ?? []) as any[],
    supplierHosts: (listData?.[1] ?? []) as any[],
    totalRecords,
    totalPages,
    restaurantLoading: query.isLoading || query.isFetching,
    restaurantError: query.isError,
  };
};

// ─────────────────────────────────────────────────────────────
// DESTINATION / RESTAURANT SEARCH (autocomplete)
// ─────────────────────────────────────────────────────────────

const fetchSearchDesRestaurant = async (body: Record<string, unknown>) => {
  const res = await apiClient.post(
    "system/GetListDirectorySearchingForSuppByAgent",
    body,
  );
  return res.data;
};

export const useSearchDesRestaurant = (filters?: {
  page?: number;
  pageSize?: number;
  strFilterDestinationName?: string;
}) => {
  const { user } = useUser();
  const { coData } = useListCompanyOwner();

  const page = filters?.page ?? 1;
  const pageSize = filters?.pageSize ?? 10;
  const keyword = filters?.strFilterDestinationName?.trim() || "";

  const query = useQuery({
    queryKey: [
      QUERY_KEYS.RESTAURANT.LIST_SEARCH_DES,
      page,
      pageSize,
      keyword,
      user?.strCompanyGUID,
      coData?.strCompanyGUID,
    ],
    queryFn: () =>
      fetchSearchDesRestaurant({
        strUserGUID: user?.strUserGUID,
        strCompanyPartnerGUID: user?.strCompanyGUID,
        strCompanyOwnerGUID: coData?.strCompanyGUID,
        intCateID: RESTAURANT_CATE_ID,
        strFilterDestinationName: keyword,
        intCurPage: page,
        intPageSize: pageSize,
        strOrder: null,
        tblsReturn: "[0]",
      }),
    enabled: !!user && !!coData && keyword.length > 0,
    placeholderData: keepPreviousData,
  });

  return {
    searchDesData: (query.data?.[0] ?? []) as any[],
    searchDesLoading: query.isFetching,
    searchDesError: query.isError,
  };
};

// ─────────────────────────────────────────────────────────────
// IMAGES
// ─────────────────────────────────────────────────────────────

const fetchListImage = async (body: any) => {
  const res = await apiClient.post("supplier/GetListSupplierImageFile", body);
  return res.data;
};

export const useListImageRestaurant = (filters?: {
  page?: number;
  pageSize?: number;
  strSupplierGUID?: string;
}) => {
  const page = filters?.page ?? 1;
  const pageSize = filters?.pageSize ?? 20;

  const query = useQuery({
    queryKey: [QUERY_KEYS.RESTAURANT.LIST_IMAGE, filters],
    queryFn: () =>
      fetchListImage({
        strSupplierImageFileGUID: null,
        strSupplierGUID: filters?.strSupplierGUID,
        strItemTypeGUID: null,
        intCurPage: page,
        intPageSize: pageSize,
        strOrder: null,
        tblsReturn: "[0]",
      }),
    enabled: !!filters?.strSupplierGUID,
    placeholderData: keepPreviousData,
  });

  return {
    imgData: (query.data?.[0] ?? []) as any[],
    imgLoading: query.isLoading,
    imgError: query.isError,
  };
};

// ─────────────────────────────────────────────────────────────
// MENU PRICES (supplier/GetListSupplierMappingPriceForRestaurantByAgent)
//   Each row is a menu (strItemTypeName) with prices per meal type:
//   Breakfast -> dblPrice, Lunch -> dblPrice1, Dinner -> dblPrice2
//   strListLinkID: comma separated meal type IDs available for the menu
// ─────────────────────────────────────────────────────────────

const fetchMappingPrice = async (body: any) => {
  const res = await apiClient.post(
    "supplier/GetListSupplierMappingPriceForRestaurantByAgent",
    body,
  );
  return res.data;
};

export interface RestaurantMappingPriceFilters {
  page?: number | null;
  pageSize?: number | null;
  strSupplierGUID?: string | null;
  strCompanyOwnerGUID?: string | null;
  strPriceLevelGUID?: string | null;
  dtmDateStart?: string | Date | null;
  strListMealTypeID?: string | null;
  strFilterItemTypeName?: string | null;
  strFilterDishName?: string | null;
  intTotalPax?: number | null;
}

export const useListMappingPriceRestaurant = (
  filters?: RestaurantMappingPriceFilters,
  enabled = true,
) => {
  const { user } = useUser();
  const { coData } = useListCompanyOwner();
  const { currencyId } = useCurrency();

  const page = filters?.page ?? null;
  const pageSize = filters?.pageSize ?? null;
  const effectiveCompanyOwnerGUID =
    filters?.strCompanyOwnerGUID || coData?.strCompanyGUID || null;
  const effectivePriceLevelGUID =
    filters?.strPriceLevelGUID || coData?.strPriceLevelGUID || null;
  const normalizedDateStart = formatDateParam(filters?.dtmDateStart);
  const totalPax = Math.max(1, filters?.intTotalPax ?? 1);

  const query = useQuery({
    queryKey: [
      QUERY_KEYS.RESTAURANT.LIST_MAPPING_PRICE,
      filters?.strSupplierGUID,
      effectiveCompanyOwnerGUID,
      effectivePriceLevelGUID,
      normalizedDateStart,
      filters?.strListMealTypeID || null,
      filters?.strFilterItemTypeName || null,
      filters?.strFilterDishName || null,
      totalPax,
      page,
      pageSize,
      currencyId,
    ],
    queryFn: () =>
      fetchMappingPrice({
        strUserGUID: user?.strUserGUID,
        strSupplierMappingPriceGUID: null,
        strCompanyPartnerGUID: user?.strCompanyGUID,
        strSupplierGUID: filters?.strSupplierGUID || null,
        strPriceLevelGUID: effectivePriceLevelGUID,
        strCompanyOwnerGUID: effectiveCompanyOwnerGUID,
        dtmDateStart: normalizedDateStart,
        strListMealTypeID: filters?.strListMealTypeID || null,
        strFilterLocationCode: null,
        strFilterItemTypeName: filters?.strFilterItemTypeName?.trim() || null,
        strFilterDishName: filters?.strFilterDishName?.trim() || null,
        intTotalPax: totalPax,
        strPriceRange: null,
        intCurPage: page,
        intPageSize: pageSize,
        intCurrencyView: currencyId,
        strOrder: null,
        tblsReturn: "[0]",
      }),
    enabled:
      enabled &&
      !!user &&
      !!effectiveCompanyOwnerGUID &&
      !!filters?.strSupplierGUID,
    placeholderData: keepPreviousData,
  });

  const rows = (query.data?.[0] ?? []) as any[];

  return {
    mpData: Array.isArray(rows) ? rows : [],
    mpLoading: query.isLoading || query.isFetching,
    mpError: query.isError,
  };
};

// ─────────────────────────────────────────────────────────────
// MENU DISHES (supplier/GetListSupplierMenuForItemType)
//   [0]: menu lists, [1]: dishes (strMenuListMasterGUID, strMenuItemName)
// ─────────────────────────────────────────────────────────────

const fetchRestaurantMenu = async (body: any) => {
  const res = await apiClient.post(
    "supplier/GetListSupplierMenuForItemType",
    body,
  );
  return res.data;
};

export const useListRestaurantMenu = (
  strItemTypeGUID?: string | null,
  enabled = true,
) => {
  const query = useQuery({
    queryKey: [QUERY_KEYS.RESTAURANT.LIST_MENU, strItemTypeGUID],
    queryFn: () =>
      fetchRestaurantMenu({
        strCompanyGUID: null,
        strFilterMenuListName: null,
        strItemTypeGUID,
        IsEnable: true,
        intCurPage: null,
        intPageSize: null,
        strOrder: null,
        tblsReturn: "[0][1]",
      }),
    enabled: enabled && !!strItemTypeGUID,
    staleTime: 5 * 60 * 1000,
  });

  const menuLists = query.data?.[0];
  const dishes = query.data?.[1];

  return {
    menuLists: (Array.isArray(menuLists) ? menuLists : []) as any[],
    dishes: (Array.isArray(dishes) ? dishes : []) as any[],
    menuLoading: query.isLoading,
    menuError: query.isError,
  };
};

// ─────────────────────────────────────────────────────────────
// BOOKING REQUEST (request/AddBookingRequestForRestaurant
//   -> SPBR_AddBookingRequestForRestaurant)
//   strListService format (one item per menu & meal):
//   "{strSupplierMappingPriceGUID}!{strItemTypeGUID}!{intMealTypeID}!{intQuantity}#..."
//   Result [0]: master row first, with IsTMSConnected for the TMS push.
// ─────────────────────────────────────────────────────────────

export interface AddBookingRequestForRestaurantPayload {
  strSupplierGUID: string;
  strCompanyPartnerGUID?: string | null;
  strCompanyOwnerGUID: string | null;
  strPriceLevelGUID?: string | null;
  strPriceListGUID?: string | null;
  intAdult: number;
  /** Comma separated child ages, e.g. "5,8," */
  strListChildAge: string;
  strListService: string;
  dtmDateStart: string | null;
  intLangID?: number;
  strBookingRequestDescription: string | null;
  /** Currency the agent booked in: the request is stored in it */
  intCurrencyView?: number | null;
}

export const addBookingRequestForRestaurant = async (
  body: AddBookingRequestForRestaurantPayload,
) => {
  const res = await apiClient.post(
    "request/AddBookingRequestForRestaurant",
    body,
  );
  return res.data;
};

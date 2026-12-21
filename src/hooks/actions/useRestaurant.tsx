import apiClient from "@/axios";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useUser } from "./useAuth";
import { useListCompanyOwner } from "./useCompanyOwner";
import { QUERY_KEYS } from "./query-keys";
import { useCurrency } from "@/components/currency/useCurrency";

// ─── List ─────────────────────────────────────────────────────────────────────
const fetchListRestaurant = async (body: any) => {
  const res = await apiClient.post("supplier/GetListSupplierByAgent", body);
  return res.data;
};

export const useListRestaurant = (filters?: {
  page?: number;
  pageSize?: number;
  strSupplierGUID?: string | null;
  strFilterSupplierName?: string | null;
  strFilterLocationCode?: string | null;
  strPriceFromRange?: string | null;
  dtmDateStart?: string | null;
  strListEasiaCateID?: string | null;
  strOrder?: string | null;
  enabled?: boolean;
}) => {
  const { user } = useUser();
  const { coData } = useListCompanyOwner();
  const { currencyId } = useCurrency();

  const page = filters?.page ?? 1;
  const pageSize = filters?.pageSize ?? 12;

  const query = useQuery({
    queryKey: [
      QUERY_KEYS.RESTAURANT.LIST_RESTAURANT,
      filters,
      user?.strUserGUID,
      user?.strCompanyGUID,
      coData?.strCompanyGUID,
      currencyId,
    ],
    queryFn: () =>
      fetchListRestaurant({
        strUserGUID: user?.strUserGUID ?? null,
        strCompanyPartnerGUID: user?.strCompanyGUID ?? null,
        strCompanyOwnerGUID: coData?.strCompanyGUID ?? null,
        intCurrencyID: currencyId ?? null,
        strSupplierGUID: filters?.strSupplierGUID ?? null,
        strFilterSupplierName: filters?.strFilterSupplierName ?? null,
        strFilterLocationCode: filters?.strFilterLocationCode ?? null,
        strPriceFromRange: filters?.strPriceFromRange ?? null,
        dtmDateStart: filters?.dtmDateStart ?? null,
        intCateID: 2,
        strListEasiaCateID: filters?.strListEasiaCateID ?? null,
        intCurPage: page,
        intPageSize: pageSize,
        strOrder: filters?.strOrder ?? null,
        tblsReturn: "[0]",
      }),
    enabled: !!user && !!coData && (filters?.enabled ?? true),
    placeholderData: keepPreviousData,
  });

  const listData = query.data?.[0] ?? [];
  const totalRecords = listData?.[0]?.intTotalRecords || 0;
  const totalPages = Math.ceil(totalRecords / pageSize);

  return {
    restaurantData: listData,
    totalRecords,
    totalPages,
    restaurantLoading: query.isFetching,
    restaurantError: query.isError,
  };
};

// ─── Detail ───────────────────────────────────────────────────────────────────
export const useDetailRestaurant = (filters?: {
  page?: number;
  pageSize?: number;
  strSupplierGUID?: string | null;
  dtmDateStart?: string | null;
}) => {
  const { user } = useUser();
  const { coData } = useListCompanyOwner();
  const { currencyId } = useCurrency();

  const page = filters?.page ?? 1;
  const pageSize = filters?.pageSize ?? 1;

  const query = useQuery({
    queryKey: [
      QUERY_KEYS.RESTAURANT.DETAIL_RESTAURANT,
      filters,
      user?.strUserGUID,
      user?.strCompanyGUID,
      coData?.strCompanyGUID,
      currencyId,
    ],
    queryFn: () =>
      fetchListRestaurant({
        strUserGUID: user?.strUserGUID ?? null,
        strCompanyPartnerGUID: user?.strCompanyGUID ?? null,
        strCompanyOwnerGUID: coData?.strCompanyGUID ?? null,
        strSupplierGUID: filters?.strSupplierGUID ?? null,
        intCurrencyID: currencyId ?? null,
        strFilterSupplierName: null,
        strFilterLocationCode: null,
        strPriceFromRange: null,
        dtmDateStart: filters?.dtmDateStart ?? null,
        intCateID: 2,
        strListEasiaCateID: null,
        intCurPage: page,
        intPageSize: pageSize,
        strOrder: null,
        tblsReturn: "[0][1]",
      }),
    enabled:
      !!user?.strCompanyGUID &&
      !!coData?.strCompanyGUID &&
      !!currencyId &&
      !!filters?.strSupplierGUID,
    placeholderData: keepPreviousData,
  });

  const listData = query.data ?? [];

  return {
    rdlData: listData,
    rdLoading: query.isFetching,
    rdError: query.isError,
  };
};

// ─── Search Destination / Restaurant Dropdown ─────────────────────────────────
const fetchSearchDesRestaurant = async (body: any) => {
  const res = await apiClient.post(
    "system/GetListDirectorySearchingForSuppByAgent",
    body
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
      QUERY_KEYS.RESTAURANT.LIST_SEARCH_DES_RESTAURANT,
      user?.strUserGUID,
      user?.strCompanyGUID,
      coData?.strCompanyGUID,
      keyword,
      page,
      pageSize,
    ],
    queryFn: () =>
      fetchSearchDesRestaurant({
        strUserGUID: user?.strUserGUID,
        strCompanyPartnerGUID: user?.strCompanyGUID,
        strCompanyOwnerGUID: coData?.strCompanyGUID,
        intCateID: 2,
        strFilterDestinationName: keyword || null,
        intCurPage: page,
        intPageSize: pageSize,
        strOrder: null,
        tblsReturn: "[0]",
      }),
    enabled: !!user && !!coData && keyword.length > 0,
    placeholderData: keepPreviousData,
  });

  const listData = query.data?.[0] ?? [];
  return {
    searchDesData: listData,
    searchDesLoading: query.isFetching,
    searchDesError: query.isError,
  };
};

// ─── Mapping Price (Menus & Prices) ───────────────────────────────────────────
const fetchListRestaurantMappingPrice = async (body: any) => {
  const res = await apiClient.post(
    "supplier/GetListSupplierMappingPriceForRestaurantByAgent",
    body
  );
  return res.data;
};

export const useListRestaurantMappingPrice = (filters?: {
  page?: number | null;
  pageSize?: number | null;
  strSupplierGUID?: string | null;
  strCompanyOwnerGUID?: string | null;
  strFilterLocationCode?: string | null;
  dtmDateStart?: string | null;
  strListMealTypeID?: string | null;
  strPriceLevelGUID?: string | null;
  strSupplierMappingPriceGUID?: string | null;
  strFilterItemTypeName?: string | null;
  strFilterDishName?: string | null;
  intTotalPax?: number | null;
  strPriceRange?: string | null;
  strOrder?: string | null;
  tblsReturn?: string;
  enabled?: boolean;
}) => {
  const { user } = useUser();
  const { coData } = useListCompanyOwner();
  const { currencyId } = useCurrency();

  const query = useQuery({
    queryKey: [
      QUERY_KEYS.RESTAURANT.LIST_MAPPING_PRICE,
      filters,
      user?.strUserGUID,
      user?.strCompanyGUID,
      coData?.strCompanyGUID,
      currencyId,
    ],
    queryFn: () =>
      fetchListRestaurantMappingPrice({
        strUserGUID: user?.strUserGUID ?? null,
        strCompanyPartnerGUID: user?.strCompanyGUID ?? null,
        strCompanyOwnerGUID:
          filters?.strCompanyOwnerGUID ?? coData?.strCompanyGUID ?? null,
        strSupplierGUID: filters?.strSupplierGUID ?? null,
        strFilterLocationCode: filters?.strFilterLocationCode ?? null,
        dtmDateStart: filters?.dtmDateStart ?? null,
        strListMealTypeID: filters?.strListMealTypeID ?? null,
        strPriceLevelGUID:
          filters?.strPriceLevelGUID ?? coData?.strPriceLevelGUID ?? null,
        strSupplierMappingPriceGUID:
          filters?.strSupplierMappingPriceGUID ?? null,
        strFilterItemTypeName: filters?.strFilterItemTypeName ?? null,
        strFilterDishName: filters?.strFilterDishName ?? null,
        intTotalPax: filters?.intTotalPax ?? null,
        strPriceRange: filters?.strPriceRange ?? null,
        intCurPage: filters?.page ?? 1,
        intPageSize: filters?.pageSize ?? 20,
        strOrder: filters?.strOrder ?? null,
        tblsReturn: filters?.tblsReturn ?? "[0]",
      }),
    enabled:
      !!user &&
      !!coData &&
      !!filters?.strSupplierGUID &&
      (filters?.enabled ?? true),
    placeholderData: keepPreviousData,
  });

  const listData = query.data?.[0] ?? [];
  const totalRecords = listData?.[0]?.intTotalRecords || 0;

  return {
    mpData: listData,
    totalRecords,
    mpLoading: query.isFetching,
    mpError: query.isError,
    refetchMp: query.refetch,
  };
};

// ─── Images ───────────────────────────────────────────────────────────────────
const fetchListImage = async (body: any) => {
  const res = await apiClient.post("supplier/GetListSupplierImageFile", body);
  return res.data;
};

export const useListImage = (filters?: {
  page?: number | null;
  pageSize?: number | null;
  strSupplierGUID?: string;
}) => {
  const { user } = useUser();
  const pageSize = filters?.pageSize ?? 10;

  const query = useQuery({
    queryKey: [QUERY_KEYS.RESTAURANT.LIST_IMAGE, user?.strUserGUID, filters],
    queryFn: () =>
      fetchListImage({
        strUserGUID: user?.strUserGUID ?? null,
        strSupplierImageFileGUID: null,
        strSupplierGUID: filters?.strSupplierGUID,
        strItemTypeGUID: null,
        intCurPage: filters?.page ?? null,
        intPageSize: filters?.pageSize ?? null,
        strOrder: null,
        tblsReturn: "[0]",
      }),
    enabled: !!user?.strUserGUID && !!filters?.strSupplierGUID,
    placeholderData: keepPreviousData,
  });

  const listData = query.data?.[0] ?? [];
  const totalRecords = listData?.[0]?.intTotalRecords || 0;
  const totalPages = Math.ceil(totalRecords / pageSize);

  return {
    imgData: listData,
    totalRecords,
    totalPages,
    imgLoading: query.isLoading,
    imgError: query.isError,
  };
};

// ─── Add Order Booking For Restaurant (Cart) ──────────────────────────────────
export const addOrderBookingForRestaurant = async (body: {
  strUserGUID: string;
  strSupplierGUID: string;
  strCompanyPartnerGUID: string;
  strCompanyOwnerGUID: string;
  strOrderBookingGUID?: string | null;
  intAdult: number;
  xmlNoOfChild?: string | null;
  strListSupplierMappingPriceGUID: string;
  dtmDateStart: string;
}) => {
  const res = await apiClient.post(
    "booking/AddOrderBookingForSupByRestaurant",
    body
  );
  return res.data;
};

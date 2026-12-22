import apiClient from "@/axios";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useUser } from "./useAuth";
import { useListCompanyOwner } from "./useCompanyOwner";
import { QUERY_KEYS } from "./query-keys";
import { useCurrency } from "@/components/currency/useCurrency";

// ─── List (intCateID: 6) ──────────────────────────────────────────────────────
const fetchListFlight = async (body: Record<string, unknown>) => {
  const res = await apiClient.post("supplier/GetListSupplierByAgent", body);
  return res.data;
};

export const useListFlight = (filters: {
  page: number;
  pageSize: number;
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

  const query = useQuery({
    queryKey: [
      QUERY_KEYS.FLIGHT.LIST_FLIGHT,
      filters,
      user?.strUserGUID,
      user?.strCompanyGUID,
      coData?.strCompanyGUID,
      currencyId,
    ],
    queryFn: () =>
      fetchListFlight({
        strUserGUID: user?.strUserGUID ?? null,
        strCompanyPartnerGUID: user?.strCompanyGUID ?? null,
        strCompanyOwnerGUID: coData?.strCompanyGUID ?? null,
        intCurrencyID: currencyId ?? null,
        strSupplierGUID: filters.strSupplierGUID ?? null,
        strFilterSupplierName: filters.strFilterSupplierName ?? null,
        strFilterLocationCode: filters.strFilterLocationCode ?? null,
        strPriceFromRange: filters.strPriceFromRange ?? null,
        dtmDateStart: filters.dtmDateStart ?? null,
        intCateID: 6,
        strListEasiaCateID: filters.strListEasiaCateID ?? null,
        intCurPage: filters.page,
        intPageSize: filters.pageSize,
        strOrder: filters.strOrder ?? null,
        tblsReturn: "[0]",
      }),
    enabled:
      !!user?.strCompanyGUID &&
      !!coData?.strCompanyGUID &&
      (filters.enabled ?? true),
    placeholderData: keepPreviousData,
  });

  const listData = query.data?.[0] ?? [];
  const totalRecords = listData?.[0]?.intTotalRecords || 0;
  const totalPages = Math.ceil(totalRecords / filters.pageSize);

  return {
    flightData: listData,
    totalRecords,
    totalPages,
    flightLoading: query.isFetching,
    flightError: query.isError,
  };
};

// ─── Detail (intCateID: 6) ────────────────────────────────────────────────────
const fetchDetailFlight = async (body: Record<string, unknown>) => {
  const res = await apiClient.post("supplier/GetListSupplierByAgent", body);
  return res.data;
};

export const useDetailFlight = (filters: {
  page?: number;
  pageSize?: number;
  strSupplierGUID?: string | null;
}) => {
  const { user } = useUser();
  const { coData } = useListCompanyOwner();
  const { currencyId } = useCurrency();
  const page = filters?.page ?? 1;
  const pageSize = filters?.pageSize ?? 1;

  const query = useQuery({
    queryKey: [
      QUERY_KEYS.FLIGHT.DETAIL_FLIGHT,
      filters,
      user?.strUserGUID,
      user?.strCompanyGUID,
      coData?.strCompanyGUID,
      currencyId,
    ],
    queryFn: () =>
      fetchDetailFlight({
        strUserGUID: user?.strUserGUID ?? null,
        strCompanyPartnerGUID: user?.strCompanyGUID ?? null,
        strCompanyOwnerGUID: coData?.strCompanyGUID ?? null,
        strSupplierGUID: filters?.strSupplierGUID ?? null,
        intCurrencyID: currencyId ?? null,
        strFilterSupplierName: null,
        strFilterLocationCode: null,
        strPriceFromRange: null,
        dtmDateStart: null,
        intCateID: 6,
        strListEasiaCateID: null,
        intCurPage: page,
        intPageSize: pageSize,
        strOrder: null,
        tblsReturn: "[0][1]",
      }),
    enabled: !!user && !!coData && !!filters?.strSupplierGUID,
    placeholderData: keepPreviousData,
  });

  const listData = query.data ?? [];
  const totalRecords = listData?.[0]?.[0]?.intTotalRecords || 0;
  const totalPages = Math.ceil(totalRecords / pageSize);

  return {
    fdData: listData,
    totalRecords,
    totalPages,
    fdLoading: query.isFetching,
    fdError: query.isError,
    refetch: query.refetch,
  };
};

// ─── Mapping Price (Flight Table) ─────────────────────────────────────────────
const fetchMappingPrice = async (body: Record<string, unknown>) => {
  const res = await apiClient.post(
    "supplier/GetListSupplierMappingPriceForFlightByAgent",
    body,
  );
  return res.data;
};

export const useListMappingPrice = (filters?: {
  page?: number | null;
  pageSize?: number | null;
  strSupplierGUID?: string | null;
  strCompanyOwnerGUID?: string | null;
  strPriceLevelGUID?: string | null;
  dtmDateStart?: string | null;
  strFilterLocationCode?: string | null;
  strFilterItemTypeName?: string | null;
  intTotalPax?: number | null;
  strDurationRange?: string | null;
  strPriceRange?: string | null;
  strOrder?: string | null;
  tblsReturn?: string | null;
  enabled?: boolean;
}) => {
  const page = filters?.page ?? 1;
  const pageSize = filters?.pageSize ?? 10;
  const { user } = useUser();
  const { coData } = useListCompanyOwner();
  const { currencyId } = useCurrency();

  const effectiveCompanyOwnerGUID =
    filters?.strCompanyOwnerGUID ?? coData?.strCompanyGUID ?? null;
  const effectivePriceLevelGUID =
    filters?.strPriceLevelGUID ?? coData?.strPriceLevelGUID ?? null;

  const query = useQuery({
    queryKey: [
      QUERY_KEYS.FLIGHT.LIST_MAPPING_PRICE,
      filters,
      user?.strUserGUID,
      user?.strCompanyGUID,
      effectiveCompanyOwnerGUID,
      effectivePriceLevelGUID,
      currencyId,
    ],
    queryFn: () =>
      fetchMappingPrice({
        strUserGUID: user?.strUserGUID ?? null,
        strSupplierMappingPriceGUID: null,
        strCompanyPartnerGUID: user?.strCompanyGUID ?? null,
        strSupplierGUID: filters?.strSupplierGUID ?? null,
        strPriceLevelGUID: effectivePriceLevelGUID,
        strCompanyOwnerGUID: effectiveCompanyOwnerGUID,
        dtmDateStart: filters?.dtmDateStart ?? null,
        strFilterLocationCode: filters?.strFilterLocationCode ?? null,
        strFilterItemTypeName: filters?.strFilterItemTypeName ?? null,
        intTotalPax: filters?.intTotalPax ?? null,
        strDurationRange: filters?.strDurationRange ?? null,
        strPriceRange: filters?.strPriceRange ?? null,
        intCurPage: page,
        intPageSize: pageSize,
        intCurrencyView: currencyId ?? null,
        strOrder: filters?.strOrder ?? null,
        tblsReturn: filters?.tblsReturn ?? "[0][1][2]",
      }),
    enabled:
      !!user &&
      !!effectiveCompanyOwnerGUID &&
      !!filters?.strSupplierGUID &&
      (filters?.enabled ?? true),
    placeholderData: keepPreviousData,
  });

  const listData = query.data?.[0] ?? [];
  const totalRecords = listData?.[0]?.intTotalRecords || 0;
  const totalPages = pageSize ? Math.ceil(totalRecords / pageSize) : 0;

  return {
    mpData: listData,
    totalRecords,
    totalPages,
    mpLoading: query.isFetching,
    mpError: query.isError,
    refetchMp: query.refetch,
  };
};

// ─── Images ───────────────────────────────────────────────────────────────────
const fetchListFlightImage = async (body: Record<string, unknown>) => {
  const res = await apiClient.post("supplier/GetListSupplierImageFile", body);
  return res.data;
};

export const useListFlightImage = (filters?: {
  page?: number | null;
  pageSize?: number | null;
  strSupplierGUID?: string | null;
}) => {
  const { user } = useUser();

  const query = useQuery({
    queryKey: [
      QUERY_KEYS.FLIGHT.LIST_IMAGE,
      user?.strUserGUID,
      filters?.strSupplierGUID,
    ],
    queryFn: () =>
      fetchListFlightImage({
        strUserGUID: user?.strUserGUID ?? null,
        strSupplierImageFileGUID: null,
        strSupplierGUID: filters?.strSupplierGUID ?? null,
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
  return {
    imgData: listData,
    imgLoading: query.isLoading,
    imgError: query.isError,
  };
};

// ─── Search Destinations (intCateID: 6) ───────────────────────────────────────
const fetchSearchDesFlight = async (
  endpoint: string,
  body: Record<string, unknown>,
) => {
  const res = await apiClient.post(endpoint, body);
  return res.data;
};

export const useSearchDesFlight = (filters?: {
  page?: number;
  pageSize?: number;
  strFilterDestinationName?: string;
  isItinerary?: boolean;
}) => {
  const { user } = useUser();
  const { coData } = useListCompanyOwner();

  const page = filters?.page ?? 1;
  const pageSize = filters?.pageSize ?? 10;
  const keyword = filters?.strFilterDestinationName?.trim() || "";
  const isItinerary = Boolean(filters?.isItinerary);
  const endpoint = isItinerary
    ? "system/GetListDestinationForItineraryByAgent"
    : "system/GetListDestinationForSuppByAgent";

  const query = useQuery({
    queryKey: [
      QUERY_KEYS.FLIGHT.LIST_SEARCH_DES_FLIGHT,
      endpoint,
      keyword,
      page,
      pageSize,
      user?.strUserGUID,
      user?.strCompanyGUID,
      coData?.strCompanyGUID,
    ],
    queryFn: () =>
      fetchSearchDesFlight(endpoint, {
        strUserGUID: user?.strUserGUID ?? null,
        strCompanyPartnerGUID: user?.strCompanyGUID ?? null,
        strCompanyOwnerGUID: coData?.strCompanyGUID ?? null,
        intCateID: 6,
        strFilterDestinationName: keyword || null,
        intCurPage: page,
        intPageSize: pageSize,
        strOrder: null,
        tblsReturn: "[0]",
      }),
    enabled: !!user && !!coData && keyword.length > 0,
    placeholderData: keepPreviousData,
  });

  return {
    searchDesData: query.data ?? [],
    searchDesLoading: query.isFetching,
    searchDesError: query.isError,
  };
};

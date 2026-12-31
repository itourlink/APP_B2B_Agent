import apiClient from "@/axios";
import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { useUser } from "./useAuth";
import { useListCompanyOwner } from "./useCompanyOwner";
import { QUERY_KEYS } from "./query-keys";
import { useCurrency } from "@/components/currency/useCurrency";
import { toBusinessDateIso } from "@/utils/format-time";

const formatVehicleDateParam = (value?: string | Date | null): string | null => {
  if (value === null) return null;
  if (value === undefined) return toBusinessDateIso(new Date()) ?? null;
  if (value instanceof Date) return toBusinessDateIso(value) ?? null;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? value : (toBusinessDateIso(parsed) ?? value);
};

export interface VehicleListFilters {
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
}

const fetchListVehicle = async (body: Record<string, unknown>) => {
  const res = await apiClient.post("supplier/GetListSupplierByAgent", body);
  return res.data;
};

export const useListVehicle = (
  filters?: VehicleListFilters,
  enabled = true,
) => {
  const { user } = useUser();
  const { coData } = useListCompanyOwner();
  const { currencyId } = useCurrency();

  const page = filters?.page ?? 1;
  const pageSize = filters?.pageSize ?? 12;
  const normalizedDateStart = formatVehicleDateParam(filters?.dtmDateStart);

  const query = useQuery({
    queryKey: [
      QUERY_KEYS.VEHICLE.LIST_VEHICLE,
      filters,
      normalizedDateStart,
      user?.strUserGUID,
      user?.strCompanyGUID,
      coData?.strCompanyGUID,
      currencyId,
    ],
    queryFn: () =>
      fetchListVehicle({
        strUserGUID: user?.strUserGUID,
        strCompanyPartnerGUID: user?.strCompanyGUID,
        strCompanyOwnerGUID: coData?.strCompanyGUID,
        intCurrencyID: currencyId,
        strSupplierGUID: filters?.strSupplierGUID || null,
        strFilterSupplierName: filters?.strFilterSupplierName || null,
        strFilterLocationCode: filters?.strFilterLocationCode || null,
        strPriceFromRange: filters?.strPriceFromRange || null,
        dtmDateStart: normalizedDateStart,
        intCateID: 31,
        strListEasiaCateID: filters?.strListEasiaCateID || null,
        intCurPage: page,
        intPageSize: pageSize,
        strOrder: filters?.strOrder || null,
        tblsReturn: filters?.tblsReturn || "[0]",
      }),
    enabled: enabled && !!user && !!coData,
    placeholderData: keepPreviousData,
  });

  const listData = query.data?.[0] ?? [];
  const totalRecords = listData?.[0]?.intTotalRecords || 0;
  const totalPages = pageSize ? Math.ceil(totalRecords / pageSize) : 0;

  return {
    vehicleData: listData,
    totalRecords,
    totalPages,
    vehicleLoading: query.isLoading || query.isFetching,
    vehicleError: query.isError,
  };
};

const fetchSearchDesVehicle = async (
  endpoint: string,
  body: Record<string, unknown>,
) => {
  const res = await apiClient.post(endpoint, body);
  return res.data;
};

export const useSearchDesVehicle = (filters?: {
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
      QUERY_KEYS.VEHICLE.LIST_SEARCH_DES_VEHICLE,
      endpoint,
      page,
      pageSize,
      keyword,
      user?.strCompanyGUID,
      coData?.strCompanyGUID,
    ],
    queryFn: () =>
      fetchSearchDesVehicle(endpoint, {
        strUserGUID: user?.strUserGUID,
        strCompanyPartnerGUID: user?.strCompanyGUID,
        strCompanyOwnerGUID: coData?.strCompanyGUID,
        intCateID: 31,
        strFilterDestinationName: keyword,
        intCurPage: page,
        intPageSize: pageSize,
        strOrder: null,
        tblsReturn: "[0]",
      }),
    enabled: !!user && !!coData && keyword.length > 0,
    placeholderData: keepPreviousData,
  });

  const listData = query.data?.[0] ?? [];
  const totalRecords = listData?.[0]?.intTotalRecords || 0;
  const totalPages = pageSize ? Math.ceil(totalRecords / pageSize) : 0;

  return {
    searchDesData: listData,
    totalRecords,
    totalPages,
    searchDesLoading: query.isFetching,
    searchDesError: query.isError,
  };
};

const fetchDetailVehicle = async (body: any) => {
  const res = await apiClient.post("supplier/GetListSupplierByAgent", body);
  return res.data;
};

export const useDetailVehicle = (
  filters?: {
    page?: number;
    pageSize?: number;
    strSupplierGUID?: string | null;
  },
  enabled = true,
) => {
  const { user } = useUser();
  const { coData } = useListCompanyOwner();
  const { currencyId } = useCurrency();

  const page = filters?.page ?? 1;
  const pageSize = filters?.pageSize ?? 1;

  const query = useQuery({
    queryKey: [
      QUERY_KEYS.VEHICLE.DETAI_VEHICLE,
      filters,
      user?.strCompanyGUID,
      coData?.strCompanyGUID,
      currencyId,
    ],
    queryFn: () =>
      fetchDetailVehicle({
        strCompanyPartnerGUID: user?.strCompanyGUID ?? null,
        strCompanyOwnerGUID: coData?.strCompanyGUID ?? null,
        strSupplierGUID: filters?.strSupplierGUID ?? null,
        intCurrencyID: currencyId ?? null,
        strFilterSupplierName: null,
        strFilterLocationCode: null,
        strPriceFromRange: null,
        dtmDateStart: null,
        intCateID: 31,
        strListEasiaCateID: null,
        intCurPage: page,
        intPageSize: pageSize,
        strOrder: null,
        tblsReturn: "[0][1]",
      }),
    enabled: enabled && !!user && !!coData && !!filters?.strSupplierGUID,
    placeholderData: keepPreviousData,
  });

  const listData = query.data ?? [];
  const totalRecords = listData?.[0]?.[0]?.intTotalRecords || 0;
  const totalPages = Math.ceil(totalRecords / pageSize);

  return {
    vdData: listData,
    totalPages,
    totalRecords,
    dvdLoading: query.isLoading,
    dvdError: query.isError,
    refetch: query.refetch,
  };
};

const fetchVehicleMappingPrice = async (body: any) => {
  const res = await apiClient.post(
    "supplier/GetListSupplierMappingPriceForTransportByAgent",
    body,
  );
  return res.data;
};

export interface VehicleMappingPriceFilters {
  page?: number | null;
  pageSize?: number | null;
  strSupplierGUID?: string | null;
  strCompanyOwnerGUID?: string | null;
  strPriceLevelGUID?: string | null;
  strListCarTypeID?: string | null;
  strFilterLocationCode?: string | null;
  strItineraryGUID?: string | null;
  dtmDateStart?: string | Date | null;
  strFilterItineraryName?: string | null;
  strDurationRange?: string | null;
  strPriceRange?: string | null;
  strOrder?: string | null;
  tblsReturn?: string | null;
}

export const useListVehicleMappingPrice = (
  filters?: VehicleMappingPriceFilters,
  enabled = true,
) => {
  const page = filters?.page ?? null;
  const pageSize = filters?.pageSize ?? null;

  const { user } = useUser();
  const { coData } = useListCompanyOwner();
  const { currencyId } = useCurrency();

  const effectiveCompanyOwnerGUID =
    filters?.strCompanyOwnerGUID || coData?.strCompanyGUID || null;
  const effectivePriceLevelGUID =
    filters?.strPriceLevelGUID || coData?.strPriceLevelGUID || null;
  const normalizedDateStart = formatVehicleDateParam(filters?.dtmDateStart);

  const query = useQuery({
    queryKey: [
      QUERY_KEYS.VEHICLE.LIST_MAPPING_PRICE,
      filters,
      effectiveCompanyOwnerGUID,
      effectivePriceLevelGUID,
      normalizedDateStart,
      currencyId,
    ],
    queryFn: () =>
      fetchVehicleMappingPrice({
        strUserGUID: user?.strUserGUID,
        strSupplierGUID: filters?.strSupplierGUID || null,
        strCompanyPartnerGUID: user?.strCompanyGUID,
        strListCarTypeID: filters?.strListCarTypeID || null,
        strFilterLocationCode: filters?.strFilterLocationCode || null,
        strSupplierMappingPriceGUID: null,
        strPriceLevelGUID: effectivePriceLevelGUID,
        strCompanyOwnerGUID: effectiveCompanyOwnerGUID,
        strItineraryGUID: filters?.strItineraryGUID || null,
        dtmDateStart: normalizedDateStart,
        strFilterItineraryName: filters?.strFilterItineraryName?.trim() || null,
        strDurationRange: filters?.strDurationRange || null,
        strPriceRange: filters?.strPriceRange || null,
        intCurPage: page,
        intPageSize: pageSize,
        intCurrencyView: currencyId,
        strOrder: filters?.strOrder || null,
        tblsReturn: filters?.tblsReturn || "[0][1]",
      }),
    placeholderData: keepPreviousData,
    enabled: enabled && !!user?.strUserGUID && !!effectiveCompanyOwnerGUID,
  });

  const listData = query.data?.[0] ?? [];
  const priceList = query.data?.[1] ?? [];
  const dateList = query.data?.[2] ?? [];
  const totalRecords = listData?.[0]?.intTotalRecords || 0;
  const totalPages = pageSize ? Math.ceil(totalRecords / pageSize) : 0;

  return {
    mpData: listData,
    mpPriceList: priceList,
    mpDateList: dateList,
    totalRecords,
    totalPages,
    mpLoading: query.isLoading || query.isFetching,
    mpError: query.isError,
  };
};

const fetchVehicleImages = async (body: Record<string, unknown>) => {
  const res = await apiClient.post("supplier/GetListSupplierImageFile", body);
  return res.data;
};

export const useVehicleImages = (strSupplierGUID?: string | null) => {
  const { user } = useUser();

  const query = useQuery({
    queryKey: [QUERY_KEYS.VEHICLE.LIST_IMAGE, strSupplierGUID],
    queryFn: () =>
      fetchVehicleImages({
        strUserGUID: user?.strUserGUID,
        strSupplierImageFileGUID: null,
        strSupplierGUID,
        strItemTypeGUID: null,
        intCurPage: null,
        intPageSize: null,
        strOrder: null,
        tblsReturn: "[0]",
      }),
    enabled: !!user && !!strSupplierGUID,
    placeholderData: keepPreviousData,
  });

  return {
    imgData: query.data?.[0] ?? [],
    imgLoading: query.isLoading,
    imgError: query.isError,
  };
};

export interface AddTransportOrderPayload {
  strUserGUID?: string;
  strSupplierGUID: string;
  strCompanyPartnerGUID?: string;
  strCompanyOwnerGUID?: string | null;
  strOrderBookingGUID: string | null;
  intAdult: number;
  strListChildAge: string;
  strListSupplierMappingPriceGUID: string;
  dtmDateStart: string | null;
}

export const addOrderBookingForTransport = async (
  body: AddTransportOrderPayload,
) => {
  const res = await apiClient.post(
    "booking/AddOrderBookingForSupByTransport",
    body,
  );
  return res.data;
};

export interface AddTransportRequestPayload {
  strUserGUID?: string;
  strSupplierGUID: string;
  strCompanyPartnerGUID?: string;
  strCompanyOwnerGUID?: string | null;
  intAdult: number;
  strListChildAge: string;
  strListSupplierMappingPriceGUID: string;
  dtmDateStart: string | null;
  strBookingRequestDescription: string;
  /** Currency the agent booked in: the request is stored in it */
  intCurrencyView?: number | null;
}

export const addBookingRequestForTransport = async (
  body: AddTransportRequestPayload,
) => {
  const res = await apiClient.post(
    "request/AddBookingRequestForTransport",
    body,
  );
  return res.data;
};

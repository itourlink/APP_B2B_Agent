import apiClient from "@/axios";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useUser } from "./useAuth";
import { useListCompanyOwner } from "./useCompanyOwner";
import { QUERY_KEYS } from "./query-keys";
import { useCurrency } from "@/components/currency/useCurrency";
import { toBusinessDateIso } from "@/utils/format-time";

const formatBoatDateParam = (value?: string | Date | null): string | null => {
  if (value === null) return null;
  if (value === undefined) return toBusinessDateIso(new Date()) ?? null;
  if (value instanceof Date) return toBusinessDateIso(value) ?? null;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? value : (toBusinessDateIso(parsed) ?? value);
};

const fetchListBoat = async (body: any) => {
  const res = await apiClient.post("supplier/GetListSupplierByAgent", body);
  return res.data;
};

export const useListBoat = (
  filters?: {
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
  },
  enabled = true,
) => {
  const { user } = useUser();
  const { coData } = useListCompanyOwner();
  const { currencyId } = useCurrency();

  const page = filters?.page ?? 1;
  const pageSize = filters?.pageSize ?? 12;
  const normalizedDateStart = formatBoatDateParam(filters?.dtmDateStart);

  const query = useQuery({
    queryKey: [
      QUERY_KEYS.BOAT.LIST_BOAT,
      filters,
      normalizedDateStart,
      user?.strCompanyGUID,
      coData?.strCompanyGUID,
      currencyId,
    ],
    queryFn: () =>
      fetchListBoat({
        strUserGUID: user?.strUserGUID,
        strCompanyPartnerGUID: user?.strCompanyGUID,
        strCompanyOwnerGUID: coData?.strCompanyGUID,
        intCurrencyID: currencyId,
        strSupplierGUID: filters?.strSupplierGUID || null,
        strFilterSupplierName: filters?.strFilterSupplierName || null,
        strFilterLocationCode: filters?.strFilterLocationCode || null,
        strPriceFromRange: filters?.strPriceFromRange || null,
        dtmDateStart: normalizedDateStart,
        intCateID: 3,
        strListEasiaCateID: filters?.strListEasiaCateID || null,
        intCurPage: page,
        intPageSize: pageSize,
        strOrder: filters?.strOrder || null,
        tblsReturn: filters?.tblsReturn || "[0]",
      }),
    enabled: enabled && !!user && !!coData,
    placeholderData: keepPreviousData,
  });

  const listData = query.data ?? [];
  const totalRecords = listData?.[0]?.[0]?.intTotalRecords || 0;
  const totalPages = pageSize ? Math.ceil(totalRecords / pageSize) : 0;

  return {
    boatData: listData,
    totalRecords,
    totalPages,
    boatLoading: query.isLoading || query.isFetching,
    boatError: query.isError,
  };
};

const fetchSearchDesBoat = async (body: Record<string, unknown>) => {
  const res = await apiClient.post(
    "system/GetListDirectorySearchingForSuppByAgent",
    body,
  );
  return res.data;
};

export const useSearchDesBoat = (filters?: {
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
      QUERY_KEYS.BOAT.LIST_SEARCH_DES_BOAT,
      page,
      pageSize,
      keyword,
      user?.strCompanyGUID,
      coData?.strCompanyGUID,
    ],
    queryFn: () =>
      fetchSearchDesBoat({
        strUserGUID: user?.strUserGUID,
        strCompanyPartnerGUID: user?.strCompanyGUID,
        strCompanyOwnerGUID: coData?.strCompanyGUID,
        intCateID: 3,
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

const fetchListImage = async (body: any) => {
  const res = await apiClient.post("supplier/GetListSupplierImageFile", body);
  return res.data;
};

export const useListImage = (filters?: {
  page?: number;
  pageSize?: number;
  strSupplierGUID?: string;
}) => {
  const page = filters?.page ?? 1;
  const pageSize = filters?.pageSize ?? 10;

  const query = useQuery({
    queryKey: [QUERY_KEYS.BOAT.LIST_IMAGE, filters],
    queryFn: () =>
      fetchListImage({
        strSupplierGUID: filters?.strSupplierGUID,
        strItemTypeGUID: null,
        intCurPage: page,
        intPageSize: pageSize,
        strOrder: null,
        tblsReturn: "[0]",
      }),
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

const fetchMappingPrice = async (body: any) => {
  const res = await apiClient.post(
    "supplier/GetListSupplierMappingPriceForBoatByAgent",
    body,
  );
  return res.data;
};

export interface BoatMappingPriceFilters {
  page?: number | null;
  pageSize?: number | null;
  strSupplierGUID?: string | null;
  strCompanyOwnerGUID?: string | null;
  strPriceLevelGUID?: string | null;
  dtmDateStart?: string | Date | null;
  strFilterItineraryName?: string | null;
  intTotalPax?: number | null;
  strPriceRange?: string | null;
  tblsReturn?: string | null;
}

export const useListMappingPrice = (
  filters?: BoatMappingPriceFilters,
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
  const normalizedDateStart = formatBoatDateParam(filters?.dtmDateStart);

  const query = useQuery({
    queryKey: [
      QUERY_KEYS.BOAT.LIST_MAPPING_PRICE,
      filters?.strSupplierGUID,
      effectiveCompanyOwnerGUID,
      effectivePriceLevelGUID,
      normalizedDateStart,
      filters?.strFilterItineraryName || null,
      filters?.intTotalPax ?? 1,
      filters?.strPriceRange || null,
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
        strFilterLocationCode: null,
        strFilterItemTypeName: null,
        strFilterItineraryName: filters?.strFilterItineraryName?.trim() || null,
        intTotalPax: filters?.intTotalPax ?? 1,
        strPriceRange: filters?.strPriceRange || null,
        intCurPage: page,
        intPageSize: pageSize,
        intCurrencyView: currencyId,
        strOrder: null,
        tblsReturn: filters?.tblsReturn || "[0][1]",
      }),
    enabled:
      enabled &&
      !!user &&
      !!effectiveCompanyOwnerGUID &&
      !!filters?.strSupplierGUID,
    placeholderData: keepPreviousData,
  });

  const mappingPriceRows = query.data?.[0] ?? [];
  const totalRecords = mappingPriceRows?.[0]?.intTotalRecords || 0;
  const totalPages = pageSize ? Math.ceil(totalRecords / pageSize) : 0;

  return {
    mpData: mappingPriceRows,
    totalRecords,
    totalPages,
    mpLoading: query.isLoading || query.isFetching,
    mpError: query.isError,
  };
};

export interface AddBoatBookingRequestPayload {
  strUserGUID?: string;
  strSupplierGUID: string;
  strCompanyPartnerGUID?: string;
  strCompanyOwnerGUID?: string | null;
  strPriceLevelGUID?: string | null;
  strPriceListGUID?: string | null;
  intAdult: number;
  strListChildAge: string;
  strListService: string;
  strSupplierMappingPriceGUID: string;
  strListSupplierChildAgeGUID: string;
  strListSurchargeDateGUID: string;
  dtmDateFrom: string | null;
  dtmDateTo: string | null;
  strBookingRequestDescription: string | null;
  intLangID?: number;
  /** Currency the agent booked in: the request is stored in it */
  intCurrencyView?: number | null;
}

export const addBookingRequestForBoat = async (
  body: AddBoatBookingRequestPayload,
) => {
  const res = await apiClient.post("request/AddBookingRequestForBoat", body);
  return res.data;
};

const fetchBoatSlides = async (body: Record<string, unknown>) => {
  const res = await apiClient.post("user/GetListSlideHmPgByAgent", body);
  return res.data;
};

export const useBoatSlides = () => {
  const { user } = useUser();

  const query = useQuery({
    queryKey: [QUERY_KEYS.BOAT.LIST_SLIDE, user?.strUserGUID, user?.intLangID],
    queryFn: () =>
      fetchBoatSlides({
        intCateID: 3,
        intLangID: user?.intLangID ?? 1,
        strUserGUID: user?.strUserGUID,
      }),
    enabled: !!user?.strUserGUID,
    staleTime: 5 * 60 * 1000,
    placeholderData: keepPreviousData,
  });

  const slideItems: any[] = query.data?.[0] ?? [];

  return {
    slideData: slideItems,
    slideLoading: query.isLoading,
    slideError: query.isError,
  };
};


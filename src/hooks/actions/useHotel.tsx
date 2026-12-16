import apiClient from "@/axios";
import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { useUser } from "./useAuth";
import { useListCompanyOwner } from "./useCompanyOwner";
import { QUERY_KEYS } from "./query-keys";
import { useCurrency } from "@/components/currency/useCurrency";

const fetchListHotel = async (body: any) => {
    const res = await apiClient.post("supplier/GetListSupplierForHotelByAgent", body);
    return res.data;
};

export const useListHotel = (filters?: {
    page?: number;
    pageSize?: number;
    strSupplierGUID?: string | null;
    strFilterLocationCode?: string | null;
    strFilterSupplierName?: string | null;
    intNoOfRooms?: number | null;
    dtmFilterCheckIn?: string | Date | null;
    dtmFilterCheckOut?: string | Date | null;
    IsShowAll?: boolean;
    strPriceFromRange?: string | null;
    strListEasiaCateID?: string | null;
    strOrder?: string | null;
    tblsReturn?: string;
}) => {
    const { user } = useUser();
    const { currencyId } = useCurrency();
    const { coData } = useListCompanyOwner();

    const {
        page = 1,
        pageSize = 10,
        strSupplierGUID = null,
        strFilterLocationCode = null,
        strFilterSupplierName = null,
        intNoOfRooms = null,
        dtmFilterCheckIn = null,
        dtmFilterCheckOut = null,
        IsShowAll = true,
        strPriceFromRange = null,
        strListEasiaCateID = null,
        strOrder = null,
        tblsReturn = "[0]",
    } = filters || {};

    const query = useQuery({
        queryKey: [QUERY_KEYS.HOTEL.LIST_HOTEL, coData?.strCompanyGUID, filters, currencyId],
        queryFn: () =>
            fetchListHotel({
                strUserGUID: user?.strUserGUID,
                strCompanyPartnerGUID: user?.strCompanyGUID,
                strCompanyOwnerGUID: coData?.strCompanyGUID,
                intCurrencyID: currencyId,

                strSupplierGUID,
                strFilterLocationCode,
                strFilterSupplierName,

                intNoOfRooms,
                dtmFilterCheckIn,
                dtmFilterCheckOut,

                IsShowAll,

                strPriceFromRange,
                strListEasiaCateID,

                intCurPage: page,
                intPageSize: pageSize,
                strOrder,
                tblsReturn,
            }),
        enabled: !!user,
        placeholderData: keepPreviousData,
    });

    const listData = query.data?.[0] ?? [];
    const listDataCompany = query.data?.[1]?.[0] ?? null;

    const totalRecords = listData?.[0]?.intTotalRecords || 0;
    const totalPages = Math.ceil(totalRecords / pageSize);

    return {
        hotelData: listData,
        companyData: listDataCompany,
        totalRecords,
        totalPages,
        hotelLoading: query.isFetching,
        hotelError: query.isError,
    };
};

export const useListHotelGetPriceUID = (filters?: {
    page?: number;
    pageSize?: number;
    strSupplierGUID?: string | null;
    strFilterLocationCode?: string | null;
    strFilterSupplierName?: string | null;
    intNoOfRooms?: number | null;
    dtmFilterCheckIn?: string | Date | null;
    dtmFilterCheckOut?: string | Date | null;
    IsShowAll?: boolean;
    strPriceFromRange?: string | null;
    strListEasiaCateID?: string | null;
    strOrder?: string | null;
    tblsReturn?: string;
}) => {
    const { user } = useUser();
    const { currencyId } = useCurrency();

    const {
        page = 1,
        pageSize = 10,
        strSupplierGUID = null,
        strFilterLocationCode = null,
        strFilterSupplierName = null,
        intNoOfRooms = null,
        dtmFilterCheckIn = null,
        dtmFilterCheckOut = null,
        IsShowAll = true,
        strPriceFromRange = null,
        strListEasiaCateID = null,
        strOrder = null,
        tblsReturn = "[0]",
    } = filters || {};

    const query = useQuery({
        queryKey: [QUERY_KEYS.HOTEL.LIST_HOTEL, "get-price-uid", filters, currencyId],
        queryFn: () =>
            fetchListHotel({
                strUserGUID: user?.strUserGUID,
                strCompanyPartnerGUID: user?.strCompanyGUID,
                strCompanyOwnerGUID: null,
                intCurrencyID: currencyId,

                strSupplierGUID,
                strFilterLocationCode,
                strFilterSupplierName,

                intNoOfRooms,
                dtmFilterCheckIn,
                dtmFilterCheckOut,

                IsShowAll,

                strPriceFromRange,
                strListEasiaCateID,

                intCurPage: page,
                intPageSize: pageSize,
                strOrder,
                tblsReturn,
            }),
        enabled: !!user,
        placeholderData: keepPreviousData,
    });

    const listData = query.data ?? [];
    const totalRecords = listData?.[0]?.intTotalRecords || 0;
    const totalPages = Math.ceil(totalRecords / pageSize);

    return {
        hotelData: listData,
        totalRecords,
        totalPages,
        hotelLoading: query.isLoading,
        hotelError: query.isError,
    };
};

const fetchItemTypeByAgent = async (body: any) => {
    const res = await apiClient.post("supplier/GetListItemTypeByAgent", body);
    return res.data;
};

export const useListItemByAgent = (filters?: {
    strSupplierGUID?: string | null;
    strCompanyOwnerGUID?: string | null;
}) => {
    const { user } = useUser();
    const { coData } = useListCompanyOwner();

    const {
        strSupplierGUID = null,
        strCompanyOwnerGUID = null,
    } = filters || {};

    const effectiveCompanyOwnerGUID = strCompanyOwnerGUID || coData?.strCompanyGUID;

    const query = useQuery({
        queryKey: [QUERY_KEYS.HOTEL.LIST_ITEM_BY_AGENT, strSupplierGUID, effectiveCompanyOwnerGUID],
        queryFn: () =>
            fetchItemTypeByAgent({
                strUserGUID: user?.strUserGUID,
                strItemTypeGUID: null,
                strSupplierGUID: strSupplierGUID,
                strCompanyOwnerGUID: effectiveCompanyOwnerGUID,
                intCurPage: null,
                intPageSize: null,
                strOrder: null,
                tblsReturn: null
            }),
        enabled: !!user && !!effectiveCompanyOwnerGUID && !!strSupplierGUID,
        placeholderData: keepPreviousData,
    });

    const listData = query.data ?? [];

    return {
        ibgData: listData,
        ibgLoading: query.isLoading,
        ibgError: query.isError,
    };
};

const fetchListSupPriceByAgent = async (body: any) => {
    const res = await apiClient.post("supplier/GetListSupplierMappingPriceForHotelByAgent", body);
    return res.data;
};

export const useListSupplierPriceByAgent = (
    filters?: {
        strSupplierGUID?: string | null;
        strPriceListGUID?: string | null;
        strPriceLevelGUID?: string | null;
        strCompanyOwnerGUID?: string | null;
        dtmFilterCheckIn?: string | null;
        dtmFilterCheckOut?: string | null;
    },
    enabled = true
) => {
    const { user } = useUser();
    const { coData } = useListCompanyOwner();
    const { currencyId } = useCurrency();

    const {
        strSupplierGUID = null,
        strPriceListGUID = null,
        strPriceLevelGUID = null,
        strCompanyOwnerGUID = null,
        dtmFilterCheckIn = null,
        dtmFilterCheckOut = null,
    } = filters || {};

    const effectiveCompanyOwnerGUID = strCompanyOwnerGUID || coData?.strCompanyGUID;

    const now = new Date();
    const pad = (n: number) => String(n).padStart(2, "0");
    const today = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}T00:00:00.000Z`;

    const tomorrowDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    const tomorrow = `${tomorrowDate.getFullYear()}-${pad(tomorrowDate.getMonth() + 1)}-${pad(tomorrowDate.getDate())}T00:00:00.000Z`;

    const isReady =
        enabled &&
        !!user &&
        !!effectiveCompanyOwnerGUID &&
        !!strSupplierGUID;

    const query = useQuery({
        queryKey: [
            QUERY_KEYS.HOTEL.LIST_SUPPLIER_PRICE_BY_AGENT,
            strSupplierGUID,
            strPriceListGUID,
            strPriceLevelGUID,
            dtmFilterCheckIn,
            dtmFilterCheckOut,
            effectiveCompanyOwnerGUID,
            currencyId,
        ],
        queryFn: () =>
            fetchListSupPriceByAgent({
                strUserGUID: user?.strUserGUID,
                strSupplierMappingPriceGUID: null,
                strSupplierGUID,
                strPriceListGUID,
                strPriceLevelGUID,
                strCompanyOwnerGUID: effectiveCompanyOwnerGUID,
                dtmFilterCheckIn: dtmFilterCheckIn || today,
                dtmFilterCheckOut: dtmFilterCheckOut || tomorrow,
                intCurPage: null,
                intPageSize: null,
                strOrder: null,
                tblsReturn: "[0][1]",
                intCurrencyView: currencyId,
            }),
        enabled: isReady,
        placeholderData: keepPreviousData,
    });

    return {
        spbData: query.data ?? [],
        spbLoading: query.isLoading,
        spbError: query.isError,
        spbFetching: query.isFetching,
        spbRefetch: query.refetch,
    };
};

const fetchSearchHotel = async (body: any) => {
    const res = await apiClient.post("supplier/GetListSupplierForHotelAlotmentByAgent", body);
    return res.data;
};

export const useSearchHotel = (filters?: {
    page?: number
    pageSize?: number
    intCurPage?: number
    intPageSize?: number
    strFilterDestinationName?: string,
    strFilterLocationCode?: string | null,
    strFilterSupplierName?: string | null,
    strPriceFromRange?: string | null,
    strListEasiaCateID?: string | null,
    IsShowAll?: boolean,
    intNoOfRooms?: number,
    dtmFilterCheckIn?: Date,
    dtmFilterCheckOut?: Date | null
}) => {
    const { user } = useUser();
    const { coData } = useListCompanyOwner();
    const { currencyId } = useCurrency();

    const page =
        filters?.intCurPage ?? filters?.page ?? 1;

    const pageSize =
        filters?.intPageSize ?? filters?.pageSize ?? 5;

    const query = useQuery({
        queryKey: [QUERY_KEYS.HOTEL.LIST_SEARCH_HOTEL, filters,],
        queryFn: () =>
            fetchSearchHotel({
                strCompanyPartnerGUID: user?.strCompanyGUID,
                strCompanyOwnerGUID: coData?.strCompanyGUID,

                strFilterLocationCode: filters?.strFilterLocationCode,

                intNoOfRooms: filters?.intNoOfRooms,
                dtmFilterCheckIn: filters?.dtmFilterCheckIn,
                dtmFilterCheckOut: filters?.dtmFilterCheckOut,

                intCurrencyID: currencyId,
                IsShowAll: filters?.IsShowAll,

                strSupplierGUID: null,
                strFilterSupplierName: filters?.strFilterSupplierName ?? null,
                strPriceFromRange: filters?.strPriceFromRange ?? null,
                strListEasiaCateID: filters?.strListEasiaCateID ?? null,

                intCurPage: page,
                intPageSize: pageSize,
                strOrder: null,
                tblsReturn: "[0],[1],[2]"
            }),
        enabled: !!user && !!coData,
        placeholderData: keepPreviousData,
    });

    const listData = query.data?.[0] ?? [];
    const roomsData = query.data?.[1] ?? [];
    const roomDetailsData = query.data?.[2] ?? [];
    const totalRecords = listData?.[0]?.intTotalRecords || 0;
    const totalPages = pageSize ? Math.ceil(totalRecords / pageSize) : 0;
    return {
        searchData: listData,
        roomsData,
        roomDetailsData,
        searchLoading: query.isFetching,
        searchError: query.isError,
        totalRecords,
        totalPages,
    };
};

const fetchListPriceListForCompany = async (body: any) => {
    const res = await apiClient.post(
        "supplier/GetListPriceListForCompany",
        body
    );

    return res.data;
};

export const useListPriceListForCompany = (filters?: {
    page?: number;
    pageSize?: number;
    intCurPage?: number;
    intPageSize?: number;

    strPriceListGUID?: string | null;
    strSupplierGUID?: string | null;
    strCompanyGUID?: string | null;

    IsNotInPriceList?: boolean | null;
    IsAddSystem?: boolean;
    IsEnable?: boolean;
}) => {
    const { user } = useUser();
    const { coData } = useListCompanyOwner();

    const pageSize =
        filters?.intPageSize ?? filters?.pageSize ?? 20;

    const effectiveCompanyGUID = filters?.strCompanyGUID || coData?.strCompanyGUID;

    const query = useQuery({
        queryKey: [
            QUERY_KEYS.HOTEL.LIST_PRICE_LIST_FOR_COMPANY,
            filters,
            effectiveCompanyGUID,
        ],

        queryFn: () =>
            fetchListPriceListForCompany({
                strUserGUID: user?.strUserGUID,

                strPriceListGUID:
                    filters?.strPriceListGUID ?? null,

                IsNotInPriceList:
                    filters?.IsNotInPriceList ?? null,

                strSupplierGUID:
                    filters?.strSupplierGUID ?? null,

                IsAddSystem:
                    filters?.IsAddSystem ?? true,

                strCompanyGUID: effectiveCompanyGUID,

                IsEnable:
                    filters?.IsEnable ?? true,

                intCurPage: filters?.intCurPage ?? filters?.page ?? null,
                intPageSize: filters?.intPageSize ?? filters?.pageSize ?? null,

                strOrder: null,
                tblsReturn: "[0]"
            }),

        enabled: !!user && !!effectiveCompanyGUID && !!filters?.strSupplierGUID,
        placeholderData: keepPreviousData,
    });

    const listAll = query.data?.[0] ?? [];
    const listData = listAll?.[0] ?? null;

    const totalRecords =
        listAll?.[0]?.intTotalRecords || 0;

    const totalPages =
        pageSize
            ? Math.ceil(totalRecords / pageSize)
            : 0;

    return {
        pplfcData: listData,
        pplfcList: listAll,
        pplfcLoading: query.isLoading,
        pplfcError: query.isError,

        totalRecords,
        totalPages,
    };
};

const fetchSearchDesHotel = async (body: any) => {
    const res = await apiClient.post("system/GetListDirectorySearchingForSuppByAgent", body);
    return res.data;
};

export const useSearchDesHotel = (filters?: {
    page?: number,
    pageSize?: number,
    strFilterDestinationName?: string
}) => {
    const { user } = useUser();
    const { coData } = useListCompanyOwner();

    const page = filters?.page ?? null;
    const pageSize = filters?.pageSize ?? null;

    const query = useQuery({
        queryKey: [
            QUERY_KEYS.HOTEL.LIST_SEARCH_DES_HOTEL,
            user?.strUserGUID,
            user?.strCompanyGUID,
            coData?.strCompanyGUID,
            filters,
        ],
        queryFn: () =>
            fetchSearchDesHotel({
                strUserGUID: user?.strUserGUID,
                strCompanyPartnerGUID: user?.strCompanyGUID,
                strCompanyOwnerGUID: coData?.strCompanyGUID,
                intCateID: 1,
                strFilterDestinationName: filters?.strFilterDestinationName,
                intCurPage: page,
                intPageSize: pageSize,
                strOrder: null,
                tblsReturn: "[0]"
            }),
        enabled: !!user && !!coData,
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


const fetchPolicyNotes = async (body: any) => {
    const res = await apiClient.post("supplier/GetListPolicyNotes", body);
    return res.data;
};

export const useListPolicyNotes = (filters?: {
    strSupplierGUID?: string;
    strCompanyGUID?: string | null;
    dtmFilterDateTravelFrom?: string;
    dtmFilterDateTravelTo?: string;
}) => {
    const { user } = useUser();
    const { coData } = useListCompanyOwner();
    const effectiveCompanyGUID = filters?.strCompanyGUID || coData?.strCompanyGUID;

    const query = useQuery({
        queryKey: [QUERY_KEYS.HOTEL.LIST_POLICY_NOTES, filters, effectiveCompanyGUID],
        queryFn: () =>
            fetchPolicyNotes({
                strUserGUID: user?.strUserGUID,
                strSupplierGUID: filters?.strSupplierGUID,
                strCompanyGUID: effectiveCompanyGUID,
                strPolicyNotesGUID: null,
                strFilterPolicyName: null,
                intPolicyTypeID: null,
                dtmFilterDateTravelFrom: filters?.dtmFilterDateTravelFrom,
                dtmFilterDateTravelTo: filters?.dtmFilterDateTravelTo,
                intCurPage: null,
                intPageSize: null,
                strOrder: null,
                tblsReturn: "[0]"
            }),
        enabled: !!effectiveCompanyGUID && !!filters?.strSupplierGUID,
        placeholderData: keepPreviousData,
    });

    const listData = query.data?.[0] ?? [];
    return {
        policyNotesData: listData,
        policyNotesLoading: query.isFetching,
        policyNotesError: query.isError,
    };
};

const fetchSupplierImageFile = async (body: any) => {
    const res = await apiClient.post("supplier/GetListSupplierImageFile", body);
    return res.data;
};

export const useListSupplierImageFile = (filters?: {
    strSupplierGUID?: string | null;
    strItemTypeGUID?: string | null;
}) => {
    const { user } = useUser();

    const query = useQuery({
        queryKey: [QUERY_KEYS.HOTEL.LIST_IMAGE, filters?.strSupplierGUID, filters?.strItemTypeGUID],
        queryFn: () =>
            fetchSupplierImageFile({
                strUserGUID: user?.strUserGUID,
                strSupplierImageFileGUID: null,
                strSupplierGUID: filters?.strSupplierGUID ?? null,
                strItemTypeGUID: filters?.strItemTypeGUID ?? null,
                strSupplierImageFileLink: null,
                intCurPage: null,
                intPageSize: null,
                strOrder: null,
                tblsReturn: "[0]",
            }),
        enabled: !!user && !!filters?.strSupplierGUID,
        placeholderData: keepPreviousData,
    });

    return {
        imageFilesData: query.data?.[0] ?? [],
        imageFilesLoading: query.isFetching,
        imageFilesError: query.isError,
    };
};

const fetchSupplierCancellationPolicy = async (body: any) => {
    const res = await apiClient.post("supplier/GetListSupplierCancellationPolicy", body);
    return res.data;
};

export const useListSupplierCancellationPolicy = (filters?: {
    strSupplierGUID?: string | null;
    strCompanyGUID?: string | null;
    dtmCheckInDate?: string | null;
    intProductIDForBook?: number | null;
}) => {
    const { user } = useUser();
    const { coData } = useListCompanyOwner();
    const effectiveCompanyGUID = filters?.strCompanyGUID || coData?.strCompanyGUID;

    const query = useQuery({
        queryKey: [
            QUERY_KEYS.HOTEL.LIST_CANCELLATION_POLICY,
            filters?.strSupplierGUID,
            effectiveCompanyGUID,
            filters?.dtmCheckInDate,
            filters?.intProductIDForBook,
        ],
        queryFn: () =>
            fetchSupplierCancellationPolicy({
                strUserGUID: user?.strUserGUID,
                strSupplierGUID: filters?.strSupplierGUID ?? null,
                strCompanyGUID: effectiveCompanyGUID,
                strSupplierCancellationPolicyGUID: null,
                dtmCheckInDate: filters?.dtmCheckInDate ?? null,
                intProductIDForBook: filters?.intProductIDForBook ?? 1,
                intCurPage: null,
                intPageSize: null,
                strOrder: "IsDepositedLost desc,intTo desc",
                tblsReturn: "[0]",
            }),
        enabled: !!user && !!effectiveCompanyGUID && !!filters?.strSupplierGUID,
        placeholderData: keepPreviousData,
    });

    return {
        cancellationPolicyData: query.data?.[0] ?? [],
        cancellationPolicyLoading: query.isFetching,
        cancellationPolicyError: query.isError,
    };
};
import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { QUERY_KEYS } from "@/hooks/actions/query-keys";
import { useUser } from "./useAuth";
import apiClient from "@/axios";

const asNonEmptyString = (value: unknown): string | null =>
    typeof value === "string" && value.trim() ? value.trim() : null;

export const fetchCompanyOwnerList = async (body: any) => {
    const res = await apiClient.post("user/GetListCompanyOwner", body);
    return res.data;
};

export const useCompanyOwnerListInfo = (params: {
    strCompanyOwnerGUID?: string | null;
    page?: number;
    pageSize?: number;
    nameProvider?: string | null;
    strOrder?: string | null;
    strCompanyNameUrl?: string | null;
    tblsReturn?: string | null;
}) => {
    const { user, userLoading } = useUser();
    const strUserPartnerGUID = asNonEmptyString(user?.strUserGUID);
    const strCompanyPartnerGUID = asNonEmptyString(user?.strCompanyGUID);

    const query = useQuery({
        queryKey: [
            QUERY_KEYS.USER.LIST_COMPANY_OWNER,
            params.page,
            params.pageSize,
            params.nameProvider,
            strUserPartnerGUID,
            strCompanyPartnerGUID,
        ],
        queryFn: () =>
            fetchCompanyOwnerList({
                strUserPartnerGUID,
                strCompanyPartnerGUID,
                // strCompanyPartnerGUID: null,
                strCompanyOwnerGUID: asNonEmptyString(params.strCompanyOwnerGUID),
                intCurPage: params.page ?? null,
                intPageSize: params.pageSize ?? null,
                strOrder: asNonEmptyString(params.strOrder),
                strFilterCompanyName: asNonEmptyString(params.nameProvider),
                strCompanyNameUrl: asNonEmptyString(params.strCompanyNameUrl),
                IsOwnerFriend: true,
                tblsReturn: asNonEmptyString(params.tblsReturn) ?? "[0]",
            }),
        enabled: !!strUserPartnerGUID,
        placeholderData: keepPreviousData,
    });

    const listData = query.data?.[0] ?? [];
    const totalRecords = listData?.[0]?.intTotalRecords || 0;

    return {
        data: listData,
        totalRecords,
        isLoading: userLoading || (!!strUserPartnerGUID && query.isPending),
        isError: query.isError,
    };
};
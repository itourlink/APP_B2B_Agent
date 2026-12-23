import apiClient from "@/axios";
import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { QUERY_KEYS } from "./query-keys";
import { useListCompanyOwner } from "./useCompanyOwner";
import { useUser } from "./useAuth";

const fetchListMenu = async (body: Record<string, unknown>) => {
    const res = await apiClient.post("system/GetWebMenu", body);
    return res.data;
};

export const useListMenu = () => {
    const { user, userLoading } = useUser();
    const { coData, coLoading, coError } = useListCompanyOwner();
    const companyGUID = coData?.strCompanyGUID;

    const query = useQuery({
        queryKey: [
            QUERY_KEYS.MENU.LIST_MENU,
            user?.strUserGUID,
            companyGUID,
        ],
        queryFn: async () => {
            return fetchListMenu({
                strUserGUID: user?.strUserGUID,
                strCompanyGUID: companyGUID,
                intMenuType: 2,
            });
        },
        enabled: !!user?.strUserGUID && !!companyGUID,
        placeholderData: keepPreviousData,
    });

    const listData = companyGUID ? (query.data?.[0] ?? []) : [];

    return {
        menuData: listData,
        menuLoading:
            userLoading ||
            coLoading ||
            (!!user?.strUserGUID && !!companyGUID && query.isPending),
        menuError: coError || query.isError,
    };
};

import apiClient from "@/axios";
import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { QUERY_KEYS } from "./query-keys";
import { useUserStore } from "@/zustand/useUserStore";

const fetchListMedia = async (body: { pathRoot: string; path: string }) => {
    const res = await apiClient.post("system/GetListMedia", body);
    return res.data;
};

export const useMediaPathRoot = () => {
    const { user } = useUserStore();
    const companyCode = user?.strCompanyCode || user?.strAgentCode;
    if (user?.strCompanyGUID && companyCode) {
        return `Agent/${companyCode}`;
    }
    if (user?.strUserGUID) {
        return `Member/${user.strUserGUID}`;
    }
    return "";
};

export const useListMedia = (currentPath = "/") => {
    const pathRoot = useMediaPathRoot();

    const query = useQuery({
        queryKey: [QUERY_KEYS.MEDIA.LIST_MEDIA, pathRoot, currentPath],
        queryFn: () =>
            fetchListMedia({
                pathRoot,
                path: currentPath || "/",
            }),
        enabled: !!pathRoot,
        staleTime: 0,
        refetchOnMount: "always",
        placeholderData: keepPreviousData,
    });

    return {
        mediaData: query.data ?? {},
        mediaLoading: query.isLoading || query.isFetching,
        mediaError: query.isError,
    };
};
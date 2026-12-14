import { Navigate, useLocation } from "react-router-dom";

import { paths } from "@/routes/paths";
import { useListMenu } from "@/hooks/actions/useMenu";
import { menuConfigByGUID } from "@/components/header/data-menu";


const ShopView = () => {
    const location = useLocation();

    const company =
        new URLSearchParams(location.search).get(
            "company"
        ) || "";

    const { menuData, menuLoading } = useListMenu();

    if (menuLoading) {
        return null;
    }

    const firstMenu = menuData?.find(
        (item: { IsShowMenu?: boolean; strWebMenuGUID?: string }) =>
            item?.IsShowMenu && Boolean(menuConfigByGUID[item.strWebMenuGUID || ""])
    );

    if (!firstMenu) {
        const agentCompanyUrl = company
            ? `${paths.shop.agentCompany.list}?company=${company}`
            : paths.shop.agentCompany.list;

        return <Navigate to={agentCompanyUrl} replace />;
    }

    const redirectPath =
        menuConfigByGUID[
            firstMenu?.strWebMenuGUID || ""
        ]?.link || paths.shop.tour.list;

    return (
        <Navigate
            to={`${redirectPath}?company=${company}`}
            replace
        />
    );
};

export default ShopView;

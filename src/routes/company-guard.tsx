import { menuConfigByGUID } from "@/components/header-outside/data-menu";
import { useListMenu } from "@/hooks/actions/useMenu";
import { paths } from "@/routes/paths";
import { Navigate, useLocation } from "react-router-dom";

type Props = {
  children: React.ReactNode;
};

const NO_COMPANY_ALLOWED_PATHS = [
  paths.shop.agentCompany.list,
  paths.shop.salesChannel.list,
  paths.shop.cart.list,
  paths.shop.notification.list,
];

export default function CompanyGuard({ children }: Props) {
  const location = useLocation();
  const { menuData, menuLoading } = useListMenu();

  const company = new URLSearchParams(location.search).get("company") || "";
  const isAllowedWithoutCompany = NO_COMPANY_ALLOWED_PATHS.some((path) =>
    location.pathname.startsWith(path)
  );

  if (!company) {
    if (isAllowedWithoutCompany) {
      return <>{children}</>;
    }

    return <Navigate to={paths.content.agent} replace />;
  }

  if (!isAllowedWithoutCompany) {
    if (menuLoading) {
      return null;
    }

    const hasVisibleMenu = menuData?.some(
      (item: { IsShowMenu?: boolean; strWebMenuGUID?: string }) =>
        item?.IsShowMenu && Boolean(menuConfigByGUID[item.strWebMenuGUID || ""])
    );

    if (!hasVisibleMenu) {
      return (
        <Navigate
          to={`${paths.shop.agentCompany.list}?company=${company}`}
          replace
        />
      );
    }
  }

  return <>{children}</>;
}
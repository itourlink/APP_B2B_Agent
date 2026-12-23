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
  const { menuLoading } = useListMenu();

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

  if (!isAllowedWithoutCompany && menuLoading) {
    return null;
  }

  return <>{children}</>;
}
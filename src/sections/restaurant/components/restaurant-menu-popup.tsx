import { useMemo } from "react";
import { ChefHat } from "lucide-react";

import PanelPopup from "@/components/popup/panel-popup";
import { useListRestaurantMenu } from "@/hooks/actions/useRestaurant";
import { useTranslate } from "@/locales";

interface RestaurantMenuPopupProps {
  open: boolean;
  onClose: () => void;
  itemTypeGUID: string | null;
  menuName: string;
}

const RestaurantMenuPopup = ({
  open,
  onClose,
  itemTypeGUID,
  menuName,
}: RestaurantMenuPopupProps) => {
  const { t } = useTranslate("restaurant");
  const { menuLists, dishes, menuLoading, menuError } = useListRestaurantMenu(
    itemTypeGUID,
    open,
  );

  const groupedMenus = useMemo(
    () =>
      menuLists.map((menu) => ({
        ...menu,
        dishes: dishes
          .filter(
            (dish) =>
              String(dish?.strMenuListMasterGUID).toUpperCase() ===
              String(menu?.strMenuListMasterGUID).toUpperCase(),
          )
          .sort((a, b) => (Number(a?.intOrder) || 0) - (Number(b?.intOrder) || 0)),
      })),
    [menuLists, dishes],
  );

  const getMealLabels = (menu: any) =>
    [
      menu?.IsForBreakfast ? t("mealBreakfast") : null,
      menu?.IsForLunch ? t("mealLunch") : null,
      menu?.IsForDinner ? t("mealDinner") : null,
    ].filter(Boolean) as string[];

  return (
    <PanelPopup
      open={open}
      onClose={onClose}
      title={`${t("menuDetail")}: ${menuName}`}
      className="w-[640px] max-w-[92vw]"
    >
      {menuLoading ? (
        <div className="space-y-3 py-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-5 animate-pulse rounded bg-slate-200" />
          ))}
        </div>
      ) : menuError ? (
        <div className="py-10 text-center text-sm text-red-500">
          {t("unableToLoadData")}
        </div>
      ) : groupedMenus.length === 0 ? (
        <div className="py-10 text-center text-sm italic text-slate-400">
          {t("noMenuDishes")}
        </div>
      ) : (
        <div className="space-y-5">
          {groupedMenus.map((menu, index) => {
            const mealLabels = getMealLabels(menu);
            return (
              <div
                key={menu?.strMenuListMasterGUID || index}
                className="rounded-xl border border-slate-200 bg-white p-4"
              >
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <h3 className="flex items-center gap-2 font-bold text-slate-800">
                    <ChefHat size={18} className="text-[#2566b0]" />
                    {menu?.strMenuListName || "---"}
                  </h3>
                  <div className="flex gap-1.5">
                    {mealLabels.map((label) => (
                      <span
                        key={label}
                        className="rounded-full bg-orange-50 px-2.5 py-0.5 text-[11px] font-medium text-orange-700"
                      >
                        {label}
                      </span>
                    ))}
                  </div>
                </div>

                {menu.dishes.length > 0 ? (
                  <ol className="list-decimal space-y-1.5 pl-6 text-sm text-slate-700">
                    {menu.dishes.map((dish: any, dishIndex: number) => (
                      <li key={dish?.strMenuItemGUID || dishIndex}>
                        {dish?.strMenuItemName}
                        {dish?.strRemark && (
                          <span className="ml-1 text-xs italic text-slate-400">
                            ({dish.strRemark})
                          </span>
                        )}
                      </li>
                    ))}
                  </ol>
                ) : (
                  <p className="text-sm italic text-slate-400">
                    {t("noMenuDishes")}
                  </p>
                )}

                {menu?.strRemark && (
                  <p className="mt-3 border-t border-slate-100 pt-2 text-xs text-slate-500">
                    {menu.strRemark}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}
    </PanelPopup>
  );
};

export default RestaurantMenuPopup;

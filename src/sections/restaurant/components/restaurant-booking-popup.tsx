import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Baby, Briefcase, CalendarDays, User } from "lucide-react";

import PanelPopup from "@/components/popup/panel-popup";
import { useUser } from "@/hooks/actions/useAuth";
import { addSaleRequestFromB2B } from "@/hooks/actions/useBooking";
import { addBookingRequestForRestaurant } from "@/hooks/actions/useRestaurant";
import { useTranslate } from "@/locales";
import { fCurrency } from "@/utils/format-number";
import { fDate, toBusinessDateIso } from "@/utils/format-time";
import { useToastStore } from "@/zustand/useToastStore";

import {
  buildServiceListParam,
  buildChildAgeList,
  getMealTypeKey,
  type RestaurantGuestSelection,
  type RestaurantMenuRow,
} from "../utils/restaurant-utils";
import { useCurrency } from "@/components/currency/useCurrency";

export interface SelectedMenuItem {
  row: RestaurantMenuRow;
  quantity: number;
}

interface RestaurantBookingPopupProps {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
  supplierGUID: string;
  restaurantName: string;
  companyOwnerGUID: string | null;
  companyOwnerName: string;
  priceLevelGUID: string | null;
  bookingDate: Date;
  guest: RestaurantGuestSelection;
  items: SelectedMenuItem[];
  getCurrencyLabel: (currencyId: number | null) => string | undefined;
}

const RestaurantBookingPopup = ({
  open,
  onClose,
  onSuccess,
  supplierGUID,
  restaurantName,
  companyOwnerGUID,
  companyOwnerName,
  priceLevelGUID,
  bookingDate,
  guest,
  items,
  getCurrencyLabel,
}: RestaurantBookingPopupProps) => {
  const { t, currentLang } = useTranslate("restaurant");
  const { currencyId } = useCurrency();
  const { user } = useUser();
  const { showToast } = useToastStore();
  const [requestNote, setRequestNote] = useState("");

  const { mutateAsync: submitRequest, isPending } = useMutation({
    mutationFn: addBookingRequestForRestaurant,
  });

  const handleClose = () => {
    if (isPending) return;
    setRequestNote("");
    onClose();
  };

  const currencyLabel = getCurrencyLabel(items[0]?.row.currencyId ?? null);
  const totalPrice = items.reduce(
    (sum, { row, quantity }) => sum + row.unitPrice * quantity,
    0,
  );
  const totalCommission = items.reduce(
    (sum, { row, quantity }) => sum + row.unitCommission * quantity,
    0,
  );
  const totalPax = guest.adults + guest.children;

  const handleSubmit = async () => {
    if (!supplierGUID || !companyOwnerGUID || items.length === 0) {
      showToast("error", t("bookingMissingData"));
      return;
    }

    const langId =
      user?.intLangID ??
      (currentLang?.value === "vi" ? 1 : currentLang?.value === "ru" ? 3 : 2);

    let createdRequest: any;
    try {
      const response = await submitRequest({
        strSupplierGUID: supplierGUID,
        strCompanyPartnerGUID: user?.strCompanyGUID ?? null,
        strCompanyOwnerGUID: companyOwnerGUID,
        strPriceLevelGUID: priceLevelGUID,
        strPriceListGUID: null,
        intAdult: guest.adults,
        strListChildAge: buildChildAgeList(guest.childAges),
        strListService: buildServiceListParam(items),
        dtmDateStart: toBusinessDateIso(bookingDate) ?? null,
        intLangID: langId,
        strBookingRequestDescription: requestNote.trim() || null,
        intCurrencyView: currencyId ?? null,
      });

      // The procedure's result is the last table (master row first); search
      // every table so an extra result set never turns a success into an error
      const tables: any[] = Array.isArray(response) ? response : [];
      createdRequest = tables
        .flatMap((table) => (Array.isArray(table) ? table : []))
        .find((row) => row?.strBookingRequestGUID);
      if (!createdRequest?.strBookingRequestGUID) {
        throw new Error("Missing strBookingRequestGUID");
      }
    } catch {
      showToast("error", t("bookingFailed"));
      return;
    }

    // The request is saved; pushing it to the supplier's TMS is best effort
    if (createdRequest.IsTMSConnected) {
      try {
        await addSaleRequestFromB2B({
          ...createdRequest,
          strCompanyGUID: createdRequest.strCompanyOwnerGUID || companyOwnerGUID,
        });
      } catch {
        // Already stored in B2B; the supplier still sees it in its request list
      }
    }

    showToast("success", t("bookingSuccess"));
    setRequestNote("");
    onSuccess();
    onClose();
  };

  return (
    <PanelPopup
      open={open}
      onClose={handleClose}
      title={t("confirmBooking")}
      className="min-w-4xl"
      footer={
        <div className="flex justify-start gap-3">
          <button
            type="button"
            onClick={handleSubmit}
            disabled={isPending || items.length === 0}
            className="min-w-[110px] cursor-pointer rounded-lg bg-[#0056b3] px-6 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#004494] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isPending ? t("processing") : t("book")}
          </button>
          <button
            type="button"
            onClick={handleClose}
            disabled={isPending}
            className="cursor-pointer rounded-lg border border-slate-300 px-6 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-50"
          >
            {t("cancel")}
          </button>
        </div>
      }
    >
      <div className="space-y-4 text-sm text-slate-700">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-slate-800">
          <div className="flex items-center gap-1.5">
            <span className="font-bold">{t("totalPax")}:</span>
            <span>{totalPax}</span>
            <span className="inline-flex items-center gap-1 text-slate-600">
              (<User size={14} className="inline" /> {guest.adults} -{" "}
              <Baby size={14} className="inline" /> {guest.children})
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <CalendarDays size={15} className="text-slate-500" />
            <span className="font-bold">{t("bookingDate")}:</span>
            <span>{fDate(bookingDate)}</span>
          </div>
        </div>

        <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5">
          <div>
            <div className="flex items-center gap-2 text-base font-bold uppercase text-slate-800">
              <Briefcase size={18} className="shrink-0 text-slate-700" />
              <span>{companyOwnerName || "---"}</span>
            </div>
            <p className="mt-1 pl-[26px] text-slate-500">{restaurantName}</p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-[#0066ff]">
                  <th className="py-2.5 pr-3 font-semibold">{t("serialNumber")}</th>
                  <th className="px-3 py-2.5 font-semibold">{t("menu")}</th>
                  <th className="px-3 py-2.5 font-semibold">{t("meal")}</th>
                  <th className="px-3 py-2.5 text-center font-semibold">
                    {t("quantity")}
                  </th>
                  <th className="px-3 py-2.5 text-right font-semibold">
                    {t("unitPrice")}
                  </th>
                  <th className="px-3 py-2.5 text-right font-semibold">
                    {t("totalPrice")}
                  </th>
                  <th className="py-2.5 pl-3 text-right font-semibold">
                    {t("totalCommission")}
                  </th>
                </tr>
              </thead>
              <tbody>
                {items.map(({ row, quantity }, index) => {
                  const label = getCurrencyLabel(row.currencyId);
                  const mealKey = getMealTypeKey(row.mealTypeId);
                  return (
                    <tr
                      key={row.key}
                      className="border-b border-slate-100 text-slate-800"
                    >
                      <td className="py-3 pr-3">{index + 1}</td>
                      <td className="px-3 py-3 font-medium">{row.menuName}</td>
                      <td className="px-3 py-3">
                        {mealKey ? t(mealKey) : row.mealTypeId}
                      </td>
                      <td className="px-3 py-3 text-center">{quantity}</td>
                      <td className="px-3 py-3 text-right">
                        {fCurrency(row.unitPrice, label)}
                      </td>
                      <td className="px-3 py-3 text-right font-medium">
                        {fCurrency(row.unitPrice * quantity, label)}
                      </td>
                      <td className="py-3 pl-3 text-right">
                        {fCurrency(row.unitCommission * quantity, label)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="space-y-1.5 border-t border-slate-100 pt-3 text-slate-800">
            <div className="flex items-center justify-between">
              <span className="font-bold">{t("grandTotal")}:</span>
              <span className="text-lg font-bold text-[#2566b0]">
                {fCurrency(totalPrice, currencyLabel)}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="font-bold">{t("totalCommission")}:</span>
              <span>{fCurrency(totalCommission, currencyLabel)}</span>
            </div>
          </div>

          <div className="space-y-2 pt-2">
            <label className="block font-medium text-slate-700">
              {t("bookingRequestNote")}
            </label>
            <textarea
              rows={4}
              value={requestNote}
              placeholder={t("bookingRequestNotePlaceholder")}
              onChange={(e) => setRequestNote(e.target.value)}
              className="w-full rounded-lg border border-slate-300 p-3 text-sm outline-none transition focus:border-[#0056b3] focus:ring-2 focus:ring-[#0056b3]/15"
            />
          </div>
        </div>
      </div>
    </PanelPopup>
  );
};

export default RestaurantBookingPopup;

import { useEffect, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { format } from "date-fns";

import { useListCurrency } from "@/components/currency/useListCurrency";
import { useCurrency } from "@/components/currency/useCurrency";
import PanelPopup from "@/components/popup/panel-popup";
import { useUser } from "@/hooks/actions/useAuth";
import { addSaleRequestFromB2B } from "@/hooks/actions/useBooking";
import { addBookingRequestForTransport } from "@/hooks/actions/useVehicle";
import { useTranslate } from "@/locales";
import { fCurrency } from "@/utils/format-number";
import { fDate, toBusinessDateIso } from "@/utils/format-time";
import { useToastStore } from "@/zustand/useToastStore";

export interface VehicleGuestSelection {
  adults: number;
  children: number;
  childAges: number[];
}

export interface SelectedVehicleBookingItem {
  key: string;
  strItineraryGUID: string;
  strItineraryName: string;
  strSupplierMappingPriceGUID: string;
  strItemTypeGUID: string;
  strItemTypeName: string;
  dtmDateStart: Date;
  intQuantity: number;
  dblUnitPrice: number;
  dblUnitComPrice: number;
  /** Currency of dblUnitPrice / dblUnitComPrice (the currency the price table was shown in). */
  intPriceCurrencyID?: number | null;
}

export const cleanNullableString = (value: unknown): string | null => {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
};

export const buildTransportMappingListParam = (
  items: SelectedVehicleBookingItem[],
) =>
  items
    .filter((item) => item.intQuantity > 0)
    .map((item) => {
      const mappingGUID =
        cleanNullableString(item.strSupplierMappingPriceGUID) ?? "null";
      const itemTypeGUID = cleanNullableString(item.strItemTypeGUID) ?? "null";
      const dateStr = format(item.dtmDateStart, "MM/dd/yyyy");
      return `${mappingGUID}!${itemTypeGUID}!${item.intQuantity}!${dateStr}#`;
    })
    .join("");

interface VehicleRequestPopupProps {
  open: boolean;
  onClose: () => void;
  onSubmitted?: () => void;
  supplierGUID: string;
  companyOwnerGUID: string | null;
  selectedItems: SelectedVehicleBookingItem[];
  departureDate: Date;
  guest: VehicleGuestSelection;
}

const VehicleRequestPopup = ({
  open,
  onClose,
  onSubmitted,
  supplierGUID,
  companyOwnerGUID,
  selectedItems,
  departureDate,
  guest,
}: VehicleRequestPopupProps) => {
  const { t } = useTranslate("vehicle");
  const { user } = useUser();
  const { selectedCurrency, currencyData } = useListCurrency();
  const { showToast } = useToastStore();
  const currencyLabelOf = (id?: number | null) =>
    (id ? currencyData.find((c) => Number(c.value) === id)?.label : undefined) ??
    selectedCurrency?.label;
  const selectedCurrencyId = Number(selectedCurrency?.value) || null;
  const { currencyId } = useCurrency();

  const [requestNote, setRequestNote] = useState("");

  useEffect(() => {
    if (open) {
      setRequestNote("");
    }
  }, [open]);

  const { mutateAsync: submitRequest, isPending } = useMutation({
    mutationFn: addBookingRequestForTransport,
  });

  if (!selectedItems.length) return null;

  // Only prices in the selected currency are added up (see vehicle-detail: items not on the loaded page keep their old currency)
  const grandTotal = selectedItems.reduce(
    (sum, item) =>
      !item.intPriceCurrencyID || item.intPriceCurrencyID === selectedCurrencyId
        ? sum + item.intQuantity * item.dblUnitPrice
        : sum,
    0,
  );

  const handleSubmit = async () => {
    try {
      const childAgesParam =
        guest.childAges.length > 0 ? `${guest.childAges.join(",")},` : "";

      const response = await submitRequest({
        strUserGUID: cleanNullableString(user?.strUserGUID) ?? undefined,
        strSupplierGUID: cleanNullableString(supplierGUID) ?? "",
        strCompanyPartnerGUID:
          cleanNullableString(user?.strCompanyGUID) ?? undefined,
        strCompanyOwnerGUID: cleanNullableString(companyOwnerGUID),
        intAdult: guest.adults,
        strListChildAge: childAgesParam,
        strListSupplierMappingPriceGUID:
          buildTransportMappingListParam(selectedItems),
        dtmDateStart: toBusinessDateIso(departureDate) ?? null,
        strBookingRequestDescription: requestNote.trim(),
        intCurrencyView: currencyId ?? null,
      });

      const createdRequest = response?.[0]?.[0];
      if (createdRequest?.IsTMSConnected) {
        await addSaleRequestFromB2B({
          ...createdRequest,
          strCompanyGUID:
            createdRequest.strCompanyOwnerGUID || companyOwnerGUID,
        });
      }

      showToast("success", t("sendRequestSuccess"));
      onSubmitted?.();
      onClose();
    } catch {
      showToast("error", t("unableToLoadData"));
    }
  };

  return (
    <PanelPopup
      open={open}
      onClose={onClose}
      title={t("sendRequest")}
      className="w-[820px] max-w-[95vw]"
      footer={
        <div className="flex justify-start">
          <button
            type="button"
            onClick={handleSubmit}
            disabled={isPending}
            className="min-w-[110px] cursor-pointer rounded-lg bg-[#0056b3] px-6 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#004494] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isPending ? "..." : t("save")}
          </button>
        </div>
      }
    >
      <div className="space-y-4 text-sm text-slate-700">
        <div className="overflow-x-auto rounded-xl border border-slate-200">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-[#0066ff]">
                <th className="px-3 py-2.5 font-semibold">
                  {t("serialNumber")}
                </th>
                <th className="px-3 py-2.5 font-semibold">
                  {t("itineraryName")}
                </th>
                <th className="px-3 py-2.5 text-center font-semibold">
                  {t("quantity")}
                </th>
                <th className="px-3 py-2.5 font-semibold">{t("carType")}</th>
                <th className="px-3 py-2.5 font-semibold">{t("startDate")}</th>
                <th className="px-3 py-2.5 text-right font-semibold">
                  {t("unitPrice")}
                </th>
                <th className="px-3 py-2.5 text-right font-semibold">
                  {t("totalPrice")}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {selectedItems.map((item, idx) => (
                <tr key={item.key} className="text-slate-800">
                  <td className="px-3 py-2.5">{idx + 1}</td>
                  <td className="px-3 py-2.5 font-medium">
                    {item.strItineraryName}
                  </td>
                  <td className="px-3 py-2.5 text-center">
                    {item.intQuantity}
                  </td>
                  <td className="px-3 py-2.5">{item.strItemTypeName}</td>
                  <td className="px-3 py-2.5">{fDate(item.dtmDateStart)}</td>
                  <td className="px-3 py-2.5 text-right">
                    {fCurrency(item.dblUnitPrice, currencyLabelOf(item.intPriceCurrencyID))}
                  </td>
                  <td className="px-3 py-2.5 text-right font-semibold">
                    {fCurrency(
                      item.intQuantity * item.dblUnitPrice,
                      currencyLabelOf(item.intPriceCurrencyID),
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between border-t border-slate-200 pt-2 text-base font-bold text-slate-900">
          <span>{t("totalPrice")}:</span>
          <span className="text-[#2563eb]">
            {fCurrency(grandTotal, selectedCurrency?.label)}
          </span>
        </div>

        <div className="space-y-1.5">
          <label className="block font-semibold text-slate-700">
            {t("bookingRequestNote")}
          </label>
          <textarea
            rows={4}
            value={requestNote}
            onChange={(e) => setRequestNote(e.target.value)}
            className="w-full rounded-lg border border-slate-300 p-3 text-sm outline-none transition focus:border-[#0056b3] focus:ring-2 focus:ring-[#0056b3]/15"
          />
        </div>
      </div>
    </PanelPopup>
  );
};

export default VehicleRequestPopup;

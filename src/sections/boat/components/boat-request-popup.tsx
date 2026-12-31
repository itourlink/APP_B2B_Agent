import { useEffect, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { addDays } from "date-fns";
import { Baby, Briefcase, User } from "lucide-react";

import { useListCurrency } from "@/components/currency/useListCurrency";
import { useCurrency } from "@/components/currency/useCurrency";
import PanelPopup from "@/components/popup/panel-popup";
import { useUser } from "@/hooks/actions/useAuth";
import { addBookingRequestForBoat } from "@/hooks/actions/useBoat";
import { addSaleRequestFromB2B } from "@/hooks/actions/useBooking";
import { useTranslate } from "@/locales";
import { fCurrency } from "@/utils/format-number";
import { fDate, toBusinessDateIso } from "@/utils/format-time";
import { isValidValue } from "@/utils/utilts";
import { useToastStore } from "@/zustand/useToastStore";

import type { BoatGuestSelection } from "./booking-form";

interface BoatRequestPopupProps {
  open: boolean;
  onClose: () => void;
  supplierGUID: string;
  companyOwnerGUID: string | null;
  companyOwnerName: string;
  priceLevelGUID: string | null;
  selectedItinerary: any | null;
  quantity: number;
  departureDate: Date;
  guest: BoatGuestSelection;
}

const cleanNullableString = (value: unknown): string | null => {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
};

const cleanNullableId = (value: unknown): string | number | null => {
  if (typeof value === "number" && !Number.isNaN(value)) return value;
  if (typeof value === "string" && value.trim().length > 0) return value.trim();
  return null;
};

const buildServiceListParam = (row: any, quantity: number) => {
  const boatGUID = cleanNullableString(row?.strBoatGUID) ?? "null";
  const itineraryGUID = cleanNullableString(row?.strItineraryGUID) ?? "null";
  const itemTypeGUID = cleanNullableString(row?.strItemTypeGUID) ?? "null";
  const sglDblId = cleanNullableId(row?.intSglDblID) ?? "null";
  const itemTypeDetailGUID =
    cleanNullableString(row?.strItemTypeDetailGUID) ?? "null";

  return `${boatGUID}!${itineraryGUID}!${quantity}!${itemTypeGUID}!${sglDblId}!${itemTypeDetailGUID}!null#`;
};

const buildServiceDisplayName = (row: any) => {
  const parts = [
    isValidValue(row?.strBoatName),
    isValidValue(row?.strItineraryName),
  ].filter((part) => part !== "---");

  if (isValidValue(row?.strCabinName) !== "---") {
    parts.push(row.strCabinName);
  }

  return parts.join("; ") || "---";
};

const BoatRequestPopup = ({
  open,
  onClose,
  supplierGUID,
  companyOwnerGUID,
  companyOwnerName,
  priceLevelGUID,
  selectedItinerary,
  quantity,
  departureDate,
  guest,
}: BoatRequestPopupProps) => {
  const { t, currentLang } = useTranslate("boat");
  const { user } = useUser();
  const { selectedCurrency } = useListCurrency();
  const { currencyId } = useCurrency();
  const { showToast } = useToastStore();

  const [requestNote, setRequestNote] = useState("");

  useEffect(() => {
    if (open) {
      setRequestNote("");
    }
  }, [open, selectedItinerary]);

  const { mutateAsync: submitBookingRequest, isPending } = useMutation({
    mutationFn: addBookingRequestForBoat,
  });

  if (!selectedItinerary) return null;

  const totalPax = guest.adults + guest.children;
  const unitPrice = Number(selectedItinerary?.dblPrice) || 0;
  const totalPrice = unitPrice * quantity;
  const unitCommission = Number(selectedItinerary?.dblComPrice) || 0;
  const totalCommission = unitCommission * quantity;

  const durationDays = Math.max(1, Number(selectedItinerary?.intDuration) || 1);
  const endDate = addDays(departureDate, durationDays - 1);
  const dateRangeDisplay = `${fDate(departureDate)} - ${fDate(endDate)}`;
  const serviceDisplayName = buildServiceDisplayName(selectedItinerary);

  const handleSubmit = async () => {
    try {
      const childAgesParam =
        guest.childAges.length > 0 ? `${guest.childAges.join(",")},` : "";
      const langId =
        user?.intLangID ??
        (currentLang?.value === "vi" ? 1 : currentLang?.value === "ru" ? 3 : 2);

      const response = await submitBookingRequest({
        strUserGUID: cleanNullableString(user?.strUserGUID) ?? undefined,
        strSupplierGUID: cleanNullableString(supplierGUID) ?? "",
        strCompanyPartnerGUID:
          cleanNullableString(user?.strCompanyGUID) ?? undefined,
        strCompanyOwnerGUID: cleanNullableString(companyOwnerGUID),
        strPriceLevelGUID: cleanNullableString(priceLevelGUID),
        strPriceListGUID: null,
        intAdult: guest.adults,
        strListChildAge: childAgesParam,
        strListService: buildServiceListParam(selectedItinerary, quantity),
        strSupplierMappingPriceGUID:
          cleanNullableString(selectedItinerary?.strSupplierMappingPriceGUID) ??
          "",
        strListSupplierChildAgeGUID: "",
        strListSurchargeDateGUID: "",
        dtmDateFrom: toBusinessDateIso(departureDate) ?? null,
        dtmDateTo: toBusinessDateIso(endDate) ?? null,
        strBookingRequestDescription: requestNote.trim(),
        intCurrencyView: currencyId ?? null,
        intLangID: langId,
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
      className="min-w-4xl"
      footer={
        <div className="flex justify-start">
          <button
            type="button"
            onClick={handleSubmit}
            disabled={isPending}
            className="min-w-[96px] cursor-pointer rounded-lg bg-[#0056b3] px-6 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#004494] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isPending ? "..." : t("book")}
          </button>
        </div>
      }
    >
      <div className="space-y-4 text-sm text-slate-700">
        {/* Total Pax summary */}
        <div className="flex items-center gap-1.5 text-slate-800">
          <span className="font-bold">{t("totalPax")}:</span>
          <span>{totalPax}</span>
          <span className="inline-flex items-center gap-1 text-slate-600">
            (<User size={14} className="inline" /> {guest.adults} -{" "}
            <Baby size={14} className="inline" /> {guest.children})
          </span>
        </div>

        {/* Supplier & Service Detail Card */}
        <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5">
          {/* Supplier Company Header */}
          <div className="flex items-center gap-2 text-base font-bold uppercase text-slate-800">
            <Briefcase size={18} className="shrink-0 text-slate-700" />
            <span>{companyOwnerName || "---"}</span>
          </div>

          {/* Adult Count */}
          <div>
            <span className="font-bold text-slate-800">
              {t("numberOfAdults")}:
            </span>{" "}
            <span>{guest.adults}</span>
          </div>

          {/* Service Table */}
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-[#0066ff]">
                  <th className="py-2.5 pr-3 font-semibold">
                    {t("serialNumber")}
                  </th>
                  <th className="px-3 py-2.5 font-semibold">
                    {t("serviceName")}
                  </th>
                  <th className="px-3 py-2.5 font-semibold">
                    {t("date")}
                  </th>
                  <th className="px-3 py-2.5 text-center font-semibold">
                    {t("quantity")}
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
                <tr className="border-b border-slate-100 text-slate-800">
                  <td className="py-3 pr-3 align-top">1</td>
                  <td className="px-3 py-3 align-top font-medium">
                    {serviceDisplayName}
                  </td>
                  <td className="px-3 py-3 align-top">{dateRangeDisplay}</td>
                  <td className="px-3 py-3 text-center align-top">
                    {quantity}
                  </td>
                  <td className="px-3 py-3 text-right align-top font-medium">
                    {fCurrency(totalPrice, selectedCurrency?.label)}
                  </td>
                  <td className="py-3 pl-3 text-right align-top">
                    {fCurrency(totalCommission, selectedCurrency?.label)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Total Commission Row */}
          <div className="flex items-center justify-between pt-1 text-slate-800">
            <span className="font-bold">{t("totalCommission")}:</span>
            <span>{fCurrency(totalCommission, selectedCurrency?.label)}</span>
          </div>

          {/* Booking Request Note */}
          <div className="space-y-2 pt-2">
            <label className="block font-medium text-slate-700">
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
      </div>
    </PanelPopup>
  );
};

export default BoatRequestPopup;

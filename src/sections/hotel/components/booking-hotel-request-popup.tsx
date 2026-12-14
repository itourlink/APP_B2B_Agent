import { useMemo, useState } from "react";
import PanelPopup from "@/components/popup/panel-popup";
import { useUser } from "@/hooks/actions/useAuth";
import {
    addBookingRequestForHotel,
    addSaleRequestFromB2B,
    fetchGetEmailSendRequestBookingByAgent,
    fetchGetSendEmail,
    useListSurchargeDateForAgent,
} from "@/hooks/actions/useBooking";
import { useListCompanyOwner } from "@/hooks/actions/useCompanyOwner";
import { fDateTime } from "@/utils/format-time";
import { fCurrency } from "@/utils/format-number";
import { useListCurrency } from "@/components/currency/useListCurrency";
import { useToastStore } from "@/zustand/useToastStore";
import { useMutation } from "@tanstack/react-query";
import { useTranslate } from "@/locales";
import SurFoc from "./sur-foc";
import {
    calculateFOCList,
    calculateSurcharges,
    formatSurchargeGuidString,
} from "../utils/hotel-pricing";

type Props = {
    open: boolean;
    onClose: () => void;
    data: {
        displayData: any;
        submitPayload: any;
    } | null;
    focData: any[];
    listDate: any[];
};

const BookingHotelRequestPopup = ({
    open,
    onClose,
    data,
    focData,
    listDate,
}: Props) => {
    const { t, currentLang } = useTranslate("hotel");
    const { selectedCurrency } = useListCurrency();
    const { user } = useUser();
    const { coData } = useListCompanyOwner();
    const { showToast } = useToastStore();

    const [description, setDescription] = useState("");
    const [surchargeOverrides, setSurchargeOverrides] = useState<
        Record<string, { isSelected?: boolean; intQuantity?: number }>
    >({});
    const [isBookNotMinstay, setIsBookNotMinstay] = useState<boolean>(true);

    const { mutateAsync: submitRequestApi, isPending } = useMutation({
        mutationFn: addBookingRequestForHotel,
    });

    const displayData = data?.displayData;
    const submitPayload = data?.submitPayload;

    const checkInIso = displayData?.dtmDateFrom
        ? new Date(displayData.dtmDateFrom).toISOString()
        : null;
    const checkOutIso = displayData?.dtmDateTo
        ? new Date(displayData.dtmDateTo).toISOString()
        : null;

    const { surchargeList, surchargePriceList } = useListSurchargeDateForAgent({
        strSupplierGUID: submitPayload?.strSupplierGUID,
        strCompanyOwnerGUID: submitPayload?.strCompanyOwnerGUID,
        dtmFilterDateFrom: checkInIso,
        dtmFilterDateTo: checkOutIso,
    });

    const calculatedSurcharges = useMemo(() => {
        if (!displayData?.dtmDateFrom || !displayData?.dtmDateTo) return [];
        return calculateSurcharges({
            surchargeList,
            surchargePriceList,
            checkIn: new Date(displayData.dtmDateFrom),
            checkOut: new Date(displayData.dtmDateTo),
            totalAdults:
                (displayData.adultCount || 0) +
                (displayData.adultExbCount || 0),
            overrides: surchargeOverrides,
        });
    }, [
        surchargeList,
        surchargePriceList,
        displayData?.dtmDateFrom,
        displayData?.dtmDateTo,
        displayData?.adultCount,
        displayData?.adultExbCount,
        surchargeOverrides,
    ]);

    const { focItems, hasConflict } = useMemo(() => {
        if (!displayData?.roomItemsForFoc?.length) {
            return { focItems: [], hasConflict: false };
        }
        return calculateFOCList({
            roomItems: displayData.roomItemsForFoc,
            focList: focData || [],
            listDate: listDate || [],
            totalAdults:
                (displayData.adultCount || 0) +
                (displayData.adultExbCount || 0),
            childAges: displayData.childAgeList || [],
            isBookNotMinstay,
        });
    }, [
        displayData?.roomItemsForFoc,
        displayData?.adultCount,
        displayData?.adultExbCount,
        displayData?.childAgeList,
        focData,
        listDate,
        isBookNotMinstay,
    ]);

    const surchargeTotal = useMemo(
        () =>
            calculatedSurcharges
                .filter((s) => s.isSelected && !s.isNA)
                .reduce((sum, s) => sum + s.dblTotalPrice, 0),
        [calculatedSurcharges],
    );

    const focTotal = useMemo(
        () => focItems.reduce((sum, f) => sum + f.dblTotalPrice, 0),
        [focItems],
    );

    const finalTotalAmount = Math.max(
        0,
        (displayData?.totalAmount || 0) + surchargeTotal + focTotal,
    );

    if (!data) return null;

    const langId = currentLang?.value === "vi" ? 1 : currentLang?.value === "ru" ? 3 : 2;

    const handleSendRequest = async () => {
        try {
            const strListSurchargeDateGUID = formatSurchargeGuidString(
                displayData?.room?.strItemTypeGUID || "",
                displayData?.primarySglDblId || 1,
                calculatedSurcharges,
            );

            const payload = {
                strUserGUID: user?.strUserGUID,
                strSupplierGUID: submitPayload?.strSupplierGUID,
                strCompanyPartnerGUID:
                    submitPayload?.strCompanyPartnerGUID || user?.strCompanyGUID,
                strCompanyOwnerGUID:
                    submitPayload?.strCompanyOwnerGUID || coData?.strCompanyGUID,
                strPriceLevelGUID: submitPayload?.strPriceLevelGUID,
                strPriceListGUID: submitPayload?.strPriceListGUID,
                intAdult: submitPayload?.intAdult,
                strListChildAge: submitPayload?.strListChildAge || "",
                strListItemTypeGUID: submitPayload?.strListItemTypeGUID,
                strListSupplierChildAgeGUID:
                    submitPayload?.strListSupplierChildAgeGUID || "",
                strListSurchargeDateGUID,
                IsBookNotMinstay: hasConflict ? isBookNotMinstay : null,
                dtmDateFrom: checkInIso,
                dtmDateTo: checkOutIso,
                strBookingRequestDescription: description.trim() || null,
                intLangID: langId,
            };

            const res = await submitRequestApi(payload);
            const createdObj = res?.[0]?.[0];

            // Best-effort email notification & TMS sync matching legacy flow
            if (createdObj?.strBookingRequestGUID) {
                try {
                    const emailData = await fetchGetEmailSendRequestBookingByAgent({
                        strUserGUID: user?.strUserGUID,
                        strBookingRequestGUID: createdObj.strBookingRequestGUID,
                        intLangID: langId,
                    });
                    const emailObj = emailData?.[0]?.[0];
                    if (emailObj?.strEmailSendTo) {
                        await fetchGetSendEmail({
                            strEmailsSendTo: emailObj.strEmailSendTo,
                            strEmailsCC: emailObj.strEmailCC || null,
                            strEmailTemplateSubject: emailObj.strSubject || "",
                            IsBodyHtml: 1,
                            strEmailTemplateContent: emailObj.strContent || "",
                        });
                    }
                } catch {
                    // Do not fail request if email service fails
                }

                if (createdObj?.IsTMSConnected) {
                    try {
                        await addSaleRequestFromB2B({
                            ...createdObj,
                            strCompanyGUID: createdObj.strCompanyOwnerGUID,
                        });
                    } catch {
                        // Do not fail request if TMS sync fails
                    }
                }
            }

            showToast("success", t("sendRequestSuccess"));
            setDescription("");
            onClose();
        } catch {
            showToast("error", t("sendRequestFailed"));
        }
    };

    return (
        <PanelPopup
            open={open}
            onClose={onClose}
            title={t("sendRequest")}
            className="w-[1000px]"
        >
            <div>
                <div className="mb-5">
                    <h3 className="font-semibold text-lg text-slate-900">
                        {displayData?.hotel?.strSupplierName}
                    </h3>
                    <p className="text-sm text-slate-500">
                        {displayData?.strItemTypeName}
                        {displayData?.includedBreak &&
                            ` • ${displayData?.includedBreak}`}
                    </p>
                </div>

                {/* SUMMARY */}
                <div className="overflow-hidden rounded-xl border border-slate-200">
                    <table className="w-full text-sm">
                        <tbody>
                            <tr className="border-b border-slate-200">
                                <td className="bg-slate-50 px-4 py-3 font-medium w-40">
                                    {t("adult")}
                                </td>
                                <td className="px-4 py-3">
                                    {(displayData?.adultCount || 0) +
                                        (displayData?.adultExbCount || 0)}{" "}
                                    {t("personUnit")}
                                </td>
                            </tr>
                            <tr className="border-b border-slate-200">
                                <td className="bg-slate-50 px-4 py-3 font-medium">
                                    {t("child")}
                                </td>
                                <td className="px-4 py-3">
                                    {displayData?.childCount || 0}{" "}
                                    {t("childUnit")}
                                </td>
                            </tr>
                            <tr className="border-b border-slate-200">
                                <td className="bg-slate-50 px-4 py-3 font-medium">
                                    {t("stayTime")}
                                </td>
                                <td className="px-4 py-3">
                                    {fDateTime(displayData?.dtmDateFrom)}
                                    {" → "}
                                    {fDateTime(displayData?.dtmDateTo)}
                                </td>
                            </tr>
                            <tr>
                                <td className="bg-slate-50 px-4 py-3 font-medium">
                                    {t("room")}
                                </td>
                                <td className="px-4 py-3">
                                    {displayData?.strItemTypeName}
                                </td>
                            </tr>
                        </tbody>
                    </table>
                </div>

                {/* DETAIL */}
                <div className="mt-5 overflow-hidden rounded-xl border border-slate-200">
                    <table className="w-full text-sm">
                        <thead>
                            <tr className="bg-slate-50 border-b border-slate-200">
                                <th className="text-left px-4 py-3">
                                    {t("detail")}
                                </th>
                                <th className="text-center px-4 py-3 w-24">
                                    {t("quantity")}
                                </th>
                                <th className="text-right px-4 py-3 w-40">
                                    {t("totalPayment")}
                                </th>
                            </tr>
                        </thead>
                        <tbody>
                            {displayData?.items?.map((item: any, idx: number) => (
                                <tr
                                    key={idx}
                                    className="border-b border-slate-100 last:border-b-0"
                                >
                                    <td className="px-4 py-3">{item.label}</td>
                                    <td className="px-4 py-3 text-center">
                                        {item.qty}
                                    </td>
                                    <td className="px-4 py-3 text-right font-medium">
                                        {fCurrency(
                                            item.total,
                                            selectedCurrency?.label,
                                        )}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                        <tfoot>
                            <tr className="bg-blue-50 border-t border-blue-200">
                                <td
                                    colSpan={2}
                                    className="px-4 py-4 text-right font-semibold"
                                >
                                    {t("totalPayment")}
                                </td>
                                <td className="px-4 py-4 text-right text-lg font-bold text-blue-600">
                                    {fCurrency(
                                        finalTotalAmount,
                                        selectedCurrency?.label,
                                    )}
                                </td>
                            </tr>
                        </tfoot>
                    </table>
                </div>

                <SurFoc
                    surcharges={calculatedSurcharges}
                    onToggleSurcharge={(guid, checked) =>
                        setSurchargeOverrides((prev) => ({
                            ...prev,
                            [guid]: { ...prev[guid], isSelected: checked },
                        }))
                    }
                    onChangeSurchargeQty={(guid, qty) =>
                        setSurchargeOverrides((prev) => ({
                            ...prev,
                            [guid]: { ...prev[guid], intQuantity: qty },
                        }))
                    }
                    focItems={focItems}
                    hasFocConflict={hasConflict}
                    isBookNotMinstay={isBookNotMinstay}
                    onToggleFocMode={setIsBookNotMinstay}
                />

                {/* REQUEST DESCRIPTION */}
                <div className="mt-5">
                    <label className="block text-sm font-medium text-slate-700 mb-2">
                        {t("requestNote")}
                    </label>
                    <textarea
                        rows={4}
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        placeholder={t("requestNotePlaceholder")}
                        className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-blue-500 focus:outline-none"
                    />
                </div>

                <div className="flex gap-3 mt-5">
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={isPending}
                        className="cursor-pointer flex-1 h-11 rounded-lg border border-slate-300 hover:bg-slate-50"
                    >
                        {t("cancel")}
                    </button>

                    <button
                        type="button"
                        onClick={handleSendRequest}
                        disabled={isPending}
                        className="cursor-pointer flex-1 h-11 rounded-lg bg-[#004b91] hover:bg-[#003d76] text-white"
                    >
                        {isPending ? t("processing") : t("sendRequest")}
                    </button>
                </div>
            </div>
        </PanelPopup>
    );
};

export default BookingHotelRequestPopup;

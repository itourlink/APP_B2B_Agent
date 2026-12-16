import { useState } from "react";
import { ChevronDown, ChevronUp, Info } from "lucide-react";
import { useTranslate } from "@/locales";
import { addDays, formatDisplayDate } from "../../utils/hotel-pricing";
import { cleanStr } from "./use-hotel-detail-data";

interface HotelPoliciesSectionProps {
    hotel: any;
    childPolicies: any[];
    includedList: string[];
    exclusionsList: string[];
    nonInstantPaymentTerms: any[];
    cancellationPolicyData: any[];
    effectiveCheckIn: Date;
}

/**
 * Khối chính sách phía dưới bảng phòng: Chính sách trẻ em, Bao gồm/Không bao gồm, FOC và Điều khoản (Thanh toán & Hủy phòng)
 */
const HotelPoliciesSection = ({
    hotel,
    childPolicies,
    includedList,
    exclusionsList,
    nonInstantPaymentTerms,
    cancellationPolicyData,
    effectiveCheckIn,
}: HotelPoliciesSectionProps) => {
    const { t } = useTranslate("hotel");
    const [isPolicyOpen, setIsPolicyOpen] = useState(true);

    return (
        <>
            {/* CHÍNH SÁCH TRẺ EM */}
            {childPolicies.length > 0 && (
                <div className="bg-white border border-slate-200 rounded-2xl p-6">
                    <h3 className="text-lg font-bold text-slate-900 mb-4">
                        {t("childPolicy")}
                    </h3>
                    <div className="space-y-3 text-sm text-slate-600">
                        {childPolicies.map((p: any, idx: number) => (
                            <div key={idx}>
                                <div className="font-semibold text-slate-800">
                                    {p.strPolicyName}
                                </div>
                                <div
                                    dangerouslySetInnerHTML={{
                                        __html: p.strPolicyContent || "",
                                    }}
                                />
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* BAO GỒM / KHÔNG BAO GỒM */}
            <div className="bg-white border border-slate-200 rounded-2xl p-6">
                <button
                    type="button"
                    onClick={() => setIsPolicyOpen(!isPolicyOpen)}
                    className="w-full flex items-center justify-between font-bold text-slate-900 text-lg mb-3 focus:outline-none cursor-pointer"
                >
                    <span>{t("includedExclusions")}</span>
                    {isPolicyOpen ? (
                        <ChevronUp size={20} className="text-slate-400" />
                    ) : (
                        <ChevronDown size={20} className="text-slate-400" />
                    )}
                </button>

                {isPolicyOpen && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-4 border-t border-slate-100">
                        <div>
                            <h4 className="font-bold text-slate-900 mb-3">
                                {t("included")}:
                            </h4>
                            {includedList.length > 0 ? (
                                <ul className="list-disc pl-5 space-y-2 text-sm text-slate-600">
                                    {includedList.map(
                                        (itemStr: string, idx: number) => (
                                            <li
                                                key={idx}
                                                className="leading-relaxed"
                                            >
                                                {itemStr}
                                            </li>
                                        ),
                                    )}
                                </ul>
                            ) : (
                                <p className="text-sm text-slate-400 italic">
                                    {t("noData")}
                                </p>
                            )}
                        </div>

                        <div>
                            <h4 className="font-bold text-slate-900 mb-3">
                                {t("notIncluded")}:
                            </h4>
                            {exclusionsList.length > 0 ? (
                                <ul className="list-disc pl-5 space-y-2 text-sm text-slate-600">
                                    {exclusionsList.map(
                                        (itemStr: string, idx: number) => (
                                            <li
                                                key={idx}
                                                className="leading-relaxed"
                                            >
                                                {itemStr}
                                            </li>
                                        ),
                                    )}
                                </ul>
                            ) : (
                                <p className="text-sm text-slate-400 italic">
                                    {t("noData")}
                                </p>
                            )}
                        </div>
                    </div>
                )}
            </div>

            {/* CHÍNH SÁCH FOC */}
            <div className="bg-white border border-slate-200 rounded-2xl p-6">
                <h3 className="text-lg font-bold text-slate-900 mb-3">FOC</h3>
                {cleanStr(hotel?.strFOCBrief) ? (
                    <div
                        className="text-sm text-slate-600 leading-relaxed"
                        dangerouslySetInnerHTML={{
                            __html: cleanStr(hotel?.strFOCBrief)!,
                        }}
                    />
                ) : (
                    <p className="text-sm text-slate-400 italic">
                        {t("noData")}
                    </p>
                )}
            </div>

            {/* ĐIỀU KHOẢN: ĐIỀU KHOẢN THANH TOÁN + CHÍNH SÁCH HỦY PHÒNG */}
            <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-6">
                <h3 className="flex items-center gap-2 text-lg font-bold text-slate-900">
                    <Info size={18} className="text-[#2566b0]" />
                    {t("terms")}
                </h3>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* Payment Term */}
                    <div className="rounded-xl border border-slate-200 overflow-hidden">
                        <div className="bg-slate-50 px-4 py-3 font-semibold text-sm text-slate-800 border-b border-slate-200">
                            {t("paymentTerm")}
                        </div>
                        {nonInstantPaymentTerms.length > 0 ? (
                            <table className="w-full text-sm">
                                <thead>
                                    <tr className="border-b border-slate-200 bg-white text-slate-500">
                                        <th className="px-3 py-2 text-center w-12">
                                            {t("no")}
                                        </th>
                                        <th className="px-3 py-2 text-left">
                                            {t("fromDate")}
                                        </th>
                                        <th className="px-3 py-2 text-left">
                                            {t("toDate")}
                                        </th>
                                        <th className="px-3 py-2 text-right">
                                            {t("paymentPercent")}
                                        </th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {nonInstantPaymentTerms.map(
                                        (term: any, idx: number) => {
                                            const fromDate = term.IsDepositOnBook
                                                ? new Date()
                                                : addDays(
                                                      effectiveCheckIn,
                                                      -(term.intDayTo || 0),
                                                  );
                                            const toDate = term.IsDepositOnBook
                                                ? new Date(
                                                      Date.now() +
                                                          (term.intHourInHold ||
                                                              0) *
                                                              3600 *
                                                              1000,
                                                  )
                                                : addDays(
                                                      effectiveCheckIn,
                                                      -(term.intDayFrom || 0),
                                                  );
                                            return (
                                                <tr
                                                    key={idx}
                                                    className="border-b border-slate-100 last:border-b-0"
                                                >
                                                    <td className="px-3 py-2 text-center text-slate-500">
                                                        {idx + 1}
                                                    </td>
                                                    <td className="px-3 py-2">
                                                        {formatDisplayDate(
                                                            fromDate,
                                                        )}
                                                    </td>
                                                    <td className="px-3 py-2">
                                                        {formatDisplayDate(
                                                            toDate,
                                                        )}
                                                    </td>
                                                    <td className="px-3 py-2 text-right font-medium">
                                                        {
                                                            term.dblPaymentPercentage
                                                        }
                                                        %
                                                        {term.IsDepositOnBook
                                                            ? " (Deposit)"
                                                            : ""}
                                                    </td>
                                                </tr>
                                            );
                                        },
                                    )}
                                </tbody>
                            </table>
                        ) : (
                            <p className="p-4 text-sm text-slate-400 italic">
                                {t("noData")}
                            </p>
                        )}
                    </div>

                    {/* Cancellation Policy */}
                    <div className="rounded-xl border border-slate-200 overflow-hidden">
                        <div className="bg-slate-50 px-4 py-3 font-semibold text-sm text-slate-800 border-b border-slate-200">
                            {t("cancellationPolicy")}
                        </div>
                        {cancellationPolicyData.length > 0 ? (
                            <table className="w-full text-sm">
                                <thead>
                                    <tr className="border-b border-slate-200 bg-white text-slate-500">
                                        <th className="px-3 py-2 text-center w-12">
                                            {t("no")}
                                        </th>
                                        <th className="px-3 py-2 text-left">
                                            {t("fromDate")}
                                        </th>
                                        <th className="px-3 py-2 text-left">
                                            {t("toDate")}
                                        </th>
                                        <th className="px-3 py-2 text-right">
                                            {t("cancellationCharge")}
                                        </th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {cancellationPolicyData.map(
                                        (pol: any, idx: number) => {
                                            const toDate = addDays(
                                                effectiveCheckIn,
                                                -(pol.intFrom || 0),
                                            );
                                            const fromDate = pol.intTo
                                                ? addDays(
                                                      effectiveCheckIn,
                                                      -pol.intTo,
                                                  )
                                                : new Date() < toDate
                                                  ? new Date()
                                                  : toDate;
                                            return (
                                                <tr
                                                    key={idx}
                                                    className="border-b border-slate-100 last:border-b-0"
                                                >
                                                    <td className="px-3 py-2 text-center text-slate-500">
                                                        {idx + 1}
                                                    </td>
                                                    <td className="px-3 py-2">
                                                        {formatDisplayDate(
                                                            fromDate,
                                                        )}
                                                    </td>
                                                    <td className="px-3 py-2">
                                                        {formatDisplayDate(
                                                            toDate,
                                                        )}
                                                    </td>
                                                    <td className="px-3 py-2 text-right font-medium text-red-600">
                                                        {
                                                            pol.dblSupplierCancellationPolicyValue
                                                        }
                                                        %
                                                        {pol.IsDepositedLost
                                                            ? " (Deposit Lost)"
                                                            : ""}
                                                    </td>
                                                </tr>
                                            );
                                        },
                                    )}
                                </tbody>
                            </table>
                        ) : (
                            <p className="p-4 text-sm text-slate-400 italic">
                                {t("noData")}
                            </p>
                        )}
                    </div>
                </div>
            </div>
        </>
    );
};

export default HotelPoliciesSection;

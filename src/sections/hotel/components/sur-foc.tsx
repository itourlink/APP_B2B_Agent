import { useTranslate } from "@/locales";
import { fCurrency } from "@/utils/format-number";
import { useListCurrency } from "@/components/currency/useListCurrency";
import {
    formatDisplayDate,
    type CalculatedFOC,
    type CalculatedSurcharge,
} from "../utils/hotel-pricing";

interface Props {
    surcharges: CalculatedSurcharge[];
    onToggleSurcharge?: (guid: string, checked: boolean) => void;
    onChangeSurchargeQty?: (guid: string, qty: number) => void;
    focItems: CalculatedFOC[];
    hasFocConflict?: boolean;
    isBookNotMinstay?: boolean;
    onToggleFocMode?: (useFoc: boolean) => void;
}

const SurFoc = ({
    surcharges,
    onToggleSurcharge,
    onChangeSurchargeQty,
    focItems,
    hasFocConflict = false,
    isBookNotMinstay = true,
    onToggleFocMode,
}: Props) => {
    const { t } = useTranslate("hotel");
    const { selectedCurrency } = useListCurrency();

    return (
        <div>
            {/* SURCHARGE */}
            {surcharges.length > 0 && (
                <div className="mt-5 overflow-hidden rounded-xl border border-slate-200">
                    <div className="flex items-center justify-between px-4 py-3 bg-slate-50 border-b border-slate-200">
                        <h3 className="font-semibold text-slate-900">
                            {t("surcharge")}
                        </h3>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="border-b border-slate-200 bg-white">
                                    <th className="px-3 py-3 text-center w-12" />
                                    <th className="px-3 py-3 text-center w-12">
                                        {t("no")}
                                    </th>
                                    <th className="px-4 py-3 text-left">
                                        {t("surchargeName")}
                                    </th>
                                    <th className="px-3 py-3 text-center w-24">
                                        {t("days")}
                                    </th>
                                    <th className="px-3 py-3 text-center w-28">
                                        {t("quantity")}
                                    </th>
                                    <th className="px-4 py-3 text-right w-32">
                                        {t("unitPrice")}
                                    </th>
                                    <th className="px-4 py-3 text-right w-32">
                                        {t("totalPrice")}
                                    </th>
                                </tr>
                            </thead>

                            <tbody>
                                {surcharges.map((item, index) => (
                                    <tr
                                        key={item.strSurchargeDateGUID || index}
                                        className="border-b border-slate-100 last:border-b-0"
                                    >
                                        <td className="px-3 py-3 text-center">
                                            <input
                                                type="checkbox"
                                                checked={item.isSelected}
                                                disabled={item.isRequired || item.isNA}
                                                onChange={(e) =>
                                                    onToggleSurcharge?.(
                                                        item.strSurchargeDateGUID,
                                                        e.target.checked,
                                                    )
                                                }
                                                className="h-4 w-4 accent-[#004b91] cursor-pointer disabled:cursor-not-allowed"
                                            />
                                        </td>

                                        <td className="px-3 py-3 text-center text-slate-500">
                                            {index + 1}
                                        </td>

                                        <td className="px-4 py-3">
                                            <div className="font-medium text-slate-800">
                                                {item.strSurchargeName}
                                                {item.strPerPaxName
                                                    ? ` - ${item.strPerPaxName}`
                                                    : ""}
                                            </div>
                                            <div className="text-xs text-slate-500 mt-0.5">
                                                {formatDisplayDate(item.dtmDateFrom)} -{" "}
                                                {formatDisplayDate(item.dtmDateTo)}
                                                {item.isRequired && (
                                                    <span className="ml-2 inline-block rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
                                                        {t("required")}
                                                    </span>
                                                )}
                                            </div>
                                        </td>

                                        <td className="px-3 py-3 text-center">
                                            {item.intNoOfDay}
                                        </td>

                                        <td className="px-3 py-3 text-center">
                                            <input
                                                type="number"
                                                min={1}
                                                value={item.intQuantity}
                                                disabled={item.isNA}
                                                onChange={(e) => {
                                                    const val = Math.max(
                                                        1,
                                                        parseInt(e.target.value, 10) || 1,
                                                    );
                                                    onChangeSurchargeQty?.(
                                                        item.strSurchargeDateGUID,
                                                        val,
                                                    );
                                                }}
                                                className="w-16 rounded border border-slate-300 px-2 py-1 text-center text-sm focus:border-blue-500 focus:outline-none disabled:bg-slate-100"
                                            />
                                        </td>

                                        <td className="px-4 py-3 text-right">
                                            {item.isNA
                                                ? "N/A"
                                                : fCurrency(
                                                      item.dblUnitPrice ?? 0,
                                                      selectedCurrency?.label,
                                                  )}
                                        </td>

                                        <td className="px-4 py-3 text-right font-medium">
                                            {item.isNA
                                                ? "N/A"
                                                : fCurrency(
                                                      item.dblTotalPrice,
                                                      selectedCurrency?.label,
                                                  )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {/* FOC */}
            {(focItems.length > 0 || hasFocConflict) && (
                <div className="mt-5 overflow-hidden rounded-xl border border-slate-200">
                    <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 bg-slate-50 border-b border-slate-200">
                        <h3 className="font-semibold text-slate-900">FOC</h3>

                        {hasFocConflict && (
                            <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={isBookNotMinstay}
                                    onChange={(e) =>
                                        onToggleFocMode?.(e.target.checked)
                                    }
                                    className="h-4 w-4 accent-[#004b91]"
                                />
                                <span>{t("focConflictToggle")}</span>
                            </label>
                        )}
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="border-b border-slate-200 bg-white">
                                    <th className="px-4 py-3 text-center w-16">
                                        {t("no")}
                                    </th>
                                    <th className="px-4 py-3 text-left">
                                        {t("description")}
                                    </th>
                                    <th className="px-4 py-3 text-center w-24">
                                        {t("quantity")}
                                    </th>
                                    <th className="px-4 py-3 text-right w-32">
                                        {t("unitPrice")}
                                    </th>
                                    <th className="px-4 py-3 text-right w-32">
                                        {t("totalPrice")}
                                    </th>
                                </tr>
                            </thead>

                            <tbody>
                                {!focItems.length ? (
                                    <tr>
                                        <td
                                            colSpan={5}
                                            className="px-4 py-6 text-center text-slate-500"
                                        >
                                            {t("noData")}
                                        </td>
                                    </tr>
                                ) : (
                                    focItems.map((item, index) => (
                                        <tr
                                            key={`${item.strFocGUID}-${index}`}
                                            className="border-b border-slate-100 last:border-b-0"
                                        >
                                            <td className="px-4 py-3 text-center text-slate-500">
                                                {index + 1}
                                            </td>
                                            <td className="px-4 py-3 text-slate-800">
                                                {item.strName}
                                            </td>
                                            <td className="px-4 py-3 text-center font-medium text-emerald-600">
                                                {item.intQuantity}
                                            </td>
                                            <td className="px-4 py-3 text-right">
                                                {fCurrency(
                                                    item.dblUnitPrice,
                                                    selectedCurrency?.label,
                                                )}
                                            </td>
                                            <td className="px-4 py-3 text-right font-semibold text-emerald-600">
                                                {fCurrency(
                                                    item.dblTotalPrice,
                                                    selectedCurrency?.label,
                                                )}
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}
        </div>
    );
};

export default SurFoc;

import {
    addDays,
    diffDays,
    formatISODateOnly,
    getSafeNum,
    isDateInRange,
    toStartOfDay,
    upper,
} from "./date-utils";
import type { PriceSegment } from "./room-pricing";

export interface CalculatedSurcharge {
    strSurchargeDateGUID: string;
    strSurchargeName: string;
    strPerPaxName: string;
    intPerPaxID: number;
    intIncludeTypeID: number;
    dtmDateFrom: string;
    dtmDateTo: string;
    intNoOfDay: number;
    intQuantity: number;
    intTotalQuantity: number;
    dblUnitPrice: number | null;
    dblTotalPrice: number;
    intCurrencyIDView?: number;
    isSelected: boolean;
    isRequired: boolean;
    isNA: boolean;
}

export interface CalculatedFOC {
    strFocGUID: string;
    intFOCTypeID: number;
    strName: string;
    intQuantity: number; // Giá trị âm biểu thị số đơn vị được miễn phí/giảm trừ
    dblUnitPrice: number;
    dblTotalPrice: number;
    intCurrencyID?: number;
    isNotCombinedFOC?: boolean;
    strItemTypeGUID?: string;
}

/**
 * Tính danh sách phụ thu (Surcharge) giao với khoảng lưu trú [checkIn, checkOut - 1]
 */
export const calculateSurcharges = (params: {
    surchargeList: any[];
    surchargePriceList: any[];
    checkIn: Date;
    checkOut: Date;
    totalAdults: number;
    overrides?: Record<string, { isSelected?: boolean; intQuantity?: number }>;
}): CalculatedSurcharge[] => {
    const {
        surchargeList,
        surchargePriceList,
        checkIn,
        checkOut,
        totalAdults,
        overrides = {},
    } = params;

    const stayFrom = toStartOfDay(checkIn);
    const stayTo = toStartOfDay(addDays(toStartOfDay(checkOut) || new Date(), -1));
    if (!stayFrom || !stayTo) return [];

    return (surchargeList || []).map((item) => {
        const guid = item.strSurchargeDateGUID;
        const rawFrom = toStartOfDay(item.dtmDateFrom) || stayFrom;
        const rawTo = toStartOfDay(item.dtmDateTo) || stayTo;

        const effFrom = rawFrom.getTime() < stayFrom.getTime() ? stayFrom : rawFrom;
        const effTo = rawTo.getTime() > stayTo.getTime() ? stayTo : rawTo;
        const intNoOfDay = Math.max(diffDays(effFrom, effTo) + 1, 1);

        const matchedPrice = (surchargePriceList || []).find(
            (p) =>
                upper(p?.strSurchargeDateGUID) === upper(guid) &&
                getSafeNum(p?.intPaxFrom) <= totalAdults &&
                getSafeNum(p?.intPaxTo) >= totalAdults,
        );

        const dblUnitPrice = matchedPrice ? getSafeNum(matchedPrice.dblPriceView ?? matchedPrice.dblPrice) : null;
        const isNA = dblUnitPrice === null;
        const isRequired = Number(item.intIncludeTypeID) === 3;
        const defaultSelected = !isNA && (Number(item.intIncludeTypeID) === 2 || isRequired);

        const override = overrides[guid];
        const intQuantity = override?.intQuantity ?? 1;
        const isSelected = isNA ? false : isRequired ? true : (override?.isSelected ?? defaultSelected);

        const intTotalQuantity =
            intQuantity * intNoOfDay * (Number(item.intPerPaxID) === 1 ? Math.max(totalAdults, 1) : 1);
        const dblTotalPrice = dblUnitPrice !== null ? dblUnitPrice * intTotalQuantity : 0;

        return {
            strSurchargeDateGUID: guid,
            strSurchargeName: item.strSurchargeName || "",
            strPerPaxName: item.strPerPaxName || "",
            intPerPaxID: Number(item.intPerPaxID) || 2,
            intIncludeTypeID: Number(item.intIncludeTypeID) || 1,
            dtmDateFrom: formatISODateOnly(effFrom),
            dtmDateTo: formatISODateOnly(effTo),
            intNoOfDay,
            intQuantity,
            intTotalQuantity,
            dblUnitPrice,
            dblTotalPrice,
            intCurrencyIDView: item.intCurrencyIDView,
            isSelected,
            isRequired,
            isNA,
        };
    });
};

/**
 * Tính các khoản miễn phí FOC (Loại 1: tặng phòng/khách) & Min-stay (Loại 2: ở X đêm trả Y đêm)
 */
export const calculateFOCList = (params: {
    roomItems: Array<{
        strItemTypeGUID: string;
        strItemTypeName: string;
        qty: number;
        unitPrice: number;
        segments: PriceSegment[];
    }>;
    focList: any[];
    listDate: any[];
    totalAdults: number;
    childAges: number[];
    isBookNotMinstay: boolean | null;
}): {
    focItems: CalculatedFOC[];
    hasConflict: boolean;
} => {
    const {
        roomItems,
        focList,
        listDate,
        totalAdults,
        childAges,
        isBookNotMinstay,
    } = params;

    if (!focList?.length || !roomItems?.length) {
        return { focItems: [], hasConflict: false };
    }

    const focRules = focList.filter((f) => Number(f?.intFOCTypeID) === 1);
    const minstayRules = focList.filter((f) => Number(f?.intFOCTypeID) === 2);

    const allFocCandidates: CalculatedFOC[] = [];
    const allMinstayCandidates: CalculatedFOC[] = [];

    // Loại 1: FOC theo số phòng hoặc số khách
    focRules.forEach((rule) => {
        let intFOCPax = 0;
        let dblUnitPrice = 0;
        let strName = "";
        const ruleFrom = toStartOfDay(rule?.dtmDateFrom);
        const ruleTo = toStartOfDay(rule?.dtmDateTo);

        if (Number(rule.intUomID) === 1) {
            roomItems.forEach((room) => {
                intFOCPax += getSafeNum(room.qty);
                let roomPriceInRange = 0;
                if (listDate?.length && room.segments?.length) {
                    listDate.forEach((night) => {
                        const nightDate = toStartOfDay(night?.dtmDate);
                        if (nightDate && isDateInRange(nightDate, ruleFrom, ruleTo)) {
                            const seg = room.segments.find(
                                (s) => upper(s.strPriceSeasonGUID) === upper(night?.strPriceSeasonGUID),
                            );
                            if (seg) roomPriceInRange += seg.dblUnitPrice;
                        }
                    });
                } else {
                    roomPriceInRange = room.unitPrice;
                }
                if (!dblUnitPrice || (roomPriceInRange > 0 && dblUnitPrice > roomPriceInRange)) {
                    dblUnitPrice = roomPriceInRange;
                }
            });

            strName = `Book ${rule.intFOCPax} room(s) get ${rule.dblFOCGet} FOC (${
                rule.dblFOCMax ? `max ${rule.dblFOCMax} FOC` : "unlimited FOC"
            })`;
        } else if (Number(rule.intUomID) === 3) {
            intFOCPax =
                totalAdults + (childAges || []).filter((age) => getSafeNum(age) > 2).length;
            dblUnitPrice = roomItems[0]?.unitPrice || 0;
            strName = `Book ${rule.intFOCPax} pax get ${rule.dblFOCGet} FOC`;
        }

        const threshold = getSafeNum(rule.intFOCPax);
        if (threshold > 0 && intFOCPax >= threshold) {
            let qty = getSafeNum(rule.dblFOCGet) * Math.floor(intFOCPax / threshold);
            const maxFoc = getSafeNum(rule.dblFOCMax);
            if (maxFoc > 0 && qty > maxFoc) qty = maxFoc;

            if (qty > 0) {
                const negQty = -1 * qty;
                allFocCandidates.push({
                    strFocGUID: rule.strFocGUID,
                    intFOCTypeID: 1,
                    strName,
                    intQuantity: negQty,
                    dblUnitPrice,
                    dblTotalPrice: negQty * dblUnitPrice,
                    isNotCombinedFOC: Boolean(rule.IsNotCombinedFOC),
                });
            }
        }
    });

    // Loại 2: Khuyến mãi ở X đêm tính tiền Y đêm (Min-stay)
    minstayRules.forEach((rule) => {
        const ruleFrom = toStartOfDay(rule?.dtmDateFrom);
        const ruleTo = toStartOfDay(rule?.dtmDateTo);
        const matchedRooms = rule.strItemTypeGUID
            ? roomItems.filter((r) => upper(r.strItemTypeGUID) === upper(rule.strItemTypeGUID))
            : roomItems;

        const seenItemTypes = new Set<string>();
        matchedRooms.forEach((room) => {
            const key = upper(room.strItemTypeGUID);
            if (seenItemTypes.has(key)) return;
            seenItemTypes.add(key);

            let validNights = 0;
            let lowestNightPrice = 0;

            (listDate || []).forEach((night) => {
                const nightDate = toStartOfDay(night?.dtmDate);
                if (nightDate && isDateInRange(nightDate, ruleFrom, ruleTo)) {
                    validNights += 1;
                    const seg = (room.segments || []).find(
                        (s) => upper(s.strPriceSeasonGUID) === upper(night?.strPriceSeasonGUID),
                    );
                    if (seg && (!lowestNightPrice || lowestNightPrice > seg.dblUnitPrice)) {
                        lowestNightPrice = seg.dblUnitPrice;
                    }
                }
            });

            const threshold = getSafeNum(rule.intFOCPax);
            if (threshold > 0 && validNights >= threshold) {
                const freeNights =
                    (threshold - getSafeNum(rule.dblFOCGet)) * Math.floor(validNights / threshold);
                const totalRoomsSameType = matchedRooms
                    .filter((r) => upper(r.strItemTypeGUID) === key)
                    .reduce((s, r) => s + getSafeNum(r.qty), 0);

                if (freeNights > 0 && totalRoomsSameType > 0) {
                    const negQty = -1 * freeNights * totalRoomsSameType;
                    allMinstayCandidates.push({
                        strFocGUID: rule.strFocGUID,
                        intFOCTypeID: 2,
                        strName: `Stay ${rule.intFOCPax} nights pay ${rule.dblFOCGet} nights (${room.strItemTypeName})`,
                        intQuantity: negQty,
                        dblUnitPrice: lowestNightPrice,
                        dblTotalPrice: negQty * lowestNightPrice,
                        strItemTypeGUID: room.strItemTypeGUID,
                    });
                }
            }
        });
    });

    const hasConflict =
        allFocCandidates.some((f) => f.isNotCombinedFOC) && allMinstayCandidates.length > 0;

    if (!hasConflict || isBookNotMinstay === null) {
        return {
            focItems: [...allFocCandidates, ...allMinstayCandidates],
            hasConflict,
        };
    }

    return {
        focItems: isBookNotMinstay ? allFocCandidates : allMinstayCandidates,
        hasConflict,
    };
};

/** Ghép chuỗi GUID phụ thu theo định dạng backend yêu cầu: itemType!surcharge!sglDbl!qty# */
export const formatSurchargeGuidString = (
    itemTypeGuid: string,
    sglDblId: number,
    surcharges: CalculatedSurcharge[],
): string =>
    surcharges
        .filter((s) => s.isSelected && !s.isNA && s.intQuantity > 0)
        .map((s) => `${itemTypeGuid}!${s.strSurchargeDateGUID}!${sglDblId}!${s.intQuantity}#`)
        .join("");

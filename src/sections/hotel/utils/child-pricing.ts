import {
    addDays,
    diffDays,
    formatISODateOnly,
    getSafeNum,
    normalizeDateList,
    toStartOfDay,
    upper,
} from "./date-utils";
import type { PriceSegment, RoomPriceResult } from "./room-pricing";

/**
 * Tính giá trẻ em / giường phụ (Extra Bed) theo toàn bộ số đêm ở
 * - Nếu IsInput = true: lấy trực tiếp giá nhập tay theo mã độ tuổi (dblPriceChild{key})
 * - Ngược lại: tính theo giá người lớn chia đều và trừ phần trăm giảm giá (dblDiscountAmount)
 */
export const calculateChildPrice = (params: {
    itemTypeRow: any;
    childRaw: any;
    priceRows: any[];
    listDate: any[];
    mealIncludedTypeId?: number | null;
    defaultAdultCount?: number;
    checkIn: Date;
    checkOut: Date;
}): RoomPriceResult => {
    const {
        itemTypeRow,
        childRaw,
        priceRows,
        listDate,
        mealIncludedTypeId,
        defaultAdultCount = 1,
        checkIn,
        checkOut,
    } = params;

    const itemPrices = (priceRows || []).filter(
        (p) => upper(p?.strItemTypeGUID) === upper(itemTypeRow?.strItemTypeGUID),
    );

    if (!itemPrices.length) {
        return {
            unitPrice: 0,
            unitComPrice: 0,
            isGIT: false,
            isNA: true,
            minStayError: 0,
            maxStayError: 0,
            segments: [],
        };
    }

    const effectiveMealId =
        mealIncludedTypeId ?? itemPrices[0]?.intMealIncludedTypeID;
    const normalizedDates = normalizeDateList(listDate);
    const startDay = toStartOfDay(checkIn)!;
    const endDay = toStartOfDay(checkOut)!;
    const nightsCount = Math.max(diffDays(startDay, endDay), 1);

    const calcNightChildUnitPrice = (val: any): number => {
        if (childRaw?.IsInput) {
            return getSafeNum(val?.[`dblPriceChild${childRaw.intSupplierChildAgeKeyID}`]);
        }
        const adultDivisor = getSafeNum(itemTypeRow?.intNoAdultInPrice) || defaultAdultCount || 1;
        const discount = getSafeNum(childRaw?.dblDiscountAmount);
        return (getSafeNum(val?.dblPrice) / adultDivisor) * (1 - discount / 100);
    };

    if (!normalizedDates.length) {
        const val =
            itemPrices.find((p) => p?.intMealIncludedTypeID === effectiveMealId) ||
            itemPrices[0];
        const perNight = calcNightChildUnitPrice(val);
        return {
            unitPrice: perNight * nightsCount,
            unitComPrice: 0,
            currencyId: val?.intCurrencyID,
            isGIT: false,
            isNA: false,
            minStayError: 0,
            maxStayError: 0,
            segments: [
                {
                    intQuantity: nightsCount,
                    dblUnitPrice: perNight,
                    dblUnitComPrice: 0,
                    intCurrencyID: val?.intCurrencyID,
                    intMinimumStay: 1,
                    intMinimumStayMax: 9999,
                    dtmDateFrom: formatISODateOnly(startDay),
                    dtmDateTo: formatISODateOnly(addDays(startDay, nightsCount)),
                    strPriceSeasonGUID: val?.strPriceSeasonGUID,
                    isUse: true,
                },
            ],
        };
    }

    const segments: PriceSegment[] = [];
    let isNA = false;

    normalizedDates.forEach((night) => {
        const matched = itemPrices.filter(
            (p) =>
                upper(p?.strPriceSeasonGUID) === upper(night?.strPriceSeasonGUID) &&
                (effectiveMealId == null || p?.intMealIncludedTypeID === effectiveMealId),
        );
        if (!matched.length) {
            isNA = true;
            return;
        }
        const val = matched[0];
        const nightDate = toStartOfDay(night?.dtmDate);
        if (!nightDate) {
            isNA = true;
            return;
        }

        const dblUnitPriceItem = calcNightChildUnitPrice(val);
        const dtmDateFrom = formatISODateOnly(nightDate);
        const dtmDateTo = formatISODateOnly(addDays(nightDate, 1));

        const existing = segments.find(
            (seg) =>
                seg.dblUnitPrice === dblUnitPriceItem &&
                seg.dtmDateTo === dtmDateFrom &&
                seg.intMinimumStay === night.intMinimumStay &&
                seg.intMinimumStayMax === night.intMinimumStayMax,
        );

        if (existing) {
            existing.intQuantity += 1;
            existing.dtmDateTo = dtmDateTo;
        } else {
            segments.push({
                intQuantity: 1,
                dblUnitPrice: dblUnitPriceItem,
                dblUnitComPrice: 0,
                intCurrencyID: val?.intCurrencyID,
                intMinimumStay: night.intMinimumStay,
                intMinimumStayMax: night.intMinimumStayMax,
                dtmDateFrom,
                dtmDateTo,
                strPriceSeasonGUID: night.strPriceSeasonGUID,
            });
        }
    });

    if (isNA || !segments.length) {
        return {
            unitPrice: 0,
            unitComPrice: 0,
            isGIT: false,
            isNA: true,
            minStayError: 0,
            maxStayError: 0,
            segments: [],
        };
    }

    const validSegments = segments.filter(
        (seg) => seg.intMinimumStay <= seg.intQuantity && seg.intQuantity <= seg.intMinimumStayMax,
    );

    for (let i = 0; i < nightsCount; i += 1) {
        const d = addDays(startDay, i);
        const covering = validSegments.filter((seg) => {
            const segFrom = toStartOfDay(seg.dtmDateFrom)!;
            const segTo = toStartOfDay(seg.dtmDateTo)!;
            return d.getTime() >= segFrom.getTime() && d.getTime() < segTo.getTime();
        });
        if (covering.length) {
            const unused = covering.find((s) => !s.isUse);
            if (unused) unused.isUse = true;
        } else {
            isNA = true;
        }
    }

    if (isNA) {
        return {
            unitPrice: 0,
            unitComPrice: 0,
            isGIT: false,
            isNA: true,
            minStayError: 0,
            maxStayError: 0,
            segments: [],
        };
    }

    const usedSegments = validSegments.filter((s) => s.isUse);
    let unitPrice = 0;
    usedSegments.forEach((seg) => {
        unitPrice += seg.intQuantity * seg.dblUnitPrice;
    });

    return {
        unitPrice,
        unitComPrice: 0,
        currencyId: usedSegments[0]?.intCurrencyID,
        isGIT: false,
        isNA: false,
        minStayError: 0,
        maxStayError: 0,
        segments: usedSegments,
    };
};

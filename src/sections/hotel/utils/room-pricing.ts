import {
    addDays,
    diffDays,
    formatISODateOnly,
    getSafeNum,
    isDateInRange,
    normalizeDateList,
    toStartOfDay,
    upper,
} from "./date-utils";

export interface PriceSegment {
    intQuantity: number;
    dblUnitPrice: number;
    dblUnitComPrice: number;
    intCurrencyID?: number;
    intMinimumStay: number;
    intMinimumStayMax: number;
    dtmDateFrom: string;
    dtmDateTo: string;
    strPriceSeasonGUID?: string;
    isUse?: boolean;
    intMinErr?: number;
    intMaxErr?: number;
}

export interface RoomPriceResult {
    unitPrice: number;
    unitComPrice: number;
    currencyId?: number;
    isGIT: boolean;
    isNA: boolean;
    minStayError: number;
    maxStayError: number;
    segments: PriceSegment[];
}

/**
 * Phân loại kiểu giường (SGL / TPL / DBL) khớp với logic hệ thống cũ
 */
const resolveBedCategory = (roomRaw: any): "SGL" | "TPL" | "DBL" => {
    const code = String(roomRaw?.strSglDblCode || "").trim().toLowerCase();
    if (code === "sgl") return "SGL";
    if (code === "tpl") return "TPL";
    if (code === "dbl" || code === "twn" || code.includes("st")) return "DBL";

    const id = Number(roomRaw?.intSglDblID);
    if (id === 2) return "SGL";
    if (id === 15) return "TPL";
    return "DBL";
};

/**
 * Tính số người lớn tiêu chuẩn cho 1 loại phòng (dựa theo IsSuite hoặc intSglDblID)
 */
export const getAdultsPerRoom = (roomRaw: any, itemTypeRow: any): number => {
    if (itemTypeRow?.IsSuite && Number(itemTypeRow?.intNoAdultInPrice) > 0) {
        return Number(itemTypeRow.intNoAdultInPrice);
    }

    const id = Number(roomRaw?.intSglDblID);
    if (id === 1 || id === 4) return 2; // Double / Twin
    if (id === 2) return 1; // Single
    if (id === 15) return 3; // Triple

    const name = String(roomRaw?.strSglDblName || "").toLowerCase();
    if (name.includes("double") || name.includes("twin")) return 2;
    if (name.includes("triple") || name.includes("3 pax")) return 3;
    if (name.includes("single")) return 1;
    if (name.includes("extra bed")) return 1;
    return 0;
};

/**
 * Tính giá phòng cho toàn bộ số đêm ở (hỗ trợ nhiều mùa giá, loại bữa ăn, giá đoàn GIT, min/max stay)
 */
export const calculateRoomPrice = (params: {
    itemTypeRow: any;
    roomRaw: any;
    priceRows: any[];
    listDate: any[];
    focList: any[];
    totalRoomsInRow: number;
    mealIncludedTypeId?: number | null;
    checkIn: Date;
    checkOut: Date;
}): RoomPriceResult => {
    const {
        itemTypeRow,
        roomRaw,
        priceRows,
        listDate,
        focList,
        totalRoomsInRow,
        mealIncludedTypeId,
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
    const gitRules = (focList || []).filter((f) => Number(f?.intFOCTypeID) === 3);
    const normalizedDates = normalizeDateList(listDate);
    const bedCategory = resolveBedCategory(roomRaw);

    const startDay = toStartOfDay(checkIn)!;
    const endDay = toStartOfDay(checkOut)!;
    const nightsCount = Math.max(diffDays(startDay, endDay), 1);

    // Dự phòng khi backend không trả về chi tiết từng đêm (spbData[1])
    if (!normalizedDates.length) {
        const val =
            itemPrices.find((p) => p?.intMealIncludedTypeID === effectiveMealId) ||
            itemPrices[0];
        const isGIT = gitRules.some(
            (r) =>
                totalRoomsInRow >= getSafeNum(r?.intFOCPax) &&
                isDateInRange(startDay, toStartOfDay(r?.dtmDateFrom), toStartOfDay(r?.dtmDateTo)),
        );
        let perNight = 0;
        let perNightCom = 0;
        if (bedCategory === "SGL") {
            perNight = getSafeNum(isGIT ? val.dblGITPriceSGL : val.dblPriceSGL) || getSafeNum(isGIT ? val.dblGITPrice : val.dblPrice);
            perNightCom = getSafeNum(isGIT ? val.dblComGITPriceSGL : val.dblComPriceSGL);
        } else if (bedCategory === "TPL") {
            perNight = getSafeNum(isGIT ? val.dblGITPriceTPL : val.dblPriceTPL) || getSafeNum(isGIT ? val.dblGITPrice : val.dblPrice);
            perNightCom = getSafeNum(isGIT ? val.dblComGITPriceTPL : val.dblComPriceTPL);
        } else {
            perNight = getSafeNum(isGIT ? val.dblGITPrice : val.dblPrice);
            perNightCom = getSafeNum(isGIT ? val.dblComGITPrice : val.dblComPrice);
        }
        return {
            unitPrice: perNight * nightsCount,
            unitComPrice: perNightCom * nightsCount,
            currencyId: val?.intCurrencyID,
            isGIT,
            isNA: perNight <= 0,
            minStayError: 0,
            maxStayError: 0,
            segments: [
                {
                    intQuantity: nightsCount,
                    dblUnitPrice: perNight,
                    dblUnitComPrice: perNightCom,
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
    let isGIT = false;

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
        const isGITNight =
            !!nightDate &&
            gitRules.some(
                (r) =>
                    totalRoomsInRow >= getSafeNum(r?.intFOCPax) &&
                    isDateInRange(nightDate, toStartOfDay(r?.dtmDateFrom), toStartOfDay(r?.dtmDateTo)),
            );

        if (isGITNight) isGIT = true;

        let dblUnitPriceItem = 0;
        let dblUnitComPriceItem = 0;

        if (bedCategory === "SGL") {
            dblUnitPriceItem = getSafeNum(isGITNight ? val.dblGITPriceSGL : val.dblPriceSGL);
            dblUnitComPriceItem = getSafeNum(isGITNight ? val.dblComGITPriceSGL : val.dblComPriceSGL);
        } else if (bedCategory === "TPL") {
            dblUnitPriceItem = getSafeNum(isGITNight ? val.dblGITPriceTPL : val.dblPriceTPL);
            dblUnitComPriceItem = getSafeNum(isGITNight ? val.dblComGITPriceTPL : val.dblComPriceTPL);
        } else {
            dblUnitPriceItem = getSafeNum(isGITNight ? val.dblGITPrice : val.dblPrice);
            dblUnitComPriceItem = getSafeNum(isGITNight ? val.dblComGITPrice : val.dblComPrice);
        }

        if (!nightDate) {
            isNA = true;
            return;
        }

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
                dblUnitComPrice: dblUnitComPriceItem,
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
            isGIT,
            isNA: true,
            minStayError: 0,
            maxStayError: 0,
            segments: [],
        };
    }

    // Kiểm tra điều kiện số đêm tối thiểu/tối đa (min/max stay) và độ phủ tất cả các đêm ở
    segments.forEach((seg) => {
        seg.intMinErr = seg.intQuantity < seg.intMinimumStay ? seg.intMinimumStay : 0;
        seg.intMaxErr = seg.intQuantity > seg.intMinimumStayMax ? seg.intMinimumStayMax : 0;
    });

    let minStayError = 0;
    let maxStayError = 0;

    for (let i = 0; i < nightsCount; i += 1) {
        const d = addDays(startDay, i);
        const covering = segments.filter((seg) => {
            const segFrom = toStartOfDay(seg.dtmDateFrom)!;
            const segTo = toStartOfDay(seg.dtmDateTo)!;
            return d.getTime() >= segFrom.getTime() && d.getTime() < segTo.getTime();
        });
        const valid = covering.filter((seg) => !seg.intMinErr && !seg.intMaxErr);
        if (valid.length) {
            const unused = valid.find((seg) => !seg.isUse);
            if (unused) unused.isUse = true;
        } else {
            covering.forEach((seg) => {
                if (seg.intMinErr && minStayError < seg.intMinErr) {
                    minStayError = seg.intMinErr;
                }
                if (seg.intMaxErr && (!maxStayError || maxStayError > seg.intMaxErr)) {
                    maxStayError = seg.intMaxErr;
                }
            });
            isNA = true;
        }
    }

    if (isNA) {
        return {
            unitPrice: 0,
            unitComPrice: 0,
            isGIT,
            isNA: true,
            minStayError,
            maxStayError,
            segments: [],
        };
    }

    const usedSegments = segments.filter((s) => s.isUse);
    let unitPrice = 0;
    let unitComPrice = 0;
    usedSegments.forEach((seg) => {
        unitPrice += seg.intQuantity * seg.dblUnitPrice;
        unitComPrice += seg.intQuantity * seg.dblUnitComPrice;
    });

    return {
        unitPrice,
        unitComPrice,
        currencyId: usedSegments[0]?.intCurrencyID,
        isGIT,
        isNA: false,
        minStayError: 0,
        maxStayError: 0,
        segments: usedSegments,
    };
};

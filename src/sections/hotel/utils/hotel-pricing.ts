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
    intQuantity: number; // Negative value representing discount units
    dblUnitPrice: number;
    dblTotalPrice: number;
    intCurrencyID?: number;
    isNotCombinedFOC?: boolean;
    strItemTypeGUID?: string;
}

const MS_PER_DAY = 24 * 60 * 60 * 1000;

export const toStartOfDay = (input: string | Date | null | undefined): Date | null => {
    if (!input) return null;
    const d = input instanceof Date ? new Date(input.getTime()) : new Date(input);
    if (Number.isNaN(d.getTime())) return null;
    return new Date(d.getFullYear(), d.getMonth(), d.getDate());
};

export const addDays = (date: Date, days: number): Date => {
    const next = new Date(date.getTime());
    next.setDate(next.getDate() + days);
    return next;
};

export const diffDays = (from: Date, to: Date): number => {
    const start = toStartOfDay(from);
    const end = toStartOfDay(to);
    if (!start || !end) return 0;
    return Math.round((end.getTime() - start.getTime()) / MS_PER_DAY);
};

export const formatISODateOnly = (date: Date): string => {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
};

export const formatDisplayDate = (input: string | Date | null | undefined): string => {
    const d = toStartOfDay(input);
    if (!d) return "";
    const day = String(d.getDate()).padStart(2, "0");
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const year = d.getFullYear();
    return `${day}/${month}/${year}`;
};

const upper = (val?: string | null) => (val || "").toUpperCase();

const getSafeNum = (v: unknown): number => {
    if (typeof v === "number" && !Number.isNaN(v)) return v;
    const parsed = Number(v);
    return Number.isNaN(parsed) ? 0 : parsed;
};

const isDateInRange = (target: Date, from: Date | null, to: Date | null): boolean => {
    if (!from || !to) return false;
    return target.getTime() >= from.getTime() && target.getTime() <= to.getTime();
};

/**
 * Determine room bed type category matching legacy module-detail.js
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
 * Calculate adult count for a single room type based on legacy rules (IsSuite / intSglDblID)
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
 * Normalize stay nights array from spbData[1]
 */
const normalizeDateList = (listDate: any[]): any[] =>
    (listDate || []).map((d) => ({
        ...d,
        intMinimumStay: getSafeNum(d?.intMinimumStay) || 1,
        intMinimumStayMax:
            getSafeNum(d?.intMinimumStayMax) > 999 || !d?.intMinimumStayMax
                ? 9999
                : getSafeNum(d.intMinimumStayMax),
    }));

/**
 * Calculate room price per room across all nights (supports multi-season, meal type, GIT, min/max stay)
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

    // Fallback if backend did not return date breakdown (spbData[1])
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

    // Validate minimum & maximum stay per segment and coverage of every night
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

/**
 * Calculate child / extra-bed price across all nights (matches legacy IsInput + discount% formula)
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

/**
 * Calculate surcharges intersecting [checkIn, checkOut - 1]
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
 * Calculate FOC (Type 1: Room/Pax FOC) & Min-stay (Type 2: Stay X Pay Y) discounts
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

    // Type 1: Room / Pax FOC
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

    // Type 2: Min-stay (Stay X nights pay Y nights)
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

export const formatSurchargeGuidString = (
    itemTypeGuid: string,
    sglDblId: number,
    surcharges: CalculatedSurcharge[],
): string =>
    surcharges
        .filter((s) => s.isSelected && !s.isNA && s.intQuantity > 0)
        .map((s) => `${itemTypeGuid}!${s.strSurchargeDateGUID}!${sglDblId}!${s.intQuantity}#`)
        .join("");

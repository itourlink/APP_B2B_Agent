// File tổng hợp export từ các file tính giá con (giữ tương thích cho các import cũ)
export {
    toStartOfDay,
    addDays,
    diffDays,
    formatISODateOnly,
    toUtcMidnightIso,
    formatDisplayDate,
} from "./date-utils";

export {
    getAdultsPerRoom,
    calculateRoomPrice,
    type PriceSegment,
    type RoomPriceResult,
} from "./room-pricing";

export { calculateChildPrice } from "./child-pricing";

export {
    calculateSurcharges,
    calculateFOCList,
    formatSurchargeGuidString,
    type CalculatedSurcharge,
    type CalculatedFOC,
} from "./surcharge-foc";

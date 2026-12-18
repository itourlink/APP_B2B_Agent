/**
 * Các hàm tiện ích xử lý ngày check-in / check-out và chuẩn hóa dữ liệu số/chuỗi cho module Hotel
 */

const MS_PER_DAY = 24 * 60 * 60 * 1000;

/** Đưa ngày về 00:00:00 theo giờ local (tránh lệch giờ khi so sánh ngày) */
export const toStartOfDay = (input: string | Date | null | undefined): Date | null => {
    if (!input) return null;
    const d = input instanceof Date ? new Date(input.getTime()) : new Date(input);
    if (Number.isNaN(d.getTime())) return null;
    return new Date(d.getFullYear(), d.getMonth(), d.getDate());
};

/** Cộng/trừ số ngày từ một mốc ngày */
export const addDays = (date: Date, days: number): Date => {
    const next = new Date(date.getTime());
    next.setDate(next.getDate() + days);
    return next;
};

/** Tính số đêm giữa 2 mốc ngày */
export const diffDays = (from: Date, to: Date): number => {
    const start = toStartOfDay(from);
    const end = toStartOfDay(to);
    if (!start || !end) return 0;
    return Math.round((end.getTime() - start.getTime()) / MS_PER_DAY);
};

/** Format ngày dạng YYYY-MM-DD (dùng để ghép ISO gửi API không bị lệch múi giờ UTC+7) */
export const formatISODateOnly = (date: Date): string => {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
};

/** Convert date input to UTC midnight ISO string (YYYY-MM-DDT00:00:00.000Z) without timezone shift */
export const toUtcMidnightIso = (input: string | Date | null | undefined): string | null => {
    if (!input) return null;
    if (typeof input === "string") {
        const match = input.match(/^(\d{4}-\d{2}-\d{2})(?:$|T00:00:00(?:\.000)?Z$)/);
        if (match) return `${match[1]}T00:00:00.000Z`;
    }
    const d = input instanceof Date ? input : new Date(input);
    if (Number.isNaN(d.getTime())) return null;
    return `${formatISODateOnly(d)}T00:00:00.000Z`;
};

/** Format ngày hiển thị UI dạng DD/MM/YYYY */
export const formatDisplayDate = (input: string | Date | null | undefined): string => {
    const d = toStartOfDay(input);
    if (!d) return "";
    const day = String(d.getDate()).padStart(2, "0");
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const year = d.getFullYear();
    return `${day}/${month}/${year}`;
};

export const upper = (val?: string | null) => (val || "").toUpperCase();

export const getSafeNum = (v: unknown): number => {
    if (typeof v === "number" && !Number.isNaN(v)) return v;
    const parsed = Number(v);
    return Number.isNaN(parsed) ? 0 : parsed;
};

export const isDateInRange = (target: Date, from: Date | null, to: Date | null): boolean => {
    if (!from || !to) return false;
    return target.getTime() >= from.getTime() && target.getTime() <= to.getTime();
};

/** Chuẩn hóa danh sách đêm lưu trú từ spbData[1] (gán mặc định min/max stay) */
export const normalizeDateList = (listDate: any[]): any[] =>
    (listDate || []).map((d) => ({
        ...d,
        intMinimumStay: getSafeNum(d?.intMinimumStay) || 1,
        intMinimumStayMax:
            getSafeNum(d?.intMinimumStayMax) > 999 || !d?.intMinimumStayMax
                ? 9999
                : getSafeNum(d.intMinimumStayMax),
    }));

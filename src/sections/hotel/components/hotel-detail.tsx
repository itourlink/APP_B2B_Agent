import { useEffect, useMemo, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Home } from "lucide-react";
import { useTranslate } from "@/locales";
import { paths } from "@/routes/paths";
import HotelSearch from "./hotel-search";
import BookingHotelPopup from "./booking-hotel-popup";
import BookingHotelCartPopup from "./booking-hotel-cart-popup";
import BookingHotelRequestPopup from "./booking-hotel-request-popup";
import { useHotelDetailData } from "./detail/use-hotel-detail-data";
import HotelHeroGallery from "./detail/hotel-hero-gallery";
import HotelRoomTable from "./detail/hotel-room-table";
import HotelPoliciesSection from "./detail/hotel-policies-section";
import { addDays, toStartOfDay } from "../utils/hotel-pricing";

type DateRange = {
    start: Date | null;
    end: Date | null;
};

/**
 * Trang Chi tiết khách sạn (file điều phối chính):
 * - Quản lý ngày check-in/check-out từ URL & thanh tìm kiếm
 * - Gọi useHotelDetailData để lấy toàn bộ dữ liệu API
 * - Lắp ghép 3 khối giao diện (HeroGallery, RoomTable, PoliciesSection) và 3 popup đặt phòng
 */
const HotelDetail = () => {
    const { t } = useTranslate("hotel");
    const location = useLocation();

    const searchParams = useMemo(
        () => new URLSearchParams(location.search),
        [location.search],
    );
    const company = searchParams.get("company") || "";
    const itemFromState = location?.state?.item;
    const supplierGuid =
        itemFromState?.strSupplierGUID || searchParams.get("hotelId") || null;

    const defaultDates = useMemo(() => {
        const start = toStartOfDay(new Date())!;
        const end = addDays(start, 1);
        return { start, end };
    }, []);

    const [dateBooking, setDateBooking] = useState<DateRange>({
        start: defaultDates.start,
        end: defaultDates.end,
    });
    const [searchDate, setSearchDate] = useState<DateRange>({
        start: defaultDates.start,
        end: defaultDates.end,
    });
    const [selectedHostGuid, setSelectedHostGuid] = useState<string | null>(
        null,
    );
    const [selectedPriceListGUID, setSelectedPriceListGUID] = useState<
        string | null
    >(null);

    // Trạng thái mở 3 popup đặt phòng (Đặt ngay, Thêm giỏ hàng, Gửi yêu cầu)
    const [bookingData, setBookingData] = useState<any | null>(null);
    const [openBooking, setOpenBooking] = useState(false);
    const [bookingCartData, setBookingCartData] = useState<any | null>(null);
    const [openBookingCart, setOpenBookingCart] = useState(false);
    const [requestData, setRequestData] = useState<any | null>(null);
    const [openRequest, setOpenRequest] = useState(false);

    // Đọc lại ngày nhận/trả phòng từ query params trên URL khi vào trang
    useEffect(() => {
        const raw = searchParams.get("hotelSearchState");
        const checkInParam = searchParams.get("checkIn");
        const checkOutParam = searchParams.get("checkOut");

        let parsedStart: Date | null = null;
        let parsedEnd: Date | null = null;

        if (raw) {
            try {
                const parsed = JSON.parse(raw);
                if (parsed?.filters?.start) {
                    parsedStart = toStartOfDay(parsed.filters.start);
                }
                if (parsed?.filters?.end) {
                    parsedEnd = toStartOfDay(parsed.filters.end);
                }
            } catch {
                // ignore malformed state
            }
        }

        if (!parsedStart && checkInParam)
            parsedStart = toStartOfDay(checkInParam);
        if (!parsedEnd && checkOutParam)
            parsedEnd = toStartOfDay(checkOutParam);

        const start =
            parsedStart && parsedStart.getTime() >= defaultDates.start.getTime()
                ? parsedStart
                : defaultDates.start;
        const end =
            parsedEnd && parsedEnd.getTime() > start.getTime()
                ? parsedEnd
                : addDays(start, 1);

        setDateBooking({ start, end });
        setSearchDate({ start, end });
    }, [searchParams, defaultDates]);

    const effectiveCheckIn = searchDate.start || defaultDates.start;
    const effectiveCheckOut =
        searchDate.end && searchDate.end.getTime() > effectiveCheckIn.getTime()
            ? searchDate.end
            : addDays(effectiveCheckIn, 1);

    const {
        hotel,
        hotelLoading,
        hotelError,
        ibgLoading,
        ibgError,
        agentHostList,
        activeHost,
        effectiveCompanyOwnerGUID,
        strPriceLevelGUID,
        strPriceListGUID,
        pplfcList,
        ibgDataMain,
        ibgDataDetail,
        ibgDataDetailChild,
        priceRows,
        listDate,
        focData,
        gitRule,
        hotelGalleryUrls,
        getRoomImages,
        promotionPolicies,
        surchargePolicies,
        childPolicies,
        nonInstantPaymentTerms,
        cancellationPolicyData,
        includedList,
        exclusionsList,
        checkInIso,
        checkOutIso,
    } = useHotelDetailData({
        supplierGuid,
        effectiveCheckIn,
        effectiveCheckOut,
        selectedHostGuid,
        selectedPriceListGUID,
    });

    if (hotelLoading || ibgLoading) {
        return (
            <div className="p-10 animate-pulse">
                <div className="h-8 w-1/3 bg-gray-200 rounded mb-4" />
                <div className="h-4 w-1/4 bg-gray-200 rounded mb-6" />
                <div className="grid lg:grid-cols-3 gap-8">
                    <div className="lg:col-span-2 space-y-6">
                        <div className="h-[500px] bg-gray-200 rounded-2xl" />
                    </div>
                    <div className="h-[300px] bg-gray-200 rounded-2xl" />
                </div>
                <div className="mt-8 h-[300px] bg-gray-200 rounded-2xl" />
            </div>
        );
    }

    if (hotelError || ibgError) {
        return (
            <div className="p-10 text-center text-red-500">
                {t("loadHotelDetailFailed")}
            </div>
        );
    }

    if (Object.keys(hotel).length === 0) {
        return (
            <div className="min-h-[60vh] flex items-center justify-center">
                <div className="text-center">
                    <h2 className="text-2xl font-bold text-slate-700 mb-2">
                        {t("hotelNotFound")}
                    </h2>
                    <p className="text-slate-500">{t("hotelNotFoundDesc")}</p>
                </div>
            </div>
        );
    }

    return (
        <div className="bg-slate-50 min-h-screen py-10 px-6">
            <div className="sticky top-30 mt-[-50px] z-[49]">
                <HotelSearch
                    initialHotel={itemFromState || hotel}
                    onDateBookingChange={setDateBooking}
                    onSearch={(date) => setSearchDate(date)}
                />
            </div>

            {/* THANH ĐIỀU HƯỚNG BREADCRUMB */}
            <div className="max-w-7xl mx-auto mt-10 mb-6">
                <nav className="flex items-center gap-2 text-sm text-slate-500 bg-white border border-slate-200 rounded-xl px-4 py-3 shadow-sm">
                    <Link
                        to={`${paths.shop.hotel.list}?company=${company}`}
                        className="flex items-center text-slate-400 hover:text-[#2566b0] transition-colors"
                    >
                        <Home size={20} />
                    </Link>
                    <span className="text-slate-400">&gt;</span>
                    <span className="text-slate-600 font-medium line-clamp-1">
                        {hotel?.strSupplierName || t("hotelDetail")}
                    </span>
                </nav>
            </div>

            <div className="max-w-7xl mx-auto space-y-8 bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
                <HotelHeroGallery
                    hotel={hotel}
                    hotelGalleryUrls={hotelGalleryUrls}
                />

                <HotelRoomTable
                    hotel={hotel}
                    supplierGuid={supplierGuid}
                    agentHostList={agentHostList}
                    activeHost={activeHost}
                    effectiveCompanyOwnerGUID={effectiveCompanyOwnerGUID}
                    strPriceLevelGUID={strPriceLevelGUID}
                    strPriceListGUID={strPriceListGUID}
                    pplfcList={pplfcList}
                    ibgDataMain={ibgDataMain}
                    ibgDataDetail={ibgDataDetail}
                    ibgDataDetailChild={ibgDataDetailChild}
                    ibgLoading={ibgLoading}
                    priceRows={priceRows}
                    listDate={listDate}
                    focData={focData}
                    gitRule={gitRule}
                    promotionPolicies={promotionPolicies}
                    surchargePolicies={surchargePolicies}
                    effectiveCheckIn={effectiveCheckIn}
                    effectiveCheckOut={effectiveCheckOut}
                    checkInIso={checkInIso}
                    checkOutIso={checkOutIso}
                    getRoomImages={getRoomImages}
                    onSelectHost={setSelectedHostGuid}
                    onSelectPriceList={setSelectedPriceListGUID}
                    onBookNow={(displayData) => {
                        setBookingData(displayData);
                        setOpenBooking(true);
                    }}
                    onAddToCart={(built) => {
                        setBookingCartData(built);
                        setOpenBookingCart(true);
                    }}
                    onSendRequest={(built) => {
                        setRequestData(built);
                        setOpenRequest(true);
                    }}
                />

                <HotelPoliciesSection
                    hotel={hotel}
                    childPolicies={childPolicies}
                    includedList={includedList}
                    exclusionsList={exclusionsList}
                    nonInstantPaymentTerms={nonInstantPaymentTerms}
                    cancellationPolicyData={cancellationPolicyData}
                    effectiveCheckIn={effectiveCheckIn}
                />
            </div>

            <BookingHotelPopup
                open={openBooking}
                data={bookingData}
                onClose={() => setOpenBooking(false)}
                focData={focData}
                listDate={listDate}
                dateBooking={dateBooking}
            />

            <BookingHotelCartPopup
                open={openBookingCart}
                data={bookingCartData}
                onClose={() => setOpenBookingCart(false)}
                focData={focData}
                listDate={listDate}
            />

            <BookingHotelRequestPopup
                open={openRequest}
                data={requestData}
                onClose={() => setOpenRequest(false)}
                focData={focData}
                listDate={listDate}
            />
        </div>
    );
};

export default HotelDetail;

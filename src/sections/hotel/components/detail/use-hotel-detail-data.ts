import { useMemo } from "react";
import {
    useListHotel,
    useListHotelGetPriceUID,
    useListItemByAgent,
    useListPolicyNotes,
    useListPriceListForCompany,
    useListSupplierCancellationPolicy,
    useListSupplierImageFile,
    useListSupplierPriceByAgent,
} from "@/hooks/actions/useHotel";
import {
    useListFOC,
    useListSupplierPaymentTerm,
} from "@/hooks/actions/useBooking";
import { useListCompanyOwner } from "@/hooks/actions/useCompanyOwner";
import { getUrlImage } from "@/utils/format-image";
import imgDefault from "@/assets/images/default-image.jpg";
import { addDays, formatISODateOnly } from "../../utils/hotel-pricing";

/** Làm sạch giá trị chuỗi từ API (loại bỏ null, {}, rỗng, hoặc "---" do XML-to-JSON trả về) */
export const cleanStr = (value: any): string | null => {
    if (typeof value !== "string") return null;
    const trimmed = value.trim();
    return trimmed && trimmed !== "---" ? trimmed : null;
};

interface UseHotelDetailDataParams {
    supplierGuid: string | null;
    effectiveCheckIn: Date;
    effectiveCheckOut: Date;
    selectedHostGuid: string | null;
    selectedPriceListGUID: string | null;
}

const parseHtmlBulletList = (raw: unknown): string[] =>
    typeof raw === "string"
        ? raw
              .replace(/<\/p>/g, "")
              .split("<p>")
              .filter(Boolean)
              .map((item: string) => item.replace(/^\s*-\s*/, ""))
        : [];

export const useHotelDetailData = ({
    supplierGuid,
    effectiveCheckIn,
    effectiveCheckOut,
    selectedHostGuid,
    selectedPriceListGUID,
}: UseHotelDetailDataParams) => {
    const { coData } = useListCompanyOwner();

    const checkInIso = `${formatISODateOnly(effectiveCheckIn)}T00:00:00.000Z`;
    const checkOutIso = `${formatISODateOnly(effectiveCheckOut)}T00:00:00.000Z`;
    const policyToIso = `${formatISODateOnly(addDays(effectiveCheckOut, -1))}T00:00:00.000Z`;

    const hotelFilters = useMemo(
        () => ({
            page: 1,
            pageSize: 1,
            strSupplierGUID: supplierGuid,
            dtmFilterCheckIn: checkInIso,
            tblsReturn: "[0][1]",
        }),
        [supplierGuid, checkInIso],
    );

    // 1. Lấy thông tin khách sạn, danh sách nhà cung cấp (Agent Host) và ảnh gallery
    const { hotelData, hotelLoading, hotelError } = useListHotel(hotelFilters);
    const {
        hotelData: hotelGetPriceData,
        hotelLoading: hotelGetPriceLoading,
    } = useListHotelGetPriceUID(hotelFilters);
    const { imageFilesData } = useListSupplierImageFile({
        strSupplierGUID: supplierGuid,
    });

    const hotel = hotelData?.[0] ?? {};
    const agentHostList: any[] = hotelGetPriceData?.[1] ?? [];

    // 2. Xác định Agent Host đang chọn và bảng giá theo thị trường (Market / Price List)
    const activeHost = useMemo(() => {
        if (!agentHostList.length) return null;
        if (selectedHostGuid) {
            const found = agentHostList.find(
                (h) =>
                    (h?.strCompanyOwnerGUID || "").toUpperCase() ===
                    selectedHostGuid.toUpperCase(),
            );
            if (found) return found;
        }
        if (coData?.strCompanyGUID) {
            const currentShopHost = agentHostList.find(
                (h) =>
                    (h?.strCompanyOwnerGUID || "").toUpperCase() ===
                    String(coData.strCompanyGUID).toUpperCase(),
            );
            if (currentShopHost) return currentShopHost;
        }
        return agentHostList[0];
    }, [agentHostList, selectedHostGuid, coData?.strCompanyGUID]);

    const effectiveCompanyOwnerGUID =
        cleanStr(activeHost?.strCompanyOwnerGUID) ||
        cleanStr(coData?.strCompanyGUID) ||
        null;
    const strPriceLevelGUID =
        cleanStr(activeHost?.strPriceLevelGUID) ||
        cleanStr(coData?.strPriceLevelGUID) ||
        null;

    const { pplfcList, pplfcData, pplfcLoading } = useListPriceListForCompany({
        strSupplierGUID: supplierGuid,
        strCompanyGUID: effectiveCompanyOwnerGUID,
    });

    const strPriceListGUID = useMemo(() => {
        if (
            selectedPriceListGUID &&
            pplfcList.some(
                (m: any) => m?.strPriceListGUID === selectedPriceListGUID,
            )
        ) {
            return selectedPriceListGUID;
        }
        return (
            cleanStr(pplfcList?.[0]?.strPriceListGUID) ||
            cleanStr(pplfcData?.strPriceListGUID) ||
            null
        );
    }, [selectedPriceListGUID, pplfcList, pplfcData]);

    // 3. Lấy danh sách hạng phòng và bảng giá phòng (chờ có đủ host + priceList rồi mới gọi)
    const { ibgData, ibgLoading, ibgError } = useListItemByAgent({
        strSupplierGUID: supplierGuid,
        strCompanyOwnerGUID: effectiveCompanyOwnerGUID,
    });

    const isPricingReady = !hotelGetPriceLoading && !pplfcLoading;

    const { spbData } = useListSupplierPriceByAgent(
        {
            strSupplierGUID: supplierGuid,
            strPriceListGUID,
            strPriceLevelGUID,
            strCompanyOwnerGUID: effectiveCompanyOwnerGUID,
            dtmFilterCheckIn: checkInIso,
            dtmFilterCheckOut: checkOutIso,
        },
        isPricingReady,
    );

    // 4. Lấy ghi chú chính sách, FOC, điều khoản thanh toán và chính sách hủy phòng
    const { policyNotesData } = useListPolicyNotes({
        strSupplierGUID: supplierGuid || undefined,
        strCompanyGUID: effectiveCompanyOwnerGUID,
        dtmFilterDateTravelFrom: checkInIso,
        dtmFilterDateTravelTo: policyToIso,
    });

    const { focData } = useListFOC(
        {
            strSupplierGUID: supplierGuid || undefined,
            strCompanyGUID: effectiveCompanyOwnerGUID,
            strPriceListGUID: strPriceListGUID || null,
            dtmFilterDateFrom: checkInIso,
            dtmFilterDateTo: checkOutIso,
        },
        isPricingReady,
    );

    const { supPaytermData } = useListSupplierPaymentTerm({
        strSupplierGUID: supplierGuid || undefined,
        strCompanyGUID: effectiveCompanyOwnerGUID,
        dtmCheckInDate: checkInIso,
        intProductIDForBook: 1,
    });

    const { cancellationPolicyData } = useListSupplierCancellationPolicy({
        strSupplierGUID: supplierGuid,
        strCompanyGUID: effectiveCompanyOwnerGUID,
        dtmCheckInDate: checkInIso,
        intProductIDForBook: 1,
    });

    const ibgDataMain: any[] = ibgData?.[0] ?? [];
    const ibgDataDetail: any[] = ibgData?.[1] ?? [];
    const ibgDataDetailChild: any[] = ibgData?.[3] ?? [];
    const priceRows: any[] = spbData?.[0] ?? [];
    const listDate: any[] = spbData?.[1] ?? [];

    const gitRule = useMemo(
        () => (focData || []).find((f: any) => Number(f?.intFOCTypeID) === 3),
        [focData],
    );

    // 5. Tổng hợp danh sách ảnh khách sạn và ảnh theo từng hạng phòng
    const hotelGalleryUrls = useMemo(() => {
        const urls: string[] = [];
        const mainImg = cleanStr(hotel?.strSupplierImage);
        if (mainImg) {
            urls.push(getUrlImage(mainImg));
        }
        (imageFilesData || []).forEach((img: any) => {
            const fileLink = cleanStr(img?.strSupplierImageFileLink);
            if (fileLink) {
                const url = getUrlImage(fileLink);
                if (url && !urls.includes(url)) urls.push(url);
            }
        });
        return urls.length ? urls : [imgDefault];
    }, [hotel?.strSupplierImage, imageFilesData]);

    const getRoomImages = (itemTypeGuid: string): string[] => {
        const targetGuid =
            typeof itemTypeGuid === "string" ? itemTypeGuid.toUpperCase() : "";
        const matched = (imageFilesData || [])
            .filter((img: any) => {
                const imgItemGuid = cleanStr(img?.strItemTypeGUID);
                const fileLink = cleanStr(img?.strSupplierImageFileLink);
                return (
                    Boolean(imgItemGuid) &&
                    imgItemGuid!.toUpperCase() === targetGuid &&
                    Boolean(fileLink)
                );
            })
            .map((img: any) =>
                getUrlImage(cleanStr(img?.strSupplierImageFileLink) || ""),
            );
        if (matched.length) return matched;
        const mainImg = cleanStr(hotel?.strSupplierImage);
        if (mainImg) {
            return [getUrlImage(mainImg)];
        }
        return [imgDefault];
    };

    // 6. Tách chính sách theo loại: 1 = Khuyến mãi, 2 = Phụ thu, 3 = Trẻ em
    const promotionPolicies = useMemo(
        () =>
            (policyNotesData || []).filter(
                (p: any) => Number(p?.intPolicyTypeID) === 1,
            ),
        [policyNotesData],
    );
    const surchargePolicies = useMemo(
        () =>
            (policyNotesData || []).filter(
                (p: any) => Number(p?.intPolicyTypeID) === 2,
            ),
        [policyNotesData],
    );
    const childPolicies = useMemo(
        () =>
            (policyNotesData || []).filter(
                (p: any) => Number(p?.intPolicyTypeID) === 3,
            ),
        [policyNotesData],
    );
    const nonInstantPaymentTerms = useMemo(
        () => (supPaytermData || []).filter((p: any) => !p?.IsInstantTerm),
        [supPaytermData],
    );
    const includedList = useMemo(
        () => parseHtmlBulletList(hotel?.strInclude || hotel?.strIncluded),
        [hotel?.strInclude, hotel?.strIncluded],
    );
    const exclusionsList = useMemo(
        () => parseHtmlBulletList(hotel?.strExclude || hotel?.strExcluded),
        [hotel?.strExclude, hotel?.strExcluded],
    );

    return {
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
    };
};

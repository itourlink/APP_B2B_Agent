import { TableCore, type ColumnDef } from "@/components/table/table-core";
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
import { useUser } from "@/hooks/actions/useAuth";
import { useListCompanyOwner } from "@/hooks/actions/useCompanyOwner";
import { getUrlImage } from "@/utils/format-image";
import { fCurrency } from "@/utils/format-number";
import { isValidValue } from "@/utils/utilts";
import { useListCurrency } from "@/components/currency/useListCurrency";
import { useCurrency } from "@/components/currency/useCurrency";
import { useTranslate } from "@/locales";
import { paths } from "@/routes/paths";
import PanelPopup from "@/components/popup/panel-popup";
import imgDefault from "@/assets/images/default-image.jpg";
import {
    Star,
    MapPin,
    Info,
    X,
    Utensils,
    BedDouble,
    Baby,
    ShoppingCart,
    Home,
    MessageSquare,
    ChevronDown,
    ChevronUp,
    ChevronLeft,
    ChevronRight,
    Pencil,
    AlertTriangle,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import RoomDropdown from "./room-dropdown";
import BookingHotelPopup from "./booking-hotel-popup";
import BookingHotelCartPopup from "./booking-hotel-cart-popup";
import BookingHotelRequestPopup from "./booking-hotel-request-popup";
import HotelSearch from "./hotel-search";
import {
    addDays,
    calculateChildPrice,
    calculateRoomPrice,
    formatDisplayDate,
    formatISODateOnly,
    getAdultsPerRoom,
    toStartOfDay,
    type RoomPriceResult,
} from "../utils/hotel-pricing";

const cleanStr = (value: any): string | null => {
    if (typeof value !== "string") return null;
    const trimmed = value.trim();
    return trimmed && trimmed !== "---" ? trimmed : null;
};

type DateRange = {
    start: Date | null;
    end: Date | null;
};

const HotelDetail = () => {
    const { selectedCurrency } = useListCurrency();
    const { currencyId } = useCurrency();
    const { t } = useTranslate("hotel");
    const location = useLocation();
    const { user } = useUser();
    const { coData } = useListCompanyOwner();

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

    // Hydrate check-in / check-out from URL query params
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

        if (!parsedStart && checkInParam) parsedStart = toStartOfDay(checkInParam);
        if (!parsedEnd && checkOutParam) parsedEnd = toStartOfDay(checkOutParam);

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

    const [selectedHostGuid, setSelectedHostGuid] = useState<string | null>(null);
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

    const [selectedPriceListGUID, setSelectedPriceListGUID] = useState<string | null>(
        null,
    );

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

    const { ibgData, ibgLoading, ibgError } = useListItemByAgent({
        strSupplierGUID: supplierGuid,
        strCompanyOwnerGUID: effectiveCompanyOwnerGUID,
    });

    const { spbData } = useListSupplierPriceByAgent(
        {
            strSupplierGUID: supplierGuid,
            strPriceListGUID,
            strPriceLevelGUID,
            strCompanyOwnerGUID: effectiveCompanyOwnerGUID,
            dtmFilterCheckIn: checkInIso,
            dtmFilterCheckOut: checkOutIso,
        },
        !hotelGetPriceLoading && !pplfcLoading,
    );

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
        !hotelGetPriceLoading && !pplfcLoading,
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

    const [openId, setOpenId] = useState<string | null>(null);
    const [selectedRooms, setSelectedRooms] = useState<Record<string, any[]>>({});
    const [selectedMeals, setSelectedMeals] = useState<Record<string, number>>({});
    const [bookingData, setBookingData] = useState<any | null>(null);
    const [openBooking, setOpenBooking] = useState(false);
    const [bookingCartData, setBookingCartData] = useState<any | null>(null);
    const [openBookingCart, setOpenBookingCart] = useState(false);
    const [requestData, setRequestData] = useState<any | null>(null);
    const [openRequest, setOpenRequest] = useState(false);
    const [isPolicyOpen, setIsPolicyOpen] = useState(true);

    // Gallery & Room detail & Meal change popups
    const [galleryIndex, setGalleryIndex] = useState<number | null>(null);
    const [roomDetailPopup, setRoomDetailPopup] = useState<any | null>(null);
    const [roomDetailImgIdx, setRoomDetailImgIdx] = useState(0);
    const [mealPopupState, setMealPopupState] = useState<{
        row: any;
        options: any[];
        selectedMealId: number;
    } | null>(null);

    // Hotel gallery images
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

    const getMealOptionsForRow = (itemTypeGuid: string) => {
        const rows = priceRows.filter(
            (p: any) =>
                (p?.strItemTypeGUID || "").toUpperCase() ===
                (itemTypeGuid || "").toUpperCase(),
        );
        const unique = new Map<number, any>();
        rows.forEach((r: any) => {
            if (r?.intMealIncludedTypeID != null && !unique.has(r.intMealIncludedTypeID)) {
                unique.set(r.intMealIncludedTypeID, r);
            }
        });
        return Array.from(unique.values());
    };

    // Initialize default room selection (prefer Dbl/Twn, fallback first option)
    useEffect(() => {
        if (!ibgDataMain?.length) return;
        const nextSelected: Record<string, any[]> = {};

        ibgDataMain.forEach((row: any) => {
            const roomTypes = ibgDataDetail.filter(
                (x: any) =>
                    (x?.strItemTypeGUID || "").toUpperCase() ===
                    (row?.strItemTypeGUID || "").toUpperCase(),
            );
            const preferred =
                roomTypes.find((r: any) => {
                    const code = String(r?.strSglDblCode || "").toLowerCase();
                    return code === "dbl" || code === "twn" || code.includes("st");
                }) || roomTypes[0];

            if (preferred) {
                nextSelected[row.strItemTypeGUID] = [
                    {
                        label: preferred.strSglDblName,
                        qty: 1,
                        intSglDblID: preferred.intSglDblID,
                        raw: preferred,
                        isChild: false,
                        icon: <BedDouble size={14} className="text-emerald-500" />,
                    },
                ];
            }
        });

        setSelectedRooms(nextSelected);
    }, [ibgDataMain, ibgDataDetail]);

    // Compute price result for a single option inside a room row
    const computeOptionPrice = (
        row: any,
        option: any,
        selectedInRow: any[],
    ): RoomPriceResult => {
        const mealOptions = getMealOptionsForRow(row.strItemTypeGUID);
        const activeMealId =
            selectedMeals[row.strItemTypeGUID] ??
            mealOptions[0]?.intMealIncludedTypeID ??
            null;

        const totalRoomsInRow = selectedInRow
            .filter((x) => !x.isChild)
            .reduce((s, x) => s + (x.qty || 0), 0);

        if (option.isChild || (option.raw?.intAgeFrom != null && option.raw?.intAgeTo != null)) {
            return calculateChildPrice({
                itemTypeRow: row,
                childRaw: option.raw,
                priceRows,
                listDate,
                mealIncludedTypeId: activeMealId,
                defaultAdultCount: 2,
                checkIn: effectiveCheckIn,
                checkOut: effectiveCheckOut,
            });
        }

        return calculateRoomPrice({
            itemTypeRow: row,
            roomRaw: option.raw,
            priceRows,
            listDate,
            focList: focData || [],
            totalRoomsInRow,
            mealIncludedTypeId: activeMealId,
            checkIn: effectiveCheckIn,
            checkOut: effectiveCheckOut,
        });
    };

    const buildRowBookingData = (row: any) => {
        const mealOptions = getMealOptionsForRow(row.strItemTypeGUID);
        const activeMealId =
            selectedMeals[row.strItemTypeGUID] ??
            mealOptions[0]?.intMealIncludedTypeID;
        const activeMealObj =
            mealOptions.find((m) => m.intMealIncludedTypeID === activeMealId) ||
            mealOptions[0];

        const selected = selectedRooms[row.strItemTypeGUID] || [];

        let adultCount = 0;
        let adultExbCount = 0;
        let childCount = 0;
        const childAgeList: number[] = [];

        selected.forEach((opt) => {
            if (!opt.qty) return;
            if (opt.isChild) {
                if (opt.raw?.IsAdultExb) {
                    adultExbCount += opt.qty;
                } else {
                    childCount += opt.qty;
                    for (let i = 0; i < opt.qty; i += 1) {
                        childAgeList.push(opt.raw?.intAgeFrom ?? 0);
                    }
                }
            } else {
                adultCount += getAdultsPerRoom(opt.raw, row) * opt.qty;
            }
        });

        const roomSelections = selected.filter((r) => !r.isChild && r.qty > 0);
        const childSelections = selected.filter((r) => r.isChild && r.qty > 0);

        const strListItemTypeGUID = roomSelections
            .map((room) => {
                const raw = room.raw;
                return `${raw?.strItemTypeGUID}!${raw?.intSglDblID}!${room.qty}!${activeMealObj?.intMealIncludedTypeID ?? 0}!${raw?.strItemTypeDetailGUID}!0#`;
            })
            .join("");

        const strListSupplierChildAgeGUID = childSelections
            .map(
                (x) =>
                    `${x.raw?.strItemTypeGUID}!${x.raw?.strSupplierChildAgeGUID}!${x.qty}#`,
            )
            .join("");

        const items = selected
            .filter((s) => s.qty > 0)
            .map((opt) => {
                const res = computeOptionPrice(row, opt, selected);
                return {
                    label: opt.label,
                    qty: opt.qty,
                    price: res.unitPrice,
                    total: opt.qty * res.unitPrice,
                    isChild: opt.isChild,
                    segments: res.segments,
                };
            });

        const roomItemsForFoc = roomSelections.map((opt) => {
            const res = computeOptionPrice(row, opt, selected);
            return {
                strItemTypeGUID: row.strItemTypeGUID,
                strItemTypeName: row.strItemTypeName,
                qty: opt.qty,
                unitPrice: res.unitPrice,
                segments: res.segments,
            };
        });

        const totalAmount = items.reduce((sum, i) => sum + i.total, 0);
        const primarySglDblId = roomSelections[0]?.raw?.intSglDblID || 1;
        const formattedChildAges =
            childAgeList.length > 0 ? `${childAgeList.join(",")},` : "";

        return {
            displayData: {
                hotel,
                room: row,
                includedBreak: activeMealObj?.strMealIncludedTypeName,
                strSupplierGUID: hotel?.strSupplierGUID || supplierGuid,
                strCompanyOwnerGUID: effectiveCompanyOwnerGUID,
                strPriceLevelGUID,
                strPriceListGUID,
                dtmDateFrom: effectiveCheckIn,
                dtmDateTo: effectiveCheckOut,
                intAdult: adultCount,
                strListChildAge: formattedChildAges,
                strListItemTypeGUID,
                strListSupplierChildAgeGUID,
                adultCount,
                adultExbCount,
                childCount,
                childAgeList,
                strItemTypeName: row.strItemTypeName,
                primarySglDblId,
                roomItemsForFoc,
                items,
                totalAmount,
            },
            submitPayload: {
                strSupplierGUID: hotel?.strSupplierGUID || supplierGuid,
                strCompanyPartnerGUID: user?.strCompanyGUID,
                strCompanyOwnerGUID: effectiveCompanyOwnerGUID,
                strPriceLevelGUID,
                strPriceListGUID,
                intAdult: adultCount,
                strListChildAge: formattedChildAges,
                strListItemTypeGUID,
                strListSupplierChildAgeGUID,
                strListSurchargeDateGUID: "",
                dtmDateFrom: checkInIso,
                dtmDateTo: checkOutIso,
                intCurrencyID: currencyId || user?.intCurrencyID,
            },
        };
    };

    // Policy notes split by type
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

    const includedList = useMemo(() => {
        const raw = hotel?.strInclude || hotel?.strIncluded;
        return typeof raw === "string"
            ? raw
                  .replace(/<\/p>/g, "")
                  .split("<p>")
                  .filter(Boolean)
                  .map((i: string) => i.replace(/^\s*-\s*/, ""))
            : [];
    }, [hotel?.strInclude, hotel?.strIncluded]);

    const exclusionsList = useMemo(() => {
        const raw = hotel?.strExclude || hotel?.strExcluded;
        return typeof raw === "string"
            ? raw
                  .replace(/<\/p>/g, "")
                  .split("<p>")
                  .filter(Boolean)
                  .map((i: string) => i.replace(/^\s*-\s*/, ""))
            : [];
    }, [hotel?.strExclude, hotel?.strExcluded]);

    const colDefs: ColumnDef<any>[] = [
        {
            field: "stt",
            headerName: t("no"),
            render: (_, __, rowIndex) => (
                <span className="text-gray-400 font-medium">{rowIndex + 1}</span>
            ),
        },
        {
            field: "No",
            headerName: t("image"),
            render: (_, row) => {
                const roomImgs = getRoomImages(row.strItemTypeGUID);
                return (
                    <img
                        src={roomImgs[0]}
                        alt={row.strItemTypeName || "room-image"}
                        onError={(e) => {
                            e.currentTarget.onerror = null;
                            e.currentTarget.src = imgDefault;
                        }}
                        onClick={() => {
                            setRoomDetailPopup(row);
                            setRoomDetailImgIdx(0);
                        }}
                        className="w-24 h-16 object-cover rounded cursor-pointer hover:opacity-90 transition"
                    />
                );
            },
        },
        {
            field: "strItemTypeName",
            headerName: t("roomName"),
            algin: "start",
            render: (value, row) => {
                const mealOptions = getMealOptionsForRow(row.strItemTypeGUID);
                const activeMealId =
                    selectedMeals[row.strItemTypeGUID] ??
                    mealOptions[0]?.intMealIncludedTypeID;
                const activeMeal =
                    mealOptions.find(
                        (m) => m.intMealIncludedTypeID === activeMealId,
                    ) || mealOptions[0];

                return (
                    <div className="text-left">
                        <button
                            type="button"
                            onClick={() => {
                                setRoomDetailPopup(row);
                                setRoomDetailImgIdx(0);
                            }}
                            className="font-semibold text-slate-800 hover:text-[#2566b0] text-left cursor-pointer transition"
                        >
                            {value}
                        </button>

                        {activeMeal?.strMealIncludedTypeName && (
                            <div className="text-xs text-gray-500 flex items-center gap-1.5 mt-1">
                                <Utensils
                                    size={13}
                                    className="text-emerald-500 shrink-0"
                                />
                                <span>
                                    {isValidValue(
                                        activeMeal.strMealIncludedTypeName,
                                    )}
                                </span>
                                {mealOptions.length > 1 && (
                                    <button
                                        type="button"
                                        title={t("changeMealType")}
                                        onClick={() =>
                                            setMealPopupState({
                                                row,
                                                options: mealOptions,
                                                selectedMealId:
                                                    activeMeal.intMealIncludedTypeID,
                                            })
                                        }
                                        className="cursor-pointer text-blue-600 hover:text-blue-800 p-0.5"
                                    >
                                        <Pencil size={12} />
                                    </button>
                                )}
                            </div>
                        )}
                    </div>
                );
            },
        },
        {
            field: "strSglDblName",
            headerName: t("roomType"),
            render: (_, row) => {
                const isOpen = openId === row.strItemTypeGUID;

                const roomTypes = ibgDataDetail.filter(
                    (x: any) =>
                        (x?.strItemTypeGUID || "").toUpperCase() ===
                        (row?.strItemTypeGUID || "").toUpperCase(),
                );

                const roomTypeOptions = [
                    ...new Map(
                        roomTypes.map((item: any) => [
                            item.strSglDblName,
                            {
                                label: item.strSglDblName,
                                qty: 1,
                                intSglDblID: item.intSglDblID,
                                raw: item,
                                isChild: false,
                                icon: (
                                    <BedDouble
                                        size={14}
                                        className="text-emerald-500"
                                    />
                                ),
                            },
                        ]),
                    ).values(),
                ];

                const childOptions = ibgDataDetailChild.filter(
                    (x: any) =>
                        (x?.strItemTypeGUID || "").toUpperCase() ===
                        (row?.strItemTypeGUID || "").toUpperCase(),
                );

                const childTypeOptions = childOptions.map((item: any) => ({
                    label: `${item.strAgeName}${
                        item.IsAdultExb
                            ? " (Adult EXB)"
                            : item.IsExb
                              ? " (EXB)"
                              : ""
                    }`,
                    qty: 1,
                    intSglDblID: item.intSupplierChildAgeKeyID,
                    ageFrom: item.intAgeFrom,
                    raw: item,
                    isChild: true,
                    icon: <Baby size={14} className="text-pink-500" />,
                }));

                const roomOptions = [...roomTypeOptions, ...childTypeOptions];
                const selected = selectedRooms[row.strItemTypeGUID] || [];

                // Check room-level availability / min-max stay across room types
                const roomTypePriceResults = roomTypeOptions.map((opt) =>
                    computeOptionPrice(row, opt, selected),
                );
                const hasAvailableRoomType = roomTypePriceResults.some(
                    (res) => !res.isNA,
                );
                const samplePriceRes = roomTypePriceResults[0] ?? null;

                if (roomTypeOptions.length > 0 && !hasAvailableRoomType) {
                    return (
                        <div className="text-sm text-amber-700 font-medium">
                            {samplePriceRes.minStayError ? (
                                <span>
                                    {t("minimumStay")}:{" "}
                                    <b>
                                        {samplePriceRes.minStayError}{" "}
                                        {t("night")}
                                    </b>
                                </span>
                            ) : samplePriceRes.maxStayError ? (
                                <span>
                                    {t("maximumStay")}:{" "}
                                    <b>
                                        {samplePriceRes.maxStayError}{" "}
                                        {t("night")}
                                    </b>
                                </span>
                            ) : (
                                <span className="text-slate-400">N/A</span>
                            )}
                        </div>
                    );
                }

                return (
                    <div className="flex flex-col gap-3 w-full">
                        <RoomDropdown
                            isOpen={isOpen}
                            onToggle={() =>
                                setOpenId(isOpen ? null : row.strItemTypeGUID)
                            }
                            onClose={() => setOpenId(null)}
                            options={roomOptions}
                            selected={selected}
                            onChange={(item) => {
                                setSelectedRooms((prev) => {
                                    const current =
                                        prev[row.strItemTypeGUID] || [];
                                    const exists = current.find(
                                        (x) => x.label === item.label,
                                    );
                                    return {
                                        ...prev,
                                        [row.strItemTypeGUID]: exists
                                            ? current.filter(
                                                  (x) => x.label !== item.label,
                                              )
                                            : [...current, item],
                                    };
                                });
                            }}
                        />

                        <div className="flex flex-col">
                            {selected.length > 0 ? (
                                <div className="flex flex-col gap-2">
                                    {selected.map((room) => {
                                        const priceRes = computeOptionPrice(
                                            row,
                                            room,
                                            selected,
                                        );
                                        const total =
                                            room.qty * priceRes.unitPrice;
                                        const breakdownTooltip =
                                            priceRes.segments
                                                .map(
                                                    (seg) =>
                                                        `${formatDisplayDate(seg.dtmDateFrom)} - ${formatDisplayDate(seg.dtmDateTo)}: ${seg.intQuantity} ${t("night")} x ${fCurrency(seg.dblUnitPrice, selectedCurrency?.label)}`,
                                                )
                                                .join("\n");

                                        return (
                                            <div
                                                key={room.label}
                                                className="flex items-center justify-between gap-4"
                                            >
                                                <div className="flex items-center gap-2 min-w-[120px] shrink-0">
                                                    <div>{room.icon}</div>
                                                    <span className="text-[#1d3557] font-medium text-sm">
                                                        {room.label}
                                                    </span>
                                                    {priceRes.isGIT && (
                                                        <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
                                                            GIT
                                                        </span>
                                                    )}
                                                </div>

                                                <div className="flex items-center gap-3">
                                                    <div className="flex items-center border-2 border-blue-500 rounded-full overflow-hidden h-7">
                                                        <button
                                                            type="button"
                                                            className="cursor-pointer w-7 flex items-center justify-center text-blue-600"
                                                            onClick={() => {
                                                                setSelectedRooms(
                                                                    (prev) => {
                                                                        const current =
                                                                            prev[
                                                                                row
                                                                                    .strItemTypeGUID
                                                                            ] ||
                                                                            [];
                                                                        const updated =
                                                                            current.flatMap(
                                                                                (
                                                                                    x,
                                                                                ) => {
                                                                                    if (
                                                                                        x.label !==
                                                                                        room.label
                                                                                    )
                                                                                        return [
                                                                                            x,
                                                                                        ];
                                                                                    const newQty =
                                                                                        x.qty -
                                                                                        1;
                                                                                    return newQty >
                                                                                        0
                                                                                        ? [
                                                                                              {
                                                                                                  ...x,
                                                                                                  qty: newQty,
                                                                                              },
                                                                                          ]
                                                                                        : [];
                                                                                },
                                                                            );
                                                                        return {
                                                                            ...prev,
                                                                            [row.strItemTypeGUID]:
                                                                                updated,
                                                                        };
                                                                    },
                                                                );
                                                            }}
                                                        >
                                                            -
                                                        </button>

                                                        <span className="px-2 text-sm font-medium text-blue-600">
                                                            {room.qty}
                                                        </span>

                                                        <button
                                                            type="button"
                                                            className="cursor-pointer w-7 flex items-center justify-center text-blue-600"
                                                            onClick={() => {
                                                                setSelectedRooms(
                                                                    (prev) => {
                                                                        const current =
                                                                            prev[
                                                                                row
                                                                                    .strItemTypeGUID
                                                                            ] ||
                                                                            [];
                                                                        return {
                                                                            ...prev,
                                                                            [row.strItemTypeGUID]:
                                                                                current.map(
                                                                                    (
                                                                                        x,
                                                                                    ) =>
                                                                                        x.label ===
                                                                                        room.label
                                                                                            ? {
                                                                                                  ...x,
                                                                                                  qty:
                                                                                                      x.qty +
                                                                                                      1,
                                                                                              }
                                                                                            : x,
                                                                                ),
                                                                        };
                                                                    },
                                                                );
                                                            }}
                                                        >
                                                            +
                                                        </button>
                                                    </div>

                                                    <div className="flex items-center gap-1 text-sm whitespace-nowrap">
                                                        <span>x</span>
                                                        <span
                                                            title={
                                                                breakdownTooltip
                                                            }
                                                            className="text-[#2563eb] font-medium inline-flex items-center gap-1 cursor-help"
                                                        >
                                                            {fCurrency(
                                                                priceRes.unitPrice,
                                                                selectedCurrency?.label,
                                                            )}
                                                            {breakdownTooltip && (
                                                                <Info
                                                                    size={12}
                                                                    className="text-slate-400"
                                                                />
                                                            )}
                                                        </span>
                                                        <span>=</span>
                                                        <span className="text-[#1d3557] font-semibold">
                                                            {fCurrency(
                                                                total,
                                                                selectedCurrency?.label,
                                                            )}
                                                        </span>
                                                    </div>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            ) : (
                                <div className="flex items-center gap-2 text-slate-400 text-xs italic">
                                    <span>{t("selectRoomTypeHint")}</span>
                                </div>
                            )}
                        </div>
                    </div>
                );
            },
        },
        {
            field: "total",
            headerName: t("totalPrice"),
            render: (_, row) => {
                const selected = selectedRooms[row.strItemTypeGUID] || [];
                const total = selected.reduce((sum, item) => {
                    const res = computeOptionPrice(row, item, selected);
                    return sum + (res.isNA ? 0 : item.qty * res.unitPrice);
                }, 0);

                return (
                    <span className="font-semibold text-[#2563eb]">
                        {total > 0
                            ? fCurrency(total, selectedCurrency?.label)
                            : "N/A"}
                    </span>
                );
            },
        },
        {
            field: "action",
            headerName: t("actions"),
            render: (_, row) => {
                const selected = selectedRooms[row.strItemTypeGUID] || [];
                const roomQty = selected
                    .filter((x) => !x.isChild)
                    .reduce((s, x) => s + (x.qty || 0), 0);

                const firstRoom = selected.find((x) => !x.isChild);
                const isRowNA =
                    !roomQty ||
                    (firstRoom &&
                        computeOptionPrice(row, firstRoom, selected).isNA);

                if (isRowNA) {
                    return <span className="text-xs text-slate-400">-</span>;
                }

                return (
                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={() => {
                                const { displayData } = buildRowBookingData(row);
                                setBookingData(displayData);
                                setOpenBooking(true);
                            }}
                            className="cursor-pointer px-3 h-8 rounded bg-[#4a6fa5] hover:bg-[#3b5b7e] text-white text-xs font-medium transition whitespace-nowrap"
                        >
                            {t("bookNow")}
                        </button>

                        <button
                            type="button"
                            title={t("confirmAddToCart")}
                            onClick={() => {
                                const built = buildRowBookingData(row);
                                setBookingCartData(built);
                                setOpenBookingCart(true);
                            }}
                            className="cursor-pointer w-8 h-8 flex items-center justify-center rounded bg-gray-100 hover:bg-gray-200 transition"
                        >
                            <ShoppingCart
                                size={16}
                                className="text-slate-700"
                            />
                        </button>

                        <button
                            type="button"
                            title={t("sendRequest")}
                            onClick={() => {
                                const built = buildRowBookingData(row);
                                setRequestData(built);
                                setOpenRequest(true);
                            }}
                            className="cursor-pointer w-8 h-8 flex items-center justify-center rounded bg-gray-100 hover:bg-gray-200 transition"
                        >
                            <MessageSquare
                                size={16}
                                className="text-slate-700"
                            />
                        </button>
                    </div>
                );
            },
        },
    ];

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

    const roomPopupImages = roomDetailPopup
        ? getRoomImages(roomDetailPopup.strItemTypeGUID)
        : [];
    const roomPopupDetails = roomDetailPopup
        ? ibgDataDetail.find(
              (d: any) =>
                  (d?.strItemTypeGUID || "").toUpperCase() ===
                  (roomDetailPopup?.strItemTypeGUID || "").toUpperCase(),
          )
        : null;

    return (
        <div className="bg-slate-50 min-h-screen py-10 px-6">
            <div className="sticky top-30 mt-[-50px] z-[49]">
                <HotelSearch
                    initialHotel={itemFromState || hotel}
                    onDateBookingChange={setDateBooking}
                    onSearch={(date) => {
                        setSearchDate(date);
                    }}
                />
            </div>

            {/* BREADCRUMB */}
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
                <div>
                    <h1 className="text-3xl font-bold text-slate-900 uppercase tracking-tight">
                        {hotel?.strSupplierName}
                    </h1>

                    <div className="flex items-center gap-1 mt-2">
                        {[...Array(5)].map((_, i) => (
                            <Star
                                key={i}
                                size={16}
                                fill={
                                    i < Number(hotel?.intEasiaCateID)
                                        ? "#fbbf24"
                                        : "none"
                                }
                                className={
                                    i < Number(hotel?.intEasiaCateID)
                                        ? "text-yellow-400"
                                        : "text-slate-300"
                                }
                            />
                        ))}
                    </div>

                    <div className="flex items-center gap-2 mt-3 text-sm text-slate-600">
                        <MapPin size={14} className="text-[#2566b0]" />
                        {hotel?.strSupplierAddr}
                    </div>
                </div>

                {/* MAIN GRID: IMAGE GALLERY + INTRO */}
                <div className="grid lg:grid-cols-3 gap-8">
                    <div className="lg:col-span-2 space-y-3">
                        <div className="rounded-2xl overflow-hidden border border-slate-200 shadow-sm">
                            <img
                                onClick={() => setGalleryIndex(0)}
                                src={hotelGalleryUrls[0]}
                                alt={hotel?.strSupplierName}
                                className="w-full h-[460px] object-cover cursor-pointer hover:brightness-95 transition-all duration-300"
                            />
                        </div>

                        {hotelGalleryUrls.length > 1 && (
                            <div className="grid grid-cols-3 gap-3">
                                {hotelGalleryUrls.slice(1, 4).map((url, idx) => {
                                    const actualIdx = idx + 1;
                                    const remaining =
                                        hotelGalleryUrls.length - 4;
                                    const showMoreOverlay =
                                        idx === 2 && remaining > 0;
                                    return (
                                        <div
                                            key={url + idx}
                                            onClick={() =>
                                                setGalleryIndex(actualIdx)
                                            }
                                            className="relative h-24 rounded-xl overflow-hidden border border-slate-200 cursor-pointer group"
                                        >
                                            <img
                                                src={url}
                                                alt=""
                                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                            />
                                            {showMoreOverlay && (
                                                <div className="absolute inset-0 bg-black/50 flex items-center justify-center text-white font-bold text-lg">
                                                    +{remaining}
                                                </div>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>

                    <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm h-fit">
                        <div className="space-y-4">
                            <h3 className="text-lg font-bold text-slate-900 mb-3">
                                {t("introduction")}
                            </h3>
                            <div className="text-sm text-slate-600 leading-relaxed">
                                {hotel?.strDescription ? (
                                    <div
                                        dangerouslySetInnerHTML={{
                                            __html: hotel.strDescription,
                                        }}
                                    />
                                ) : (
                                    <span>{t("noContent")}</span>
                                )}
                            </div>
                        </div>
                    </div>
                </div>

                {/* AGENT HOST, MARKET & ROOM TABLE */}
                <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
                    <div className="p-5 border-b border-slate-200 bg-slate-50 space-y-4">
                        <div className="flex flex-wrap items-start justify-between gap-4">
                            <div className="flex-1 min-w-[240px]">
                                <h3 className="text-lg font-bold text-slate-900">
                                    {activeHost?.strCompanyName}
                                </h3>

                                <p className="text-sm text-blue-600 font-medium mt-1">
                                    {t("priceFrom")}{" "}
                                    {fCurrency(
                                        activeHost?.dblPriceFrom,
                                        selectedCurrency?.label,
                                    )}
                                    /{t("room")}/{t("night")}
                                </p>

                                <div className="mt-2 text-sm text-slate-500 space-y-0.5">
                                    {activeHost?.strCompanyEmail && (
                                        <div>{activeHost.strCompanyEmail}</div>
                                    )}
                                    {activeHost?.strCompanyPhone && (
                                        <div>{activeHost.strCompanyPhone}</div>
                                    )}
                                </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-3">
                                {agentHostList.length > 1 && (
                                    <div>
                                        <label className="block text-xs font-medium text-slate-500 mb-1">
                                            {t("selectSupplier")}
                                        </label>
                                        <select
                                            value={
                                                activeHost?.strCompanyOwnerGUID ||
                                                ""
                                            }
                                            onChange={(e) => {
                                                setSelectedHostGuid(
                                                    e.target.value,
                                                );
                                                setSelectedPriceListGUID(null);
                                            }}
                                            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                                        >
                                            {agentHostList.map((host: any) => (
                                                <option
                                                    key={host.strCompanyOwnerGUID}
                                                    value={
                                                        host.strCompanyOwnerGUID
                                                    }
                                                >
                                                    {host.strCompanyName}
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                )}

                                {pplfcList.length > 1 && (
                                    <div>
                                        <label className="block text-xs font-medium text-slate-500 mb-1">
                                            {t("market")}
                                        </label>
                                        <select
                                            value={strPriceListGUID || ""}
                                            onChange={(e) =>
                                                setSelectedPriceListGUID(
                                                    e.target.value,
                                                )
                                            }
                                            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                                        >
                                            {pplfcList.map((m: any) => (
                                                <option
                                                    key={m.strPriceListGUID}
                                                    value={m.strPriceListGUID}
                                                >
                                                    {m.strPriceListName}
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                )}
                            </div>
                        </div>

                        {gitRule?.intFOCPax > 0 && (
                            <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
                                <AlertTriangle
                                    size={16}
                                    className="shrink-0 mt-0.5 text-amber-600"
                                />
                                <span>
                                    {t("selectGitRoomNoticePrefix")}{" "}
                                    <b>{gitRule.intFOCPax}</b>{" "}
                                    {t("selectGitRoomNoticeSuffix")}
                                </span>
                            </div>
                        )}
                    </div>

                    <div className="p-5 border-b border-slate-200 flex items-center justify-between gap-3">
                        <h2 className="text-xl font-bold text-slate-900">
                            {t("chooseRoom")}
                        </h2>
                        <span className="text-xs text-slate-500">
                            {formatDisplayDate(effectiveCheckIn)} →{" "}
                            {formatDisplayDate(effectiveCheckOut)}
                        </span>
                    </div>

                    <TableCore
                        rowData={ibgDataMain}
                        columnDefs={colDefs}
                        loading={ibgLoading}
                    />

                    {/* PROMOTION & SURCHARGE POLICIES UNDER ROOM TABLE */}
                    {(promotionPolicies.length > 0 ||
                        surchargePolicies.length > 0) && (
                        <div className="p-5 border-t border-slate-200 space-y-4 bg-slate-50/50">
                            {promotionPolicies.length > 0 && (
                                <div>
                                    <h3 className="font-bold text-slate-900 mb-2">
                                        {t("promotionPolicy")}
                                    </h3>
                                    <div className="space-y-2 text-sm text-slate-600">
                                        {promotionPolicies.map(
                                            (p: any, idx: number) => (
                                                <div key={idx}>
                                                    <div className="font-semibold text-slate-800">
                                                        {p.strPolicyName}
                                                    </div>
                                                    <div
                                                        dangerouslySetInnerHTML={{
                                                            __html:
                                                                p.strPolicyContent ||
                                                                "",
                                                        }}
                                                    />
                                                </div>
                                            ),
                                        )}
                                    </div>
                                </div>
                            )}

                            {surchargePolicies.length > 0 && (
                                <div>
                                    <h3 className="font-bold text-slate-900 mb-2">
                                        {t("surchargePolicy")}
                                    </h3>
                                    <div className="space-y-2 text-sm text-slate-600">
                                        {surchargePolicies.map(
                                            (p: any, idx: number) => (
                                                <div key={idx}>
                                                    <div className="font-semibold text-slate-800">
                                                        {p.strPolicyName}
                                                    </div>
                                                    <div
                                                        dangerouslySetInnerHTML={{
                                                            __html:
                                                                p.strPolicyContent ||
                                                                "",
                                                        }}
                                                    />
                                                </div>
                                            ),
                                        )}
                                    </div>
                                </div>
                            )}
                        </div>
                    )}
                </div>

                {/* CHILD POLICY */}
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

                {/* INCLUDED / EXCLUDED */}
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

                {/* FOC BRIEF */}
                <div className="bg-white border border-slate-200 rounded-2xl p-6">
                    <h3 className="text-lg font-bold text-slate-900 mb-3">
                        FOC
                    </h3>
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

                {/* TERMS: PAYMENT TERM + CANCELLATION POLICY */}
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
            </div>

            {/* HOTEL GALLERY LIGHTBOX */}
            {galleryIndex !== null && (
                <div
                    className="fixed inset-0 z-[9999] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
                    onClick={() => setGalleryIndex(null)}
                >
                    <div
                        className="bg-white w-full max-w-4xl rounded-2xl overflow-hidden shadow-2xl"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
                            <h2 className="text-lg font-bold text-slate-800">
                                {t("viewImageDetail")} ({galleryIndex + 1}/
                                {hotelGalleryUrls.length})
                            </h2>
                            <button
                                type="button"
                                onClick={() => setGalleryIndex(null)}
                                className="p-2 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-600 cursor-pointer"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <div className="relative p-4 flex justify-center bg-slate-50">
                            {hotelGalleryUrls.length > 1 && (
                                <button
                                    type="button"
                                    onClick={() =>
                                        setGalleryIndex((prev) =>
                                            prev === null
                                                ? 0
                                                : (prev -
                                                      1 +
                                                      hotelGalleryUrls.length) %
                                                  hotelGalleryUrls.length,
                                        )
                                    }
                                    className="cursor-pointer absolute left-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/90 shadow flex items-center justify-center hover:bg-white"
                                >
                                    <ChevronLeft size={20} />
                                </button>
                            )}

                            <img
                                className="max-w-full max-h-[65vh] object-contain rounded-lg"
                                src={hotelGalleryUrls[galleryIndex]}
                                alt="hotel-gallery"
                            />

                            {hotelGalleryUrls.length > 1 && (
                                <button
                                    type="button"
                                    onClick={() =>
                                        setGalleryIndex((prev) =>
                                            prev === null
                                                ? 0
                                                : (prev + 1) %
                                                  hotelGalleryUrls.length,
                                        )
                                    }
                                    className="cursor-pointer absolute right-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/90 shadow flex items-center justify-center hover:bg-white"
                                >
                                    <ChevronRight size={20} />
                                </button>
                            )}
                        </div>

                        {hotelGalleryUrls.length > 1 && (
                            <div className="flex gap-2 overflow-x-auto p-3 border-t border-slate-100 bg-white">
                                {hotelGalleryUrls.map((url, idx) => (
                                    <img
                                        key={url + idx}
                                        src={url}
                                        alt=""
                                        onClick={() => setGalleryIndex(idx)}
                                        className={`h-16 w-24 object-cover rounded-lg cursor-pointer shrink-0 border-2 transition ${
                                            idx === galleryIndex
                                                ? "border-blue-600 opacity-100"
                                                : "border-transparent opacity-60 hover:opacity-100"
                                        }`}
                                    />
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* ROOM DETAIL POPUP */}
            <PanelPopup
                open={!!roomDetailPopup}
                onClose={() => setRoomDetailPopup(null)}
                title={roomDetailPopup?.strItemTypeName || t("roomDetails")}
                className="w-[900px]"
            >
                {roomDetailPopup && (
                    <div className="grid grid-cols-1 md:grid-cols-5 gap-6">
                        <div className="md:col-span-2 space-y-3 text-sm text-slate-600">
                            <h4 className="font-bold text-base text-slate-900">
                                {roomDetailPopup.strItemTypeName}
                            </h4>
                            {roomDetailPopup.strRemark && (
                                <div
                                    className="leading-relaxed"
                                    dangerouslySetInnerHTML={{
                                        __html: roomDetailPopup.strRemark,
                                    }}
                                />
                            )}
                            {roomPopupDetails && (
                                <div className="space-y-1.5 pt-2 border-t border-slate-100">
                                    {roomPopupDetails.intNoOfRoom > 0 && (
                                        <div>
                                            <b>{t("noOfRooms")}:</b>{" "}
                                            {roomPopupDetails.intNoOfRoom}
                                        </div>
                                    )}
                                    {roomPopupDetails.intNoOfAdult > 0 && (
                                        <div>
                                            <b>{t("adult")}:</b>{" "}
                                            {roomPopupDetails.intNoOfAdult}
                                        </div>
                                    )}
                                    {roomPopupDetails.intNoOfChild > 0 && (
                                        <div>
                                            <b>{t("child")}:</b>{" "}
                                            {roomPopupDetails.intNoOfChild}
                                        </div>
                                    )}
                                    {roomPopupDetails.intNoOfExb > 0 && (
                                        <div>
                                            <b>Extra Bed:</b>{" "}
                                            {roomPopupDetails.intNoOfExb}
                                        </div>
                                    )}
                                    {roomPopupDetails.intSizeSquare > 0 && (
                                        <div>
                                            <b>{t("square")}:</b>{" "}
                                            {roomPopupDetails.intSizeSquare} m²
                                        </div>
                                    )}
                                    {roomPopupDetails.strBedsize && (
                                        <div>
                                            <b>{t("bedSize")}:</b>{" "}
                                            {roomPopupDetails.strBedsize}
                                        </div>
                                    )}
                                    {roomPopupDetails.intNoOfWindow > 0 && (
                                        <div>
                                            <b>{t("windows")}:</b>{" "}
                                            {roomPopupDetails.intNoOfWindow}
                                        </div>
                                    )}
                                    {roomPopupDetails.intNoOfBalcony > 0 && (
                                        <div>
                                            <b>{t("balconies")}:</b>{" "}
                                            {roomPopupDetails.intNoOfBalcony}
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>

                        <div className="md:col-span-3 space-y-3">
                            <div className="relative rounded-xl overflow-hidden border border-slate-200 bg-slate-50 flex justify-center">
                                <img
                                    src={
                                        roomPopupImages[roomDetailImgIdx] ||
                                        imgDefault
                                    }
                                    alt=""
                                    className="max-h-[340px] w-full object-cover"
                                />
                            </div>
                            {roomPopupImages.length > 1 && (
                                <div className="flex gap-2 overflow-x-auto">
                                    {roomPopupImages.map((url, idx) => (
                                        <img
                                            key={url + idx}
                                            src={url}
                                            alt=""
                                            onClick={() =>
                                                setRoomDetailImgIdx(idx)
                                            }
                                            className={`h-14 w-20 object-cover rounded-lg cursor-pointer border-2 ${
                                                idx === roomDetailImgIdx
                                                    ? "border-blue-600"
                                                    : "border-transparent opacity-60"
                                            }`}
                                        />
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                )}
            </PanelPopup>

            {/* CHANGE MEAL TYPE POPUP */}
            <PanelPopup
                open={!!mealPopupState}
                onClose={() => setMealPopupState(null)}
                title={t("changeMealType")}
                className="w-[460px]"
            >
                {mealPopupState && (
                    <div className="space-y-4">
                        <div className="font-semibold text-slate-800">
                            {mealPopupState.row?.strItemTypeName}
                        </div>
                        <div className="space-y-2">
                            {mealPopupState.options.map((opt: any) => (
                                <label
                                    key={opt.intMealIncludedTypeID}
                                    className="flex items-center gap-3 p-3 rounded-lg border border-slate-200 cursor-pointer hover:bg-slate-50"
                                >
                                    <input
                                        type="radio"
                                        name="mealIncludedType"
                                        checked={
                                            mealPopupState.selectedMealId ===
                                            opt.intMealIncludedTypeID
                                        }
                                        onChange={() =>
                                            setMealPopupState((prev) =>
                                                prev
                                                    ? {
                                                          ...prev,
                                                          selectedMealId:
                                                              opt.intMealIncludedTypeID,
                                                      }
                                                    : null,
                                            )
                                        }
                                        className="h-4 w-4 accent-[#004b91]"
                                    />
                                    <span className="text-sm text-slate-700">
                                        {opt.strMealIncludedTypeName}
                                    </span>
                                </label>
                            ))}
                        </div>
                        <div className="flex justify-end gap-2 pt-2">
                            <button
                                type="button"
                                onClick={() => setMealPopupState(null)}
                                className="cursor-pointer px-4 py-2 rounded-lg border border-slate-300 text-sm hover:bg-slate-50"
                            >
                                {t("cancel")}
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    setSelectedMeals((prev) => ({
                                        ...prev,
                                        [mealPopupState.row.strItemTypeGUID]:
                                            mealPopupState.selectedMealId,
                                    }));
                                    setMealPopupState(null);
                                }}
                                className="cursor-pointer px-4 py-2 rounded-lg bg-[#004b91] text-white text-sm hover:bg-[#003d76]"
                            >
                                {t("confirm")}
                            </button>
                        </div>
                    </div>
                )}
            </PanelPopup>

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

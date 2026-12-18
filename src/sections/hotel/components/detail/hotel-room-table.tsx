import { useEffect, useState } from "react";
import {
    AlertTriangle,
    Baby,
    BedDouble,
    Info,
    MessageSquare,
    Pencil,
    ShoppingCart,
    Utensils,
} from "lucide-react";
import { TableCore, type ColumnDef } from "@/components/table/table-core";
import PanelPopup from "@/components/popup/panel-popup";
import { useListCurrency } from "@/components/currency/useListCurrency";
import { useCurrency } from "@/components/currency/useCurrency";
import { useUser } from "@/hooks/actions/useAuth";
import { useTranslate } from "@/locales";
import { fCurrency } from "@/utils/format-number";
import { isValidValue } from "@/utils/utilts";
import imgDefault from "@/assets/images/default-image.jpg";
import RoomDropdown from "../room-dropdown";
import {
    calculateChildPrice,
    calculateRoomPrice,
    formatDisplayDate,
    getAdultsPerRoom,
    type RoomPriceResult,
} from "../../utils/hotel-pricing";

interface HotelRoomTableProps {
    hotel: any;
    supplierGuid: string | null;
    agentHostList: any[];
    activeHost: any;
    effectiveCompanyOwnerGUID: string | null;
    strPriceLevelGUID: string | null;
    strPriceListGUID: string | null;
    pplfcList: any[];
    ibgDataMain: any[];
    ibgDataDetail: any[];
    ibgDataDetailChild: any[];
    ibgLoading: boolean;
    priceRows: any[];
    listDate: any[];
    focData: any[];
    gitRule: any;
    promotionPolicies: any[];
    surchargePolicies: any[];
    effectiveCheckIn: Date;
    effectiveCheckOut: Date;
    checkInIso: string;
    checkOutIso: string;
    getRoomImages: (itemTypeGuid: string) => string[];
    onSelectHost: (hostGuid: string) => void;
    onSelectPriceList: (priceListGuid: string | null) => void;
    onBookNow: (displayData: any) => void;
    onAddToCart: (built: { displayData: any; submitPayload: any }) => void;
    onSendRequest: (built: { displayData: any; submitPayload: any }) => void;
}

/**
 * Khu vực chọn phòng: Thông tin NCC/Thị trường, bảng chọn loại phòng & số lượng, khuyến mãi/phụ thu dưới bảng
 * và 2 popup nội bộ (Chi tiết phòng, Đổi loại bữa ăn)
 */
const HotelRoomTable = ({
    hotel,
    supplierGuid,
    agentHostList,
    activeHost,
    effectiveCompanyOwnerGUID,
    strPriceLevelGUID,
    strPriceListGUID,
    pplfcList,
    ibgDataMain,
    ibgDataDetail,
    ibgDataDetailChild,
    ibgLoading,
    priceRows,
    listDate,
    focData,
    gitRule,
    promotionPolicies,
    surchargePolicies,
    effectiveCheckIn,
    effectiveCheckOut,
    checkInIso,
    checkOutIso,
    getRoomImages,
    onSelectHost,
    onSelectPriceList,
    onBookNow,
    onAddToCart,
    onSendRequest,
}: HotelRoomTableProps) => {
    const { selectedCurrency } = useListCurrency();
    const { currencyId } = useCurrency();
    const { user } = useUser();
    const { t } = useTranslate("hotel");

    const [openId, setOpenId] = useState<string | null>(null);
    const [selectedRooms, setSelectedRooms] = useState<Record<string, any[]>>({});
    const [selectedMeals, setSelectedMeals] = useState<Record<string, number>>({});
    const [roomDetailPopup, setRoomDetailPopup] = useState<any | null>(null);
    const [roomDetailImgIdx, setRoomDetailImgIdx] = useState(0);
    const [mealPopupState, setMealPopupState] = useState<{
        row: any;
        options: any[];
        selectedMealId: number;
    } | null>(null);

    const getMealOptionsForRow = (itemTypeGuid: string) => {
        const rows = priceRows.filter(
            (p: any) =>
                (p?.strItemTypeGUID || "").toUpperCase() ===
                (itemTypeGuid || "").toUpperCase(),
        );
        const unique = new Map<number, any>();
        rows.forEach((r: any) => {
            if (
                r?.intMealIncludedTypeID != null &&
                !unique.has(r.intMealIncludedTypeID)
            ) {
                unique.set(r.intMealIncludedTypeID, r);
            }
        });
        return Array.from(unique.values());
    };

    // Khởi tạo lựa chọn phòng mặc định cho mỗi dòng (ưu tiên Double/Twin, nếu không có thì lấy loại đầu tiên)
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
                    return (
                        code === "dbl" || code === "twn" || code.includes("st")
                    );
                }) || roomTypes[0];

            if (preferred) {
                nextSelected[row.strItemTypeGUID] = [
                    {
                        label: preferred.strSglDblName,
                        qty: 1,
                        intSglDblID: preferred.intSglDblID,
                        raw: preferred,
                        isChild: false,
                        icon: (
                            <BedDouble size={14} className="text-emerald-500" />
                        ),
                    },
                ];
            }
        });

        setSelectedRooms(nextSelected);
    }, [ibgDataMain, ibgDataDetail]);

    // Tính giá cho một tùy chọn (loại phòng người lớn hoặc trẻ em/giường phụ) trong dòng hiện tại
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

        if (
            option.isChild ||
            (option.raw?.intAgeFrom != null && option.raw?.intAgeTo != null)
        ) {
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

    // Đóng gói dữ liệu hiển thị (displayData) và payload gửi API (submitPayload) khi bấm Đặt ngay / Giỏ hàng / Gửi yêu cầu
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
                return `${raw?.strItemTypeGUID}!${raw?.intSglDblID}!${room.qty}!${activeMealObj?.intMealIncludedTypeID ?? 0}!${raw?.strItemTypeDetailGUID}!${raw?.intChildOptionID ?? 0}#`;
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
                dtmDateFrom: checkInIso,
                dtmDateTo: checkOutIso,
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
                                const { displayData } =
                                    buildRowBookingData(row);
                                onBookNow(displayData);
                            }}
                            className="cursor-pointer px-3 h-8 rounded bg-[#4a6fa5] hover:bg-[#3b5b7e] text-white text-xs font-medium transition whitespace-nowrap"
                        >
                            {t("bookNow")}
                        </button>

                        <button
                            type="button"
                            title={t("confirmAddToCart")}
                            onClick={() =>
                                onAddToCart(buildRowBookingData(row))
                            }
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
                            onClick={() =>
                                onSendRequest(buildRowBookingData(row))
                            }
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
        <>
            {/* THÔNG TIN NHÀ CUNG CẤP, THỊ TRƯỜNG & BẢNG CHỌN PHÒNG */}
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
                                            onSelectHost(e.target.value);
                                            onSelectPriceList(null);
                                        }}
                                        className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                                    >
                                        {agentHostList.map((host: any) => (
                                            <option
                                                key={host.strCompanyOwnerGUID}
                                                value={host.strCompanyOwnerGUID}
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
                                            onSelectPriceList(e.target.value)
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

                {/* CHÍNH SÁCH KHUYẾN MÃI & PHỤ THU NGAY DƯỚI BẢNG PHÒNG */}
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

            {/* POPUP XEM CHI TIẾT PHÒNG */}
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

            {/* POPUP ĐỔI LOẠI BỮA ĂN */}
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
        </>
    );
};

export default HotelRoomTable;

import {
    Calendar,
    ChevronDown,
    ChevronUp,
    Users,
} from "lucide-react";

import {
    useEffect,
    useMemo,
    useRef,
    useState,
} from "react";

import { format } from "date-fns";

import GuestRoomPopup from "@/components/generic-filter/guess-room-popup";
import { useListPrice, useListTourChildAge } from "@/hooks/actions/useBooking";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { addCartForTour } from "@/hooks/actions/useCart";
import { QUERY_KEYS } from "@/hooks/actions/query-keys";
import { useUser } from "@/hooks/actions/useAuth";
import { useToastStore } from "@/zustand/useToastStore";
import { useListCompanyOwner } from "@/hooks/actions/useCompanyOwner";
import { paths } from "@/routes/paths";
import { useRouter } from "@/routes/hooks/use-router";
import { useTranslate } from "@/locales";
import { useCurrency } from "@/components/currency/useCurrency";
import { useListCurrency } from "@/components/currency/useListCurrency";
import { DatePopup } from "@/components/generic-filter/date-popup";
import { fCurrency } from "@/utils/format-number";
import { toBusinessDateIso } from "@/utils/format-time";

interface Props {
    item?: any;
}

type GuestValue = {
    rooms: number;
    adults: number;
    children: number;
    childAges: number[];
    roomTypes: {
        sgl: number;
        dbl: number;
        twn: number;
        tpl: number;
    };
};
const BookingForm = ({ item }: Props) => {
    const { t } = useTranslate("tour")
    useTranslate("genericFilter");
    const queryClient = useQueryClient();
    const { user } = useUser();
    const { coData } = useListCompanyOwner();
    const { selectedCurrency } = useListCurrency();
    const { currencyId } = useCurrency();
    const company =
        new URLSearchParams(location.search).get("company") || "";
    const { showToast } = useToastStore();
    const { tourChildAgeData } = useListTourChildAge({
        strTourGUID: item?.strTourGUID
    })

    const route = useRouter();

    const [canFetchPrice, setCanFetchPrice] = useState(false);
    // ================= STATE =================
    const [active, setActive] = useState<"dateOne" | "guestRoom" | null>(null);

    const [startDate, setStartDate] = useState<Date | null>(null);

    const [guestValue, setGuestValue] = useState<GuestValue>({
        rooms: 1,
        adults: 2,
        children: 0,
        childAges: [],
        roomTypes: {
            sgl: 0,
            dbl: 1,
            twn: 0,
            tpl: 0,
        },
    });

    const [selectedStar, setSelectedStar] = useState<number | null>(null);
    const [joinType, setJoinType] = useState<number | null>(null);

    // ================= REF =================
    const dateRef = useRef<HTMLDivElement>(null);
    const guestRef = useRef<HTMLDivElement>(null);

    const { mutate: addCartForTourApi } = useMutation({
        mutationFn: addCartForTour,
    });


    // ================= OUTSIDE CLICK =================
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (
                dateRef.current &&
                !dateRef.current.contains(event.target as Node) &&
                active === "dateOne"
            ) {
                setActive(null);
            }

            if (
                guestRef.current &&
                !guestRef.current.contains(event.target as Node) &&
                active === "guestRoom"
            ) {
                setActive(null);
            }
        };

        document.addEventListener("mousedown", handleClickOutside);
        return () =>
            document.removeEventListener("mousedown", handleClickOutside);
    }, [active]);

    // ================= STAR LIST =================
    const starList = useMemo(() => {
        const rawStar = item?.strListStarCateID || item?.strListEasiaCateID;
        if (!rawStar) return [];

        return String(rawStar)
            .split(",")
            .map((id: string) => Number(id.trim()))
            .filter((val) => !isNaN(val) && val > 0);
    }, [item]);

    useEffect(() => {
        if (starList.length > 0) {
            setSelectedStar(starList[0]);
        }
    }, [starList]);

    const hasStarCategory =
        Array.isArray(starList) &&
        starList.length > 0 &&
        starList.every((item) => Number(item) > 0);

    // ================= JOIN TYPE =================
    const joinTypeList = useMemo(() => {
        if (!item?.strListJoinTypeID) return [];

        return item.strListJoinTypeID
            .split(",")
            .map((id: string) => Number(id))
            .map((id: number) => ({
                value: id,
                label: id === 1
                    ? t("joinedTour")
                    : id === 2
                        ? t("privateTour")
                        : `Type ${id}`,
            }));
    }, [item]);

    useEffect(() => {
        if (joinTypeList.length > 0) {
            setJoinType(joinTypeList[0].value);
        }
    }, [joinTypeList]);

    useEffect(() => {
        if (canFetchPrice) {
            // trigger re-fetch logic (nếu hook support refetch dependency)
        }
    }, [guestValue, selectedStar, joinType]);

    const xmlNoOfChild = useMemo(() => {
        if (!guestValue.childAges?.length) {
            return null;
        }

        return guestValue.childAges
            .map((age) => `<child>${age}</child>`)
            .join("");
    }, [guestValue.childAges]);


    // ================= PRICE API =================
    const { priceData, priceLoading } = useListPrice({

        IsHasPriceKid: item?.IsHasPriceKid,

        enabled: canFetchPrice && !!startDate,

        strTourGUID: item?.strTourGUID,

        intNoOfAdult: guestValue.adults,

        intNoOfSGLSup: guestValue.roomTypes?.sgl,

        intNoOfTPLRec: guestValue.roomTypes?.tpl,

        dtmFilterDateFrom: toBusinessDateIso(startDate) ?? null,

        xmlNoOfChild,

        intEasiaCateID: selectedStar,

        intJoinTypeID: joinType,

        strPriceLevelGUID: item?.strPriceLevelGUID ?? "",
    });

    const price = priceData?.[0] ?? [];

    const getChildAgeLabel = (item: any) => {
        const name = item?.strTourChildAgeName?.toLowerCase();

        if (name?.includes("infant")) {
            return t("infants");
        }

        if (name?.includes("small")) {
            return t("smallKids");
        }

        if (name?.includes("kid")) {
            return t("kids");
        }

        switch (item?.intChildPriceOrderID) {
            case 1:
                return t("infants");
            case 2:
                return t("smallKids");
            case 3:
                return t("kids");
            default:
                return item?.strTourChildAgeName;
        }
    };

    const selectedChildPrices = useMemo(() => {
        if (!guestValue.childAges?.length || !tourChildAgeData?.length) {
            return [];
        }

        return tourChildAgeData.filter((childType: any) =>
            guestValue.childAges.some(
                (age) =>
                    age >= childType.intTourChildAgeFrom &&
                    age <= childType.intTourChildAgeTo
            )
        );
    }, [guestValue.childAges, tourChildAgeData]);

    const getChildPrice = (order: number) => {
        switch (order) {
            case 1:
                return price?.dblPriceChild1;
            case 2:
                return price?.dblPriceChild2;
            case 3:
                return price?.dblPriceChild3;
            default:
                return 0;
        }
    };

    const dtmDateTo = startDate
        ? new Date(startDate.getTime() + 1 * 24 * 60 * 60 * 1000)
        : null;

    const childPrices = selectedChildPrices.map((childType: any) => ({
        label: getChildAgeLabel(childType),
        ageFrom: childType.intTourChildAgeFrom,
        ageTo: childType.intTourChildAgeTo,
        order: childType.intChildPriceOrderID,
        price: getChildPrice(childType.intChildPriceOrderID),
    }));

    const buildPayload = () => {
        return {
            strCompanyPartnerGUID: user?.strCompanyGUID,
            strCompanyOwnerGUID: coData?.strCompanyGUID,
            strTourGUID: item?.strTourGUID,
            strTourPriceItemLevelGUID: price?.strTourPriceItemLevelGUID,
            strDepartureTourLevelGUID: null,

            intAdult: guestValue.adults,
            strListChildAge: guestValue.childAges?.join(",") ?? null,

            intSGL: guestValue.roomTypes.sgl,
            intDBL: guestValue.roomTypes.dbl,
            intTWN: guestValue.roomTypes.twn,
            intTPL: guestValue.roomTypes.tpl,

            dtmDateFrom: toBusinessDateIso(startDate),
            dtmDateTo: toBusinessDateIso(dtmDateTo),

            intCurrencyID: currencyId,
        };
    };

    const handleAddtoCart = () => {
        const payload = buildPayload();

        addCartForTourApi(payload, {
            onSuccess: () => {
                queryClient.invalidateQueries({
                    queryKey: [QUERY_KEYS.CART.LIST_CART],
                });

                route.pushQuery(
                    paths.shop.cart.list,
                    {
                        company,
                    },
                    // {
                    //     childPrices,
                    // }
                );

                showToast("success", t("addToCartSuccess"));
            },
            onError: () => {
                showToast("error", t("addToCartFailed"));
            },
        });
    };


    const handleBooking = () => {
        route.replaceParams(paths.booking.paymentBooking, { item: item, price: price, payload: buildPayload(), childPrices });
    };

    // ================= UI =================
    return (
        <div className="w-[280px] sticky top-24">
            <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm space-y-3">

                {/* HEADER */}
                <div className="flex justify-between items-start">
                    <div>
                        <h3 className="text-lg font-bold"> {t("addTour")}</h3>
                        <p className="text-[11px] text-slate-500">
                            {t("enterInfoToShowPrice")}
                        </p>
                    </div>
                </div>

                {priceLoading ? (
                    <div className="text-[12px] text-gray-500 italic">
                        {t("loadingPrice")}
                    </div>
                ) : price?.dblTotalPrice != null ? (
                    <div className="">
                        <div className="text-[24px] font-semibold text-[#0c63e6]">
                            {t("totalPrice")}: {fCurrency(price.dblTotalPrice, selectedCurrency?.label)}
                        </div>

                        <div className="text-[12px] pt-[5px]">
                            {t("pricePerGuest")}: {fCurrency(price.dblUnitPrice, selectedCurrency?.label)}
                        </div>

                        <div className="text-[12px] pt-[5px]">
                            {selectedChildPrices.map((item: any) => (
                                <div
                                    key={item.strTourChildAgeGUID}
                                    className="text-[12px] pt-[5px]"
                                >
                                    {getChildAgeLabel(item)} (
                                    {item.intTourChildAgeFrom} - {item.intTourChildAgeTo}
                                    ):{" "}
                                    {fCurrency(
                                        getChildPrice(item.intChildPriceOrderID),
                                        selectedCurrency?.label
                                    )}
                                </div>
                            ))}
                        </div>

                        <div className="text-[12px] pt-[5px]">
                            {t("remainingSlots")}: {price.intPaxRemain ?? "0"} {t("slots")}
                        </div>
                    </div>
                ) : canFetchPrice ? (
                    <div className="rounded-md border border-red-200 bg-red-50 p-2 text-[12px] font-medium italic text-red-600">
                        {t("tourHasNoPrice")}
                    </div>
                ) : null}

                {/* DATE */}
                <div ref={dateRef}>
                    <label className="text-[11px] font-semibold">  {t("startDate")}</label>

                    <button
                        type="button"
                        onClick={() =>
                            setActive(active === "dateOne" ? null : "dateOne")
                        }
                        className="cursor-pointer w-full border border-slate-300 rounded-lg px-3 py-2 text-sm flex justify-between items-center"
                    >
                        <span>
                            {startDate
                                ? format(startDate, "dd/MM/yyyy")
                                : t("selectDate")}
                        </span>

                        <Calendar size={14} />
                    </button>

                    {active === "dateOne" && (
                        <div className="absolute top-0 z-50 right-72">
                            <DatePopup
                                disableDays={Number(item?.intDayBeforeStart) || 0}
                                isOpen
                                value={startDate}
                                onApply={(val: any) => {
                                    setStartDate(val);
                                    setActive(null);

                                    if (val) {
                                        setCanFetchPrice(true);
                                    }
                                }}
                            />
                        </div>
                    )}
                </div>

                {/* GUEST */}
                <div ref={guestRef}>
                    <label className="text-[11px] font-semibold"> {t("numberOfGuests")}</label>

                    <button
                        type="button"
                        onClick={() =>
                            setActive(active === "guestRoom" ? null : "guestRoom")
                        }
                        className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm flex justify-between items-center"
                    >
                        <div className="flex gap-2 items-center">
                            <Users size={14} />

                            <span>
                                {guestValue.adults}  {t("adultShort")} • {guestValue.children} {t("childShort")} •{" "}
                                {guestValue.rooms} {t("room")}
                            </span>
                        </div>

                        {active === "guestRoom" ? (
                            <ChevronUp size={16}
                                className="pointer-events-none text-slate-500" />
                        ) : (
                            <ChevronDown size={16} className="pointer-events-none text-slate-500" />
                        )}
                    </button>

                    {active === "guestRoom" && (
                        <div className="absolute top-0 z-50 right-72">
                            <GuestRoomPopup
                                isOpen
                                isRoomDetail={true}
                                value={guestValue}
                                onDone={(val) => {
                                    setGuestValue(val);
                                    setActive(null);
                                }}
                            />
                        </div>
                    )}
                </div>

                {/* STAR */}
                <div>
                    <label className="text-[11px] font-semibold"> {t("tourCategory")}</label>

                    <div className="relative">
                        <select
                            value={selectedStar ?? ""}
                            onChange={(e) =>
                                setSelectedStar(e.target.value ? Number(e.target.value) : null)
                            }
                            className="w-full appearance-none cursor-pointer rounded-lg border border-slate-300 p-2 pr-10 text-sm"
                        >
                            {starList.map((star: any) => (
                                <option key={star} value={star}>
                                    {"⭐".repeat(star)} ({star} {t("star")})
                                </option>
                            ))}
                        </select>

                        <ChevronDown
                            size={16}
                            className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-500"
                        />
                    </div>
                </div>

                {/* TYPE */}
                <div>
                    <label className="text-[11px] font-semibold">
                        {t("tourType")}
                    </label>

                    <div className="relative">
                        <select
                            value={joinType ?? ""}
                            onChange={(e) => setJoinType(Number(e.target.value))}
                            className="w-full appearance-none cursor-pointer rounded-lg border border-slate-300 p-2 pr-10 text-sm"
                        >
                            {joinTypeList.map((t: any) => (
                                <option key={t.value} value={t.value}>
                                    {t.label}
                                </option>
                            ))}
                        </select>

                        <ChevronDown
                            size={16}
                            className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-500"
                        />
                    </div>
                </div>

                {/* BUTTON */}
                <button
                    onClick={handleBooking}
                    disabled={!startDate || !price?.strTourPriceItemLevelGUID || !hasStarCategory}
                    className="w-full bg-[#4a6fa5] hover:bg-[#3b5b7e] cursor-pointer text-white py-2.5 text-sm rounded-lg disabled:opacity-50"
                >
                    {t("bookNow")}
                </button>

                <button
                    onClick={handleAddtoCart}
                    disabled={!startDate || !price?.strTourPriceItemLevelGUID || !hasStarCategory}
                    className="w-full bg-[#4a6fa5] hover:bg-[#3b5b7e] cursor-pointer text-white py-2.5 text-sm rounded-lg disabled:opacity-50"
                >
                    {t("addToCart")}
                </button>
            </div>
        </div>
    );
};

export default BookingForm;
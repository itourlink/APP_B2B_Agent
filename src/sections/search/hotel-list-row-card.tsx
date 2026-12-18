import { Building2, MapPin, Star } from "lucide-react";
import { getUrlImage } from "@/utils/format-image";
import { isValidValue } from "@/utils/utilts";
import { paths } from "@/routes/paths";
import { useRouter } from "@/routes/hooks/use-router";
import imgDefault from "@/assets/images/default-image.jpg";
import { useTranslate } from "@/locales";
import { fCurrency } from "@/utils/format-number";
import { useLocation } from "react-router-dom";
import { useListCurrency } from "@/components/currency/useListCurrency";
import { useSupplierLocation } from "@/hooks/useSupplierLocation";

type Props = {
    hotel?: any;
    hotelLoading?: boolean;
};

const HotelListRowCard = ({ hotel, hotelLoading }: Props) => {
    const { selectedCurrency } = useListCurrency();
    const router = useRouter();
    const location = useLocation();
    const company = new URLSearchParams(location.search).get("company") || "";
    const { t } = useTranslate("search");

    const handleGoDetail = () => {
        router.pushQuery(
            paths.shop.hotel.detail,
            {
                company,
                hotelId: hotel?.strSupplierGUID,
            },
            { item: hotel },
        );
    };

    const validImage = isValidValue(hotel?.strSupplierImage);
    const imageSrc = validImage ? getUrlImage(validImage) : imgDefault;
    const displayLocation = useSupplierLocation(hotel);

    return (
        <div className="flex border border-slate-300 rounded-xl p-4 bg-white shadow-sm gap-4">
            <img
                src={imageSrc}
                alt={isValidValue(hotel?.strSupplierName)}
                onError={(e) => {
                    e.currentTarget.onerror = null;
                    e.currentTarget.src = imgDefault;
                }}
                className="w-48 h-full object-cover rounded-lg shrink-0"
            />

            <div className="flex-1">
                <button
                    onClick={handleGoDetail}
                    className="font-bold text-lg uppercase cursor-pointer hover:text-blue-500 transition-colors text-left"
                >
                    {hotel?.strSupplierName}
                </button>

                <div className="flex items-center gap-2 mt-1">
                    <Building2 size={14} className="text-gray-400 shrink-0" />

                    <span>{t("hotel")}</span>

                    <div className="flex items-center ml-1">
                        {[...Array(5)].map((_, i) => (
                            <Star
                                key={i}
                                size={14}
                                className={
                                    i < Number(isValidValue(hotel?.intEasiaCateID))
                                        ? "fill-orange-400 text-orange-400"
                                        : "text-gray-300"
                                }
                            />
                        ))}
                    </div>
                </div>

                <div className="flex items-start gap-2 mt-2">
                    <MapPin
                        size={14}
                        className="text-gray-400 mt-0.5 shrink-0"
                    />

                    <span className="line-clamp-3 leading-relaxed">
                        {displayLocation}
                    </span>
                </div>

                {isValidValue(hotel?.strComTypeName) && (
                    <div className="mt-2">
                        <span className="inline-block rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 text-[11px] font-medium text-amber-700">
                            {hotel.strComTypeName}
                        </span>
                    </div>
                )}

                <div className="flex items-center justify-between mt-4">
                    <div className="text-blue-600 font-bold text-xl">
                        {hotelLoading ? (
                            <div className="h-7 w-24 rounded bg-gray-200 animate-pulse" />
                        ) : (
                            fCurrency(
                                hotel?.dblPriceFrom,
                                selectedCurrency?.label
                            )
                        )}
                    </div>

                    <button
                        onClick={handleGoDetail}
                        className="border rounded text-blue-600 px-3 py-1 cursor-pointer hover:bg-blue-50 transition-colors text-sm font-medium"
                    >
                        {t("viewDetails")}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default HotelListRowCard;

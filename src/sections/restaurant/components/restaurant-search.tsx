import { useEffect, useState } from "react";
import { MapPin, UtensilsCrossed } from "lucide-react";
import { useLocation } from "react-router-dom";

import { GenericFilter } from "@/components/generic-filter/generic-filter";
import { useSearchDesRestaurant } from "@/hooks/actions/useRestaurant";
import { useTranslate } from "@/locales";
import { useRouter } from "@/routes/hooks/use-router";
import { paths } from "@/routes/paths";

import {
  RESTAURANT_SEARCH_PARAM,
  parseSearchState,
  serializeSearchState,
  type RestaurantGuestSelection,
} from "../utils/restaurant-utils";

interface FilterValues {
  keyword: string;
  start: Date | null;
  guest: RestaurantGuestSelection;
}

const isRealString = (v: unknown): v is string =>
  typeof v === "string" && v.trim().length > 0;

const RestaurantLocationDropdown = ({
  data = [],
  isLoading,
  onSelect,
}: {
  data: any[];
  isLoading: boolean;
  onSelect: (item: any) => void;
}) => {
  const { t } = useTranslate("restaurant");
  const { t: tSearch } = useTranslate("search");

  const flatData: any[] = Array.isArray(data?.[0]) ? data[0] : data;

  const destinations = flatData.filter(
    (item) => !isRealString(item?.strSupplierGUID) && !item?.intCateID,
  );
  const restaurants = flatData.filter(
    (item) => isRealString(item?.strSupplierGUID) || Boolean(item?.intCateID),
  );

  if (isLoading) {
    return (
      <div className="w-105 rounded-xl border border-gray-300 bg-white text-sm shadow-lg">
        <div className="flex flex-col items-center p-6 text-gray-400">
          <div className="mb-2 h-6 w-6 animate-spin rounded-full border-4 border-gray-300 border-t-[#4a6fa5]" />
          {tSearch("loading")}
        </div>
      </div>
    );
  }

  if (!flatData.length) {
    return (
      <div className="w-105 rounded-xl border border-gray-300 bg-white text-sm shadow-lg">
        <div className="flex flex-col items-center p-6 text-gray-400">
          <MapPin size={24} className="mb-2" />
          {t("noData")}
        </div>
      </div>
    );
  }

  return (
    <div className="max-h-100 w-105 overflow-y-auto rounded-xl border border-gray-300 bg-white pb-4 text-sm shadow-lg">
      {destinations.length > 0 && (
        <div className="border-b border-gray-200">
          <div className="flex items-center gap-2 p-4 text-xs font-semibold text-gray-500">
            <MapPin size={14} />
            {tSearch("destination")}
          </div>

          {destinations.map((dest, idx) => (
            <button
              key={dest?.strDestinationGUID || dest?.strDestinationCode || idx}
              type="button"
              onClick={() => onSelect({ ...dest, __type: "destination" })}
              className="flex w-full cursor-pointer gap-3 px-4 py-3 text-left transition hover:bg-[#e9e9e981]"
            >
              <MapPin className="mt-0.5 shrink-0 text-[#2566b0]" size={18} />
              <div className="font-semibold">{dest?.strDestinationName}</div>
            </button>
          ))}
        </div>
      )}

      {restaurants.length > 0 && (
        <div>
          <div className="flex items-center gap-2 p-4 text-xs font-semibold text-gray-500">
            <UtensilsCrossed size={14} />
            {t("restaurant")}
          </div>

          {restaurants.map((item, idx) => (
            <button
              key={item?.strSupplierGUID || idx}
              type="button"
              onClick={() => onSelect({ ...item, __type: "restaurant" })}
              className="flex w-full cursor-pointer gap-3 px-4 py-3 text-left transition hover:bg-[#e9e9e981]"
            >
              <UtensilsCrossed
                className="mt-0.5 shrink-0 text-[#2566b0]"
                size={18}
              />
              <div className="min-w-0">
                <div className="font-medium">{item?.strDestinationName}</div>
                {isRealString(item?.strSearchDescription) && (
                  <div className="truncate text-xs text-gray-500">
                    {item.strSearchDescription}
                  </div>
                )}
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export const RestaurantSearch = () => {
  const { t } = useTranslate("restaurant");
  const { t: tSearch } = useTranslate("search");
  const location = useLocation();
  const router = useRouter();
  const company = new URLSearchParams(location.search).get("company") || "";

  const [values, setValues] = useState<FilterValues>(() => {
    const initial = parseSearchState(location.search);
    return { keyword: initial.keyword, start: initial.date, guest: initial.guest };
  });
  const [locationCode, setLocationCode] = useState<string | null>(
    () => parseSearchState(location.search).locationCode,
  );
  const [selectedRestaurant, setSelectedRestaurant] = useState<any | null>(
    null,
  );
  const [debouncedKeyword, setDebouncedKeyword] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedKeyword(values.keyword), 300);
    return () => clearTimeout(timer);
  }, [values.keyword]);

  const { searchDesData, searchDesLoading } = useSearchDesRestaurant({
    page: 1,
    pageSize: 10,
    strFilterDestinationName: debouncedKeyword,
  });

  const handleChange = (key: string, val: any) => {
    setValues((prev) => ({ ...prev, [key]: val }));
    if (key === "keyword") {
      setSelectedRestaurant(null);
      setLocationCode(null);
    }
  };

  const handleSearch = () => {
    const keyword = values.keyword.trim();
    const searchState = serializeSearchState({
      keyword,
      locationCode,
      supplierName: !locationCode && keyword ? keyword : null,
      date: values.start ?? new Date(),
      guest: values.guest,
    });

    if (selectedRestaurant?.strSupplierGUID) {
      router.pushQuery(
        paths.shop.restaurant.detail,
        {
          ...(company ? { company } : {}),
          restaurantId: selectedRestaurant.strSupplierGUID,
          [RESTAURANT_SEARCH_PARAM]: searchState,
        },
        { item: selectedRestaurant },
      );
      return;
    }

    router.pushQuery(paths.shop.restaurant.list, {
      ...(company ? { company } : {}),
      [RESTAURANT_SEARCH_PARAM]: searchState,
    });
  };

  return (
    <GenericFilter
      filters={[
        {
          type: "search",
          key: "keyword",
          label: tSearch("destination"),
          placeholder: t("searchPlaceholder"),
          renderDropdown: ({ close }) => (
            <RestaurantLocationDropdown
              data={searchDesData}
              isLoading={searchDesLoading}
              onSelect={(item) => {
                setValues((prev) => ({
                  ...prev,
                  keyword: item?.strDestinationName || "",
                }));

                if (item?.__type === "restaurant" && item?.strSupplierGUID) {
                  setSelectedRestaurant(item);
                  setLocationCode(null);
                } else {
                  setSelectedRestaurant(null);
                  setLocationCode(item?.strDestinationCode || null);
                }

                close();
              }}
            />
          ),
        },
        { type: "date", key: "start", label: t("bookingDate") },
        { type: "guest", key: "guest" },
      ]}
      values={values}
      onChange={handleChange}
      onSearch={handleSearch}
    />
  );
};

export default RestaurantSearch;

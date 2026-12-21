import { GenericFilter } from "@/components/generic-filter/generic-filter";
import { useSearchDesRestaurant } from "@/hooks/actions/useRestaurant";
import { useTranslate } from "@/locales";
import { useRouter } from "@/routes/hooks/use-router";
import { paths } from "@/routes/paths";
import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { Flag, Map, MapPin } from "lucide-react";

const today = new Date();

interface FilterState {
  page: number;
  pageSize: number;
  strFilterDestinationName: string;
  start: Date | null;
  guestRoom: {
    rooms: number;
    adults: number;
    children: number;
    childAges: number[];
  };
}

const DEFAULT_FILTERS: FilterState = {
  page: 1,
  pageSize: 10,
  strFilterDestinationName: "",
  start: today,
  guestRoom: {
    rooms: 1,
    adults: 1,
    children: 0,
    childAges: [],
  },
};

interface Props {
  initialRestaurant?: any;
  onSearch?: (date: { start: Date | null }) => void;
}

const RestaurantLocationDes = ({
  data = [],
  isLoading,
  onSelectDestination,
}: {
  data: any[];
  isLoading: boolean;
  onSelectDestination?: (item: any) => void;
}) => {
  const { t } = useTranslate("restaurant");
  const flatData = Array.isArray(data?.[0]) ? data[0] : data;

  const isRealString = (v: any) =>
    typeof v === "string" && v.trim().length > 0;

  const destinations = flatData.filter(
    (item) => !isRealString(item?.strSupplierGUID)
  );
  const restaurants = flatData.filter((item) =>
    isRealString(item?.strSupplierGUID)
  );

  if (isLoading) {
    return (
      <div className="w-105 bg-white rounded-xl shadow-lg border border-gray-300 text-sm">
        <div className="p-6 flex flex-col items-center text-gray-400">
          <div className="mb-2 w-6 h-6 border-4 border-gray-300 border-t-[#4a6fa5] rounded-full animate-spin" />
          {t("searchingRestaurants")}
        </div>
      </div>
    );
  }

  if (!flatData.length) {
    return (
      <div className="w-105 bg-white rounded-xl shadow-lg border border-gray-300 text-sm">
        <div className="p-6 flex flex-col items-center text-gray-400">
          <MapPin size={24} className="mb-2" />
          {t("noMatchingResults")}
        </div>
      </div>
    );
  }

  return (
    <div className="w-105 bg-white rounded-xl shadow-lg border border-gray-300 text-sm max-h-100 overflow-y-auto pb-4">
      {destinations.length > 0 && (
        <div className="border-b border-gray-300">
          <div className="flex items-center gap-2 text-gray-500 text-xs font-semibold p-4">
            <MapPin size={14} />
            {t("destination")}
          </div>
          {destinations.map((destination, index) => (
            <button
              key={destination?.strDestinationCode || index}
              type="button"
              onClick={() =>
                onSelectDestination?.({
                  ...destination,
                  __type: "destination",
                })
              }
              className="flex gap-3 w-full hover:bg-[#e9e9e981] px-4 py-3 transition cursor-pointer"
            >
              <MapPin className="text-[#2566b0] mt-1 shrink-0" size={18} />
              <div className="font-semibold text-left">
                {destination?.strDestinationName}
              </div>
            </button>
          ))}
        </div>
      )}

      {restaurants.length > 0 && (
        <div>
          <div className="flex items-center gap-2 text-gray-500 text-xs font-semibold p-4">
            <Map size={14} />
            {t("restaurant")}
          </div>
          <div className="flex flex-col">
            {restaurants.map((rest, index) => (
              <button
                key={rest?.strSupplierGUID || index}
                type="button"
                onClick={() =>
                  onSelectDestination?.({
                    ...rest,
                    __type: "restaurant",
                  })
                }
                className="flex gap-3 hover:bg-[#e9e9e981] px-4 py-3 cursor-pointer"
              >
                <Flag className="text-[#2566b0] mt-1 shrink-0" size={18} />
                <div className="text-left">
                  <div className="font-medium">{rest?.strDestinationName}</div>
                  {typeof rest?.strSearchDescription === "string" &&
                    rest.strSearchDescription.trim() && (
                      <div className="text-xs text-gray-400">
                        {rest.strSearchDescription}
                      </div>
                    )}
                </div>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export const RestaurantSearch = ({ initialRestaurant, onSearch }: Props) => {
  const { t } = useTranslate("search");
  const location = useLocation();
  const router = useRouter();
  const company = new URLSearchParams(location.search).get("company");

  const [isNavigating, setIsNavigating] = useState(false);
  const [filters, setFilters] = useState<FilterState>({
    ...DEFAULT_FILTERS,
    guestRoom: { ...DEFAULT_FILTERS.guestRoom },
  });
  const [selectedRestaurant, setSelectedRestaurant] = useState<any | null>(null);
  const [strFilterLocationCode, setStrFilterLocationCode] = useState<string | null>(
    null
  );
  const [debouncedDestination, setDebouncedDestination] = useState(
    filters.strFilterDestinationName
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedDestination(filters.strFilterDestinationName);
    }, 300);
    return () => clearTimeout(timer);
  }, [filters.strFilterDestinationName]);

  const { searchDesData, searchDesLoading } = useSearchDesRestaurant({
    page: filters.page,
    pageSize: filters.pageSize,
    strFilterDestinationName: debouncedDestination,
  });

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const raw = params.get("restaurantSearchState");
    if (!raw) return;

    try {
      const parsed = JSON.parse(raw);
      setFilters((prev) => {
        if (prev.strFilterDestinationName) return prev;
        return {
          ...prev,
          ...parsed.filters,
          start: parsed.filters?.start ? new Date(parsed.filters.start) : today,
        };
      });
      if (parsed.strFilterLocationCode) {
        setStrFilterLocationCode(parsed.strFilterLocationCode);
      }
      if (parsed.selectedRestaurant?.strSupplierGUID) {
        setSelectedRestaurant(parsed.selectedRestaurant);
      }
    } catch {
      // ignore invalid state
    }
  }, [location.search]);

  const hydratedRef = useRef(false);
  useEffect(() => {
    if (hydratedRef.current || !initialRestaurant) return;
    const normalized = {
      ...initialRestaurant,
      strSupplierGUID: initialRestaurant.strSupplierGUID,
      strSupplierName:
        initialRestaurant.strSupplierName ||
        initialRestaurant.strDestinationName ||
        "",
    };
    setSelectedRestaurant(normalized);
    setFilters((prev) => ({
      ...prev,
      strFilterDestinationName:
        prev.strFilterDestinationName || normalized.strSupplierName,
    }));
    hydratedRef.current = true;
  }, [initialRestaurant]);

  const handleSearch = () => {
    const snapshot = {
      filters,
      strFilterLocationCode,
      selectedRestaurant,
    };

    const restaurant =
      selectedRestaurant && filters.strFilterDestinationName.trim()
        ? selectedRestaurant
        : null;

    if (restaurant) {
      setIsNavigating(true);
      onSearch?.({ start: filters.start });
      router.pushQuery(
        paths.shop.restaurant.detail,
        {
          company,
          restaurantId: restaurant.strSupplierGUID,
          date: filters.start?.toISOString(),
          adults: filters.guestRoom.adults,
          restaurantSearchState: JSON.stringify(snapshot),
        },
        { item: restaurant }
      );
      setIsNavigating(false);
      return;
    }

    const manualSupplierName = !strFilterLocationCode
      ? filters.strFilterDestinationName.trim() || null
      : null;

    const searchPayload = {
      dtmDateStart: filters.start ? filters.start.toISOString() : null,
      strFilterLocationCode,
      strFilterDestinationName: filters.strFilterDestinationName || null,
      strFilterSupplierName: manualSupplierName,
      intAdult: filters.guestRoom.adults,
      intChildren: filters.guestRoom.children,
    };

    router.pushQuery(paths.shop.search, {
      company,
      type: "restaurant",
      restaurantSearchState: JSON.stringify({
        ...snapshot,
        draftFilters: searchPayload,
      }),
    });
  };

  return (
    <div className="mx-auto max-w-6xl">
      <GenericFilter
        values={filters}
        isLoading={isNavigating}
        onChange={(key: string, value: any) => {
          setFilters((prev) => ({ ...prev, [key]: value }));
          if (key === "strFilterDestinationName") {
            setSelectedRestaurant(null);
            setStrFilterLocationCode(null);
          }
        }}
        onSearch={handleSearch}
        filters={[
          {
            type: "search",
            key: "strFilterDestinationName",
            label: t("destination"),
            placeholder: t("searchPlaceholder"),
            renderDropdown: ({ close }) => (
              <RestaurantLocationDes
                data={searchDesData}
                isLoading={searchDesLoading}
                onSelectDestination={(selected) => {
                  setFilters((prev) => ({
                    ...prev,
                    strFilterDestinationName: selected?.strDestinationName || "",
                  }));
                  if (selected.__type === "destination") {
                    setStrFilterLocationCode(selected?.strDestinationCode || null);
                    setSelectedRestaurant(null);
                  }
                  if (selected.__type === "restaurant") {
                    setSelectedRestaurant(selected);
                    setStrFilterLocationCode(null);
                  }
                  close();
                }}
              />
            ),
          },
          {
            type: "date",
            key: "start",
            label: t("checkInDate"),
          },
          {
            type: "guest",
            key: "guestRoom",
            label: t("guests"),
          },
        ]}
      />
    </div>
  );
};

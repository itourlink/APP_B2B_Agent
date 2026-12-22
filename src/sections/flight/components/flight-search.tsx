import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { Flag, Map, MapPin } from "lucide-react";

import { GenericFilter } from "@/components/generic-filter/generic-filter";
import { useSearchDesFlight } from "@/hooks/actions/useFilght";
import { useTranslate } from "@/locales";
import { useRouter } from "@/routes/hooks/use-router";
import { paths } from "@/routes/paths";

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
  isItinerary?: boolean;
  onSearch?: (date: { start: Date | null }) => void;
}

const FlightLocationDes = ({
  data = [],
  isLoading,
  onSelectDestination,
}: {
  data: any[];
  isLoading: boolean;
  onSelectDestination?: (item: any) => void;
}) => {
  const { t } = useTranslate("flight");
  const flatData = Array.isArray(data?.[0]) ? data[0] : data;

  const isRealString = (v: unknown) =>
    typeof v === "string" && v.trim().length > 0;

  const destinations = flatData.filter(
    (item: any) => !isRealString(item?.strSupplierGUID),
  );
  const suppliers = flatData.filter((item: any) =>
    isRealString(item?.strSupplierGUID),
  );

  if (isLoading) {
    return (
      <div className="w-105 rounded-xl border border-gray-300 bg-white text-sm shadow-lg">
        <div className="flex flex-col items-center p-6 text-gray-400">
          <div className="mb-2 h-6 w-6 animate-spin rounded-full border-4 border-gray-300 border-t-[#4a6fa5]" />
          {t("updating")}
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
        <div className="border-b border-gray-300">
          <div className="flex items-center gap-2 p-4 text-xs font-semibold text-gray-500">
            <MapPin size={14} />
            {t("featuredFlights")}
          </div>
          {destinations.map((destination: any, index: number) => (
            <button
              key={destination?.strDestinationCode || index}
              type="button"
              onClick={() =>
                onSelectDestination?.({
                  ...destination,
                  __type: "destination",
                })
              }
              className="flex w-full cursor-pointer gap-3 px-4 py-3 transition hover:bg-[#e9e9e981]"
            >
              <MapPin className="mt-1 shrink-0 text-[#2566b0]" size={18} />
              <div className="text-left">
                <div className="font-semibold">
                  {destination?.strDestinationName}
                </div>
                {typeof destination?.strTextSearch === "string" &&
                  destination.strTextSearch.trim() && (
                    <div className="text-xs text-gray-400">
                      {destination.strTextSearch}
                    </div>
                  )}
              </div>
            </button>
          ))}
        </div>
      )}

      {suppliers.length > 0 && (
        <div>
          <div className="flex items-center gap-2 p-4 text-xs font-semibold text-gray-500">
            <Map size={14} />
            {t("supplierName")}
          </div>
          <div className="flex flex-col">
            {suppliers.map((sup: any, index: number) => (
              <button
                key={sup?.strSupplierGUID || index}
                type="button"
                onClick={() =>
                  onSelectDestination?.({
                    ...sup,
                    __type: "supplier",
                  })
                }
                className="flex cursor-pointer gap-3 px-4 py-3 hover:bg-[#e9e9e981]"
              >
                <Flag className="mt-1 shrink-0 text-[#2566b0]" size={18} />
                <div className="text-left">
                  <div className="font-medium">{sup?.strDestinationName}</div>
                  {typeof sup?.strSearchDescription === "string" &&
                    sup.strSearchDescription.trim() && (
                      <div className="text-xs text-gray-400">
                        {sup.strSearchDescription}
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

export const FlightSearch = ({ isItinerary = false, onSearch }: Props) => {
  const { t } = useTranslate("search");
  const location = useLocation();
  const router = useRouter();
  const company = new URLSearchParams(location.search).get("company");

  const [isNavigating, setIsNavigating] = useState(false);
  const [filters, setFilters] = useState<FilterState>({
    ...DEFAULT_FILTERS,
    guestRoom: { ...DEFAULT_FILTERS.guestRoom },
  });
  const [selectedFlight, setSelectedFlight] = useState<any | null>(null);
  const [strFilterLocationCode, setStrFilterLocationCode] = useState<
    string | null
  >(null);
  const [debouncedDestination, setDebouncedDestination] = useState(
    filters.strFilterDestinationName,
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedDestination(filters.strFilterDestinationName);
    }, 300);
    return () => clearTimeout(timer);
  }, [filters.strFilterDestinationName]);

  const { searchDesData, searchDesLoading } = useSearchDesFlight({
    page: filters.page,
    pageSize: filters.pageSize,
    strFilterDestinationName: debouncedDestination,
    isItinerary,
  });

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const raw = params.get("flightSearchState");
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
      if (parsed.selectedFlight?.strSupplierGUID) {
        setSelectedFlight(parsed.selectedFlight);
      }
    } catch {
      // ignore invalid state
    }
  }, [location.search]);

  const handleSearch = () => {
    const snapshot = {
      filters,
      strFilterLocationCode,
      selectedFlight,
    };

    const supplier =
      selectedFlight && filters.strFilterDestinationName.trim()
        ? selectedFlight
        : null;

    if (supplier) {
      setIsNavigating(true);
      onSearch?.({ start: filters.start });
      router.pushQuery(
        paths.shop.flight.detail,
        {
          company,
          supplierGuid: supplier.strSupplierGUID,
          date: filters.start?.toISOString(),
          adults: filters.guestRoom.adults,
          childAges: filters.guestRoom.childAges.join(","),
          flightSearchState: JSON.stringify(snapshot),
        },
        { item: supplier },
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
      childAges: filters.guestRoom.childAges,
    };

    router.pushQuery(paths.shop.search, {
      company,
      type: "flight",
      flightSearchState: JSON.stringify({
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
            setSelectedFlight(null);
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
              <FlightLocationDes
                data={searchDesData}
                isLoading={searchDesLoading}
                onSelectDestination={(selected) => {
                  setFilters((prev) => ({
                    ...prev,
                    strFilterDestinationName:
                      selected?.strDestinationName || "",
                  }));
                  if (selected.__type === "destination") {
                    setStrFilterLocationCode(
                      selected?.strDestinationCode || null,
                    );
                    setSelectedFlight(null);
                  }
                  if (selected.__type === "supplier") {
                    setSelectedFlight(selected);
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

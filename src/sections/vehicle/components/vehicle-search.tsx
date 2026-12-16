import { useEffect, useState } from "react";
import { CarFront, MapPin } from "lucide-react";
import { useLocation } from "react-router-dom";

import { GenericFilter } from "@/components/generic-filter/generic-filter";
import { useSearchDesVehicle } from "@/hooks/actions/useVehicle";
import { useTranslate } from "@/locales";
import { useRouter } from "@/routes/hooks/use-router";
import { paths } from "@/routes/paths";

type VehicleSearchMode = "supplier" | "itinerary";

interface VehicleFilterState {
  searchMode: VehicleSearchMode;
  strFilterDestinationName: string;
  start: Date | null;
  guest: {
    adults: number;
    children: number;
    childAges: number[];
  };
}

const getStartOfToday = () => {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
};

const createDefaultFilters = (): VehicleFilterState => ({
  searchMode: "supplier",
  strFilterDestinationName: "",
  start: new Date(),
  guest: {
    adults: 1,
    children: 0,
    childAges: [],
  },
});

const isRealString = (value: unknown): value is string =>
  typeof value === "string" && value.trim().length > 0;

const VehicleLocationDropdown = ({
  data = [],
  isLoading,
  onSelect,
}: {
  data: any[];
  isLoading: boolean;
  onSelect: (item: any) => void;
}) => {
  const { t } = useTranslate("vehicle");
  const { t: tSearch } = useTranslate("search");

  const flatData = Array.isArray(data?.[0]) ? data[0] : data;

  const destinations = flatData.filter(
    (item) => !isRealString(item?.strSupplierGUID),
  );
  const suppliers = flatData.filter((item) =>
    isRealString(item?.strSupplierGUID),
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
              <div className="min-w-0">
                <div className="font-semibold">{dest?.strDestinationName}</div>
                {isRealString(dest?.strTextSearch) && (
                  <div className="truncate text-xs text-gray-500">
                    {dest.strTextSearch}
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
            <CarFront size={14} />
            {t("vehicle")}
          </div>

          <div className="flex flex-col">
            {suppliers.map((supplier, idx) => (
              <button
                key={supplier?.strSupplierGUID || idx}
                type="button"
                onClick={() => onSelect({ ...supplier, __type: "supplier" })}
                className="flex w-full cursor-pointer gap-3 px-4 py-3 text-left transition hover:bg-[#e9e9e981]"
              >
                <CarFront className="mt-0.5 shrink-0 text-[#2566b0]" size={18} />
                <div className="min-w-0">
                  <div className="font-medium">
                    {supplier?.strDestinationName || supplier?.strSupplierName}
                  </div>
                  {isRealString(supplier?.strSearchDescription) && (
                    <div className="truncate text-xs text-gray-500">
                      {supplier.strSearchDescription}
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

const VehicleSearch = () => {
  const { t } = useTranslate("vehicle");
  const { t: tSearch } = useTranslate("search");
  const location = useLocation();
  const router = useRouter();
  const company = new URLSearchParams(location.search).get("company") || "";

  const [filters, setFilters] =
    useState<VehicleFilterState>(createDefaultFilters);
  const [selectedSupplier, setSelectedSupplier] = useState<any | null>(null);
  const [locationCode, setLocationCode] = useState<string | null>(null);
  const [debouncedKeyword, setDebouncedKeyword] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedKeyword(filters.strFilterDestinationName);
    }, 300);
    return () => clearTimeout(timer);
  }, [filters.strFilterDestinationName]);

  useEffect(() => {
    const raw = new URLSearchParams(location.search).get("vehicleSearchState");
    if (!raw) return;

    try {
      const parsed = JSON.parse(raw);
      const parsedStart = parsed.filters?.start
        ? new Date(parsed.filters.start)
        : null;
      const validStart =
        parsedStart &&
        !Number.isNaN(parsedStart.getTime()) &&
        parsedStart >= getStartOfToday()
          ? parsedStart
          : new Date();

      const restoredGuest = parsed.filters?.guest;
      const restoredMode: VehicleSearchMode =
        parsed.filters?.searchMode === "itinerary" ||
        parsed.draftFilters?.isItinerary
          ? "itinerary"
          : "supplier";

      setFilters((prev) => ({
        ...prev,
        searchMode: restoredMode,
        strFilterDestinationName:
          parsed.filters?.strFilterDestinationName ??
          prev.strFilterDestinationName,
        start: validStart,
        guest: restoredGuest
          ? {
              adults: restoredGuest.adults || 1,
              children: restoredGuest.children || 0,
              childAges: restoredGuest.childAges || [],
            }
          : prev.guest,
      }));
      setLocationCode(parsed.draftFilters?.strFilterLocationCode ?? null);
      setSelectedSupplier(
        parsed.selectedSupplier?.strSupplierGUID
          ? parsed.selectedSupplier
          : null,
      );
    } catch {
      // Ignore malformed search state in URL
    }
  }, [location.search]);

  const isItineraryMode = filters.searchMode === "itinerary";

  const { searchDesData, searchDesLoading } = useSearchDesVehicle({
    page: 1,
    pageSize: 10,
    strFilterDestinationName: debouncedKeyword,
    isItinerary: isItineraryMode,
  });

  const handleChange = (key: string, val: any) => {
    if (key === "searchMode") {
      setFilters((prev) => ({
        ...prev,
        searchMode: val as VehicleSearchMode,
        strFilterDestinationName: "",
      }));
      setSelectedSupplier(null);
      setLocationCode(null);
      setDebouncedKeyword("");
      return;
    }

    setFilters((prev) => ({ ...prev, [key]: val }));
    if (key === "strFilterDestinationName") {
      setSelectedSupplier(null);
      setLocationCode(null);
    }
  };

  const handleSearch = () => {
    const startDate = filters.start ?? new Date();

    if (!isItineraryMode && selectedSupplier?.strSupplierGUID) {
      router.pushQuery(
        paths.shop.vehicle.detail,
        {
          ...(company ? { company } : {}),
          vehicleId: selectedSupplier.strSupplierGUID,
        },
        { item: selectedSupplier },
      );
      return;
    }

    const manualKeyword = !locationCode
      ? filters.strFilterDestinationName.trim() || null
      : null;

    const payload = {
      isItinerary: isItineraryMode,
      strFilterLocationCode: locationCode,
      strFilterSupplierName: !isItineraryMode ? manualKeyword : null,
      strFilterItineraryName: isItineraryMode ? manualKeyword : null,
      strFilterDestinationName: filters.strFilterDestinationName.trim() || null,
      dtmDateStart: startDate.toISOString(),
      intNoAdult: filters.guest.adults || 1,
      arrChildren: filters.guest.childAges || [],
    };

    const snapshot = {
      filters: {
        ...filters,
        start: startDate.toISOString(),
      },
      draftFilters: payload,
      selectedSupplier: null,
    };

    router.pushQuery(
      paths.shop.search,
      {
        ...(company ? { company } : {}),
        type: "vehicle",
        vehicleSearchState: JSON.stringify(snapshot),
      },
      {
        isSearchVehicle: payload,
      },
    );
  };

  return (
    <GenericFilter
      filters={[
        {
          type: "select",
          key: "searchMode",
          label: t("searchMode"),
          options: [
            { value: "supplier", label: t("listSuppliers") },
            { value: "itinerary", label: t("listItineraries") },
          ],
        },
        {
          type: "search",
          key: "strFilterDestinationName",
          label: tSearch("destination"),
          placeholder: tSearch("searchPlaceholder"),
          renderDropdown: ({ close }) => (
            <VehicleLocationDropdown
              data={searchDesData}
              isLoading={searchDesLoading}
              onSelect={(item) => {
                setFilters((prev) => ({
                  ...prev,
                  strFilterDestinationName:
                    item?.strDestinationName || item?.strSupplierName || "",
                }));

                if (item?.__type === "supplier" && item?.strSupplierGUID) {
                  setSelectedSupplier(item);
                  setLocationCode(null);
                } else {
                  setSelectedSupplier(null);
                  setLocationCode(item?.strDestinationCode || null);
                }

                close();
              }}
            />
          ),
        },
        {
          type: "date",
          key: "start",
          label: t("departureDate"),
        },
        {
          type: "guest",
          key: "guest",
        },
      ]}
      values={filters}
      onChange={handleChange}
      onSearch={handleSearch}
    />
  );
};

export default VehicleSearch;

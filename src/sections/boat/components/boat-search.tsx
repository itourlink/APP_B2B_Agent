import { useEffect, useState } from "react";
import { Anchor, MapPin } from "lucide-react";
import { useLocation } from "react-router-dom";

import { GenericFilter } from "@/components/generic-filter/generic-filter";
import { useSearchDesBoat } from "@/hooks/actions/useBoat";
import { useTranslate } from "@/locales";
import { useRouter } from "@/routes/hooks/use-router";
import { paths } from "@/routes/paths";

interface BoatFilterState {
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

const createDefaultFilters = (): BoatFilterState => ({
  strFilterDestinationName: "",
  start: new Date(),
  guest: {
    adults: 1,
    children: 0,
    childAges: [],
  },
});

const isRealString = (v: unknown): v is string =>
  typeof v === "string" && v.trim().length > 0;

const BoatLocationDropdown = ({
  data = [],
  isLoading,
  onSelect,
}: {
  data: any[];
  isLoading: boolean;
  onSelect: (item: any) => void;
}) => {
  const { t } = useTranslate("boat");
  const { t: tSearch } = useTranslate("search");

  const flatData = Array.isArray(data?.[0]) ? data[0] : data;

  const destinations = flatData.filter(
    (item) => !isRealString(item?.strSupplierGUID) && !item?.intCateID,
  );
  const boats = flatData.filter(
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

      {boats.length > 0 && (
        <div>
          <div className="flex items-center gap-2 p-4 text-xs font-semibold text-gray-500">
            <Anchor size={14} />
            {t("cruise")}
          </div>

          <div className="flex flex-col">
            {boats.map((boat, idx) => (
              <button
                key={boat?.strSupplierGUID || idx}
                type="button"
                onClick={() => onSelect({ ...boat, __type: "boat" })}
                className="flex w-full cursor-pointer gap-3 px-4 py-3 text-left transition hover:bg-[#e9e9e981]"
              >
                <Anchor className="mt-0.5 shrink-0 text-[#2566b0]" size={18} />
                <div className="min-w-0">
                  <div className="font-medium">{boat?.strDestinationName}</div>
                  {isRealString(boat?.strSearchDescription) && (
                    <div className="truncate text-xs text-gray-500">
                      {boat.strSearchDescription}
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

const BoatSearch = () => {
  const { t } = useTranslate("boat");
  const { t: tSearch } = useTranslate("search");
  const location = useLocation();
  const router = useRouter();
  const company = new URLSearchParams(location.search).get("company") || "";

  const [filters, setFilters] = useState<BoatFilterState>(createDefaultFilters);
  const [selectedBoat, setSelectedBoat] = useState<any | null>(null);
  const [locationCode, setLocationCode] = useState<string | null>(null);
  const [debouncedKeyword, setDebouncedKeyword] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedKeyword(filters.strFilterDestinationName);
    }, 300);
    return () => clearTimeout(timer);
  }, [filters.strFilterDestinationName]);

  useEffect(() => {
    const raw = new URLSearchParams(location.search).get("boatSearchState");
    if (!raw) return;

    try {
      const parsed = JSON.parse(raw);
      const parsedStart = parsed.filters?.start ? new Date(parsed.filters.start) : null;
      const validStart =
        parsedStart && !Number.isNaN(parsedStart.getTime()) && parsedStart >= getStartOfToday()
          ? parsedStart
          : new Date();
      const restoredGuest = parsed.filters?.guest || parsed.filters?.guestRoom;

      setFilters((prev) => ({
        ...prev,
        strFilterDestinationName:
          parsed.filters?.strFilterDestinationName ?? prev.strFilterDestinationName,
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
      setSelectedBoat(parsed.selectedBoat?.strSupplierGUID ? parsed.selectedBoat : null);
    } catch {
      // Ignore malformed search state in URL
    }
  }, [location.search]);

  const { searchDesData, searchDesLoading } = useSearchDesBoat({
    page: 1,
    pageSize: 10,
    strFilterDestinationName: debouncedKeyword,
  });

  const handleChange = (key: string, val: any) => {
    setFilters((prev) => ({ ...prev, [key]: val }));
    if (key === "strFilterDestinationName") {
      setSelectedBoat(null);
      setLocationCode(null);
    }
  };

  const handleSearch = () => {
    const startDate = filters.start ?? new Date();

    if (selectedBoat?.strSupplierGUID) {
      router.pushQuery(
        paths.shop.boat.detail,
        {
          ...(company ? { company } : {}),
          boatId: selectedBoat.strSupplierGUID,
        },
        { item: selectedBoat },
      );
      return;
    }

    const manualSupplierName = !locationCode
      ? filters.strFilterDestinationName.trim() || null
      : null;

    const payload = {
      strFilterLocationCode: locationCode,
      strFilterSupplierName: manualSupplierName,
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
      selectedBoat: null,
    };

    router.pushQuery(
      paths.shop.search,
      {
        ...(company ? { company } : {}),
        type: "boat",
        boatSearchState: JSON.stringify(snapshot),
      },
      {
        isSearchBoat: payload,
      },
    );
  };

  return (
    <GenericFilter
      filters={[
        {
          type: "search",
          key: "strFilterDestinationName",
          label: tSearch("destination"),
          placeholder: tSearch("searchPlaceholder"),
          renderDropdown: ({ close }) => (
            <BoatLocationDropdown
              data={searchDesData}
              isLoading={searchDesLoading}
              onSelect={(item) => {
                setFilters((prev) => ({
                  ...prev,
                  strFilterDestinationName: item?.strDestinationName || "",
                }));

                if (item?.__type === "boat" && item?.strSupplierGUID) {
                  setSelectedBoat(item);
                  setLocationCode(null);
                } else {
                  setSelectedBoat(null);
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

export default BoatSearch;

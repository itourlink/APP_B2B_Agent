import { useLocation } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { QUERY_KEYS } from "@/hooks/actions/query-keys";
import { useListCateByCompanyGUID, useListTourPublish, useListTourSeries } from "@/hooks/actions/useTour";
import { TourListCard } from "./tour-list-card";
import { useListHotel, useSearchHotel } from "@/hooks/actions/useHotel";
import { useListBoat } from "@/hooks/actions/useBoat";
import { useListVehicle, useListVehicleMappingPrice } from "@/hooks/actions/useVehicle";
import { useListRestaurant } from "@/hooks/actions/useRestaurant";
import { useListGuideFee } from "@/hooks/actions/useGuideFee";
import { useListFlight } from "@/hooks/actions/useFilght";
import SearchFilter from "./search-filter";
import { useEffect, useMemo, useRef, useState } from "react";
import { LayoutGrid, List } from "lucide-react";
import Pagination from "@/components/pagination/pagination";
import { useListCompanyOwner } from "@/hooks/actions/useCompanyOwner";
import { useUser } from "@/hooks/actions/useAuth";
import HotelListRowCard from "./hotel-list-row-card";
import TourSearch from "../tour/components/tour-search";
import HotelSearch from "../hotel/components/hotel-search";
import BoatSearch from "../boat/components/boat-search";
import { BoatCard, BoatCardList } from "../boat/components/boat-list";
import VehicleSearch from "../vehicle/components/vehicle-search";
import {
  VehicleCardGrid,
  VehicleCardList,
  VehicleItineraryCard,
} from "../vehicle/components/vehicle-list";
import { RestaurantSearch } from "../restaurant/components/restaurant-search";
import {
  RestaurantCardGrid,
} from "../restaurant/components/restaurant-list";
import { GuideFeeSearch } from "../guide-fee/components/guide-fee-search";
import {
  GuideCardGrid,
  GuideCardList,
} from "../guide-fee/components/guide-fee-list";
import { FlightSearch } from "../flight/components/flight-search";
import { FlightCard } from "../flight/components/flight-list";
import { HotelCard } from "../hotel/components/hotel-card";
import { useTranslate } from "@/locales";
import { useCurrency } from "@/components/currency/useCurrency";
import { useListCurrency } from "@/components/currency/useListCurrency";
import TourListSeries from "./tour-list-series";
import { useRouter } from "@/routes/hooks/use-router";

const SearchView = () => {
  const router = useRouter()
  const queryClient = useQueryClient()
  const { t } = useTranslate("search")
  const { currencyId } = useCurrency();
  const { selectedCurrency } = useListCurrency();
  const location = useLocation();
  const state = (location.state || {}) as any;

  const urlParams = new URLSearchParams(location.search);
  const searchType = urlParams.get("type");
  const isSeries = state?.isTourSeries;
  const searchTourPayload = state?.isSearchTour || {};
  const searchSnapshot = state?.tourSearchState
    ? JSON.parse(state.tourSearchState)
    : null;
  const hotelSearchSnapshot =
    state?.hotelSearchState
      ? JSON.parse(state.hotelSearchState)
      : null;
  const boatSearchSnapshot = useMemo(() => {
    const raw = urlParams.get("boatSearchState");
    if (!raw) return null;
    try {
      return JSON.parse(raw);
    } catch {
      return null;
    }
  }, [location.search]);
  const vehicleSearchSnapshot = useMemo(() => {
    const raw = urlParams.get("vehicleSearchState");
    if (!raw) return null;
    try {
      return JSON.parse(raw);
    } catch {
      return null;
    }
  }, [location.search]);

  const restaurantSearchSnapshot = useMemo(() => {
    const raw = urlParams.get("restaurantSearchState");
    if (!raw) return null;
    try {
      return JSON.parse(raw);
    } catch {
      return null;
    }
  }, [location.search]);

  const guideSearchSnapshot = useMemo(() => {
    const raw = urlParams.get("guideSearchState");
    if (!raw) return null;
    try {
      return JSON.parse(raw);
    } catch {
      return null;
    }
  }, [location.search]);

  const flightSearchSnapshot = useMemo(() => {
    const raw = urlParams.get("flightSearchState");
    if (!raw) return null;
    try {
      return JSON.parse(raw);
    } catch {
      return null;
    }
  }, [location.search]);
  const [pageSeries, setPageSeries] = useState(1);
  const [pageTour, setPageTour] = useState(1);
  const [pageHotel, setPageHotel] = useState(1);
  const [pageBoat, setPageBoat] = useState(1);
  const [pageVehicle, setPageVehicle] = useState(1);
  const [pageRestaurant, setPageRestaurant] = useState(1);
  const [pageGuide, setPageGuide] = useState(1);
  const [pageFlight, setPageFlight] = useState(1);
  const [boatViewMode, setBoatViewMode] = useState<"list" | "grid">("list");
  const [vehicleViewMode, setVehicleViewMode] = useState<"list" | "grid">("list");
  const [guideViewMode, setGuideViewMode] = useState<"list" | "grid">("grid");
  const [flightViewMode, setFlightViewMode] = useState<"list" | "grid">("grid");
  const [boatMaxPrice, setBoatMaxPrice] = useState<number | undefined>(undefined);
  const [vehicleMaxPrice, setVehicleMaxPrice] = useState<number | undefined>(undefined);
  const [guideMaxPrice, setGuideMaxPrice] = useState<number | undefined>(undefined);
  const [flightMaxPrice, setFlightMaxPrice] = useState<number | undefined>(undefined);
  const mode = state?.mode; // "quick" | "list"
  const isQuick = mode === "quick";
  const isSearchBoat = searchType === "boat" || Boolean(state?.isSearchBoat);
  const isSearchVehicle = searchType === "vehicle" || Boolean(state?.isSearchVehicle);
  const isSearchRestaurant =
    searchType === "restaurant" || Boolean(state?.isSearchRestaurant);
  const isSearchGuide =
    searchType === "guide" || Boolean(state?.isSearchGuide);
  const isSearchFlight =
    searchType === "flight" || Boolean(state?.isSearchFlight);
  const isSearchHotel =
    !isSearchBoat &&
    !isSearchVehicle &&
    !isSearchRestaurant &&
    !isSearchGuide &&
    !isSearchFlight &&
    (mode === "quick" || Boolean(state?.isSearchHotel));

  const [pageSize, setPageSize] = useState(9);

  const handlePageSizeChange = (value: number) => {
    setPageSize(value);
    setPageSeries(1);
    setPageTour(1);
    setPageHotel(1);
    setPageBoat(1);
    setPageVehicle(1);
    setPageRestaurant(1);
    setPageGuide(1);
    setPageFlight(1);
  };

  const getTotalPages = (listData: any, pageSize: number) => {
    const totalRecords = listData?.[0]?.intTotalRecords || 0;
    return Math.ceil(totalRecords / pageSize);
  };

  // ================= TOUR FILTER STATE =================
  const [tourFilter, setTourFilter] = useState({
    intCateID: searchTourPayload?.intCateID ?? null,

    intProductID: searchTourPayload?.intProductID ?? null,

    strNoOfDayRange: null,
    strFilterServiceName: searchTourPayload?.strFilterServiceName ?? null,
    strListEasiaCateID: null,
    strListTransportOptionID: null,

    strLocationCode: searchTourPayload?.strLocationCode ?? null,

    dtmFilterDateValidFrom: searchTourPayload?.dtmFilterDateValidFrom ?? null,

    dtmFilterDateValidTo: searchTourPayload?.dtmFilterDateValidTo ?? null,

    strPriceFromRange: null,
  });

  // ================= SERIES FILTER STATE =================
  const [seriesFilter, setSeriesFilter] = useState({
    intCateID: searchTourPayload?.intCateID ?? null,

    intProductID: searchTourPayload?.intProductID ?? null,

    strNoOfDayRange: null,
    strFilterServiceName: searchTourPayload?.strFilterServiceName ?? null,
    strListEasiaCateID: null,
    strListTransportOptionID: null,

    strPriceFromRange: null,

    intNoOfAdult: searchTourPayload?.intNoOfAdult,

    strListNoOfChild: searchTourPayload?.strListNoOfChild,

    intNoOfSGLSup: searchTourPayload?.intNoOfSGLSup,

    intNoOfTPLRec: searchTourPayload?.intNoOfTPLRec,

    strLocationCode: searchTourPayload?.strLocationCode ?? null,

    dtmFilterDateValidFrom: searchTourPayload?.dtmFilterDateValidFrom ?? null,

    dtmFilterDateValidTo: searchTourPayload?.dtmFilterDateValidTo ?? null,
  });

  const [hotelFilter, setHotelFilter] = useState({
    strFilterSupplierName: null,
    strPriceFromRange: null,
    strListEasiaCateID: null,
  });

  const [boatFilter, setBoatFilter] = useState({
    strFilterSupplierName: null,
    strPriceFromRange: null,
    strListEasiaCateID: null,
  });

  const [vehicleFilter, setVehicleFilter] = useState({
    strFilterSupplierName: null,
    strPriceFromRange: null,
    strListEasiaCateID: null,
  });

  // ================= TEMP FILTER =================
  const [tempTourFilter, setTempTourFilter] = useState(tourFilter);
  const hotelParams =
    hotelSearchSnapshot?.draftFilters ||
    state?.isSearchHotel ||
    {};
  const boatParams =
    boatSearchSnapshot?.draftFilters ||
    state?.isSearchBoat ||
    {};
  const vehicleParams =
    vehicleSearchSnapshot?.draftFilters ||
    state?.isSearchVehicle ||
    {};
  const restaurantParams =
    restaurantSearchSnapshot?.draftFilters ||
    state?.isSearchRestaurant ||
    {};
  const [tempSeriesFilter, setTempSeriesFilter] = useState(seriesFilter);

  const [tempHotelFilter, setTempHotelFilter] = useState(hotelFilter);
  const [tempBoatFilter, setTempBoatFilter] = useState(boatFilter);
  const [tempVehicleFilter, setTempVehicleFilter] = useState(vehicleFilter);
  const [guideFilter, setGuideFilter] = useState({
    strFilterSupplierName: null,
    strPriceFromRange: null,
    strListEasiaCateID: null,
  });
  const [tempGuideFilter, setTempGuideFilter] = useState(guideFilter);
  const [flightFilter, setFlightFilter] = useState({
    strFilterSupplierName: null,
    strPriceFromRange: null,
    strListEasiaCateID: null,
  });
  const [tempFlightFilter, setTempFlightFilter] = useState(flightFilter);

  useEffect(() => {
    setTempHotelFilter(hotelFilter);
  }, [hotelFilter]);

  useEffect(() => {
    setTempBoatFilter(boatFilter);
  }, [boatFilter]);

  useEffect(() => {
    setTempVehicleFilter(vehicleFilter);
  }, [vehicleFilter]);

  useEffect(() => {
    setTempGuideFilter(guideFilter);
  }, [guideFilter]);

  useEffect(() => {
    setTempFlightFilter(flightFilter);
  }, [flightFilter]);

  useEffect(() => {
    setTempSeriesFilter(seriesFilter);
  }, [seriesFilter]);

  useEffect(() => {
    setTempTourFilter(tourFilter);
  }, [tourFilter]);

  // ================= API =================

  const isFixedTourSearch =
    !isSeries &&
    !isSearchHotel &&
    !isSearchBoat &&
    !isSearchVehicle &&
    !isSearchRestaurant &&
    !isSearchGuide &&
    !isSearchFlight &&
    Number(tourFilter?.intCateID) === 33;

  useListCateByCompanyGUID(isFixedTourSearch);

  const { tdpData, tdpLoading } = useListTourPublish(
    !isSeries && !isSearchHotel && !isSearchBoat && !isSearchVehicle && !isSearchRestaurant && !isSearchGuide && !isSearchFlight
      ? {
        ...searchTourPayload,
        page: pageTour,
        pageSize,
        ...tourFilter,
      }
      : null,
  );
  const { tsData, tsLoading } = useListTourSeries(
    isSeries && !isSearchBoat && !isSearchVehicle && !isSearchRestaurant
      ? {
        ...searchTourPayload,
        ...seriesFilter,
        page: pageSeries,
        pageSize,
      }
      : null,
  );

  const { coData } = useListCompanyOwner();
  const { user } = useUser();

  // QUICK HOTEL
  const quickHotel = useSearchHotel(
    isQuick
      ? {
        intCurPage: pageHotel,
        intPageSize: pageSize,

        strCompanyOwnerGUID: coData?.strCompanyGUID,
        strCompanyPartnerGUID: user?.strCompanyGUID,
        intCurrencyID: currencyId,

        ...hotelParams,

        strFilterSupplierName:
          hotelFilter?.strFilterSupplierName ||
          hotelParams?.strFilterDestinationName ||
          null,

        strListEasiaCateID:
          hotelFilter?.strListEasiaCateID,

        strPriceFromRange:
          hotelFilter?.strPriceFromRange,

        strOrder: null,
        strSupplierGUID: null,
        tblsReturn: "[0],[1],[2]",
      }
      : undefined
  );


  // LIST HOTEL
  const listHotel = useListHotel(
    !isQuick && isSearchHotel
      ? {
        strCompanyPartnerGUID: user?.strCompanyGUID,
        strCompanyOwnerGUID: coData?.strCompanyGUID,
        intCurrencyID: currencyId,

        ...hotelParams,

        strFilterSupplierName:
          hotelFilter?.strFilterSupplierName ||
          (!hotelParams?.strFilterLocationCode
            ? hotelParams?.strFilterSupplierName
            : null) ||
          null,

        strPriceFromRange:
          hotelFilter?.strPriceFromRange,

        strListEasiaCateID:
          hotelFilter?.strListEasiaCateID,

        page: pageHotel,
        pageSize: pageSize,
        tblsReturn: "[0]",
      }
      : undefined
  );

  // LIST RESTAURANT
  const listRestaurant = useListRestaurant(
    isSearchRestaurant
      ? {
        strFilterLocationCode: restaurantParams?.strFilterLocationCode || null,
        strFilterSupplierName:
          (!restaurantParams?.strFilterLocationCode
            ? restaurantParams?.strFilterSupplierName
            : null) || null,
        dtmDateStart: restaurantParams?.dtmDateStart ?? null,
        page: pageRestaurant,
        pageSize,
        enabled: true,
      }
      : { enabled: false }
  );

  // LIST GUIDE FEE
  const guideParams = guideSearchSnapshot?.draftFilters || {};
  const listGuide = useListGuideFee(
    isSearchGuide
      ? {
        strFilterLocationCode: guideParams?.strFilterLocationCode || null,
        strFilterSupplierName:
          guideFilter?.strFilterSupplierName ||
          (!guideParams?.strFilterLocationCode
            ? guideParams?.strFilterSupplierName
            : null) ||
          null,
        strPriceFromRange: guideFilter?.strPriceFromRange || null,
        strListEasiaCateID: guideFilter?.strListEasiaCateID || null,
        dtmDateStart: guideParams?.dtmDateStart ?? null,
        page: pageGuide,
        pageSize,
        enabled: true,
      }
      : { page: 1, pageSize, enabled: false },
  );

  useEffect(() => {
    const apiMax = Number(listGuide.guideFeeData?.[0]?.dblMaxPriceFrom ?? 0);
    if (isSearchGuide && apiMax > 0 && !guideMaxPrice) {
      setGuideMaxPrice(apiMax);
    }
  }, [isSearchGuide, listGuide.guideFeeData, guideMaxPrice]);

  // LIST FLIGHT
  const flightParams = flightSearchSnapshot?.draftFilters || {};
  const listFlight = useListFlight(
    isSearchFlight
      ? {
        strFilterLocationCode: flightParams?.strFilterLocationCode || null,
        strFilterSupplierName:
          flightFilter?.strFilterSupplierName ||
          (!flightParams?.strFilterLocationCode
            ? flightParams?.strFilterSupplierName
            : null) ||
          null,
        strPriceFromRange: flightFilter?.strPriceFromRange || null,
        strListEasiaCateID: flightFilter?.strListEasiaCateID || null,
        dtmDateStart: flightParams?.dtmDateStart ?? null,
        page: pageFlight,
        pageSize,
        enabled: true,
      }
      : { page: 1, pageSize, enabled: false },
  );

  useEffect(() => {
    const apiMax = Number(listFlight.flightData?.[0]?.dblMaxPriceFrom ?? 0);
    if (isSearchFlight && apiMax > 0 && !flightMaxPrice) {
      setFlightMaxPrice(apiMax);
    }
  }, [isSearchFlight, listFlight.flightData, flightMaxPrice]);

  // LIST BOAT
  const listBoat = useListBoat(
    isSearchBoat
      ? {
        strFilterLocationCode: boatParams?.strFilterLocationCode || null,
        strFilterSupplierName:
          boatFilter?.strFilterSupplierName ||
          (!boatParams?.strFilterLocationCode
            ? boatParams?.strFilterSupplierName
            : null) ||
          null,
        strPriceFromRange: boatFilter?.strPriceFromRange || null,
        strListEasiaCateID: boatFilter?.strListEasiaCateID || null,
        dtmDateStart: boatParams?.dtmDateStart ?? undefined,
        page: pageBoat,
        pageSize,
        tblsReturn: "[0]",
      }
      : undefined,
    isSearchBoat,
  );
  const boatListItems = listBoat.boatData?.[0] ?? [];

  useEffect(() => {
    const apiMax = Number(boatListItems?.[0]?.dblMaxPriceFrom);
    if (isSearchBoat && apiMax > 0 && !boatMaxPrice) {
      setBoatMaxPrice(apiMax);
    }
  }, [isSearchBoat, boatListItems, boatMaxPrice]);

  // LIST VEHICLE (Supplier mode vs Itinerary mode)
  const isVehicleItinerary = Boolean(vehicleParams?.isItinerary);

  const listVehicle = useListVehicle(
    isSearchVehicle && !isVehicleItinerary
      ? {
        strFilterLocationCode: vehicleParams?.strFilterLocationCode || null,
        strFilterSupplierName:
          vehicleFilter?.strFilterSupplierName ||
          (!vehicleParams?.strFilterLocationCode
            ? vehicleParams?.strFilterSupplierName
            : null) ||
          null,
        strPriceFromRange: vehicleFilter?.strPriceFromRange || null,
        strListEasiaCateID: vehicleFilter?.strListEasiaCateID || null,
        dtmDateStart: vehicleParams?.dtmDateStart ?? undefined,
        page: pageVehicle,
        pageSize,
        tblsReturn: "[0]",
      }
      : undefined,
    isSearchVehicle && !isVehicleItinerary,
  );

  const listVehicleItinerary = useListVehicleMappingPrice(
    isSearchVehicle && isVehicleItinerary
      ? {
        strFilterLocationCode: vehicleParams?.strFilterLocationCode || null,
        strFilterItineraryName:
          vehicleFilter?.strFilterSupplierName ||
          (!vehicleParams?.strFilterLocationCode
            ? vehicleParams?.strFilterItineraryName
            : null) ||
          null,
        strPriceRange: vehicleFilter?.strPriceFromRange || null,
        dtmDateStart: vehicleParams?.dtmDateStart ?? undefined,
        page: pageVehicle,
        pageSize,
        tblsReturn: "[0][1]",
      }
      : undefined,
    isSearchVehicle && isVehicleItinerary,
  );

  const vehicleListItems = isVehicleItinerary
    ? listVehicleItinerary.mpData ?? []
    : listVehicle.vehicleData ?? [];

  useEffect(() => {
    const apiMax = Number(
      isVehicleItinerary
        ? vehicleListItems?.[0]?.dblMaxPriceTo
        : vehicleListItems?.[0]?.dblMaxPriceFrom,
    );
    if (isSearchVehicle && apiMax > 0 && !vehicleMaxPrice) {
      setVehicleMaxPrice(apiMax);
    }
  }, [isSearchVehicle, isVehicleItinerary, vehicleListItems, vehicleMaxPrice]);

  const tsTotalPages = getTotalPages(tsData, pageSize);
  const tourTotalPages = getTotalPages(tdpData, pageSize);
  const quickHotelTotalPages = getTotalPages(
    quickHotel.searchData,
    pageSize
  );

  const listHotelTotalPages = getTotalPages(
    listHotel.hotelData,
    pageSize
  );

  // ================= RESET PAGE =================
  useEffect(() => {
    setPageSeries(1);
    setPageTour(1);
    setPageHotel(1);
    setPageBoat(1);
    setPageVehicle(1);
    setPageRestaurant(1);
    setPageGuide(1);
    setPageFlight(1);
  }, [isSeries, isSearchHotel, isSearchBoat, isSearchVehicle, isSearchRestaurant, isSearchGuide, isSearchFlight]);

  // ================= RAW DATA =================
  const rawData = useMemo(() => {
    if (isSearchBoat) return boatListItems;
    if (isSearchVehicle) return vehicleListItems;
    if (isSeries) return tsData || [];

    if (isSearchHotel) {
      return isQuick
        ? quickHotel.searchData || []
        : listHotel.hotelData || [];
    }

    return tdpData || [];
  }, [
    boatListItems,
    vehicleListItems,
    tsData,
    tdpData,
    quickHotel.searchData,
    listHotel.hotelData,
    isSeries,
    isSearchHotel,
    isSearchBoat,
    isSearchVehicle,
    isQuick,
  ]);

  // ================= PAGE FIX =================
  useEffect(() => {
    const totalPages = getTotalPages(tsData, pageSize);

    if (pageSeries > totalPages && totalPages > 0) {
      setPageSeries(1);
    }
  }, [tsData, pageSeries]);

  useEffect(() => {
    const totalPages = getTotalPages(tdpData, pageSize);

    if (pageTour > totalPages && totalPages > 0) {
      setPageTour(1);
    }
  }, [tdpData, pageTour]);

  useEffect(() => {

    const hotelSource = isQuick
      ? quickHotel.searchData
      : listHotel.hotelData;

    const totalPages = getTotalPages(
      hotelSource,
      pageSize
    );

    if (pageHotel > totalPages && totalPages > 0) {
      setPageHotel(1);
    }

  }, [
    quickHotel.searchData,
    listHotel.hotelData,
    pageHotel,
    isQuick,
    pageSize,
  ]);

  // ================= LOADING =================
  const hotelLoadingState = isSearchHotel
    ? isQuick
      ? quickHotel.searchLoading
      : listHotel.hotelLoading
    : false;

  const vehicleLoadingState = isVehicleItinerary
    ? listVehicleItinerary.mpLoading
    : listVehicle.vehicleLoading;

  const vehicleTotalRecords = isVehicleItinerary
    ? listVehicleItinerary.totalRecords
    : listVehicle.totalRecords;

  const vehicleTotalPages = isVehicleItinerary
    ? listVehicleItinerary.totalPages
    : listVehicle.totalPages;

  const loading =
    (isSearchBoat && listBoat.boatLoading) ||
    (isSearchVehicle && vehicleLoadingState) ||
    (isSearchRestaurant && listRestaurant.restaurantLoading) ||
    (isSearchGuide && listGuide.guideFeeLoading) ||
    (isSearchFlight && listFlight.flightLoading) ||
    (!isSearchBoat &&
      !isSearchVehicle &&
      !isSearchRestaurant &&
      !isSearchGuide &&
      !isSearchFlight &&
      !isSearchHotel &&
      (tsLoading || tdpLoading)) ||
    hotelLoadingState;

  const resultCount = isSearchBoat
    ? listBoat.totalRecords
    : isSearchVehicle
      ? vehicleTotalRecords
      : isSearchRestaurant
        ? listRestaurant.totalRecords
        : isSearchGuide
          ? listGuide.totalRecords
          : isSearchFlight
            ? listFlight.totalRecords
            : rawData?.[0]?.intTotalRecords || 0;

  const [selectedDates, setSelectedDates] = useState<Record<string, string>>({});
  const prevLocationKeyRef = useRef(location.key);

  const invalidateActiveSearch = () => {
    if (isSearchBoat) {
      queryClient.invalidateQueries({
        queryKey: [QUERY_KEYS.BOAT.LIST_BOAT],
      });
    } else if (isSearchVehicle) {
      queryClient.invalidateQueries({
        queryKey: [
          isVehicleItinerary
            ? QUERY_KEYS.VEHICLE.LIST_MAPPING_PRICE
            : QUERY_KEYS.VEHICLE.LIST_VEHICLE,
        ],
      });
    } else if (isSeries) {
      queryClient.invalidateQueries({
        queryKey: [QUERY_KEYS.TOUR.LIST_TOUR_SERIES],
      });
    } else if (isSearchHotel) {
      queryClient.invalidateQueries({
        queryKey: [
          isQuick ? QUERY_KEYS.HOTEL.LIST_SEARCH_HOTEL : QUERY_KEYS.HOTEL.LIST_HOTEL,
        ],
      });
    } else if (isSearchRestaurant) {
      queryClient.invalidateQueries({
        queryKey: [QUERY_KEYS.RESTAURANT.LIST_RESTAURANT],
      });
    } else if (isSearchGuide) {
      queryClient.invalidateQueries({
        queryKey: [QUERY_KEYS.GUIDE_FEE.LIST_GUIDE_FEE],
      });
    } else if (isSearchFlight) {
      queryClient.invalidateQueries({
        queryKey: [QUERY_KEYS.FLIGHT.LIST_FLIGHT],
      });
    } else {
      queryClient.invalidateQueries({
        queryKey: [QUERY_KEYS.TOUR.LIST_TOUR_PUBLISH],
      });
    }
  };

  useEffect(() => {
    const nextPayload =
      searchSnapshot?.draftFilters2 ||
      state?.isSearchTour ||
      {};

    setTourFilter({
      intCateID: nextPayload?.intCateID ?? null,
      intProductID: nextPayload?.intProductID ?? null,
      strNoOfDayRange: null,
      strFilterServiceName: nextPayload?.strFilterServiceName ?? null,
      strListEasiaCateID: null,
      strListTransportOptionID: null,
      strLocationCode: nextPayload?.strLocationCode ?? null,
      dtmFilterDateValidFrom: nextPayload?.dtmFilterDateValidFrom ?? null,
      dtmFilterDateValidTo: nextPayload?.dtmFilterDateValidTo ?? null,
      strPriceFromRange: null,
    });

    setSeriesFilter({
      intCateID: nextPayload?.intCateID ?? null,
      intProductID: nextPayload?.intProductID ?? null,
      strNoOfDayRange: null,
      strFilterServiceName: nextPayload?.strFilterServiceName ?? null,
      strListEasiaCateID: null,
      strListTransportOptionID: null,
      strPriceFromRange: null,
      intNoOfAdult: nextPayload?.intNoOfAdult,
      strListNoOfChild: nextPayload?.strListNoOfChild,
      intNoOfSGLSup: nextPayload?.intNoOfSGLSup,
      intNoOfTPLRec: nextPayload?.intNoOfTPLRec,
      strLocationCode: nextPayload?.strLocationCode ?? null,
      dtmFilterDateValidFrom: nextPayload?.dtmFilterDateValidFrom ?? null,
      dtmFilterDateValidTo: nextPayload?.dtmFilterDateValidTo ?? null,
    });

    // HOTEL

    setHotelFilter({
      strFilterSupplierName: null,
      strPriceFromRange: null,
      strListEasiaCateID: null,
    });

    // BOAT
    setBoatFilter({
      strFilterSupplierName: null,
      strPriceFromRange: null,
      strListEasiaCateID: null,
    });
    setBoatMaxPrice(undefined);

    // VEHICLE
    setVehicleFilter({
      strFilterSupplierName: null,
      strPriceFromRange: null,
      strListEasiaCateID: null,
    });
    setVehicleMaxPrice(undefined);

    setPageSeries(1);
    setPageTour(1);
    setPageHotel(1);
    setPageBoat(1);
    setPageVehicle(1);
    setPageRestaurant(1);
    setPageGuide(1);
    setPageFlight(1);

    if (prevLocationKeyRef.current !== location.key) {
      prevLocationKeyRef.current = location.key;
      invalidateActiveSearch();
    }

  }, [location.key]);

  const getDateRange = (from: string, to: string) => {
    const dates: string[] = [];

    const current = new Date(from);
    const end = new Date(to);

    while (current <= end) {
      dates.push(current.toISOString());
      current.setDate(current.getDate() + 1);
    }

    return dates;
  };

  const payloadSearch = searchSnapshot?.filters;

  return (
    <div className="">
      <div className="sticky top-30 z-[49] mt-[-50px]">
        {searchType === "tour" && (
          <TourSearch />
        )}

        {searchType === "hotel" && (
          <HotelSearch initialHotel={hotelFilter} />
        )}

        {searchType === "boat" && (
          <BoatSearch />
        )}

        {searchType === "vehicle" && (
          <VehicleSearch />
        )}

        {searchType === "restaurant" && (
          <RestaurantSearch />
        )}

        {searchType === "guide" && (
          <GuideFeeSearch />
        )}

        {searchType === "flight" && (
          <FlightSearch />
        )}
      </div>

      <div className="mt-20 max-w-7xl mx-auto px-4 pb-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* FILTER */}
          {!isSearchRestaurant && (
            <div className="lg:col-span-3">
              <SearchFilter
                isSeries={isSeries}
                isHotel={isSearchHotel || isSearchBoat || isSearchVehicle || isSearchGuide || isSearchFlight}
                isBoat={isSearchBoat}
                isVehicle={isSearchVehicle}
                isQuick={isQuick}
                maxPriceOverride={
                  isSearchBoat
                    ? boatMaxPrice
                    : isSearchVehicle
                      ? vehicleMaxPrice
                      : isSearchGuide
                        ? guideMaxPrice
                        : isSearchFlight
                          ? flightMaxPrice
                          : undefined
                }

                tourFilter={
                  isSearchBoat
                    ? tempBoatFilter
                    : isSearchVehicle
                      ? tempVehicleFilter
                      : isSearchGuide
                        ? tempGuideFilter
                        : isSearchFlight
                          ? tempFlightFilter
                          : isSearchHotel
                            ? tempHotelFilter
                            : tempTourFilter
                }

                setTourFilter={
                  isSearchBoat
                    ? setTempBoatFilter
                    : isSearchVehicle
                      ? setTempVehicleFilter
                      : isSearchGuide
                        ? setTempGuideFilter
                        : isSearchFlight
                          ? setTempFlightFilter
                          : isSearchHotel
                            ? setTempHotelFilter
                            : setTempTourFilter
                }

                seriesFilter={tempSeriesFilter}
                setSeriesFilter={setTempSeriesFilter}

                onApply={() => {
                  if (isSearchBoat) {
                    setBoatFilter({
                      ...tempBoatFilter,
                    });
                    setPageBoat(1);
                  } else if (isSearchVehicle) {
                    setVehicleFilter({
                      ...tempVehicleFilter,
                    });
                    setPageVehicle(1);
                  } else if (isSearchGuide) {
                    setGuideFilter({
                      ...tempGuideFilter,
                    });
                    setPageGuide(1);
                  } else if (isSearchFlight) {
                    setFlightFilter({
                      ...tempFlightFilter,
                    });
                    setPageFlight(1);
                  } else if (isSeries) {
                    setSeriesFilter({
                      ...tempSeriesFilter,
                    });

                    setPageSeries(1);

                  } else if (isSearchHotel) {

                    setHotelFilter({
                      ...tempHotelFilter,
                    });

                    setPageHotel(1);

                  } else {

                    setTourFilter({
                      ...tempTourFilter,
                    });

                    setPageTour(1);
                  }

                  invalidateActiveSearch();
                }}
              />
            </div>
          )}

          {/* CONTENT */}
          <div className={isSearchRestaurant ? "lg:col-span-12" : "lg:col-span-9"}>
            <div className="mb-6 flex items-center justify-between gap-4">
              <div className="text-2xl font-semibold">
                {loading ? t("loading") : t("searchResultCount", { count: resultCount })}
              </div>

              {(isSearchBoat || isSearchVehicle || isSearchGuide || isSearchFlight) && (
                <div className="flex items-center gap-1 rounded-lg border border-gray-200 bg-gray-50 p-1">
                  <button
                    type="button"
                    onClick={() =>
                      isSearchBoat
                        ? setBoatViewMode("grid")
                        : isSearchGuide
                          ? setGuideViewMode("grid")
                          : isSearchFlight
                            ? setFlightViewMode("grid")
                            : setVehicleViewMode("grid")
                    }
                    className={`cursor-pointer rounded-md p-1.5 transition-all ${(isSearchBoat ? boatViewMode : isSearchGuide ? guideViewMode : isSearchFlight ? flightViewMode : vehicleViewMode) === "grid"
                        ? "bg-[#2566b0] text-white shadow-sm"
                        : "text-gray-400 hover:bg-gray-200"
                      }`}
                  >
                    <LayoutGrid size={16} />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      isSearchBoat
                        ? setBoatViewMode("list")
                        : isSearchGuide
                          ? setGuideViewMode("list")
                          : isSearchFlight
                            ? setFlightViewMode("list")
                            : setVehicleViewMode("list")
                    }
                    className={`cursor-pointer rounded-md p-1.5 transition-all ${(isSearchBoat ? boatViewMode : isSearchGuide ? guideViewMode : isSearchFlight ? flightViewMode : vehicleViewMode) === "list"
                        ? "bg-[#2566b0] text-white shadow-sm"
                        : "text-gray-400 hover:bg-gray-200"
                      }`}
                  >
                    <List size={16} />
                  </button>
                </div>
              )}
            </div>

            <TourListSeries
              loading={tsLoading}
              data={rawData}
              pageSeries={pageSeries}
              setPageSeries={setPageSeries}
              tsTotalPages={tsTotalPages}
              tsData={tsData}
              handlePageSizeChange={handlePageSizeChange}
              payloadSearch={payloadSearch}
              searchTourPayload={searchTourPayload}
              seriesFilter={seriesFilter}
              selectedDates={selectedDates}
              setSelectedDates={setSelectedDates}
              selectedCurrency={selectedCurrency}
              router={router}
              t={t}
              getDateRange={getDateRange}
              isSeries={isSeries}
            />

            {/* HOTEL */}
            {isSearchHotel && (
              <>
                {hotelLoadingState ? (
                  <div className="flex items-center justify-center py-20">
                    <div className="h-10 w-10 animate-spin rounded-full border-4 border-gray-200 border-t-blue-600" />
                  </div>
                ) : (
                  <>
                    {/* QUICK MODE */}
                    {isQuick ? (
                      <>
                        {quickHotel.searchData?.length > 0 ? (
                          <div
                            className={
                              quickHotel.roomsData?.length > 0
                                ? "flex flex-col gap-5"
                                : "grid grid-cols-3 gap-6"
                            }
                          >
                            {quickHotel.searchData.map((item: any) => {
                              const hotelRooms = (quickHotel.roomsData || []).filter(
                                (r: any) =>
                                  (r?.strSupplierGUID || "").toUpperCase() ===
                                  (item?.strSupplierGUID || "").toUpperCase(),
                              );
                              return (
                                <HotelCard
                                  key={item?.strSupplierGUID}
                                  hotel={item}
                                  hotelLoading={hotelLoadingState}
                                  rooms={hotelRooms}
                                  roomDetails={quickHotel.roomDetailsData}
                                />
                              );
                            })}
                          </div>
                        ) : (
                          <div className="w-full py-20 flex items-center justify-center text-gray-500">
                            {t("noHotelData")}
                          </div>
                        )}
                      </>
                    ) : (
                      <>
                        {listHotel.hotelData?.length > 0 ? (
                          <div className="flex flex-col gap-4">
                            {listHotel.hotelData.map((item: any) => (
                              <HotelListRowCard
                                key={item?.strSupplierGUID}
                                hotel={item}
                                hotelLoading={hotelLoadingState}
                              />
                            ))}
                          </div>
                        ) : (
                          <div className="w-full py-20 flex items-center justify-center text-gray-500">
                            {t("noHotelData")}
                          </div>
                        )}
                      </>
                    )}

                    {/* PAGINATION */}
                    <Pagination
                      currentPage={pageHotel}
                      onPageChange={setPageHotel}
                      totalPages={
                        isQuick
                          ? quickHotelTotalPages || 1
                          : listHotelTotalPages || 1
                      }

                      totalRecords={
                        isQuick
                          ? quickHotel.searchData?.[0]?.intTotalRecords || 0
                          : listHotel.hotelData?.[0]?.intTotalRecords || 0
                      }
                      recordsPerPage={pageSize}
                      onRecordsPerPageChange={handlePageSizeChange}
                    />
                  </>
                )}
              </>
            )}

            {/* BOAT */}
            {isSearchBoat && (
              <>
                {listBoat.boatLoading ? (
                  <div className="flex items-center justify-center py-20">
                    <div className="h-10 w-10 animate-spin rounded-full border-4 border-gray-200 border-t-blue-600" />
                  </div>
                ) : (
                  <>
                    {boatListItems.length > 0 ? (
                      boatViewMode === "grid" ? (
                        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                          {boatListItems.map((item: any) => (
                            <BoatCard
                              key={item?.strSupplierGUID}
                              boat={item}
                            />
                          ))}
                        </div>
                      ) : (
                        <div className="flex flex-col gap-4">
                          {boatListItems.map((item: any) => (
                            <BoatCardList
                              key={item?.strSupplierGUID}
                              boat={item}
                            />
                          ))}
                        </div>
                      )
                    ) : (
                      <div className="flex w-full items-center justify-center py-20 text-gray-500">
                        {t("noData")}
                      </div>
                    )}

                    {listBoat.totalRecords > 0 && (
                      <Pagination
                        currentPage={pageBoat}
                        onPageChange={setPageBoat}
                        totalPages={listBoat.totalPages || 1}
                        totalRecords={listBoat.totalRecords}
                        recordsPerPage={pageSize}
                        onRecordsPerPageChange={handlePageSizeChange}
                      />
                    )}
                  </>
                )}
              </>
            )}

            {/* VEHICLE */}
            {isSearchVehicle && (
              <>
                {vehicleLoadingState ? (
                  <div className="flex items-center justify-center py-20">
                    <div className="h-10 w-10 animate-spin rounded-full border-4 border-gray-200 border-t-blue-600" />
                  </div>
                ) : (
                  <>
                    {vehicleListItems.length > 0 ? (
                      isVehicleItinerary ? (
                        <div className="flex flex-col gap-4">
                          {vehicleListItems.map((item: any, idx: number) => (
                            <VehicleItineraryCard
                              key={item?.strSupplierMappingPriceGUID || idx}
                              itinerary={item}
                              priceList={listVehicleItinerary.mpPriceList}
                            />
                          ))}
                        </div>
                      ) : vehicleViewMode === "grid" ? (
                        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                          {vehicleListItems.map((item: any) => (
                            <VehicleCardGrid
                              key={item?.strVehicleGUID || item?.strSupplierGUID}
                              vehicle={item}
                            />
                          ))}
                        </div>
                      ) : (
                        <div className="flex flex-col gap-4">
                          {vehicleListItems.map((item: any) => (
                            <VehicleCardList
                              key={item?.strVehicleGUID || item?.strSupplierGUID}
                              vehicle={item}
                            />
                          ))}
                        </div>
                      )
                    ) : (
                      <div className="flex w-full items-center justify-center py-20 text-gray-500">
                        {t("noData")}
                      </div>
                    )}

                    {vehicleTotalRecords > 0 && (
                      <Pagination
                        currentPage={pageVehicle}
                        onPageChange={setPageVehicle}
                        totalPages={vehicleTotalPages || 1}
                        totalRecords={vehicleTotalRecords}
                        recordsPerPage={pageSize}
                        onRecordsPerPageChange={handlePageSizeChange}
                      />
                    )}
                  </>
                )}
              </>
            )}

            {/* RESTAURANT */}
            {isSearchRestaurant && (
              <>
                {listRestaurant.restaurantLoading ? (
                  <div className="flex items-center justify-center py-20">
                    <div className="h-10 w-10 animate-spin rounded-full border-4 border-gray-200 border-t-blue-600" />
                  </div>
                ) : (
                  <>
                    {listRestaurant.restaurantData.length > 0 ? (
                      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                        {listRestaurant.restaurantData.map((rest: any) => (
                          <RestaurantCardGrid
                            key={rest?.strSupplierGUID}
                            restaurant={rest}
                          />
                        ))}
                      </div>
                    ) : (
                      <div className="flex w-full items-center justify-center py-20 text-gray-500">
                        {t("noData")}
                      </div>
                    )}

                    {listRestaurant.totalRecords > 0 && (
                      <Pagination
                        currentPage={pageRestaurant}
                        onPageChange={setPageRestaurant}
                        totalPages={listRestaurant.totalPages || 1}
                        totalRecords={listRestaurant.totalRecords}
                        recordsPerPage={pageSize}
                        onRecordsPerPageChange={handlePageSizeChange}
                      />
                    )}
                  </>
                )}
              </>
            )}

            {/* GUIDE FEE */}
            {isSearchGuide && (
              <>
                {listGuide.guideFeeLoading ? (
                  <div className="flex items-center justify-center py-20">
                    <div className="h-10 w-10 animate-spin rounded-full border-4 border-gray-200 border-t-blue-600" />
                  </div>
                ) : (
                  <>
                    {listGuide.guideFeeData.length > 0 ? (
                      guideViewMode === "grid" ? (
                        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                          {listGuide.guideFeeData.map((guide: any) => (
                            <GuideCardGrid
                              key={guide?.strSupplierGUID}
                              guide={guide}
                            />
                          ))}
                        </div>
                      ) : (
                        <div className="flex flex-col gap-4">
                          {listGuide.guideFeeData.map((guide: any) => (
                            <GuideCardList
                              key={guide?.strSupplierGUID}
                              guide={guide}
                            />
                          ))}
                        </div>
                      )
                    ) : (
                      <div className="flex w-full items-center justify-center py-20 text-gray-500">
                        {t("noData")}
                      </div>
                    )}

                    {listGuide.totalRecords > 0 && (
                      <Pagination
                        currentPage={pageGuide}
                        onPageChange={setPageGuide}
                        totalPages={listGuide.totalPages || 1}
                        totalRecords={listGuide.totalRecords}
                        recordsPerPage={pageSize}
                        onRecordsPerPageChange={handlePageSizeChange}
                      />
                    )}
                  </>
                )}
              </>
            )}

            {/* FLIGHT */}
            {isSearchFlight && (
              <>
                {listFlight.flightLoading ? (
                  <div className="flex items-center justify-center py-20">
                    <div className="h-10 w-10 animate-spin rounded-full border-4 border-gray-200 border-t-blue-600" />
                  </div>
                ) : (
                  <>
                    {listFlight.flightData.length > 0 ? (
                      <div
                        className={
                          flightViewMode === "grid"
                            ? "grid grid-cols-1 gap-5 md:grid-cols-2"
                            : "flex flex-col gap-4"
                        }
                      >
                        {listFlight.flightData.map((flight: any) => (
                          <FlightCard
                            key={flight?.strSupplierGUID}
                            flight={flight}
                            viewMode={flightViewMode}
                          />
                        ))}
                      </div>
                    ) : (
                      <div className="flex w-full items-center justify-center py-20 text-gray-500">
                        {t("noData")}
                      </div>
                    )}

                    {listFlight.totalRecords > 0 && (
                      <Pagination
                        currentPage={pageFlight}
                        onPageChange={setPageFlight}
                        totalPages={listFlight.totalPages || 1}
                        totalRecords={listFlight.totalRecords}
                        recordsPerPage={pageSize}
                        onRecordsPerPageChange={handlePageSizeChange}
                      />
                    )}
                  </>
                )}
              </>
            )}

            {/* TOUR */}
            {!loading && !isSeries && !isSearchHotel && !isSearchBoat && !isSearchVehicle && !isSearchRestaurant && !isSearchGuide && !isSearchFlight && (
              <div className="grid grid-cols-3 gap-6">
                {rawData.map((item: any) => (
                  <TourListCard key={item?.strTourGUID} tour={item} />
                ))}
              </div>
            )}
            {!isSeries && !isSearchHotel && !isSearchBoat && !isSearchVehicle && !isSearchRestaurant && !isSearchGuide && !isSearchFlight && !tdpLoading && (
              <Pagination
                currentPage={pageTour}
                onPageChange={setPageTour}
                totalPages={tourTotalPages || 1}
                totalRecords={tdpData?.[0]?.intTotalRecords || 0}
                recordsPerPage={pageSize}
                onRecordsPerPageChange={handlePageSizeChange}
              />
            )}
          </div>
        </div>
      </div>
    </div >
  );
};

export default SearchView;

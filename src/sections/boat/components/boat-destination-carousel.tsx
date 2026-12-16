import { useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Image as ImageIcon } from "lucide-react";
import { useLocation } from "react-router-dom";

import imgDefault from "@/assets/images/default-image.jpg";
import { useCompanyDes } from "@/hooks/actions/useCompanyOwner";
import { useTranslate } from "@/locales";
import { useRouter } from "@/routes/hooks/use-router";
import { paths } from "@/routes/paths";
import { getUrlImage } from "@/utils/format-image";
import { isValidValue } from "@/utils/utilts";

const BoatDestinationCard = ({
  dest,
  onClick,
  unitLabel,
}: {
  dest: any;
  onClick: () => void;
  unitLabel: string;
}) => {
  const hasImage =
    typeof dest?.strCityImage === "string" &&
    isValidValue(dest.strCityImage) !== "---";

  return (
    <div
      onClick={onClick}
      className="group flex flex-none cursor-pointer flex-col items-center gap-3"
    >
      <div className="relative flex h-40 w-28 items-center justify-center overflow-hidden rounded-[24px] border border-gray-100 bg-gray-50 shadow-[0_8px_16px_-4px_rgba(0,0,0,0.08)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_16px_32px_-10px_rgba(0,0,0,0.18)] md:h-48 md:w-32">
        {hasImage ? (
          <img
            src={getUrlImage(dest.strCityImage)}
            alt={isValidValue(dest?.strDestinationName)}
            onError={(e) => {
              e.currentTarget.onerror = null;
              e.currentTarget.src = imgDefault;
            }}
            className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-110"
          />
        ) : (
          <div className="rounded-full border border-gray-100 bg-white/60 p-4">
            <ImageIcon size={28} className="text-gray-400" strokeWidth={1.5} />
          </div>
        )}
      </div>

      <p className="w-32 truncate px-2 text-center text-sm font-semibold text-gray-900 group-hover:text-[#2566b0]">
        {isValidValue(dest?.strDestinationName)}
      </p>

      {Number(dest?.intTotalItems) > 0 && (
        <span className="-mt-2 text-xs text-gray-500">
          {dest.intTotalItems} {unitLabel}
        </span>
      )}
    </div>
  );
};

const BoatDestinationCarousel = () => {
  const { t } = useTranslate("boat");
  const { t: tTour } = useTranslate("tour");
  const router = useRouter();
  const location = useLocation();
  const company = new URLSearchParams(location.search).get("company") || "";

  const [filters] = useState({
    page: 1,
    pageSize: 20,
    intFilterByCateID: 3,
  });

  const { tcdData, tcdLoading, tcdError } = useCompanyDes(filters);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  const handleSelectDestination = (dest: any) => {
    const todayIso = new Date().toISOString();
    const locationCode =
      dest?.strLocationCode || dest?.strDestinationCode || null;

    const payload = {
      strFilterLocationCode: locationCode,
      strFilterSupplierName: null,
      strFilterDestinationName: dest?.strDestinationName || null,
      dtmDateStart: todayIso,
      intNoAdult: 1,
      arrChildren: [],
    };

    const snapshot = {
      filters: {
        strFilterDestinationName: dest?.strDestinationName || "",
        start: todayIso,
        guestRoom: {
          rooms: 1,
          adults: 1,
          children: 0,
          childAges: [],
        },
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

  const scroll = (direction: "left" | "right") => {
    if (!scrollRef.current) return;
    const { scrollLeft, clientWidth } = scrollRef.current;
    scrollRef.current.scrollTo({
      left:
        direction === "left"
          ? scrollLeft - clientWidth * 0.7
          : scrollLeft + clientWidth * 0.7,
      behavior: "smooth",
    });
  };

  if (tcdError || (!tcdLoading && (!tcdData || tcdData.length === 0))) {
    return null;
  }

  return (
    <section className="mx-auto max-w-7xl px-6 py-12">
      <div className="mb-10 text-center">
        <h2 className="text-2xl font-bold tracking-tight text-gray-900">
          {tTour("topDestinations")}
        </h2>
      </div>

      {tcdLoading ? (
        <div className="flex gap-6 overflow-hidden py-4">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className="flex flex-none flex-col items-center gap-3">
              <div className="h-40 w-28 animate-pulse rounded-[24px] bg-gray-200 md:h-48 md:w-32" />
              <div className="h-4 w-24 animate-pulse rounded bg-gray-200" />
            </div>
          ))}
        </div>
      ) : (
        <div className="group/carousel relative">
          <button
            type="button"
            onClick={() => scroll("left")}
            className="absolute left-0 top-1/2 z-10 flex h-10 w-10 -translate-x-4 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-gray-100 bg-white/90 text-gray-700 opacity-0 shadow-lg backdrop-blur-sm transition-all hover:bg-[#2566b0] hover:text-white group-hover/carousel:opacity-100"
            aria-label="Previous"
          >
            <ChevronLeft size={20} />
          </button>

          <div
            ref={scrollRef}
            className="flex gap-6 overflow-x-auto px-2 py-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {tcdData.map((dest: any, idx: number) => (
              <BoatDestinationCard
                key={dest?.strDestinationGUID || dest?.strDestinationCode || idx}
                dest={dest}
                unitLabel={t("cruise").toLowerCase()}
                onClick={() => handleSelectDestination(dest)}
              />
            ))}
          </div>

          <button
            type="button"
            onClick={() => scroll("right")}
            className="absolute right-0 top-1/2 z-10 flex h-10 w-10 translate-x-4 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-gray-100 bg-white/90 text-gray-700 opacity-0 shadow-lg backdrop-blur-sm transition-all hover:bg-[#2566b0] hover:text-white group-hover/carousel:opacity-100"
            aria-label="Next"
          >
            <ChevronRight size={20} />
          </button>
        </div>
      )}
    </section>
  );
};

export default BoatDestinationCarousel;

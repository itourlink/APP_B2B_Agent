import {
  Home,
  MapPin,
  Clock3,
  MessageSquare,
  Facebook,
  Twitter,
  Mail,
  CheckCircle2,
  XCircle,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { useState } from "react";
import BookingForm from "./booking-form";
import BookingFormFit from "./booking-form-fit";
import {
  useDetailTour,
  useListTourDay,
  useListTourPublish,
} from "@/hooks/actions/useTour";
import { useLocation, Link } from "react-router-dom";
import { getUrlImage } from "@/utils/format-image";
import { paths } from "@/routes/paths";
import { isValidValue } from "@/utils/utilts";
import { TourCard } from "./tour-card";
import imgDefault from "@/assets/images/default-image.jpg";
import { useTranslate } from "@/locales";
import { normalizeDestinationDisplay } from "@/utils/normalize-destination-display";

type TourDay = {
  No: number;
  strTourDayGUID?: string;
  strDayTitleAndMeals?: string | Record<string, never> | null;
  strDayContent?: string | null;
};

type RelatedTour = {
  strTourGUID?: string;
};

/* --- Skeleton + Error --- */
const SkeletonBlock = () => (
  <div className="animate-pulse space-y-4">
    <div className="h-6 bg-gray-200 rounded w-1/3" />
    <div className="h-4 bg-gray-200 rounded w-full" />
    <div className="h-4 bg-gray-200 rounded w-5/6" />
  </div>
);

const ErrorBlock = () => {
  const { t } = useTranslate("tour");

  return <div className="text-red-500 text-sm">{t("errorOccurred")}</div>;
};

const TourDetail = () => {
  const { t } = useTranslate("tour");
  const location = useLocation();
  const item = location.state;

  const company = new URLSearchParams(location.search).get("company") || "";

  const filters = {
    page: 1,
    pageSize: 1,
    strServiceNameUrl: item?.item?.strServiceNameUrl,
  };

  const filters2 = {
    page: 1,
    pageSize: 4,
    intCateID:
      item?.item?.intCateID &&
        typeof item.item.intCateID === "object" &&
        Object.keys(item.item.intCateID).length === 0
        ? null
        : item?.item?.intCateID ?? null,
    intProductID: item?.item?.intProductID,
    strLocationCode: null,
  };

  const { tdData, tdLoading, tdError } = useDetailTour(filters);

  const ListData = tdData?.[0]?.[0] || {};
  const sourceTourGUID =
    item?.item?.strTourGUID || ListData?.strTourGUID;

  const filters3 = {
    strTourGUID: sourceTourGUID,
  };

  const { tdpData, tdpLoading, tdpError } = useListTourPublish(filters2);

  const { tddData, tddLoading, tddError } = useListTourDay(filters3);

  // const [openAll, setOpenAll] = useState(false);

  // const [openDay, setOpenDay] = useState<number | null>(1);

  const [openDays, setOpenDays] = useState<number[]>([]);

  // const [showInclude, setShowInclude] = useState(true);
  // const [showExclude, setShowExclude] = useState(true);
  const [showInExClude, setShowInExClude] = useState(true);
  const [showTerm, setShowTerm] = useState(true)
  // show all 
  const isAllOpen =
    tddData?.length > 0 &&
    tddData.every((item: TourDay) => openDays.includes(item.No));


  const toggleDay = (day: number) => {
    setOpenDays((prev) =>
      prev.includes(day)
        ? prev.filter((d) => d !== day)
        : [...prev, day]
    );
  };

  const toggleAllDays = () => {
    if (isAllOpen) {
      setOpenDays([]);
    } else {
      setOpenDays(tddData.map((item: TourDay) => item.No));
    }
  };

  const bookingItem = {
    ...item?.item,
    ...ListData,
    strTourGUID: sourceTourGUID,
  };
  const isFixedDeparture =
    item?.item?.strLangCode === "CATEID_SETTOURFIXED" ||
    ListData?.strLangCode === "CATEID_SETTOURFIXED" ||
    Number(item?.item?.intTourTypeID) === 21 ||
    Number(ListData?.intTourTypeID) === 21 ||
    Number(item?.item?.intTypeTour) === 21 ||
    Number(ListData?.intTypeTour) === 21;

  const includedList =
    typeof ListData?.strIncluded === "string"
      ? ListData.strIncluded
        .replace(/<\/p>/g, "")
        .split("<p>")
        .filter(Boolean)
        .map((item: string) => item.replace(/^\s*-\s*/, ""))
      : [];

  const exclusionsList =
    typeof ListData?.strExcluded === "string"
      ? ListData.strExcluded
        .replace(/<\/p>/g, "")
        .split("<p>")
        .filter(Boolean)
        .map((item: string) => item.replace(/^\s*-\s*/, ""))
      : [];

  const remark =
    typeof ListData?.strRemark === "string" ? ListData.strRemark : "";
  // price  

  return (
    <section className="bg-slate-50 min-h-screen px-6 py-10 text-slate-700">
      <div className="max-w-7xl mx-auto mb-6">
        <nav className="flex items-center gap-2 text-sm text-slate-500 bg-white border border-slate-200 rounded-xl px-4 py-3 shadow-sm">
          <Link
            to={paths.shop.tour.list + `?company=${company}`}
            className="flex items-center text-slate-400 hover:text-[#2566b0] transition-colors"
          >
            <Home size={20} />
          </Link>
          <span className="text-slate-400">&gt;</span>
          <Link
            to={paths.shop.tour.list + `?company=${company}`}
            className="hover:text-[#2566b0] transition-colors"
          ></Link>
          <span className="text-slate-600 font-medium line-clamp-1">
            {ListData?.strTourName ||
              ListData?.strServiceName ||
              t("tourDetail")}
          </span>
        </nav>
      </div>

      <div className="max-w-7xl mx-auto flex flex-col lg:flex-row gap-8">
        {/* LEFT */}
        <div className="flex-1 space-y-10 bg-white p-6 md:p-8 rounded-2xl border border-slate-200 shadow-sm">
          {/* TITLE */}
          <div className="space-y-3">
            {tdLoading ? (
              <SkeletonBlock />
            ) : tdError ? (
              <ErrorBlock />
            ) : (
              <>
                <h1 className="text-3xl font-bold text-slate-900 uppercase tracking-tight">
                  {isValidValue(ListData?.strServiceName)}
                </h1>

                <div className="text-sm text-slate-600 space-y-1">
                  <p className="font-semibold">
                    {isValidValue(ListData?.strCompanyName)}
                  </p>

                  <div className="flex items-center gap-3">
                    <p>{isValidValue(ListData?.strCompanyEmail)}</p>-
                    <p>{isValidValue(ListData?.strCompanyPhone)}</p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-slate-200">
                  <div className="flex items-center gap-5 text-sm text-slate-600 flex-wrap">
                    <div className="flex items-center gap-1">
                      <MapPin size={16} className="text-[#2566b0]" />
                      {isValidValue(normalizeDestinationDisplay(ListData?.strListTourDestinationName))}
                    </div>

                    <div className="flex items-center gap-1">
                      <Clock3 size={16} />
                      {t("groupSize")}: {isValidValue(ListData?.intPaxMin)} - {isValidValue(ListData?.intPaxMax)} {t("guests")}
                    </div>

                    <div className="flex items-center gap-1">
                      <Clock3 size={16} />
                      {isValidValue(ListData?.intNoOfDay)} {t("daysNights")} /{" "}
                      {(ListData?.intNoOfDay || 0) - 1} {t("daysNights")}
                    </div>

                    <button className="bg-[#2566b0] text-white px-4 py-2 rounded-lg text-xs font-semibold flex items-center">
                      <MessageSquare size={14} className="mr-1" />
                      {t("message")}
                    </button>
                  </div>

                  <div className="flex items-center gap-2 text-slate-500">
                    <span className="text-sm font-semibold">{t("share")}:</span>

                    {[
                      { Icon: Facebook, link: "https://www.facebook.com" },
                      { Icon: Twitter, link: "https://twitter.com" },
                      { Icon: Mail, link: "https://gmail.com" },
                    ].map(({ Icon, link }, i) => (
                      <a
                        key={i}
                        href={link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center hover:bg-slate-200 transition-colors text-slate-500"
                      >
                        <Icon size={14} />
                      </a>
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>

          {/* IMAGE */}
          <div className="aspect-[16/9] rounded-2xl overflow-hidden border border-slate-200">
            {tdLoading ? (
              <SkeletonBlock />
            ) : tdError ? (
              <ErrorBlock />
            ) : (
              <img
                src={
                  typeof ListData?.strTourImageUrl === "string" &&
                    ListData.strTourImageUrl.trim()
                    ? getUrlImage(ListData.strTourImageUrl)
                    : imgDefault
                }
                onError={(e) => {
                  e.currentTarget.onerror = null;
                  e.currentTarget.src = imgDefault;
                }}
                className="w-full h-full object-cover"
                alt=""
              />
            )}
          </div>

          {/* DESCRIPTION */}
          {tdLoading ? (
            <div className="space-y-4">
              <h2 className="text-xl font-bold text-slate-900">
                {t("description")}
              </h2>
              <SkeletonBlock />
            </div>
          ) : tdError ? (
            <div className="space-y-4">
              <h2 className="text-xl font-bold text-slate-900">
                {t("description")}
              </h2>
              <ErrorBlock />
            </div>
          ) : remark.trim() ? (
            <div className="space-y-4">
              <h2 className="text-xl font-bold text-slate-900">
                {t("description")}
              </h2>

              <div
                dangerouslySetInnerHTML={{
                  __html: remark,
                }}
              />
            </div>
          ) : null}

          {/* ITINERARY */}
          {tddLoading ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-bold text-slate-900">
                  {t("schedule")}
                </h2>
              </div>

              <SkeletonBlock />
            </div>
          ) : tddError ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-bold text-slate-900">
                  {t("schedule")}
                </h2>
              </div>

              <ErrorBlock />
            </div>
          ) : tddData?.length > 0 ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-bold text-slate-900">
                  {t("schedule")}
                </h2>

                <button
                  type="button"
                  onClick={toggleAllDays}
                  className="
          text-sm
          font-medium
          text-blue-600
          hover:underline
        "
                >
                  {isAllOpen ? t("collapse") : t("showAll")}
                </button>
              </div>

              {tddData.map((tdd: TourDay) => {
                const hasContent =
                  tdd?.strDayContent &&
                  typeof tdd?.strDayContent === "string" &&
                  tdd?.strDayContent.trim() !== "";

                const isOpen = openDays.includes(tdd?.No);

                return (
                  <div
                    key={tdd?.strTourDayGUID}
                    className="border border-slate-200 rounded-xl overflow-hidden"
                  >
                    <button
                      onClick={() => toggleDay(tdd?.No)}
                      className="
              w-full
              flex
              items-center
              justify-between
              pt-4 pb-4 pr-4
              bg-slate-50
              hover:bg-slate-100
              transition-colors
            "
                    >
                      <div className="flex items-center gap-4 text-left">
                        <div
                          className="
    shrink-0
    inline-flex
    items-center
    rounded-r-full
    bg-[#dff3ff]
    px-4
    py-1.5
    text-sm
    font-medium
    text-[#2566b0]
  "
                        >
                          {t("day")} {tdd?.No}
                        </div>

                        {typeof tdd?.strDayTitleAndMeals === "string" &&
                          tdd.strDayTitleAndMeals.trim() && (
                          <span
                            className={`text-sm font-semibold ${
                              isOpen ? "text-[#2566b0]" : "text-slate-800"
                            }`}
                          >
                            {tdd.strDayTitleAndMeals}
                          </span>
                        )}
                      </div>

                      {isOpen ? (
                        <ChevronUp size={18} color="#2566b0" />
                      ) : (
                        <ChevronDown size={18} />
                      )}
                    </button>

                    {isOpen && (
                      <div className="p-4 text-sm leading-7 text-slate-700 border-t border-slate-100">
                        {hasContent ? (
                          <div
                            dangerouslySetInnerHTML={{
                              __html: tdd.strDayContent ?? "",
                            }}
                          />
                        ) : (
                          <span>{t("noContentYet")}</span>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ) : null}


          {/* INCLUDE / EXCLUDE */}
          {includedList.length > 0 || exclusionsList.length > 0 ? (
            <div className="space-y-4">
              <button
                type="button"
                onClick={() => setShowInExClude((prev) => !prev)}
                className="flex w-full items-center justify-between border-b border-slate-200 pb-3"
              >
                <h2 className="text-xl font-bold text-slate-900">
                  {t("included")} / {t("excluded")}
                </h2>

                {showInExClude ? (
                  <ChevronUp className="h-5 w-5" />
                ) : (
                  <ChevronDown className="h-5 w-5" />
                )}
              </button>

              {showInExClude && (
                <div className="grid md:grid-cols-2 gap-6">
                  {/* Included */}
                  {includedList.length > 0 && (
                    <div>
                      <h3 className="mb-3 font-bold">
                        {t("included")}
                      </h3>

                      <div className="space-y-2">
                        {includedList.map((item: string, i: number) => (
                          <div
                            key={i}
                            className="flex items-start gap-2 text-sm"
                          >
                            <CheckCircle2 className="mt-0.5 h-[18px] w-[18px] shrink-0 text-green-500" />

                            <span
                              className="leading-6"
                              dangerouslySetInnerHTML={{
                                __html: item,
                              }}
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Excluded */}
                  {exclusionsList.length > 0 && (
                    <div>
                      <h3 className="mb-3 font-bold">
                        {t("excluded")}
                      </h3>

                      <div className="space-y-2">
                        {exclusionsList.map((item: string, i: number) => (
                          <div
                            key={i}
                            className="flex items-start gap-2 text-sm"
                          >
                            <XCircle className="mt-0.5 h-[18px] h-[18px] w-[18px] shrink-0 text-red-500" />

                            <span
                              className="leading-6"
                              dangerouslySetInnerHTML={{
                                __html: item,
                              }}
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          ) : null}


          {/* TERMS */}
          {tdLoading ? (
            <div className="space-y-4">
              <button
                type="button"
                className="flex w-full items-center justify-between border-b border-slate-200 pb-3"
              >
                <h2 className="text-xl font-bold text-slate-900">
                  {t("termsAndConditions")}
                </h2>
              </button>

              <SkeletonBlock />
            </div>
          ) : tdError ? (
            <div className="space-y-4">
              <button
                type="button"
                className="flex w-full items-center justify-between border-b border-slate-200 pb-3"
              >
                <h2 className="text-xl font-bold text-slate-900">
                  {t("termsAndConditions")}
                </h2>
              </button>

              <ErrorBlock />
            </div>
          ) : typeof ListData?.strTermAndCondition === "string" &&
            ListData.strTermAndCondition.trim() ? (
            <div className="space-y-4">
              <button
                type="button"
                onClick={() => setShowTerm((prev) => !prev)}
                className="flex w-full items-center justify-between border-b border-slate-200 pb-3"
              >
                <h2 className="text-xl font-bold text-slate-900">
                  {t("termsAndConditions")}
                </h2>

                {showTerm ? (
                  <ChevronUp className="h-5 w-5" />
                ) : (
                  <ChevronDown className="h-5 w-5" />
                )}
              </button>

              {showTerm && (
                <div
                  className="text-sm leading-7"
                  dangerouslySetInnerHTML={{
                    __html: isValidValue(ListData?.strTermAndCondition),
                  }}
                />
              )}
            </div>
          ) : null}
        </div>

        {/* RIGHT */}
        <div className="relative">
          <div className="sticky top-32">
            {isFixedDeparture ? (
              <BookingFormFit item={bookingItem} />
            ) : (
              <BookingForm item={ListData} />
            )}
          </div>
        </div>
      </div>

      {/* RELATED */}
      <div className="max-w-7xl m-auto mt-20">
        <h2 className="text-2xl font-bold mb-6 text-center">
          {t("youMayAlsoLike")}
        </h2>

        {tdpLoading && <SkeletonBlock />}
        {tdpError && <ErrorBlock />}

        {!tdpLoading && !tdpError && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {tdpData?.map((t: RelatedTour) => (
              <TourCard key={t.strTourGUID} tour={t} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
};

export default TourDetail;

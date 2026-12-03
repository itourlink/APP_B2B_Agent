export type TourType = "fixed" | "package" | "daily";

type TourTypeData = {
  intCateID?: number | string | null;
  intTypeTour?: number | string | null;
  intTourTypeID?: number | string | null;
  strLangCode?: string | null;
  strProductName?: string | null;
};

/** Resolve normalized tour type from category/lang code fields. */
export const getTourType = (tour?: TourTypeData | null): TourType => {
  if (tour?.strLangCode === "CATEID_SETTOURFIXED" || Number(tour?.intCateID) === 33) {
    return "fixed";
  }
  if (tour?.strLangCode === "CATEID_CUSTOMIZEDTOUR" || Number(tour?.intCateID) === 19) {
    return "package";
  }
  if (tour?.strLangCode === "CATEID_SETTOUR" || Number(tour?.intCateID) === 18) {
    return "daily";
  }

  const isType = (type: number) =>
    Number(tour?.intTypeTour) === type ||
    Number(tour?.intTourTypeID) === type;

  if (isType(21)) return "fixed";
  if (isType(19)) return "package";

  return "daily";
};

/** Format display badge label using tour type and optional product name. */
export const getTourTypeLabel = (
  tour: TourTypeData | null | undefined,
  t: (key: string) => string
): string => {
  const tourType = getTourType(tour);
  const baseLabel =
    tourType === "fixed"
      ? t("fixedTour")
      : tourType === "package"
        ? t("packageTour")
        : t("dailyTour");

  const productName =
    typeof tour?.strProductName === "string" && tour.strProductName.trim()
      ? ` - ${tour.strProductName.trim()}`
      : "";

  return `${baseLabel}${productName}`;
};

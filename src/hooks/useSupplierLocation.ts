import { useMemo } from "react";
import { useListSQLData } from "@/hooks/actions/useSql";

const cleanText = (val: unknown): string => {
    if (val === null || val === undefined) return "";
    if (typeof val === "object") return "";
    const str = String(val).trim();
    return str === "---" ? "" : str;
};

/**
 * Resolves display address for a supplier/hotel.
 * Prefers strSupplierAddr/strAddress; falls back to location names or MC02/MC03/MC04 lookup by strLocationCode.
 */
export const useSupplierLocation = (supplier?: any): string => {
    const directAddress =
        cleanText(supplier?.strSupplierAddr) ||
        cleanText(supplier?.strAddress) ||
        cleanText(supplier?.strSupplierAddress);

    const directLocationName = [
        cleanText(supplier?.strCountryName),
        cleanText(supplier?.strRegionName),
        cleanText(supplier?.strCityName) || cleanText(supplier?.strLocationName),
    ]
        .filter(Boolean)
        .join(", ");

    const locationCode = cleanText(supplier?.strLocationCode);
    const countryCode = cleanText(supplier?.strCountryCode) || locationCode.slice(0, 2);
    const regionCode =
        cleanText(supplier?.strRegionCode) ||
        (locationCode.length >= 4 ? locationCode.slice(0, 4) : "");
    const cityCode = cleanText(supplier?.strCityCode) || locationCode;

    const needsLookup = !directAddress && !directLocationName && Boolean(countryCode || cityCode);

    const { ctData: countryData = [] } = useListSQLData(
        needsLookup
            ? {
                  strTableName: "MC02",
                  strFeildSelect: "MC02_CountryCode AS code, MC02_CountryName AS strName",
                  strWhere: "WHERE IsActive=1",
              }
            : undefined,
    );

    const { ctData: regionData = [] } = useListSQLData(
        needsLookup
            ? {
                  strTableName: "MC03",
                  strFeildSelect: "MC03_RegionCode AS strRegionCode, MC03_RegionName AS strRegionName",
                  strWhere: "WHERE IsActive=1",
              }
            : undefined,
    );

    const { ctData: cityData = [] } = useListSQLData(
        needsLookup
            ? {
                  strTableName: "MC04",
                  strFeildSelect: "MC04_CityCode AS strCityCode, MC04_CityName AS strCityName",
                  strWhere: "WHERE IsActive=1",
              }
            : undefined,
    );

    return useMemo(() => {
        if (directAddress) return directAddress;
        if (directLocationName) return directLocationName;
        if (!needsLookup) return "---";

        const countries = Array.isArray(countryData) ? countryData : [];
        const regions = Array.isArray(regionData) ? regionData : [];
        const cities = Array.isArray(cityData) ? cityData : [];

        const countryObj = countries.find(
            (c: any) => cleanText(c?.code).toUpperCase() === countryCode.toUpperCase(),
        );
        const regionObj = regions.find((r: any) => {
            const code = cleanText(r?.strRegionCode).toUpperCase();
            if (!code) return false;
            return (
                code === regionCode.toUpperCase() ||
                (locationCode && locationCode.toUpperCase().startsWith(code))
            );
        });
        const cityObj = cities.find(
            (c: any) => cleanText(c?.strCityCode).toUpperCase() === cityCode.toUpperCase(),
        );

        const parts = [
            cleanText(countryObj?.strName),
            cleanText(regionObj?.strRegionName),
            cleanText(cityObj?.strCityName),
        ].filter(Boolean);

        return parts.length > 0 ? parts.join(", ") : "---";
    }, [
        cityCode,
        cityData,
        countryCode,
        countryData,
        directAddress,
        directLocationName,
        locationCode,
        needsLookup,
        regionCode,
        regionData,
    ]);
};

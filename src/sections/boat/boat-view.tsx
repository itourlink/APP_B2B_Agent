import { useMemo } from "react";

import { slidesBoat } from "@/components/banner/banner-data";
import BannerSlider from "@/components/banner/banner-slider";
import { useBoatSlides } from "@/hooks/actions/useBoat";

import BoatDestinationCarousel from "./components/boat-destination-carousel";
import BoatList from "./components/boat-list";
import BoatSearch from "./components/boat-search";

const BoatView = () => {
    const { slideData } = useBoatSlides();

    const bannerSlides = useMemo(() => {
        const dynamicSlides = (slideData || [])
            .filter(
                (item: any) =>
                    typeof item?.strLinkImg === "string" &&
                    item.strLinkImg.trim().length > 0,
            )
            .map((item: any, index: number) => ({
                id: item?.strSlideGUID || item?.No || `boat-slide-${index}`,
                image: item.strLinkImg.trim(),
                htmlTitle:
                    typeof item?.strHtmlTitle === "string"
                        ? item.strHtmlTitle
                        : "",
            }));

        return dynamicSlides.length > 0 ? dynamicSlides : slidesBoat;
    }, [slideData]);

    return (
        <div className="relative">
            <BannerSlider slides={bannerSlides} />
            <div className="sticky top-30 z-[49] mt-[-50px]">
                <BoatSearch />
            </div>
            <div className="mt-20">
                <BoatList />
            </div>
            <BoatDestinationCarousel />
        </div>
    );
};

export default BoatView;

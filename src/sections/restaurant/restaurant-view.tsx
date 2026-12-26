import { useLocation } from "react-router-dom";

import BannerSlider from "@/components/banner/banner-slider";
import { slidesRestaurant } from "@/components/banner/banner-data";

import { RestaurantList } from "./components/restaurant-list";
import RestaurantSearch from "./components/restaurant-search";

const RestaurantView = () => {
  const location = useLocation();

  return (
    <div className="relative">
      <BannerSlider slides={slidesRestaurant} />
      <div className="sticky top-30 z-[49] mt-[-50px]">
        {/* Remount on URL change so the bar reflects back / forward navigation */}
        <RestaurantSearch key={location.search} />
      </div>
      <div className="mt-20">
        <RestaurantList />
      </div>
    </div>
  );
};

export default RestaurantView;

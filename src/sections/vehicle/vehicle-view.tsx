import { slidesVehicle } from "@/components/banner/banner-data";
import BannerSlider from "@/components/banner/banner-slider";

import VehicleList from "./components/vehicle-list";
import VehicleSearch from "./components/vehicle-search";

const VehicleView = () => {
  return (
    <main className="relative min-h-screen bg-white">
      <BannerSlider slides={slidesVehicle} />
      <div className="sticky top-30 z-[49] mt-[-50px]">
        <VehicleSearch />
      </div>
      <div className="mt-20">
        <VehicleList />
      </div>
    </main>
  );
};

export default VehicleView;

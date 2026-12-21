import BannerSlider from '@/components/banner/banner-slider';
import { slidesRestaurant } from '@/components/banner/banner-data';
import { RestaurantList } from './components/restaurant-list';
import { RestaurantSearch } from './components/restaurant-search';

const RestaurantView = () => (
  <main className="min-h-screen bg-gray-50">
    <div className="relative">
      <BannerSlider slides={slidesRestaurant} />
      <div className="sticky top-30 z-[49] mt-[-50px] px-4">
        <RestaurantSearch />
      </div>
    </div>
    <div className="mt-10">
      <RestaurantList />
    </div>
  </main>
);

export default RestaurantView;

import { slidesFlight } from '@/components/banner/banner-data';
import VisaList from './components/visa-list';
import BannerSlider from '@/components/banner/banner-slider';

const VisaView = () => (
  <main className="min-h-screen bg-gray-50">
    <BannerSlider slides={slidesFlight}/>
    <VisaList />
  </main>
);

export default VisaView;
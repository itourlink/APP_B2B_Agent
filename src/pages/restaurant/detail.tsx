import { useSearchParams } from "react-router-dom";
import RestaurantDetail from "@/sections/restaurant/components/restaurant-detail";

import { CONFIG } from "../../config-global";

const metadata = { title: `Restaurant Detail - ${CONFIG.appName}` };

export default function Page() {
    const [params] = useSearchParams();
    return (
        <>
            <title>{metadata.title}</title>
            <RestaurantDetail key={params.get("restaurantId")} />
        </>
    );
}
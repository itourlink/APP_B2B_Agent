import VisaDetail from "@/sections/visa/components/visa-detail";
import { CONFIG } from "../../config-global";
const metadata = { title: `Visa Detail - ${CONFIG.appName}` };
export default function Page() {
    return (
        <>
            <div>
                <title>{metadata.title}</title>
            </div>
            
            <VisaDetail />
        </>
    );
}
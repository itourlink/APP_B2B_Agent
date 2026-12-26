import VisaView from "@/sections/visa/visa-view";
import { CONFIG } from "../../config-global"

const metadata = { title:  `Visa - ${CONFIG.appName}`}
export default function Page() {

    return (
        <>
            <div>
                <title>{metadata.title}</title>
            </div>
            <VisaView />
        </>

    )
}


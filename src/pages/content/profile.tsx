import ProfileView from "@/sections/content/profile/profile-view";
import { CONFIG } from "../../config-global";

const metadata = { title: `Profile - ${CONFIG.appName}` };

export default function Page() {
  return (
    <>
      <div>
        <title>{metadata.title}</title>
      </div>
      <ProfileView />
    </>
  );
}

import { useState } from "react";
import { ArrowLeft, Building2, Landmark, User, Users } from "lucide-react";
import { useUser } from "@/hooks/actions/useAuth";
import { useRouter } from "@/routes/hooks/use-router";
import { TabsPills } from "@/components/tab/tabspills";
import { PersonalTab } from "./tabs/personal-tab";
import { CompanyTab } from "./tabs/company-tab";
import { UsersTab } from "./tabs/users-tab";
import { BankTab } from "./tabs/bank-tab";

type ProfileTab = "personal" | "company" | "users" | "bank";

const PROFILE_TABS = [
  { id: "personal", label: "Thông tin cá nhân", icon: User },
  { id: "company", label: "Thông tin công ty", icon: Building2 },
  { id: "users", label: "Người dùng", icon: Users },
  { id: "bank", label: "Tài khoản ngân hàng", icon: Landmark },
];

const ProfileView = () => {
  const router = useRouter();
  const { user, userLoading } = useUser();
  const [activeTab, setActiveTab] = useState<ProfileTab>("personal");

  if (userLoading) {
    return (
      <section className="bg-slate-50 min-h-screen px-6 py-8">
        <div className="max-w-7xl mx-auto">
          <div className="animate-pulse h-80 bg-white rounded-2xl border border-slate-200" />
        </div>
      </section>
    );
  }

  if (!user) return null;

  return (
    <section className="bg-slate-50 min-h-screen px-6 py-8 [scrollbar-gutter:stable]">
      <div className="w-full max-w-7xl mx-auto space-y-5">
        <div className="flex flex-col items-start gap-4">
          <button
            type="button"
            onClick={() => router.back()}
            className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-[#4a6fa5] cursor-pointer"
          >
            <ArrowLeft size={18} />
            Quay lại
          </button>

          <TabsPills
            tabs={PROFILE_TABS}
            activeTab={activeTab}
            onChange={(id) => setActiveTab(id as ProfileTab)}
          />
        </div>

        <div className="w-full min-h-[560px] bg-white rounded-2xl border border-slate-200 shadow-sm p-6 md:p-8">
          {activeTab === "personal" && <PersonalTab user={user} />}
          {activeTab === "company" && <CompanyTab user={user} />}
          {activeTab === "users" && <UsersTab user={user} />}
          {activeTab === "bank" && <BankTab user={user} />}
        </div>
      </div>
    </section>
  );
};

export default ProfileView;

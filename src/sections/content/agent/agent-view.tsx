import PrimaryButton from "@/components/button/primary-button";
import CustomFilter from "@/components/form/custom-filter";
import { Building2, Link2, Plus, RotateCcw, Search } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { TableCore, type ColumnDef } from "@/components/table/table-core";
import Pagination from "@/components/pagination/pagination";
import { useRouter } from "@/routes/hooks/use-router";
import { paths } from "@/routes/paths";
import { useCompanyOwnerListInfo } from "@/hooks/actions/useCompanyOwnerInfo";
import PanelPopup from "@/components/popup/panel-popup";
import { useTranslate } from "@/locales";
import AgentCompanyView from "@/sections/agent-company/agent-company-view";
import CartIcon from "@/sections/cart/components/cart-icon";
import CartView from "@/sections/cart/cart-view";
import Notification from "@/sections/notification/components/notification";
import NotificationView from "@/sections/notification/notification-view";

const AgentView = () => {

    const router = useRouter();
    const { t } = useTranslate("agent");
    const { t: tHeader } = useTranslate("header");
    const { t: tCart } = useTranslate("cart");
    const { t: tNoti } = useTranslate("noti");
    const [activeView, setActiveView] = useState<"agent" | "agentHost" | "cart" | "noti">("agent");
    const IS_DEMO_SINGLE_DATA = false;

    const [filters, setFilters] = useState({
        nameProvider: "",
    });

    const [appliedFilters, setAppliedFilters] = useState(filters);
    const [page, setPage] = useState(1);

    const pageSize = 10;

    const {
        data,
        isError,
        isLoading,
        totalRecords,
    } = useCompanyOwnerListInfo({
        page,
        pageSize,
        nameProvider: appliedFilters.nameProvider,
    });

    const mockSingleData = [
        {
            No: 1,
            strCompanyGUID: "test-guid",
            strCompanyName: "CÔNG TY TEST",
            strUrlLink: "cong-ty-tnhh-ket-noi-du-lich-8F620",
        },
    ];

    const listData = useMemo(() => {
        if (IS_DEMO_SINGLE_DATA) {
            return mockSingleData;
        }

        return data ?? [];
    }, [IS_DEMO_SINGLE_DATA, data]);


    const finalTotalRecords = IS_DEMO_SINGLE_DATA
        ? mockSingleData.length
        : totalRecords;

    const totalPages = Math.ceil(finalTotalRecords / pageSize);

    useEffect(() => {
        if (page > totalPages) {
            setPage(1);
        }
    }, [page, totalPages]);


    const [isFirstLoad, setIsFirstLoad] = useState(true);

    useEffect(() => {
        if (
            isFirstLoad &&
            !isLoading &&
            !isError
        ) {
            if (listData?.length === 1) {
                router.replaceQuery(paths.shop.home, {
                    company: listData[0]?.strUrlLink,
                });
            } else if (
                listData?.length === 0 &&
                !appliedFilters.nameProvider.trim()
            ) {
                router.replace(paths.shop.agentCompany.list);
            }
        }

        if (!isLoading) {
            setIsFirstLoad(false);
        }
    }, [listData, isLoading, isError, isFirstLoad, appliedFilters.nameProvider]);

    const handleSearch = () => {
        setAppliedFilters(filters);
        setPage(1);
    };

    const handleReset = () => {
        const defaultFilters = {
            nameProvider: "",
        };

        setFilters(defaultFilters);
        setAppliedFilters(defaultFilters);
        setPage(1);
    };

    const onChangeFilters = (
        key: string,
        value: string | number
    ) => {
        setFilters((prev) => ({
            ...prev,
            [key]: String(value),
        }));
    };

    const colDefs: ColumnDef<any>[] = [
        {
            field: "No",
            headerName: t("no"),
            render: (value) => (
                <span className="text-gray-400 font-medium">
                    {value}
                </span>
            ),
        },
        {
            field: "strCompanyName",
            headerName: t("companyName"),
            render: (_, row) => (
                <div className="space-y-0.5 py-1 text-xs w-full">
                    <div className="flex items-center gap-2 text-[#004b91] font-semibold text-sm">
                        <Building2
                            size={14}
                            className="text-[#4e6d9a]"
                        />

                        <span className="uppercase tracking-tight">
                            {row?.strCompanyName}
                        </span>
                    </div>
                </div>
            ),
        },
        {
            field: "No",
            headerName: t("action"),
            render: (_, row) => (
                <div className="flex items-center gap-2 min-w-[150px]">
                    <button
                        onClick={() =>
                            router.replaceQuery(paths.shop.tariff.list, {
                                company: row?.strUrlLink,
                            })
                        }
                        className="cursor-pointer px-4 py-1.5 bg-[#004b91] text-white text-[13px] font-medium rounded hover:bg-[#003d76] transition-all shadow-sm"
                    >
                        Tariff
                    </button>

                    <button
                        onClick={() =>
                            router.replaceQuery(
                                paths.shop.home,
                                {
                                    company: row?.strUrlLink,
                                }
                            )
                        }
                        className="cursor-pointer px-4 py-1.5 bg-[#004b91] text-white text-[13px] font-medium rounded hover:bg-[#003d76] transition-all shadow-sm"
                    >
                        Shop
                    </button>
                </div>
            ),
        },
    ];

    const titleMap = {
        agent: t("agentList"),
        agentHost: t("supplierList"),
        cart: tCart("cart"),
        noti: tNoti("yourNotifications"),
    };

    const hasSearchFilter = Boolean(appliedFilters.nameProvider.trim());

    const emptyState = hasSearchFilter ? (
        <div className="flex flex-col items-center justify-center text-center px-6 animate-in fade-in duration-300">
            <div className="w-12 h-12 rounded-full bg-gray-100 text-gray-500 flex items-center justify-center mb-3">
                <Search size={22} strokeWidth={1.75} />
            </div>
            <h3 className="text-sm font-semibold text-gray-800">
                {t("noMatchingAgentsTitle")}
            </h3>
            <p className="text-xs text-gray-500 max-w-sm mt-1 leading-relaxed">
                {t("noMatchingAgentsDesc")}
            </p>
            <button
                type="button"
                onClick={handleReset}
                className="cursor-pointer mt-4 px-4 py-2 rounded-lg text-xs font-medium border border-gray-200 bg-white text-gray-700 hover:bg-gray-50 transition-colors"
            >
                {t("resetFilter")}
            </button>
        </div>
    ) : (
        <div className="flex flex-col items-center justify-center text-center px-6 animate-in fade-in duration-300">
            <div className="w-14 h-14 rounded-2xl bg-blue-50 text-[#004b91] flex items-center justify-center mb-4">
                <Link2 size={26} strokeWidth={1.75} />
            </div>
            <h3 className="text-base font-semibold text-gray-800">
                {t("noLinkedAgentsTitle")}
            </h3>
            <p className="text-xs text-gray-500 max-w-md mt-1.5 leading-relaxed">
                {t("noLinkedAgentsDesc")}
            </p>
            <button
                type="button"
                onClick={() => setActiveView("agentHost")}
                className="cursor-pointer mt-5 px-4 py-2.5 rounded-lg text-xs font-medium text-white bg-[#2c4a7a] hover:bg-[#223b63] transition-colors flex items-center gap-2 shadow-sm"
            >
                <Plus size={16} strokeWidth={2} />
                {t("findAndLinkAgent")}
            </button>
        </div>
    );

    return (
        <PanelPopup
            title={titleMap[activeView]}
            open={true}
            onBack={activeView !== "agent" ? () => setActiveView("agent") : undefined}
            className="w-[90vw] max-w-none"
            bodyClassName={
                activeView !== "agent"
                    ? "bg-slate-50 [&_h1]:hidden [&>div]:!min-h-0 [&>div]:!max-w-none [&>div]:!py-0 [&>div]:!mt-0 [&>div>div]:!max-w-none [&>div>div]:!py-0 [&>div>div]:!px-0 [&>div>.mb-8]:hidden [&>div>div>.mb-8]:!mb-3"
                    : ""
            }
            lang={true}
            logout={true}
            headerActions={
                <>
                    <CartIcon onClick={() => setActiveView("cart")} />
                    <Notification onViewAll={() => setActiveView("noti")} />
                    <button
                        onClick={() => setActiveView(activeView === "agentHost" ? "agent" : "agentHost")}
                        className={`cursor-pointer h-10 rounded-lg border px-3 py-2 text-[14px] font-medium transition-all duration-200 active:scale-95 ${
                            activeView === "agentHost"
                                ? "border-[#2566b0] bg-blue-50 text-[#2566b0]"
                                : "border-[rgba(64,64,64,0.5)] text-gray-700 hover:text-[#2566b0] hover:bg-blue-50"
                        }`}
                    >
                        {tHeader("listAgentHost")}
                    </button>
                </>
            }
        >
            {activeView === "agentHost" && <AgentCompanyView />}
            {activeView === "cart" && <CartView />}
            {activeView === "noti" && <NotificationView />}
            {activeView === "agent" && (
            <div>
                <div
                    className="flex items-end gap-3"
                    onKeyDown={(e) => {
                        if (e.key === "Enter") {
                            handleSearch();
                        }
                    }}
                >
                    <CustomFilter
                        onChangeFilters={onChangeFilters}
                        search={[
                            {
                                keySearch: "nameProvider",
                                value: filters.nameProvider,
                                placeHoder: t("agentName"),
                            },
                        ]}
                    />

                    <div className="flex gap-2 mt-3">
                        <PrimaryButton
                            text={t("search")}
                            onClick={handleSearch}
                            className="bg-[#4e6d9a] hover:bg-[#3d567a] rounded-lg px-4 py-2 text-sm w-fit"
                            prefixIcon={<Search size={18} />}
                        />

                        <PrimaryButton
                            text={t("reset")}
                            onClick={handleReset}
                            className="bg-gray-200 hover:bg-gray-300 text-black rounded-lg px-4 py-2 text-sm w-fit"
                            prefixIcon={<RotateCcw size={18} />}
                        />
                    </div>
                </div>

                <div className="pt-4">
                    <TableCore
                        rowData={listData}
                        columnDefs={colDefs}
                        loading={isLoading}
                        emptyState={emptyState}
                    />

                    {!isError && finalTotalRecords > 0 && (
                        <Pagination
                            currentPage={page}
                            onPageChange={(value) =>
                                setPage(value)
                            }
                            totalPages={totalPages || 1}
                        />
                    )}
                </div>
            </div>
            )}
        </PanelPopup>
    );
};

export default AgentView;

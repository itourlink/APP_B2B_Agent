import { useEffect, useRef, useState } from "react";
import { CalendarDays, CameraOff, Star, Search, ChevronDown, ChevronUp, Home, X } from "lucide-react";
import { format } from "date-fns";
import { DatePopup } from "@/components/generic-filter/date-popup";
import { Link, useLocation } from "react-router-dom";
import {
  useDetailRestaurant,

} from "@/hooks/actions/useRestaurant";
import { useListMappingPrice } from "@/hooks/actions/useBoat";
import { TableCore, type ColumnDef } from "@/components/table/table-core";
import { getUrlImage } from "@/utils/format-image";
import { paths } from "@/routes/paths";
import { useTranslate } from "@/locales";

const RestaurantDetail = () => {
  const { t } = useTranslate("restaurant");
  const location = useLocation();
  const item = location?.state?.item;
  const companyUrl =
    new URLSearchParams(location.search).get("company") || "";
  // infor
  const [filters] = useState({
    page: 1,
    pageSize: 1,
    strSupplierGUID: item?.strSupplierGUID,
  });
  const { rdlData } = useDetailRestaurant(filters);
  const restaurant = rdlData?.[0]?.[0];
  const company = rdlData?.[1];

  const [showSearch, setShowSearch] = useState(false);
  const [searchKeyword, setSearchKeyword] = useState("");
  const [bookingDate, setBookingDate] = useState<Date | null>(
    new Date(2026, 3, 11)
  );
  const [showDatePicker, setShowDatePicker] = useState(false);
  const datePickerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        datePickerRef.current &&
        !datePickerRef.current.contains(event.target as Node)
      ) {
        setShowDatePicker(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // table
  const [filters3] = useState({
    page: null,
    pageSize: null,
    strSupplierGUID: item?.strSupplierGUID,
    tblsReturn: "[0]",
  });

  const { mpData, mpLoading } = useListMappingPrice(filters3);

  const colDefs: ColumnDef<any>[] = [
    {
      field: "No",
      headerName: t("serialNumber"),
      render: (value: any) => (
        <span className="text-gray-400 font-medium">{value}</span>
      ),
    },
    {
      field: "No",
      headerName: t("menu"),
    },
    {
      field: "No",
      headerName: t("quantity"),
    },
    {
      field: "No",
      headerName: t("meal"),
    },
    {
      field: "No",
      headerName: t("unitPrice"),
    },
    {
      field: "No",
      headerName: t("totalPrice"),
    },
  ];



  return (
    <section className="bg-slate-50 min-h-screen px-6 py-10 text-slate-700">
      <div className="max-w-7xl mx-auto mb-6">
        <nav className="flex items-center gap-2 text-sm text-slate-500 bg-white border border-slate-200 rounded-xl px-4 py-3 shadow-sm">
          <Link
            to={paths.shop.restaurant.list + `?company=${companyUrl}`}
            className="flex items-center text-slate-400 hover:text-[#2566b0] transition-colors"
          >
            <Home size={20} />
          </Link>
          <span className="text-slate-400">&gt;</span>
          <Link
            to={paths.shop.restaurant.list + `?company=${companyUrl}`}
            className="hover:text-[#2566b0] transition-colors"
          ></Link>
          <span className="text-slate-600 font-medium line-clamp-1">
            {restaurant?.strSupplierName || t("restaurantDetail")}
          </span>
        </nav>
      </div>
      <div className="max-w-[1400px] mx-auto px-6 pb-6 pt-[50px] bg-[#f8f9fa] min-h-screen flex flex-col lg:flex-row gap-8">
        {/* LEFT */}
        <div className="flex-1">
          <div className="bg-white rounded-xl p-6">
            <div className="flex flex-col md:flex-row gap-6">
              {/* IMAGE */}
              {/* <div className="w-full md:w-[360px] space-y-3">
              <div className="w-full h-[240px] bg-[#e5e7eb] overflow-hidden rounded-md">
                {restaurant?.strSupplierImage ? (
                  <img
                    src={restaurant.strSupplierImage}
                    alt="restaurant"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="flex items-center justify-center h-full">
                    <CameraOff className="w-12 h-12 text-gray-400" />
                  </div>
                )}
              </div>

              <div className="flex gap-2 flex-wrap">
                {restaurant?.strSupplierImage ? (
                  <img
                    src={restaurant.strSupplierImage}
                    alt="thumb"
                    className="w-20 h-14 object-cover rounded-md"
                  />
                ) : (
                  <div className="w-full h-14 flex items-center text-sm text-gray-400">
                    Không có ảnh
                  </div>
                )}
              </div>
            </div> */}

              <div className="w-full md:w-[360px] space-y-3">
                <div className="w-full h-[240px] bg-[#e5e7eb] overflow-hidden rounded-md">
                  {restaurant?.strSupplierImage ? (
                    <img
                      src={getUrlImage(restaurant.strSupplierImage)}
                      alt="restaurant"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="flex items-center justify-center h-full">
                      <CameraOff className="w-12 h-12 text-gray-400" />
                    </div>
                  )}
                </div>

                <div className="flex gap-2 flex-wrap">
                  {restaurant?.strSupplierImage ? (
                    <img
                      src={getUrlImage(restaurant.strSupplierImage)}
                      alt="thumb"
                      className="w-20 h-14 object-cover rounded-md"
                    />
                  ) : (
                    <div className="w-full h-14 flex items-center text-sm text-gray-400">
                      {t("noImage")}
                    </div>
                  )}
                </div>
              </div>

              {/* INFO */}
              <div className="flex-1">
                <h1 className="text-3xl font-medium uppercase">
                  {restaurant?.strSupplierName || t("restaurant")}
                </h1>

                <div className="flex text-orange-400 mt-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star
                      key={star}
                      className={`w-4 h-4 ${star <= (restaurant?.intEasiaCateID ?? 0)
                        ? "fill-current"
                        : ""
                        }`}
                    />
                  ))}
                </div>

                <div className="mt-4 space-y-3 text-sm">
                  <div className="flex items-start gap-2">
                    {/* <MapPin className="w-4 h-4 text-[#1b4998] mt-0.5" /> */}
                    <span>
                      {t("address")}: {restaurant?.strSupplierAddr || t("noAddress")}
                    </span>
                  </div>

                  <div className="">
                    <p className="bold text-500">{t("description")}:</p>
                    <span className="italic text-gray-500">
                      {" "}
                      {restaurant?.strDescription || t("noDescription")}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="border-t border-slate-200 pt-6 mt-6">
            <div className="mb-5 rounded-xl border border-slate-200 bg-slate-50 p-5">
              <div className="space-y-4">
                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    {t("selectSupplier")}
                  </label>
                  <select className="h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-700 outline-none">
                    {company?.map((item: any, index: any) => (
                      <option key={item.strCompanyOwnerGUID || index}>
                        {item.strCompanyName}
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  type="button"
                  onClick={() => setShowSearch((prev) => !prev)}
                  className="flex items-center gap-1 text-sm font-semibold text-[#2566b0]"
                >
                  {showSearch ? (
                    <ChevronUp size={16} />
                  ) : (
                    <ChevronDown size={16} />
                  )}
                  {showSearch ? t("hideSearch") : t("showSearch")}
                </button>

                {showSearch && (
                  <div className="rounded-xl border border-slate-200 bg-white p-4">
                    <div className="relative">
                      <Search
                        size={16}
                        className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                      />
                      <input
                        type="text"
                        value={searchKeyword}
                        onChange={(event) => setSearchKeyword(event.target.value)}
                        placeholder={t("searchMenu")}
                        className="h-11 w-full rounded-lg border border-slate-300 bg-white pl-10 pr-3 text-sm text-slate-700 outline-none"
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* <div className="overflow-hidden rounded-lg border border-slate-200">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#2566b0] text-white">
                <tr>
                  <th className="w-12 p-3 text-center">
                    <input type="checkbox" className="rounded accent-white" />
                  </th>
                  <th className="p-3">STT</th>
                  <th className="p-3">Menu</th>
                  <th className="p-3">Số lượng</th>
                  <th className="p-3">Bữa ăn</th>
                  <th className="p-3">Đơn giá</th>
                  <th className="p-3">Tổng giá</th>
                </tr>
              </thead>

              <tbody className="bg-white">
                {!filteredMenus || filteredMenus.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="p-4 text-slate-500">
                      Không có dữ liệu
                    </td>
                  </tr>
                ) : (
                  filteredMenus.map((item, index) => (
                    <tr
                      key={item.id ?? index}
                      className="border-t border-slate-200"
                    >
                      <td className="p-3 text-center">
                        <input
                          type="checkbox"
                          className="rounded accent-[#2566b0]"
                        />
                      </td>
                      <td className="p-3">{index + 1}</td>
                      <td className="p-3 font-semibold text-slate-900">
                        {item.name}
                      </td>
                      <td className="p-3">{item.quantity}</td>
                      <td className="p-3">{item.mealType}</td>
                      <td className="p-3">{item.unitPrice}</td>
                      <td className="p-3 font-semibold text-[#2566b0]">
                        {item.totalPrice}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div> */}

            <TableCore
              rowData={mpData ?? []}
              columnDefs={colDefs}
              loading={mpLoading}
            />
          </div>
        </div>

        {/* RIGHT */}
        <div className="w-full lg:w-[320px]">
          <div className="bg-white p-6 rounded-xl shadow-sm">
            <h2 className="text-blue-600 font-medium mb-4">{t("bookMenu")}</h2>

            <div className="relative mb-3" ref={datePickerRef}>
              <button
                type="button"
                onClick={() => setShowDatePicker((prev) => !prev)}
                className="border px-3 py-2 w-full rounded-md bg-white flex items-center justify-between text-left cursor-pointer"
              >
                <span className={bookingDate ? "text-gray-800" : "text-gray-400"}>
                  {bookingDate ? format(bookingDate, "dd/MM/yyyy") : "dd/mm/yyyy"}
                </span>

                <div className="flex items-center gap-1.5 text-gray-400">
                  {bookingDate && (
                    <span
                      role="button"
                      tabIndex={0}
                      onClick={(e) => {
                        e.stopPropagation();
                        setBookingDate(null);
                      }}
                      className="hover:text-gray-600"
                    >
                      <X size={14} />
                    </span>
                  )}
                  <CalendarDays size={16} />
                </div>
              </button>

              {showDatePicker && (
                <div className="absolute left-0 top-full z-50 mt-1">
                  <DatePopup
                    isOpen={showDatePicker}
                    value={bookingDate}
                    compact
                    onApply={(date) => {
                      setBookingDate(date);
                      setShowDatePicker(false);
                    }}
                  />
                </div>
              )}
            </div>

            <select className="border px-3 py-2 w-full mb-3 rounded-md">
              <option>{t("adultChildOption1")}</option>
            </select>

            <button className="w-full bg-blue-600 text-white py-2 rounded-md">
              {t("confirm")}
            </button>
          </div>
        </div>
      </div>

    //
    </section>
  );
};
// {/* <div className=""></div> */}

export default RestaurantDetail;

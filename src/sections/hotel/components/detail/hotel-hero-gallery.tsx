import { useState } from "react";
import { ChevronLeft, ChevronRight, MapPin, Star, X } from "lucide-react";
import { useTranslate } from "@/locales";
import { useSupplierLocation } from "@/hooks/useSupplierLocation";

interface HotelHeroGalleryProps {
    hotel: any;
    hotelGalleryUrls: string[];
}

/**
 * Phần đầu trang Chi tiết khách sạn: Tiêu đề, xếp hạng sao, địa chỉ, lưới ảnh Gallery, Giới thiệu và Lightbox phóng to ảnh
 */
const HotelHeroGallery = ({
    hotel,
    hotelGalleryUrls,
}: HotelHeroGalleryProps) => {
    const { t } = useTranslate("hotel");
    const [galleryIndex, setGalleryIndex] = useState<number | null>(null);
    const displayLocation = useSupplierLocation(hotel);

    return (
        <>
            <div>
                <h1 className="text-3xl font-bold text-slate-900 uppercase tracking-tight">
                    {hotel?.strSupplierName}
                </h1>

                <div className="flex items-center gap-1 mt-2">
                    {[...Array(5)].map((_, i) => (
                        <Star
                            key={i}
                            size={16}
                            fill={
                                i < Number(hotel?.intEasiaCateID)
                                    ? "#fbbf24"
                                    : "none"
                            }
                            className={
                                i < Number(hotel?.intEasiaCateID)
                                    ? "text-yellow-400"
                                    : "text-slate-300"
                            }
                        />
                    ))}
                </div>

                <div className="flex items-center gap-2 mt-3 text-sm text-slate-600">
                    <MapPin size={14} className="text-[#2566b0]" />
                    {displayLocation}
                </div>
            </div>

            {/* LƯỚI CHÍNH: ẢNH GALLERY + GIỚI THIỆU */}
            <div className="grid lg:grid-cols-3 gap-8">
                <div className="lg:col-span-2 space-y-3">
                    <div className="rounded-2xl overflow-hidden border border-slate-200 shadow-sm">
                        <img
                            onClick={() => setGalleryIndex(0)}
                            src={hotelGalleryUrls[0]}
                            alt={hotel?.strSupplierName}
                            className="w-full h-[460px] object-cover cursor-pointer hover:brightness-95 transition-all duration-300"
                        />
                    </div>

                    {hotelGalleryUrls.length > 1 && (
                        <div className="grid grid-cols-3 gap-3">
                            {hotelGalleryUrls.slice(1, 4).map((url, idx) => {
                                const actualIdx = idx + 1;
                                const remaining = hotelGalleryUrls.length - 4;
                                const showMoreOverlay =
                                    idx === 2 && remaining > 0;
                                return (
                                    <div
                                        key={url + idx}
                                        onClick={() =>
                                            setGalleryIndex(actualIdx)
                                        }
                                        className="relative h-24 rounded-xl overflow-hidden border border-slate-200 cursor-pointer group"
                                    >
                                        <img
                                            src={url}
                                            alt=""
                                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                        />
                                        {showMoreOverlay && (
                                            <div className="absolute inset-0 bg-black/50 flex items-center justify-center text-white font-bold text-lg">
                                                +{remaining}
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>

                <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm h-fit">
                    <div className="space-y-4">
                        <h3 className="text-lg font-bold text-slate-900 mb-3">
                            {t("introduction")}
                        </h3>
                        <div className="text-sm text-slate-600 leading-relaxed">
                            {hotel?.strDescription ? (
                                <div
                                    dangerouslySetInnerHTML={{
                                        __html: hotel.strDescription,
                                    }}
                                />
                            ) : (
                                <span>{t("noContent")}</span>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {/* LIGHTBOX XEM PHÓNG TO ẢNH KHÁCH SẠN */}
            {galleryIndex !== null && (
                <div
                    className="fixed inset-0 z-[9999] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
                    onClick={() => setGalleryIndex(null)}
                >
                    <div
                        className="bg-white w-full max-w-4xl rounded-2xl overflow-hidden shadow-2xl"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
                            <h2 className="text-lg font-bold text-slate-800">
                                {t("viewImageDetail")} ({galleryIndex + 1}/
                                {hotelGalleryUrls.length})
                            </h2>
                            <button
                                type="button"
                                onClick={() => setGalleryIndex(null)}
                                className="p-2 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-600 cursor-pointer"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <div className="relative p-4 flex justify-center bg-slate-50">
                            {hotelGalleryUrls.length > 1 && (
                                <button
                                    type="button"
                                    onClick={() =>
                                        setGalleryIndex((prev) =>
                                            prev === null
                                                ? 0
                                                : (prev -
                                                      1 +
                                                      hotelGalleryUrls.length) %
                                                  hotelGalleryUrls.length,
                                        )
                                    }
                                    className="cursor-pointer absolute left-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/90 shadow flex items-center justify-center hover:bg-white"
                                >
                                    <ChevronLeft size={20} />
                                </button>
                            )}

                            <img
                                className="max-w-full max-h-[65vh] object-contain rounded-lg"
                                src={hotelGalleryUrls[galleryIndex]}
                                alt="hotel-gallery"
                            />

                            {hotelGalleryUrls.length > 1 && (
                                <button
                                    type="button"
                                    onClick={() =>
                                        setGalleryIndex((prev) =>
                                            prev === null
                                                ? 0
                                                : (prev + 1) %
                                                  hotelGalleryUrls.length,
                                        )
                                    }
                                    className="cursor-pointer absolute right-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/90 shadow flex items-center justify-center hover:bg-white"
                                >
                                    <ChevronRight size={20} />
                                </button>
                            )}
                        </div>

                        {hotelGalleryUrls.length > 1 && (
                            <div className="flex gap-2 overflow-x-auto p-3 border-t border-slate-100 bg-white">
                                {hotelGalleryUrls.map((url, idx) => (
                                    <img
                                        key={url + idx}
                                        src={url}
                                        alt=""
                                        onClick={() => setGalleryIndex(idx)}
                                        className={`h-16 w-24 object-cover rounded-lg cursor-pointer shrink-0 border-2 transition ${
                                            idx === galleryIndex
                                                ? "border-blue-600 opacity-100"
                                                : "border-transparent opacity-60 hover:opacity-100"
                                        }`}
                                    />
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            )}
        </>
    );
};

export default HotelHeroGallery;

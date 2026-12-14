import { useState } from "react";
import { ImagePlus, X } from "lucide-react";
import PanelPopup from "@/components/popup/panel-popup";
import ListMedia from "@/components/media/list-media";
import imgDefault from "@/assets/images/default-image.jpg";
import { useTranslate } from "@/locales";

interface Props {
    title: string;
    value?: string;
    onChange: (path: string) => void;
}

const BannerMediaField = ({ title, value, onChange }: Props) => {
    const { t } = useTranslate("tourcustomize");
    const [open, setOpen] = useState(false);
    const hasImage = Boolean(value && value.trim() !== "");

    return (
        <div className="flex flex-col">
            <label className="text-sm font-bold text-gray-700 uppercase tracking-wider text-[11px] pb-2">
                {title}
            </label>

            <div className="flex justify-center">
                <div
                    role="button"
                    tabIndex={0}
                    onClick={() => setOpen(true)}
                    onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            setOpen(true);
                        }
                    }}
                    className={`relative w-full md:w-[90%] h-[320px] rounded-2xl transition-colors cursor-pointer overflow-hidden flex items-center justify-center ${
                        hasImage
                            ? "border border-gray-200 bg-gray-100 hover:border-blue-400"
                            : "border-2 border-dashed border-slate-200 bg-slate-50/80 hover:border-[#2566b0] hover:bg-blue-50/30"
                    }`}
                >
                    {hasImage ? (
                        <>
                            <button
                                type="button"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    onChange("");
                                }}
                                title={t("removeImage")}
                                className="absolute top-3 right-3 z-10 w-7 h-7 rounded-full bg-white/90 hover:bg-red-50 text-red-500 shadow flex items-center justify-center cursor-pointer transition"
                            >
                                <X size={16} />
                            </button>

                            <img
                                src={value}
                                alt="banner"
                                onError={(e) => {
                                    e.currentTarget.onerror = null;
                                    e.currentTarget.src = imgDefault;
                                }}
                                className="w-full h-full object-cover"
                            />
                        </>
                    ) : (
                        <div className="flex flex-col items-center justify-center gap-2 text-slate-400 select-none">
                            <div className="w-14 h-14 rounded-2xl bg-white border border-slate-200 shadow-sm flex items-center justify-center text-[#2566b0]">
                                <ImagePlus size={26} />
                            </div>
                            <span className="text-sm font-medium text-slate-500">
                                {t("clickToSelectOrUploadBanner")}
                            </span>
                        </div>
                    )}
                </div>
            </div>

            {open && (
                <PanelPopup
                    className="max-w-[900px]"
                    title={t("mediaLibrary")}
                    open={open}
                    onClose={() => setOpen(false)}
                >
                    <ListMedia
                        onSelect={(item) => {
                            onChange(item.path);
                            setOpen(false);
                        }}
                    />
                </PanelPopup>
            )}
        </div>
    );
};

export default BannerMediaField;
import { allLangs, useTranslate, type LanguageValue } from "@/locales";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown } from "lucide-react";
import { twMerge } from "tailwind-merge";

const fagsMock: Record<string, string> = {
  en: "https://cdnjs.cloudflare.com/ajax/libs/twemoji/14.0.2/svg/1f1ec-1f1e7.svg",
  vi: "https://cdnjs.cloudflare.com/ajax/libs/twemoji/14.0.2/svg/1f1fb-1f1f3.svg",
  ru: "https://cdnjs.cloudflare.com/ajax/libs/twemoji/14.0.2/svg/1f1f7-1f1fa.svg",
};

const listLangs = allLangs.map((lang) => ({
  label: lang.value.toUpperCase(),
  value: lang.value,
  icon: fagsMock[lang.value] || "",
}));

interface SelectLangsProps {
  onToggle: () => void;
  onClose: () => void;
  open: boolean;
}

export const SelectLangs = ({
  onToggle,
  onClose,
  open,
}: SelectLangsProps) => {
  const { currentLang, onChangeLang } = useTranslate();

  const selectedLang = {
    value: currentLang.value,
    label: currentLang.label,
    icon: fagsMock[currentLang.value] || "",
  };

  const handleLanguages = (newLang: string) => {
    const selected = allLangs.find((lang) => lang.value === newLang);
    if (selected) {
      onChangeLang(newLang as LanguageValue);
      localStorage.setItem("i18nextLng", newLang);
    }
  };
  return (
    <div className="relative">
      <button
        type="button"
        onClick={onToggle}
        className={twMerge(
          "flex h-10 items-center gap-2 rounded-lg border border-[rgba(64,64,64,0.5)] bg-white px-3 cursor-pointer transition-all duration-200",
          "hover:border-[#2566b0] hover:bg-blue-50/70 hover:text-[#2566b0]",
          open && "border-[#2566b0] bg-blue-50/70 text-[#2566b0]"
        )}
      >
        <img
          src={selectedLang.icon}
          alt={selectedLang.label}
          className="w-5 h-5 rounded-full"
        />

        <span className="text-sm font-medium uppercase">
          {selectedLang.value}
        </span>

        <ChevronDown
          className={twMerge(
            "w-4 h-4 transition-transform duration-200",
            open && "rotate-180"
          )}
        />
      </button>

      <AnimatePresence>
        {open && (
          <div className="absolute right-0 top-full pt-1.5 z-50">
            <motion.div
              initial={{ opacity: 0, y: -6, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -6, scale: 0.98 }}
              transition={{ duration: 0.15, ease: "easeOut" }}
              className="w-28 bg-white rounded-2xl overflow-hidden p-1.5 space-y-1 shadow-xl border border-slate-200"
            >
              {listLangs.map((lang) => (
                <button
                  type="button"
                  key={lang.value}
                  onClick={() => {
                    handleLanguages(lang.value);
                    onClose();
                  }}
                  className={twMerge(
                    "w-full flex items-center gap-3 px-3 py-2.5 rounded-xl cursor-pointer transition-colors text-left",
                    "hover:bg-[#4a6fa5] hover:text-white",
                    selectedLang.value === lang.value
                      ? "bg-[#4a6fa5] text-white"
                      : "text-slate-700"
                  )}
                >
                  <img
                    src={lang.icon}
                    alt={lang.label}
                    className="w-5 h-5 rounded-full shrink-0"
                  />

                  <span className="text-sm font-medium">{lang.label}</span>
                </button>
              ))}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

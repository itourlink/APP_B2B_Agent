import { useEffect, type ReactNode } from "react";
import { Loader2, X } from "lucide-react";
import { useTranslate } from "@/locales";

type CommonDeletePopupProps = {
  open: boolean;
  title?: ReactNode;
  message?: ReactNode;
  cancelText?: ReactNode;
  confirmText?: ReactNode;
  isPending?: boolean;
  onClose: () => void;
  onConfirm: () => void;
};

const CommonDeletePopup = ({
  open,
  title,
  message,
  cancelText,
  confirmText,
  isPending = false,
  onClose,
  onConfirm,
}: CommonDeletePopupProps) => {
  const { t } = useTranslate("common");

  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Enter") {
        event.preventDefault();
        if (!isPending) {
          onConfirm();
        }
      } else if (event.key === "Escape") {
        if (!isPending) {
          onClose();
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, isPending, onConfirm, onClose]);

  if (!open) return null;

  const resolvedTitle = title ?? t("areYouSure", "Bạn chắc chứ?");
  const resolvedMessage = message ?? t("deleteData", "Xóa dữ liệu");
  const resolvedCancelText = cancelText ?? t("cancel", "Thoát");
  const resolvedConfirmText = confirmText ?? t("confirm", "Chấp nhận");

  return (
    <div
      className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
      onClick={() => {
        if (isPending) return;
        onClose();
      }}
    >
      <div
        className="w-full max-w-[320px] overflow-hidden rounded-2xl bg-white shadow-2xl"
        onClick={(event) => event.stopPropagation()}
        role="dialog"
        aria-modal="true"
      >
        <div className="flex items-center justify-between bg-[#4a6fa5] px-4 py-3 text-white">
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-white text-lg font-bold">
              ?
            </div>
            <span className="text-base font-semibold">{resolvedTitle}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isPending}
            className="text-white transition-opacity hover:opacity-80 cursor-pointer"
            aria-label={t("close", "Đóng")}
          >
            <X size={18} />
          </button>
        </div>

        <div className="bg-white p-5 text-center">
          <p className="mb-5 text-sm text-slate-600">{resolvedMessage}?</p>

          <div className="flex justify-center gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={isPending}
              className="min-w-[90px] rounded-xl border border-sky-400 px-5 py-2 text-sm font-semibold text-sky-500 transition-all hover:bg-sky-50 disabled:opacity-50 cursor-pointer"
            >
              {resolvedCancelText}
            </button>
            <button
              type="button"
              onClick={onConfirm}
              disabled={isPending}
              className="inline-flex min-w-[90px] items-center justify-center gap-1.5 rounded-xl border border-sky-400 px-5 py-2 text-sm font-semibold text-sky-500 transition-all hover:bg-sky-50 disabled:opacity-50 cursor-pointer"
            >
              {isPending && <Loader2 size={15} className="animate-spin" />}
              {isPending
                ? t("processing", "Đang xử lý...")
                : resolvedConfirmText}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CommonDeletePopup;

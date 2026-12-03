import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { Camera, Save } from "lucide-react";
import type { IUser } from "@/hooks/interfaces/auth";
import { useUpdCompanyInfo } from "@/hooks/actions/useUser";
import { useUserStore } from "@/zustand/useUserStore";
import { useToastStore } from "@/zustand/useToastStore";
import { Form, Field } from "@/components/hook-form";
import { useComboboxByCode } from "@/hooks/actions/useComboBox";
import PrimaryButton from "@/components/button/primary-button";
import PanelPopup from "@/components/popup/panel-popup";
import ListMedia from "@/components/media/list-media";
import { getUrlImage } from "@/utils/format-image";
import { CURRENCY_OPTIONS, LANG_OPTIONS, toText } from "../utils";

type CompanyFormValues = {
  strCompanyName: string;
  strCompanyCode: string;
  strCompanyPhone: string;
  strCompanyEmail: string;
  strCompanyWeb: string;
  intComLangID: string;
  intComCurrencyID: string;
  strCompanyRefCode: string;
  strCompanyAddr: string;
};

const toIdText = (val: unknown, fallback = ""): string => {
  if (typeof val === "number" && Number.isFinite(val) && val > 0) {
    return String(val);
  }
  if (typeof val === "string" && val.trim()) {
    return val.trim();
  }
  return fallback;
};

export const CompanyTab = ({ user }: { user: IUser }) => {
  const setUser = useUserStore((s) => s.setUser);
  const showToast = useToastStore((s) => s.showToast);
  const [saving, setSaving] = useState(false);
  const { data: currencyOptions = [] } = useComboboxByCode("075");
  const resolvedCurrencyOptions =
    currencyOptions.length > 0 ? currencyOptions : CURRENCY_OPTIONS;
  const [logoPath, setLogoPath] = useState("");
  const [openMedia, setOpenMedia] = useState(false);

  const isCompanyAdmin = Number(user.intMemberRoleID) === 1;

  const methods = useForm<CompanyFormValues>({
    defaultValues: {
      strCompanyName: "",
      strCompanyCode: "",
      strCompanyPhone: "",
      strCompanyEmail: "",
      strCompanyWeb: "",
      intComLangID: "18",
      intComCurrencyID: "3",
      strCompanyRefCode: "",
      strCompanyAddr: "",
    },
  });

  useEffect(() => {
    setLogoPath(toText(user.strCompanyLogo));
    methods.reset({
      strCompanyName: toText(user.strCompanyName),
      strCompanyCode: toText(user.strCompanyCode),
      strCompanyPhone: toText(user.strCompanyPhone),
      strCompanyEmail: toText(user.strCompanyEmail),
      strCompanyWeb: toText(user.strCompanyWeb),
      intComLangID: toIdText(user.intComLangID, "18"),
      intComCurrencyID: toIdText(user.intComCurrencyID, "3"),
      strCompanyRefCode: toText(user.strCompanyRefCode),
      strCompanyAddr: toText(user.strCompanyAddr),
    });
  }, [user, methods]);

  const logoSrc = logoPath.trim()
    ? getUrlImage(logoPath)
    : "/image/info.png";

  const onSubmit = methods.handleSubmit(async (values) => {
    if (!isCompanyAdmin) return;
    if (!values.strCompanyName.trim()) {
      showToast("error", "Vui lòng nhập Tên công ty");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        strCompanyGUID: user.strCompanyGUID,
        strMemberGUID: user.strUserGUID,
        strCompanyName: values.strCompanyName.trim(),
        strCompanyCode: values.strCompanyCode.trim(),
        strCompanyPhone: values.strCompanyPhone.trim(),
        strCompanyEmail: values.strCompanyEmail.trim(),
        strCompanyAddr: values.strCompanyAddr.trim(),
        strCompanyWeb: values.strCompanyWeb.trim(),
        strCompanyRefCode: values.strCompanyRefCode.trim() || null,
        intComLangID: Number(values.intComLangID) || 18,
        intComCurrencyID: Number(values.intComCurrencyID) || 3,
        intLangID: Number(values.intComLangID) || 18,
        intCurrencyID: Number(values.intComCurrencyID) || 3,
        strCompanyLogo: logoPath.trim() || null,
        strCompanyTaxCode: toText(user.strCompanyTaxCode) || null,
        strDescription: toText(user.strDescription) || null,
        strAgentPolicy: toText(user.strAgentPolicy) || null,
      };

      const res = await useUpdCompanyInfo(payload);
      if (res?.isSuccess === false) {
        showToast("error", res?.strMessage || "Cập nhật thông tin công ty thất bại");
        return;
      }

      setUser({
        ...user,
        strCompanyName: payload.strCompanyName,
        strCompanyPhone: payload.strCompanyPhone,
        strCompanyEmail: payload.strCompanyEmail,
        strCompanyAddr: payload.strCompanyAddr,
        strCompanyWeb: payload.strCompanyWeb,
        strCompanyRefCode: payload.strCompanyRefCode ?? "",
        intComLangID: payload.intComLangID,
        intComCurrencyID: payload.intComCurrencyID,
        strCompanyLogo: payload.strCompanyLogo ?? "",
      });
      showToast("success", "Cập nhật thông tin công ty thành công");
    } catch {
      showToast("error", "Đã có lỗi xảy ra khi cập nhật");
    } finally {
      setSaving(false);
    }
  });

  return (
    <>
      <Form methods={methods} onSubmit={onSubmit} className="space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Logo column */}
          <div className="lg:col-span-3 flex flex-col gap-2">
            <span className="text-sm font-semibold text-slate-700">Logo</span>
            <div className="group relative w-full aspect-square max-w-[220px] rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-center overflow-hidden p-3">
              <img
                src={logoSrc}
                alt="Company Logo"
                onError={(e) => {
                  e.currentTarget.onerror = null;
                  e.currentTarget.src = "/image/info.png";
                }}
                className="w-full h-full object-contain"
              />
              {isCompanyAdmin && (
                <button
                  type="button"
                  onClick={() => setOpenMedia(true)}
                  className="absolute inset-0 bg-black/35 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white cursor-pointer"
                  title="Chọn / tải logo công ty"
                >
                  <Camera size={22} />
                </button>
              )}
            </div>
            {isCompanyAdmin && (
              <button
                type="button"
                onClick={() => setOpenMedia(true)}
                className="w-fit text-xs font-medium text-[#4a6fa5] hover:underline cursor-pointer"
              >
                Đổi logo công ty
              </button>
            )}
          </div>

        {/* Fields column */}
        <div className="lg:col-span-9 grid grid-cols-1 md:grid-cols-12 gap-4">
          <div className="md:col-span-3">
            <Field.Text
              name="strCompanyCode"
              label={{ text: "Mã công ty" }}
              disabled
            />
          </div>
          <div className="md:col-span-6">
            <Field.Text
              name="strCompanyName"
              label={{ text: "Tên công ty *" }}
            />
          </div>
          <div className="md:col-span-3">
            <Field.Text
              name="strCompanyPhone"
              label={{ text: "Số điện thoại *" }}
            />
          </div>

          <div className="md:col-span-4">
            <Field.Text
              name="strCompanyEmail"
              label={{ text: "Email *" }}
              type="email"
            />
          </div>
          <div className="md:col-span-4">
            <Field.Text
              name="strCompanyWeb"
              label={{ text: "Trang web" }}
            />
          </div>
          <div className="md:col-span-4">
            <Field.Text
              name="strCompanyRefCode"
              label={{ text: "Ref code" }}
              disabled={!isCompanyAdmin}
            />
          </div>

          <div className="md:col-span-3">
            <Field.Select
              name="intComLangID"
              label={{ text: "Ngôn ngữ *" }}
              options={LANG_OPTIONS}
              disabled={!isCompanyAdmin}
            />
          </div>
          <div className="md:col-span-4">
            <Field.Select
              name="intComCurrencyID"
              label={{ text: "Tiền tệ *" }}
              options={resolvedCurrencyOptions}
              disabled={!isCompanyAdmin}
            />
          </div>
          <div className="md:col-span-5">
            <Field.Text
              name="strCompanyAddr"
              label={{ text: "Địa chỉ *" }}
            />
          </div>
        </div>
      </div>

      <div className="flex justify-end pt-2 border-t border-slate-100">
        <PrimaryButton
          type="submit"
          text="Lưu"
          isLoading={saving}
          disabled={saving || !isCompanyAdmin}
          prefixIcon={<Save size={16} />}
          className="w-fit h-[40px] px-5 rounded-lg bg-[#4a6fa5] hover:bg-[#3b5984] text-sm font-semibold shadow-sm"
        />
      </div>
    </Form>

      <PanelPopup
        open={openMedia}
        onClose={() => setOpenMedia(false)}
        title="Chọn logo công ty"
        className="max-w-3xl"
      >
        <ListMedia
          onSelect={(item) => {
            setLogoPath(item.path);
            setOpenMedia(false);
          }}
        />
      </PanelPopup>
    </>
  );
};

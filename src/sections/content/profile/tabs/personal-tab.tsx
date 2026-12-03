import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { Camera, KeyRound, Save } from "lucide-react";
import type { IUser } from "@/hooks/interfaces/auth";
import { updMemberInfoProfile } from "@/hooks/actions/useUser";
import { useUserStore } from "@/zustand/useUserStore";
import { useToastStore } from "@/zustand/useToastStore";
import { Form, Field } from "@/components/hook-form";
import { useComboboxByCode } from "@/hooks/actions/useComboBox";
import PrimaryButton from "@/components/button/primary-button";
import PanelPopup from "@/components/popup/panel-popup";
import ListMedia from "@/components/media/list-media";
import { getUrlImage } from "@/utils/format-image";
import { ChangePasswordModal } from "./change-password-modal";
import {
  CURRENCY_OPTIONS,
  LANG_OPTIONS,
  SALUTE_OPTIONS,
  toText,
} from "../utils";

type PersonalFormValues = {
  intSaluteID: string;
  strFirstName: string;
  strLastName: string;
  strMobile: string;
  strEmailWorking: string;
  strJobTitle: string;
  strCompany: string;
  strSkype: string;
  strFacebook: string;
  strContactAddr: string;
  intLangID: string;
  intCurrencyID: string;
  strRemark: string;
  strSignature: string;
};

export const PersonalTab = ({ user }: { user: IUser }) => {
  const setUser = useUserStore((s) => s.setUser);
  const showToast = useToastStore((s) => s.showToast);
  const [saving, setSaving] = useState(false);
  const { data: currencyOptions = [] } = useComboboxByCode("075");
  const resolvedCurrencyOptions =
    currencyOptions.length > 0 ? currencyOptions : CURRENCY_OPTIONS;
  const [avatarPath, setAvatarPath] = useState("");
  const [openMedia, setOpenMedia] = useState(false);
  const [openPassword, setOpenPassword] = useState(false);

  const methods = useForm<PersonalFormValues>({
    defaultValues: {
      intSaluteID: "1",
      strFirstName: "",
      strLastName: "",
      strMobile: "",
      strEmailWorking: "",
      strJobTitle: "",
      strCompany: "",
      strSkype: "",
      strFacebook: "",
      strContactAddr: "",
      intLangID: "18",
      intCurrencyID: "3",
      strRemark: "",
      strSignature: "",
    },
  });

  useEffect(() => {
    setAvatarPath(toText(user.strAvatar));
    methods.reset({
      intSaluteID: "1",
      strFirstName: toText(user.strFirstName),
      strLastName: toText(user.strLastName),
      strMobile: toText(user.strMobile),
      strEmailWorking: toText(user.strEmailWorking) || toText(user.strEmail),
      strJobTitle: toText(user.strJobTitle),
      strCompany: toText(user.strCompany),
      strSkype: toText(user.strSkype),
      strFacebook: toText(user.strFacebook),
      strContactAddr: toText(user.strContactAddr),
      intLangID: String(user.intLangID ?? 18),
      intCurrencyID: String(user.intCurrencyID ?? 3),
      strRemark: toText(user.strRemark),
      strSignature: toText(user.strSignature),
    });
  }, [user, methods]);

  const avatarSrc = avatarPath.trim()
    ? getUrlImage(avatarPath)
    : "/image/info.png";

  const onSubmit = methods.handleSubmit(async (values) => {
    if (!values.strFirstName.trim() || !values.strLastName.trim()) {
      showToast("error", "Vui lòng nhập đầy đủ Tên và Họ & tên đệm");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        strUserGUID: user.strUserGUID,
        strMemberGUID: user.strUserGUID,
        intSaluteID: values.intSaluteID ? Number(values.intSaluteID) : null,
        strFirstName: values.strFirstName.trim(),
        strLastName: values.strLastName.trim(),
        strMobile: values.strMobile.trim(),
        strEmailWorking: values.strEmailWorking.trim(),
        strJobTitle: values.strJobTitle.trim(),
        strCompany: values.strCompany.trim(),
        strSkype: values.strSkype.trim(),
        strFacebook: values.strFacebook.trim(),
        strContactAddr: values.strContactAddr.trim(),
        intLangID: Number(values.intLangID) || 18,
        intCurrencyID: Number(values.intCurrencyID) || 3,
        strRemark: values.strRemark || null,
        strSignature: values.strSignature || null,
        strAvatar: avatarPath.trim() || null,
        strData: null,
      };

      const res = await updMemberInfoProfile(payload);
      if (res?.isSuccess === false) {
        showToast("error", res?.strMessage || "Cập nhật thông tin thất bại");
        return;
      }

      const fullName = `${payload.strFirstName} ${payload.strLastName}`.trim();
      setUser({
        ...user,
        strFirstName: payload.strFirstName,
        strLastName: payload.strLastName,
        strFullName: fullName || user.strFullName,
        strMobile: payload.strMobile,
        strEmailWorking: payload.strEmailWorking,
        strJobTitle: payload.strJobTitle,
        strCompany: payload.strCompany,
        strSkype: payload.strSkype,
        strFacebook: payload.strFacebook,
        strContactAddr: payload.strContactAddr,
        intLangID: payload.intLangID,
        intCurrencyID: payload.intCurrencyID,
        strRemark: payload.strRemark ?? "",
        strSignature: payload.strSignature ?? "",
        strAvatar: payload.strAvatar ?? "",
      });
      showToast("success", "Cập nhật thông tin cá nhân thành công");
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
          {/* Avatar column */}
          <div className="lg:col-span-2 flex flex-col items-center gap-3 pt-2">
            <span className="text-sm font-semibold text-slate-700">
              Ảnh đại diện
            </span>
            <button
              type="button"
              onClick={() => setOpenMedia(true)}
              className="group relative w-28 h-28 rounded-full overflow-hidden border border-slate-200 bg-slate-50 shadow-sm cursor-pointer"
              title="Chọn / tải ảnh đại diện"
            >
              <img
                src={avatarSrc}
                alt="Avatar"
                onError={(e) => {
                  e.currentTarget.onerror = null;
                  e.currentTarget.src = "/image/info.png";
                }}
                className="w-full h-full object-cover"
              />
              <span className="absolute inset-0 bg-black/35 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white">
                <Camera size={20} />
              </span>
            </button>
            <button
              type="button"
              onClick={() => setOpenMedia(true)}
              className="text-xs font-medium text-[#4a6fa5] hover:underline cursor-pointer"
            >
              Đổi ảnh đại diện
            </button>
          </div>

          {/* Fields column */}
          <div className="lg:col-span-10 space-y-5">
            <div className="pb-3 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-medium text-slate-500">Tên đăng nhập</p>
                <p className="text-sm font-semibold text-slate-800 mt-0.5">
                  {user.strUserName || "--"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpenPassword(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                <KeyRound size={14} />
                Đổi mật khẩu
              </button>
            </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
            <div className="md:col-span-4">
              <Field.Select
                name="intSaluteID"
                label={{ text: "Danh xưng" }}
                options={SALUTE_OPTIONS}
              />
            </div>
            <div className="md:col-span-4">
              <Field.Text
                name="strFirstName"
                label={{ text: "Tên *" }}
              />
            </div>
            <div className="md:col-span-4">
              <Field.Text
                name="strLastName"
                label={{ text: "Họ và đệm *" }}
              />
            </div>

            <div className="md:col-span-4">
              <Field.Text
                name="strMobile"
                label={{ text: "Di động *" }}
              />
            </div>
            <div className="md:col-span-8">
              <Field.Text
                name="strEmailWorking"
                label={{ text: "Email *" }}
                type="email"
              />
            </div>

            <div className="md:col-span-3">
              <Field.Text
                name="strJobTitle"
                label={{ text: "Chức vụ" }}
              />
            </div>
            <div className="md:col-span-3">
              <Field.Text
                name="strCompany"
                label={{ text: "Đơn vị công tác" }}
              />
            </div>
            <div className="md:col-span-3">
              <Field.Text
                name="strSkype"
                label={{ text: "Skype" }}
              />
            </div>
            <div className="md:col-span-3">
              <Field.Text
                name="strFacebook"
                label={{ text: "Facebook" }}
              />
            </div>

            <div className="md:col-span-6">
              <Field.Text
                name="strContactAddr"
                label={{ text: "Địa chỉ" }}
              />
            </div>
            <div className="md:col-span-3">
              <Field.Select
                name="intLangID"
                label={{ text: "Ngôn ngữ *" }}
                options={LANG_OPTIONS}
              />
            </div>
            <div className="md:col-span-3">
              <Field.Select
                name="intCurrencyID"
                label={{ text: "Tiền tệ *" }}
                options={resolvedCurrencyOptions}
              />
            </div>
          </div>
        </div>
      </div>

      <div className="space-y-5 pt-2">
        <Field.Editor name="strRemark" label="Giới thiệu bản thân" />
        <Field.Editor name="strSignature" label="Signature" />
      </div>

      <div className="flex justify-end pt-2 border-t border-slate-100">
        <PrimaryButton
          type="submit"
          text="Lưu"
          isLoading={saving}
          disabled={saving}
          prefixIcon={<Save size={16} />}
          className="w-fit h-[40px] px-5 rounded-lg bg-[#4a6fa5] hover:bg-[#3b5984] text-sm font-semibold shadow-sm"
        />
      </div>
    </Form>

      <PanelPopup
        open={openMedia}
        onClose={() => setOpenMedia(false)}
        title="Chọn ảnh đại diện"
        className="max-w-3xl"
      >
        <ListMedia
          onSelect={(item) => {
            setAvatarPath(item.path);
            setOpenMedia(false);
          }}
        />
      </PanelPopup>

      <ChangePasswordModal
        open={openPassword}
        onClose={() => setOpenPassword(false)}
        userGuid={user.strUserGUID}
      />
    </>
  );
};

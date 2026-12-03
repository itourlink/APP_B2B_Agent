import { useState } from "react";
import { useForm } from "react-hook-form";
import {
  updMemberPassword,
  useCheckMemberPassword,
} from "@/hooks/actions/useUser";
import { useToastStore } from "@/zustand/useToastStore";
import PanelPopup from "@/components/popup/panel-popup";
import { Form, Field } from "@/components/hook-form";
import PrimaryButton from "@/components/button/primary-button";

type PasswordFormValues = {
  strOldPassword: string;
  strNewPassword: string;
  confirmPassword: string;
};

export const ChangePasswordModal = ({
  open,
  onClose,
  userGuid,
}: {
  open: boolean;
  onClose: () => void;
  userGuid: string;
}) => {
  const showToast = useToastStore((s) => s.showToast);
  const [submitting, setSubmitting] = useState(false);

  const methods = useForm<PasswordFormValues>({
    defaultValues: {
      strOldPassword: "",
      strNewPassword: "",
      confirmPassword: "",
    },
  });

  const handleClose = () => {
    methods.reset();
    onClose();
  };

  const onSubmit = methods.handleSubmit(async (values) => {
    if (
      !values.strOldPassword ||
      !values.strNewPassword ||
      !values.confirmPassword
    ) {
      showToast("error", "Vui lòng nhập đầy đủ mật khẩu");
      return;
    }

    if (values.strNewPassword !== values.confirmPassword) {
      showToast("error", "Mật khẩu mới và xác nhận mật khẩu không khớp");
      return;
    }

    setSubmitting(true);
    try {
      const checkRes = await useCheckMemberPassword({
        strMemberGUID: userGuid,
        strPassword: values.strOldPassword,
      });

      const isValidOldPassword =
        checkRes?.isSuccess !== false &&
        checkRes?.data?.[0]?.[0]?.isValid !== false;

      if (!isValidOldPassword) {
        showToast("error", checkRes?.strMessage || "Mật khẩu hiện tại không đúng");
        return;
      }

      const updRes = await updMemberPassword({
        strMemberGUID: userGuid,
        strOldPassword: values.strOldPassword,
        strNewPassword: values.strNewPassword,
      });

      if (updRes?.isSuccess === false) {
        showToast("error", updRes?.strMessage || "Đổi mật khẩu thất bại");
        return;
      }

      showToast("success", "Đổi mật khẩu thành công");
      handleClose();
    } catch {
      showToast("error", "Đã có lỗi xảy ra khi đổi mật khẩu");
    } finally {
      setSubmitting(false);
    }
  });

  return (
    <PanelPopup
      open={open}
      onClose={handleClose}
      title="Đổi mật khẩu"
      className="max-w-md"
      footer={
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={handleClose}
            className="h-[38px] px-4 rounded-lg border border-slate-300 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            Đóng
          </button>
          <PrimaryButton
            type="button"
            text="Đổi mật khẩu"
            isLoading={submitting}
            disabled={submitting}
            onClick={onSubmit}
            className="w-fit h-[38px] px-5 rounded-lg bg-[#4a6fa5] hover:bg-[#3b5984] text-sm font-semibold shadow-sm"
          />
        </div>
      }
    >
      <Form methods={methods} onSubmit={onSubmit} className="space-y-4">
        <Field.Text
          name="strOldPassword"
          type="password"
          label={{ text: "Mật khẩu hiện tại *" }}
        />
        <Field.Text
          name="strNewPassword"
          type="password"
          label={{ text: "Mật khẩu mới *" }}
        />
        <Field.Text
          name="confirmPassword"
          type="password"
          label={{ text: "Nhập lại mật khẩu mới *" }}
        />
      </Form>
    </PanelPopup>
  );
};

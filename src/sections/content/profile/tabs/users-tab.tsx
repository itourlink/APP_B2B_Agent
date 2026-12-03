import { useState } from "react";
import { useForm } from "react-hook-form";
import { useQuery } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import type { IUser } from "@/hooks/interfaces/auth";
import {
  addUserInCompany,
  useCheckAgentRegisterByEmail,
  useListUserInCompanyOwner,
} from "@/hooks/actions/useUser";
import { useToastStore } from "@/zustand/useToastStore";
import PrimaryButton from "@/components/button/primary-button";
import { TableCore, type ColumnDef } from "@/components/table/table-core";
import Pagination from "@/components/pagination/pagination";
import PanelPopup from "@/components/popup/panel-popup";
import { Form, Field } from "@/components/hook-form";
import {
  formatDisplayDate,
  ROLE_OPTIONS,
  SALUTE_OPTIONS,
  toText,
} from "../utils";

type CompanyUserRow = {
  stt?: number;
  strUserGUID?: string;
  strFullName?: string;
  strEmail?: string;
  strMobile?: string;
  strMemberRoleName?: string;
  strAdminRoleName?: string;
  dtmCreatedDate?: string;
  intTotalRecords?: number;
};

type AddUserFormValues = {
  intSaluteID: string;
  intMemberRoleID: string;
  strFirstName: string;
  strLastName: string;
  strMobile: string;
  strEmail: string;
  strRemark: string;
};

export const UsersTab = ({ user }: { user: IUser }) => {
  const showToast = useToastStore((s) => s.showToast);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [openAdd, setOpenAdd] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const { data, isLoading, refetch } = useQuery({
    queryKey: ["PROFILE_COMPANY_USERS", user.strCompanyGUID, page, pageSize],
    queryFn: () =>
      useListUserInCompanyOwner({
        strUserGUID: user.strUserGUID,
        strCompanyGUID: user.strCompanyGUID,
        strOrder: null,
        strFilterUserName: null,
        intCurPage: page,
        intPageSize: pageSize,
        tblsReturn: "[0]",
      }),
    enabled: !!user.strCompanyGUID,
  });

  const rows: CompanyUserRow[] = data?.data?.[0] ?? data?.[0] ?? [];
  const totalRecords = rows?.[0]?.intTotalRecords || rows.length || 0;
  const totalPages = Math.max(1, Math.ceil(totalRecords / pageSize));

  const methods = useForm<AddUserFormValues>({
    defaultValues: {
      intSaluteID: "1",
      intMemberRoleID: "2",
      strFirstName: "",
      strLastName: "",
      strMobile: "",
      strEmail: "",
      strRemark: "",
    },
  });

  const handleOpenAdd = () => {
    methods.reset();
    setOpenAdd(true);
  };

  const handleCreateUser = methods.handleSubmit(async (values) => {
    if (
      !values.strFirstName.trim() ||
      !values.strLastName.trim() ||
      !values.strEmail.trim() ||
      !values.strMobile.trim()
    ) {
      showToast("error", "Vui lòng nhập đầy đủ thông tin bắt buộc");
      return;
    }

    setSubmitting(true);
    try {
      const checkRes = await useCheckAgentRegisterByEmail({
        strEmail: values.strEmail.trim(),
      });
      if (checkRes?.isSuccess === false) {
        showToast("error", checkRes?.strMessage || "Email đã tồn tại hoặc không hợp lệ");
        return;
      }

      const res = await addUserInCompany({
        strUserGUID: user.strUserGUID,
        strCompanyGUID: user.strCompanyGUID,
        intMemberTypeID: 1,
        intSaluteID: Number(values.intSaluteID) || 1,
        intMemberRoleID: Number(values.intMemberRoleID) || 2,
        strFirstName: values.strFirstName.trim(),
        strLastName: values.strLastName.trim(),
        strMobile: values.strMobile.trim(),
        strEmail: values.strEmail.trim(),
        strRemark: values.strRemark.trim() || null,
      });

      if (res?.isSuccess === false) {
        showToast("error", res?.strMessage || "Thêm người dùng thất bại");
        return;
      }

      showToast("success", "Thêm người dùng thành công");
      setOpenAdd(false);
      refetch();
    } catch {
      showToast("error", "Đã có lỗi xảy ra khi thêm người dùng");
    } finally {
      setSubmitting(false);
    }
  });

  const columns: ColumnDef<CompanyUserRow>[] = [
    {
      field: "stt",
      headerName: "STT",
      width: 70,
      render: (_, __, idx) => (page - 1) * pageSize + idx + 1,
    },
    {
      field: "strFullName",
      headerName: "Tên đầy đủ",
      algin: "start",
      render: (val) => toText(val) || "--",
    },
    {
      field: "strEmail",
      headerName: "Email",
      algin: "start",
      render: (val) => toText(val) || "--",
    },
    {
      field: "strMobile",
      headerName: "Số điện thoại",
      render: (val) => toText(val) || "--",
    },
    {
      field: "strMemberRoleName",
      headerName: "Vai trò",
      render: (val) => toText(val) || "--",
    },
    {
      field: "strAdminRoleName",
      headerName: "Quyền quản trị",
      render: (val) => toText(val) || "--",
    },
    {
      field: "dtmCreatedDate",
      headerName: "Ngày tạo",
      render: (val) => formatDisplayDate(val),
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <PrimaryButton
          type="button"
          text="Thêm người dùng"
          prefixIcon={<Plus size={16} />}
          onClick={handleOpenAdd}
          className="w-fit h-[38px] px-4 rounded-lg bg-[#4a6fa5] hover:bg-[#3b5984] text-sm font-semibold shadow-sm"
        />
      </div>

      <TableCore
        rowData={rows}
        columnDefs={columns}
        loading={isLoading}
      />

      {totalRecords > 0 && (
        <Pagination
          currentPage={page}
          totalPages={totalPages}
          totalRecords={totalRecords}
          recordsPerPage={pageSize}
          onPageChange={setPage}
          onRecordsPerPageChange={(val) => {
            setPageSize(val);
            setPage(1);
          }}
        />
      )}

      <PanelPopup
        open={openAdd}
        onClose={() => setOpenAdd(false)}
        title="Thêm người dùng"
        className="max-w-xl"
        footer={
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setOpenAdd(false)}
              className="h-[38px] px-4 rounded-lg border border-slate-300 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Đóng
            </button>
            <PrimaryButton
              type="button"
              text="Lưu"
              isLoading={submitting}
              disabled={submitting}
              onClick={handleCreateUser}
              className="w-fit h-[38px] px-5 rounded-lg bg-[#4a6fa5] hover:bg-[#3b5984] text-sm font-semibold shadow-sm"
            />
          </div>
        }
      >
        <Form methods={methods} onSubmit={handleCreateUser} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Field.Select
              name="intSaluteID"
              label={{ text: "Danh xưng" }}
              options={SALUTE_OPTIONS}
            />
            <Field.Select
              name="intMemberRoleID"
              label={{ text: "Vai trò *" }}
              options={ROLE_OPTIONS}
            />
            <Field.Text
              name="strFirstName"
              label={{ text: "Tên *" }}
            />
            <Field.Text
              name="strLastName"
              label={{ text: "Họ và đệm *" }}
            />
            <Field.Text
              name="strMobile"
              label={{ text: "Số điện thoại *" }}
            />
            <Field.Text
              name="strEmail"
              label={{ text: "Email *" }}
              type="email"
            />
            <div className="md:col-span-2">
              <Field.Text
                name="strRemark"
                label={{ text: "Ghi chú" }}
              />
            </div>
          </div>
        </Form>
      </PanelPopup>
    </div>
  );
};

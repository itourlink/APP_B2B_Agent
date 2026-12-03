import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { useQuery } from "@tanstack/react-query";
import {
  ChevronDown,
  ChevronUp,
  Edit3,
  Filter,
  Plus,
  RotateCcw,
  Trash2,
} from "lucide-react";
import type { IUser } from "@/hooks/interfaces/auth";
import {
  useAddCompanyBankAccount,
  useDelCompanyBankAccount,
  useGetFilterCompanyBankAccount,
  useUpdCompanyBankAccount,
} from "@/hooks/actions/useUser";
import { useToastStore } from "@/zustand/useToastStore";
import PrimaryButton from "@/components/button/primary-button";
import { TableCore, type ColumnDef } from "@/components/table/table-core";
import PanelPopup from "@/components/popup/panel-popup";
import { Form, Field } from "@/components/hook-form";
import { formatDisplayDate, toText } from "../utils";

type BankAccountRow = {
  stt?: number;
  strCompanyBankAccountGUID?: string;
  strDisplayName?: string;
  strCompanyBankAccountInfo?: string;
  strCompanyBankAccountName?: string;
  strCompanyBankAccountCode?: string;
  strBankAddress?: string;
  strSwiftCode?: string;
  strLinkQRCode?: string;
  dtmCreatedDate?: string;
  dtmUpdatedDate?: string;
  actions?: string;
};

type BankFormValues = {
  strCompanyBankAccountInfo: string;
  strCompanyBankAccountName: string;
  strCompanyBankAccountCode: string;
  strBankAddress: string;
  strSwiftCode: string;
  strLinkQRCode: string;
};

const EMPTY_FILTER = {
  accountName: "",
  accountCode: "",
  swiftCode: "",
  address: "",
};

export const BankTab = ({ user }: { user: IUser }) => {
  const showToast = useToastStore((s) => s.showToast);

  const [draftFilter, setDraftFilter] = useState(EMPTY_FILTER);
  const [appliedFilter, setAppliedFilter] = useState(EMPTY_FILTER);
  const [showAdvanced, setShowAdvanced] = useState(false);

  const [modalState, setModalState] = useState<{
    open: boolean;
    mode: "add" | "edit";
    row?: BankAccountRow | null;
  }>({ open: false, mode: "add", row: null });
  const [deleteRow, setDeleteRow] = useState<BankAccountRow | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const { data, isLoading, refetch } = useQuery({
    queryKey: ["PROFILE_BANK_ACCOUNTS", user.strCompanyGUID],
    queryFn: () =>
      useGetFilterCompanyBankAccount({
        strAgentCode: null,
        strWhere: null,
        strOrder: null,
        strCompanyGUID: user.strCompanyGUID,
        intCurPage: null,
        intPageSize: null,
        tblsReturn: "[0]",
      }),
    enabled: !!user.strCompanyGUID,
  });

  const allRows: BankAccountRow[] = data?.data?.[0] ?? data?.[0] ?? [];

  const filteredRows = useMemo(() => {
    const nameQ = appliedFilter.accountName.trim().toLowerCase();
    const codeQ = appliedFilter.accountCode.trim().toLowerCase();
    const swiftQ = appliedFilter.swiftCode.trim().toLowerCase();
    const addrQ = appliedFilter.address.trim().toLowerCase();

    return allRows.filter((row) => {
      if (
        nameQ &&
        !toText(row.strCompanyBankAccountName).toLowerCase().includes(nameQ)
      ) {
        return false;
      }
      if (
        codeQ &&
        !toText(row.strCompanyBankAccountCode).toLowerCase().includes(codeQ)
      ) {
        return false;
      }
      if (swiftQ && !toText(row.strSwiftCode).toLowerCase().includes(swiftQ)) {
        return false;
      }
      if (addrQ && !toText(row.strBankAddress).toLowerCase().includes(addrQ)) {
        return false;
      }
      return true;
    });
  }, [allRows, appliedFilter]);

  const methods = useForm<BankFormValues>({
    defaultValues: {
      strCompanyBankAccountInfo: "",
      strCompanyBankAccountName: "",
      strCompanyBankAccountCode: "",
      strBankAddress: "",
      strSwiftCode: "",
      strLinkQRCode: "",
    },
  });

  const openAddModal = () => {
    methods.reset({
      strCompanyBankAccountInfo: "",
      strCompanyBankAccountName: "",
      strCompanyBankAccountCode: "",
      strBankAddress: "",
      strSwiftCode: "",
      strLinkQRCode: "",
    });
    setModalState({ open: true, mode: "add", row: null });
  };

  const openEditModal = (row: BankAccountRow) => {
    methods.reset({
      strCompanyBankAccountInfo: toText(row.strCompanyBankAccountInfo),
      strCompanyBankAccountName: toText(row.strCompanyBankAccountName),
      strCompanyBankAccountCode: toText(row.strCompanyBankAccountCode),
      strBankAddress: toText(row.strBankAddress),
      strSwiftCode: toText(row.strSwiftCode),
      strLinkQRCode: toText(row.strLinkQRCode),
    });
    setModalState({ open: true, mode: "edit", row });
  };

  const handleSaveBank = methods.handleSubmit(async (values) => {
    if (
      !values.strCompanyBankAccountInfo.trim() ||
      !values.strCompanyBankAccountName.trim() ||
      !values.strCompanyBankAccountCode.trim()
    ) {
      showToast("error", "Vui lòng nhập đầy đủ thông tin tài khoản bắt buộc");
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        strCompanyBankAccountInfo: values.strCompanyBankAccountInfo.trim(),
        strCompanyBankAccountName: values.strCompanyBankAccountName.trim(),
        strCompanyBankAccountCode: values.strCompanyBankAccountCode.trim(),
        strBankAddress: values.strBankAddress.trim() || null,
        strSwiftCode: values.strSwiftCode.trim() || null,
        strLinkQRCode: values.strLinkQRCode.trim() || null,
        strUserGUID: user.strUserGUID,
        strCompanyGUID: user.strCompanyGUID,
      };

      const res =
        modalState.mode === "edit"
          ? await useUpdCompanyBankAccount({
              ...payload,
              strCompanyBankAccountGUID:
                modalState.row?.strCompanyBankAccountGUID,
            })
          : await useAddCompanyBankAccount(payload);

      if (res?.isSuccess === false) {
        showToast("error", res?.strMessage || "Lưu tài khoản ngân hàng thất bại");
        return;
      }

      showToast(
        "success",
        modalState.mode === "edit"
          ? "Cập nhật tài khoản ngân hàng thành công"
          : "Thêm tài khoản ngân hàng thành công"
      );
      setModalState({ open: false, mode: "add", row: null });
      refetch();
    } catch {
      showToast("error", "Đã có lỗi xảy ra khi lưu tài khoản ngân hàng");
    } finally {
      setSubmitting(false);
    }
  });

  const handleConfirmDelete = async () => {
    if (!deleteRow?.strCompanyBankAccountGUID) return;
    setSubmitting(true);
    try {
      const res = await useDelCompanyBankAccount({
        strCompanyBankAccountGUID: deleteRow.strCompanyBankAccountGUID,
        strUserGUID: user.strUserGUID,
        strCompanyGUID: user.strCompanyGUID,
      });
      if (res?.isSuccess === false) {
        showToast("error", res?.strMessage || "Xóa tài khoản ngân hàng thất bại");
        return;
      }
      showToast("success", "Đã xóa tài khoản ngân hàng");
      setDeleteRow(null);
      refetch();
    } catch {
      showToast("error", "Đã có lỗi xảy ra khi xóa");
    } finally {
      setSubmitting(false);
    }
  };

  const columns: ColumnDef<BankAccountRow>[] = [
    {
      field: "stt",
      headerName: "STT",
      width: 60,
      render: (_, __, idx) => idx + 1,
    },
    {
      field: "strDisplayName",
      headerName: "Tên hiển thị",
      algin: "start",
      render: (val, row) =>
        toText(val) || toText(row.strCompanyBankAccountInfo) || "--",
    },
    {
      field: "strCompanyBankAccountInfo",
      headerName: "Thông tin tài khoản",
      algin: "start",
      render: (val) => toText(val) || "--",
    },
    {
      field: "strCompanyBankAccountName",
      headerName: "Tên tài khoản",
      algin: "start",
      render: (val) => toText(val) || "--",
    },
    {
      field: "strCompanyBankAccountCode",
      headerName: "Mã tài khoản",
      render: (val) => toText(val) || "--",
    },
    {
      field: "strBankAddress",
      headerName: "Chi nhánh tài khoản",
      algin: "start",
      render: (val) => toText(val) || "--",
    },
    {
      field: "strSwiftCode",
      headerName: "Mã Swift",
      render: (val) => toText(val) || "--",
    },
    {
      field: "dtmCreatedDate",
      headerName: "Ngày tạo",
      render: (val) => formatDisplayDate(val),
    },
    {
      field: "dtmUpdatedDate",
      headerName: "Ngày cập nhật",
      render: (val) => formatDisplayDate(val),
    },
    {
      field: "actions",
      headerName: "Thao tác",
      width: 100,
      render: (_, row) => (
        <div className="flex items-center justify-center gap-1.5">
          <button
            type="button"
            title="Sửa"
            onClick={() => openEditModal(row)}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-gray-300 bg-white text-slate-600 shadow-sm hover:bg-gray-50 cursor-pointer"
          >
            <Edit3 size={14} />
          </button>
          <button
            type="button"
            title="Xóa"
            onClick={() => setDeleteRow(row)}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-gray-300 bg-white text-red-500 shadow-sm hover:border-red-300 hover:bg-red-50 cursor-pointer"
          >
            <Trash2 size={14} />
          </button>
        </div>
      ),
    },
  ];

  const handleResetFilter = () => {
    setDraftFilter(EMPTY_FILTER);
    setAppliedFilter(EMPTY_FILTER);
    refetch();
  };

  return (
    <div className="space-y-4">
      <div>
        <PrimaryButton
          type="button"
          text="Thêm mới"
          prefixIcon={<Plus size={16} />}
          onClick={openAddModal}
          className="w-fit h-[38px] px-4 rounded-lg bg-[#4a6fa5] hover:bg-[#3b5984] text-sm font-semibold shadow-sm"
        />
      </div>

      {/* Filter toolbar */}
      <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <input
            type="text"
            value={draftFilter.accountName}
            onChange={(e) =>
              setDraftFilter((p) => ({ ...p, accountName: e.target.value }))
            }
            placeholder="Tên tài khoản"
            className="h-9 min-w-[200px] flex-1 max-w-[260px] rounded-lg border border-slate-200 bg-white px-3 text-sm outline-none focus:border-[#4a6fa5]"
          />
          <input
            type="text"
            value={draftFilter.accountCode}
            onChange={(e) =>
              setDraftFilter((p) => ({ ...p, accountCode: e.target.value }))
            }
            placeholder="Mã tài khoản"
            className="h-9 min-w-[160px] max-w-[220px] rounded-lg border border-slate-200 bg-white px-3 text-sm outline-none focus:border-[#4a6fa5]"
          />
          <button
            type="button"
            title="Lọc"
            onClick={() => setAppliedFilter(draftFilter)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-amber-500 text-white hover:bg-amber-600 cursor-pointer"
          >
            <Filter size={15} />
          </button>
          <button
            type="button"
            title="Làm mới"
            onClick={handleResetFilter}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50 text-[#4a6fa5] border border-blue-100 hover:bg-blue-100 cursor-pointer"
          >
            <RotateCcw size={15} />
          </button>
          <button
            type="button"
            title="Mở rộng bộ lọc"
            onClick={() => setShowAdvanced((p) => !p)}
            className="inline-flex h-9 items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 text-slate-600 hover:bg-slate-50 cursor-pointer"
          >
            {showAdvanced ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
          </button>
        </div>

        {showAdvanced && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
            <input
              type="text"
              value={draftFilter.swiftCode}
              onChange={(e) =>
                setDraftFilter((p) => ({ ...p, swiftCode: e.target.value }))
              }
              placeholder="Mã Swift"
              className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-sm outline-none focus:border-[#4a6fa5]"
            />
            <input
              type="text"
              value={draftFilter.address}
              onChange={(e) =>
                setDraftFilter((p) => ({ ...p, address: e.target.value }))
              }
              placeholder="Địa chỉ"
              className="md:col-span-2 h-9 rounded-lg border border-slate-200 bg-white px-3 text-sm outline-none focus:border-[#4a6fa5]"
            />
          </div>
        )}
      </div>

      <TableCore
        rowData={filteredRows}
        columnDefs={columns}
        loading={isLoading}
      />

      {/* Add / Edit modal */}
      <PanelPopup
        open={modalState.open}
        onClose={() => setModalState({ open: false, mode: "add", row: null })}
        title={
          modalState.mode === "edit"
            ? "Cập nhật tài khoản ngân hàng"
            : "Thêm tài khoản ngân hàng"
        }
        className="max-w-xl"
        footer={
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() =>
                setModalState({ open: false, mode: "add", row: null })
              }
              className="h-[38px] px-4 rounded-lg border border-slate-300 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Đóng
            </button>
            <PrimaryButton
              type="button"
              text="Lưu"
              isLoading={submitting}
              disabled={submitting}
              onClick={handleSaveBank}
              className="w-fit h-[38px] px-5 rounded-lg bg-[#4a6fa5] hover:bg-[#3b5984] text-sm font-semibold shadow-sm"
            />
          </div>
        }
      >
        <Form methods={methods} onSubmit={handleSaveBank} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <Field.Text
                name="strCompanyBankAccountInfo"
                label={{ text: "Tên ngân hàng / Thông tin tài khoản *" }}
              />
            </div>
            <Field.Text
              name="strCompanyBankAccountName"
              label={{ text: "Tên chủ tài khoản *" }}
            />
            <Field.Text
              name="strCompanyBankAccountCode"
              label={{ text: "Số tài khoản *" }}
            />
            <Field.Text
              name="strBankAddress"
              label={{ text: "Chi nhánh / Địa chỉ" }}
            />
            <Field.Text
              name="strSwiftCode"
              label={{ text: "Mã Swift" }}
            />
            <div className="md:col-span-2">
              <Field.Text
                name="strLinkQRCode"
                label={{ text: "Link QR Code" }}
              />
            </div>
          </div>
        </Form>
      </PanelPopup>

      {/* Delete confirm modal */}
      <PanelPopup
        open={!!deleteRow}
        onClose={() => setDeleteRow(null)}
        title="Xác nhận xóa"
        className="max-w-md"
        footer={
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setDeleteRow(null)}
              className="h-[38px] px-4 rounded-lg border border-slate-300 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={handleConfirmDelete}
              className="h-[38px] px-5 rounded-lg bg-red-600 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60 cursor-pointer"
            >
              {submitting ? "Đang xóa..." : "Xóa"}
            </button>
          </div>
        }
      >
        <p className="text-sm text-slate-600">
          Bạn có chắc chắn muốn xóa tài khoản{" "}
          <span className="font-semibold text-slate-900">
            {toText(deleteRow?.strCompanyBankAccountName) ||
              toText(deleteRow?.strCompanyBankAccountCode)}
          </span>
          ?
        </p>
      </PanelPopup>
    </div>
  );
};

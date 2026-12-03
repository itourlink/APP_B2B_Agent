/** Safely extract string value when backend returns empty object `{}` for null strings. */
export const toText = (val: unknown): string =>
  typeof val === "string" ? val : "";

export const formatDisplayDate = (val: unknown): string => {
  if (typeof val !== "string" || !val.trim()) return "--";
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return val;
  return d.toLocaleDateString("vi-VN");
};

export const SALUTE_OPTIONS = [
  { label: "Mr", value: "1" },
  { label: "Mrs", value: "2" },
  { label: "Ms", value: "3" },
];

export const LANG_OPTIONS = [
  { label: "Vietnamese", value: "18" },
  { label: "English", value: "1" },
];

export const CURRENCY_OPTIONS = [
  { label: "Vietnamese Dong (VND)", value: "3" },
  { label: "US Dollar (USD)", value: "1" },
];

export const ROLE_OPTIONS = [
  { label: "Administrator", value: "1" },
  { label: "Staffs", value: "2" },
];

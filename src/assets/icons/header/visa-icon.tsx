import { memo } from "react";

interface Props {
  currentColor?: string;
  width?: string;
  height?: string;
}

// Biểu tượng hộ chiếu cho menu Visa.
const VisaIcon = ({ width = "24px", height = "24px" }: Props) => {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      width={width}
      height={height}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect x="4" y="2" width="16" height="20" rx="2" />
      <circle cx="12" cy="10" r="3.5" />
      <path d="M8.5 10h7" />
      <path d="M12 6.5c-1 1-1.5 2.2-1.5 3.5s.5 2.5 1.5 3.5c1-1 1.5-2.2 1.5-3.5S13 7.5 12 6.5z" />
      <path d="M9 17.5h6" />
    </svg>
  );
};

export default memo(VisaIcon);

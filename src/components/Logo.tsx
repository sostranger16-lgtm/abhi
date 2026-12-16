export function HospitalLogo({ size = 36 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="Hospital Assist logo"
      className="shrink-0"
    >
      <rect width="40" height="40" rx="10" fill="#1976D2" />
      <rect x="3" y="3" width="34" height="34" rx="8" stroke="#FFFFFF" strokeOpacity="0.22" strokeWidth="1.2" />
      <path
        d="M17.25 10.5C17.25 9.80964 17.8096 9.25 18.5 9.25H21.5C22.1904 9.25 22.75 9.80964 22.75 10.5V17.25H29.5C30.1904 17.25 30.75 17.8096 30.75 18.5V21.5C30.75 22.1904 30.1904 22.75 29.5 22.75H22.75V29.5C22.75 30.1904 22.1904 30.75 21.5 30.75H18.5C17.8096 30.75 17.25 30.1904 17.25 29.5V22.75H10.5C9.80964 22.75 9.25 22.1904 9.25 21.5V18.5C9.25 17.8096 9.80964 17.25 10.5 17.25H17.25V10.5Z"
        fill="#FFFFFF"
      />
      <circle cx="29.5" cy="10.5" r="3" fill="#14B8A6" />
    </svg>
  );
}

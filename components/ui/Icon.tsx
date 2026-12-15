import type { ReactElement, SVGProps } from "react";

export type IconName =
  | "sparkle"
  | "layout"
  | "palette"
  | "link"
  | "calendar"
  | "mail"
  | "camera"
  | "download"
  | "phone"
  | "infinity"
  | "arrow-right"
  | "arrow-up-right"
  | "plus"
  | "check"
  | "chevron-down"
  | "menu"
  | "close"
  | "play"
  | "quote"
  | "heart"
  | "instagram"
  | "facebook"
  | "x"
  | "tiktok";

const paths: Record<IconName, ReactElement> = {
  sparkle: (
    <>
      <path d="M12 3.5 13.7 9l5.5 1.7-5.5 1.7L12 18l-1.7-5.6L4.8 10.7 10.3 9 12 3.5Z" />
      <path d="M19 15.5l.7 2.3 2.3.7-2.3.7-.7 2.3-.7-2.3-2.3-.7 2.3-.7.7-2.3Z" />
    </>
  ),
  layout: (
    <>
      <rect x="3.5" y="4.5" width="17" height="15" rx="2.5" />
      <path d="M3.5 9.5h17M9.5 9.5v10" />
    </>
  ),
  palette: (
    <>
      <path d="M12 3.5a8.5 8.5 0 1 0 0 17c1.2 0 1.9-.9 1.9-1.9 0-.5-.2-.9-.5-1.2-.3-.3-.5-.7-.5-1.2 0-1 .8-1.8 1.8-1.8h1.4a4.4 4.4 0 0 0 4.4-4.4C20.5 6.9 16.7 3.5 12 3.5Z" />
      <circle cx="8" cy="10" r="1.1" />
      <circle cx="12" cy="7.6" r="1.1" />
      <circle cx="15.8" cy="10" r="1.1" />
    </>
  ),
  link: (
    <>
      <path d="M9.5 14.5 14.5 9.5" />
      <path d="M11 6.8l1.3-1.3a3.7 3.7 0 0 1 5.2 5.2L16.2 12" />
      <path d="M13 17.2l-1.3 1.3a3.7 3.7 0 0 1-5.2-5.2L7.8 12" />
    </>
  ),
  calendar: (
    <>
      <rect x="3.5" y="5" width="17" height="15" rx="2.5" />
      <path d="M3.5 9.5h17M8 3.5v3M16 3.5v3" />
    </>
  ),
  mail: (
    <>
      <rect x="3" y="5" width="18" height="14" rx="2.5" />
      <path d="m4 7 8 5.5L20 7" />
    </>
  ),
  camera: (
    <>
      <path d="M4 8.5h2.6l1.2-2h8.4l1.2 2H20a1.5 1.5 0 0 1 1.5 1.5v7A1.5 1.5 0 0 1 20 18.5H4A1.5 1.5 0 0 1 2.5 17v-7A1.5 1.5 0 0 1 4 8.5Z" />
      <circle cx="12" cy="13" r="3.2" />
    </>
  ),
  download: (
    <>
      <path d="M12 3.5v10.5M8 10.5l4 3.5 4-3.5" />
      <path d="M4.5 16.5v2A1.5 1.5 0 0 0 6 20h12a1.5 1.5 0 0 0 1.5-1.5v-2" />
    </>
  ),
  phone: (
    <>
      <rect x="6.5" y="2.5" width="11" height="19" rx="3" />
      <path d="M11 18.5h2" />
    </>
  ),
  infinity: (
    <path d="M7.5 9a3 3 0 0 0 0 6c1.6 0 2.4-1.1 4.5-3s2.9-3 4.5-3a3 3 0 0 1 0 6c-1.6 0-2.4-1.1-4.5-3s-2.9-3-4.5-3Z" />
  ),
  "arrow-right": <path d="M4.5 12h15m0 0-6-6m6 6-6 6" />,
  "arrow-up-right": <path d="M7 17 17 7M9 7h8v8" />,
  plus: <path d="M12 5.5v13M5.5 12h13" />,
  check: <path d="m5 12.5 4.5 4.5L19 7" />,
  "chevron-down": <path d="m6 9.5 6 6 6-6" />,
  menu: <path d="M4 7h16M4 12h16M4 17h16" />,
  close: <path d="M6 6l12 12M18 6 6 18" />,
  play: <path d="M9 6.8v10.4L18 12 9 6.8Z" />,
  quote: (
    <path d="M9.5 6.5C6.9 7.6 5.5 9.8 5.5 13v4.5H10V12H7.6c0-1.9.8-3.1 2.5-3.9l-.6-1.6Zm9 0c-2.6 1.1-4 3.3-4 6.5v4.5H19V12h-2.4c0-1.9.8-3.1 2.5-3.9l-.6-1.6Z" />
  ),
  heart: (
    <path d="M12 19.5s-7-4.3-7-9.1a3.9 3.9 0 0 1 7-2.4 3.9 3.9 0 0 1 7 2.4c0 4.8-7 9.1-7 9.1Z" />
  ),
  instagram: (
    <>
      <rect x="3.5" y="3.5" width="17" height="17" rx="5" />
      <circle cx="12" cy="12" r="3.8" />
      <circle cx="17" cy="7" r="0.9" fill="currentColor" stroke="none" />
    </>
  ),
  facebook: (
    <path d="M14.5 8.5h2.2V5.6a28 28 0 0 0-2.4-.1c-2.4 0-3.8 1.4-3.8 4v2.3H8v3h2.5v7h3.2v-7h2.4l.4-3h-2.8V9.8c0-.8.3-1.3 1.3-1.3Z" />
  ),
  x: <path d="M4.5 4.5h4.3l4 5.4 4.4-5.4h2.3l-5.7 7 6.7 8.5h-4.3l-4.4-5.9-4.8 5.9H4.7l6.2-7.6L4.5 4.5Z" />,
  tiktok: (
    <path d="M14 4.5v9.3a3.2 3.2 0 1 1-3.2-3.2c.3 0 .6 0 .9.1v2.6a1 1 0 1 0 .7.9V4.5h2.4c.2 1.6 1.3 2.8 3 3v2.4a6.4 6.4 0 0 1-3.8-1.3Z" />
  ),
};

type IconProps = SVGProps<SVGSVGElement> & {
  name: IconName;
  size?: number;
};

export function Icon({ name, size = 24, ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      {paths[name]}
    </svg>
  );
}

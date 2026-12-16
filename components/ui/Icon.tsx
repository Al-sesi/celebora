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
  | "tiktok"
  | "clock"
  | "map-pin"
  | "star"
  | "users"
  | "gift"
  | "settings"
  | "help"
  | "grid"
  | "edit"
  | "copy"
  | "trash"
  | "eye"
  | "eye-off"
  | "globe"
  | "lock"
  | "unlock"
  | "image"
  | "video"
  | "upload"
  | "share"
  | "qr"
  | "chart"
  | "logout"
  | "user"
  | "filter"
  | "search"
  | "chevron-right"
  | "chevron-left"
  | "arrow-left"
  | "arrow-up"
  | "arrow-down"
  | "external"
  | "save"
  | "send"
  | "alert"
  | "refresh"
  | "check-circle"
  | "x-circle"
  | "list"
  | "layers"
  | "more"
  | "whatsapp"
  | "zoom"
  | "file"
  | "drag"
  | "folder"
  | "message"
  | "shield";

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
  clock: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </>
  ),
  "map-pin": (
    <>
      <path d="M12 21s6.5-5.4 6.5-10.5a6.5 6.5 0 1 0-13 0C5.5 15.6 12 21 12 21Z" />
      <circle cx="12" cy="10.5" r="2.3" />
    </>
  ),
  star: <path d="m12 3.8 2.5 5.1 5.6.8-4 4 .9 5.6-5-2.7-5 2.7.9-5.6-4-4 5.6-.8L12 3.8Z" />,
  users: (
    <>
      <circle cx="9" cy="8.5" r="3.2" />
      <path d="M3.5 19.5c.5-3.1 2.7-5 5.5-5s5 1.9 5.5 5" />
      <path d="M15.5 5.7a3.2 3.2 0 0 1 0 5.8M17.2 14.9c1.7.7 2.9 2.3 3.3 4.6" />
    </>
  ),
  gift: (
    <>
      <rect x="4" y="9.5" width="16" height="11" rx="1.8" />
      <path d="M3.5 9.5h17M12 9.5V20.5" />
      <path d="M12 9.5C10.8 6.8 9.8 5.5 8.3 5.5a2 2 0 0 0 0 4M12 9.5c1.2-2.7 2.2-4 3.7-4a2 2 0 0 1 0 4" />
    </>
  ),
  settings: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M12 3.5v2.2M12 18.3v2.2M3.5 12h2.2M18.3 12h2.2M6 6l1.6 1.6M16.4 16.4 18 18M18 6l-1.6 1.6M7.6 16.4 6 18" />
    </>
  ),
  help: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M9.6 9.5a2.5 2.5 0 1 1 3.7 2.2c-.8.5-1.3 1-1.3 2" />
      <path d="M12 16.8h.01" />
    </>
  ),
  grid: (
    <>
      <rect x="4" y="4" width="6.5" height="6.5" rx="1.4" />
      <rect x="13.5" y="4" width="6.5" height="6.5" rx="1.4" />
      <rect x="4" y="13.5" width="6.5" height="6.5" rx="1.4" />
      <rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.4" />
    </>
  ),
  edit: (
    <>
      <path d="M4.5 19.5h4l10-10a2.1 2.1 0 0 0-3-3l-10 10v3Z" />
      <path d="m13.8 8.2 2.5 2.5" />
    </>
  ),
  copy: (
    <>
      <rect x="8.5" y="8.5" width="11" height="11" rx="2" />
      <path d="M15.5 8.5v-2a2 2 0 0 0-2-2h-7a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h2" />
    </>
  ),
  trash: (
    <>
      <path d="M4.5 7h15M9.5 7V5.2c0-.7.5-1.2 1.2-1.2h2.6c.7 0 1.2.5 1.2 1.2V7" />
      <path d="M6.5 7l.8 12a1.5 1.5 0 0 0 1.5 1.4h6.4a1.5 1.5 0 0 0 1.5-1.4l.8-12M10 11v5.5M14 11v5.5" />
    </>
  ),
  eye: (
    <>
      <path d="M2.8 12S6 5.8 12 5.8 21.2 12 21.2 12 18 18.2 12 18.2 2.8 12 2.8 12Z" />
      <circle cx="12" cy="12" r="3" />
    </>
  ),
  "eye-off": (
    <>
      <path d="M4 4l16 16M9.6 6.2c.8-.3 1.6-.4 2.4-.4 6 0 9.2 6.2 9.2 6.2a16 16 0 0 1-2.5 3.4M6.3 7.6A15.6 15.6 0 0 0 2.8 12S6 18.2 12 18.2c1.4 0 2.7-.3 3.9-.8" />
      <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" />
    </>
  ),
  globe: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M3.5 12h17M12 3.5c2.3 2.3 3.4 5.2 3.4 8.5s-1.1 6.2-3.4 8.5c-2.3-2.3-3.4-5.2-3.4-8.5S9.7 5.8 12 3.5Z" />
    </>
  ),
  lock: (
    <>
      <rect x="5" y="10.5" width="14" height="10" rx="2.2" />
      <path d="M8.3 10.5V8a3.7 3.7 0 0 1 7.4 0v2.5M12 14.5v2.5" />
    </>
  ),
  unlock: (
    <>
      <rect x="5" y="10.5" width="14" height="10" rx="2.2" />
      <path d="M8.3 10.5V8a3.7 3.7 0 0 1 7-1.3M12 14.5v2.5" />
    </>
  ),
  image: (
    <>
      <rect x="3.5" y="4.5" width="17" height="15" rx="2.5" />
      <circle cx="8.8" cy="9.5" r="1.6" />
      <path d="m4.5 17.5 4.7-4.6 3.5 3.3 2.8-2.5 4 3.8" />
    </>
  ),
  video: (
    <>
      <rect x="3" y="6.5" width="12.5" height="11" rx="2.5" />
      <path d="m15.5 10.5 5-2.8v8.6l-5-2.8" />
    </>
  ),
  upload: (
    <>
      <path d="M12 15.5V4.5M8 8l4-3.5L16 8" />
      <path d="M4.5 15.5v2A1.5 1.5 0 0 0 6 19h12a1.5 1.5 0 0 0 1.5-1.5v-2" />
    </>
  ),
  share: (
    <>
      <circle cx="6" cy="12" r="2.5" />
      <circle cx="17.5" cy="5.5" r="2.5" />
      <circle cx="17.5" cy="18.5" r="2.5" />
      <path d="m8.3 10.8 7-4.1M8.3 13.2l7 4.1" />
    </>
  ),
  qr: (
    <>
      <rect x="4" y="4" width="6.5" height="6.5" rx="1" />
      <rect x="13.5" y="4" width="6.5" height="6.5" rx="1" />
      <rect x="4" y="13.5" width="6.5" height="6.5" rx="1" />
      <path d="M13.5 13.5h3v3h-3zM17.5 17.5h2.5v2.5h-2.5zM14.5 17.5h1M19.5 13.5h-1" />
    </>
  ),
  chart: (
    <>
      <path d="M4 20h16" />
      <path d="M7 20v-6M12 20V7M17 20v-9" />
    </>
  ),
  logout: (
    <>
      <path d="M14 4.5h3.5A2 2 0 0 1 19.5 6.5v11a2 2 0 0 1-2 2H14" />
      <path d="M10 8l-4 4 4 4M6 12h9.5" />
    </>
  ),
  user: (
    <>
      <circle cx="12" cy="8.5" r="3.8" />
      <path d="M4.5 20c.7-3.7 3.6-5.8 7.5-5.8s6.8 2.1 7.5 5.8" />
    </>
  ),
  filter: <path d="M4 6h16l-6 7.5V19l-4-2v-3.5L4 6Z" />,
  search: (
    <>
      <circle cx="11" cy="11" r="6.5" />
      <path d="m20 20-4.2-4.2" />
    </>
  ),
  "chevron-right": <path d="m9.5 6 6 6-6 6" />,
  "chevron-left": <path d="m14.5 6-6 6 6 6" />,
  "arrow-left": <path d="M19.5 12h-15m0 0 6-6m-6 6 6 6" />,
  "arrow-up": <path d="M12 19.5v-15m0 0-6 6m6-6 6 6" />,
  "arrow-down": <path d="M12 4.5v15m0 0-6-6m6 6 6-6" />,
  external: (
    <>
      <path d="M13.5 5H19v5.5M19 5l-8 8" />
      <path d="M18 14v3.5a1.5 1.5 0 0 1-1.5 1.5h-10A1.5 1.5 0 0 1 5 17.5v-10A1.5 1.5 0 0 1 6.5 6H10" />
    </>
  ),
  save: (
    <>
      <path d="M5 4.5h11l3.5 3.5v11a1.5 1.5 0 0 1-1.5 1.5H6a1.5 1.5 0 0 1-1.5-1.5V6A1.5 1.5 0 0 1 6 4.5Z" />
      <path d="M8 4.5v5h7v-5M8 20v-5.5h8V20" />
    </>
  ),
  send: <path d="M20.5 3.5 3.5 10.8l6.4 2.4 2.4 6.4 8.2-16.1ZM9.9 13.2l4.6-4.6" />,
  alert: (
    <>
      <path d="M12 4 3 19.5h18L12 4Z" />
      <path d="M12 10v4M12 16.6h.01" />
    </>
  ),
  refresh: (
    <>
      <path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3" />
      <path d="M19.5 4.5v4h-4" />
    </>
  ),
  "check-circle": (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="m8.3 12.3 2.6 2.6 4.8-5.2" />
    </>
  ),
  "x-circle": (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="m9 9 6 6M15 9l-6 6" />
    </>
  ),
  list: <path d="M8.5 6.5H20M8.5 12H20M8.5 17.5H20M4.5 6.5h.01M4.5 12h.01M4.5 17.5h.01" />,
  layers: (
    <>
      <path d="m12 3.5 8.5 4.5L12 12.5 3.5 8 12 3.5Z" />
      <path d="m3.5 12 8.5 4.5 8.5-4.5M3.5 16l8.5 4.5 8.5-4.5" />
    </>
  ),
  more: (
    <>
      <circle cx="5.5" cy="12" r="1.2" fill="currentColor" stroke="none" />
      <circle cx="12" cy="12" r="1.2" fill="currentColor" stroke="none" />
      <circle cx="18.5" cy="12" r="1.2" fill="currentColor" stroke="none" />
    </>
  ),
  whatsapp: (
    <path d="M12 3.8a8.2 8.2 0 0 0-7.1 12.3L4 20.2l4.2-1a8.2 8.2 0 1 0 3.8-15.4Zm4.2 11.6c-.2.5-1 1-1.5 1.1-.4.1-.9.1-1.5-.1a10.6 10.6 0 0 1-3.6-2.3 10 10 0 0 1-2-3c-.2-.6-.2-1.2 0-1.6.2-.4.6-.9 1-1 .3-.1.7 0 .8.3l.6 1.3c.1.2 0 .5-.1.7l-.4.5c.4.9 1.4 2 2.5 2.6l.5-.4c.2-.2.5-.2.7-.1l1.3.6c.3.1.4.5.3.8Z" />
  ),
  zoom: (
    <>
      <circle cx="11" cy="11" r="6.5" />
      <path d="m20 20-4.2-4.2M11 8.5v5M8.5 11h5" />
    </>
  ),
  file: (
    <>
      <path d="M6.5 3.5h7l4.5 4.5v11a1.5 1.5 0 0 1-1.5 1.5H6.5A1.5 1.5 0 0 1 5 19V5a1.5 1.5 0 0 1 1.5-1.5Z" />
      <path d="M13.5 3.5V8H18M8.5 12.5h7M8.5 16h5" />
    </>
  ),
  drag: (
    <>
      <circle cx="9" cy="6.5" r="1.2" fill="currentColor" stroke="none" />
      <circle cx="15" cy="6.5" r="1.2" fill="currentColor" stroke="none" />
      <circle cx="9" cy="12" r="1.2" fill="currentColor" stroke="none" />
      <circle cx="15" cy="12" r="1.2" fill="currentColor" stroke="none" />
      <circle cx="9" cy="17.5" r="1.2" fill="currentColor" stroke="none" />
      <circle cx="15" cy="17.5" r="1.2" fill="currentColor" stroke="none" />
    </>
  ),
  folder: <path d="M3.5 6.5A1.5 1.5 0 0 1 5 5h4.3l2 2.3H19a1.5 1.5 0 0 1 1.5 1.5v8.7A1.5 1.5 0 0 1 19 19H5a1.5 1.5 0 0 1-1.5-1.5v-11Z" />,
  message: <path d="M4 5.5h16v11H10l-4.5 3.5v-3.5H4v-11Z" />,
  shield: (
    <>
      <path d="M12 3.5 5 6v5.5c0 4.2 2.9 7.4 7 9 4.1-1.6 7-4.8 7-9V6l-7-2.5Z" />
      <path d="m9 12 2.2 2.2L15.2 10" />
    </>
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

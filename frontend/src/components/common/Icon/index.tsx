import {
  Icon as IconifyIcon,
  type IconProps as IconifyIconProps,
} from "@iconify/react";

const ICONS = {
  // Navigation
  dashboard: "lucide:layout-dashboard",
  graduation: "lucide:graduation-cap",
  library: "lucide:library",
  notebook: "lucide:notebook",
  book: "lucide:book-open",
  users: "lucide:users",
  settings: "lucide:settings",

  // Actions
  search: "lucide:search",
  add: "lucide:plus",
  edit: "lucide:pen",
  delete: "lucide:trash-2",
  upload: "lucide:upload",
  refresh: "lucide:refresh-cw",
  close: "lucide:x",
  logout: "lucide:log-out",
  openExternal: "lucide:external-link",
  download: "lucide:download",

  // Files & Content
  file: "lucide:file",
  fileText: "lucide:file-text",
  fileCheck: "lucide:file-check",
  attachment: "lucide:paperclip",
  link: "lucide:link",
  play: "lucide:play-circle",
  clipboardCheck: "lucide:clipboard-check",

  // User & Authentication
  user: "lucide:user",
  password: "carbon:password",
  showPassword: "lucide:eye",
  hidePassword: "lucide:eye-off",
  verified: "lucide:shield-check",
  lock: "lucide:lock",
  unlock: "lucide:lock-open",

  // Status
  success: "lucide:circle-check",
  error: "lucide:circle-alert",
  help: "lucide:circle-help",

  // Common
  check: "lucide:check",
  notification: "lucide:bell",
  notificationOff: "lucide:bell-off",
  chart: "lucide:chart-no-axes-column",
  time: "lucide:clock",
  calendar: "lucide:calendar-days",
  chevronDown: "lucide:chevron-down",
  arrowRight: "lucide:arrow-right",
  sort: "lucide:arrow-up-down",
  adjust: "lucide:sliders-horizontal",
  filter: "lucide:filter",
  clearFilter: "lucide:filter-x",
  sidebarOpen: "lucide:panel-left-open",
  sidebarClose: "lucide:panel-left-close",
} as const;

export type IconName = keyof typeof ICONS;

export interface IconProps extends Omit<IconifyIconProps, "icon"> {
  name: IconName;
}

export default function Icon({ name, ...props }: IconProps) {
  return <IconifyIcon icon={ICONS[name]} {...props} />;
}

import { useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import classNames from "classnames/bind";

import Icon from "@/components/common/Icon";
import UserAvatar from "@/components/common/UserAvatar";
import Modal from "@/components/feedback/Modal";

import type { Role } from "@/interfaces/user";

import { useAuth } from "@/app/providers/Auth/useAuth";

import { NAVIGATION, ROLE_LABELS } from "../../navigation";

import LogoIcon from "@/assets/logo_icon.svg";
import LogoText from "@/assets/logo_text.svg";

import styles from "./Sidebar.module.scss";
import modalStyles from "@/components/feedback/Modal/Modal.module.scss";

const cx = classNames.bind(styles);
const cxModal = classNames.bind(modalStyles);

interface SidebarProps {
  role: Role;
  collapsed: boolean;
  mobileOpen: boolean;
  onToggleCollapse: () => void;
  onNavigate: () => void;
}

export default function Sidebar({
  role,
  collapsed,
  mobileOpen,
  onToggleCollapse,
  onNavigate,
}: SidebarProps) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [showLogoutModal, setShowLogoutModal] = useState(false);

  // Navigation
  const menuItems = NAVIGATION[role].filter((item) => item.icon !== null);
  const homePath = menuItems[0].path;

  // User information
  const displayName = user?.name?.trim() || "Người dùng";
  const displayRole = user?.role ?? role;

  // Logout
  const handleOpenLogoutModal = () => {
    setShowLogoutModal(true);
  };

  const handleCloseLogoutModal = () => {
    setShowLogoutModal(false);
  };

  const handleConfirmLogout = () => {
    onNavigate();
    setShowLogoutModal(false);

    logout();

    navigate("/", {
      replace: true,
    });
  };

  return (
    <>
      <aside
        className={cx("sidebar", {
          collapsed,
          "mobile-open": mobileOpen,
        })}
      >
        {/* LOGO */}
        <div className={cx("brand")}>
          <NavLink
            to={homePath}
            className={cx("brand-link")}
            onClick={onNavigate}
            aria-label="EduLearning - Trang chủ"
          >
            <img src={LogoIcon} alt="" className={cx("brand-logo")} />

            <img
              src={LogoText}
              alt="EduLearning"
              className={cx("brand-name")}
            />
          </NavLink>
        </div>

        {/* USER INFORMATION */}
        <div className={cx("user-card")}>
          <UserAvatar
            name={displayName}
            avatarUrl={user?.avatarUrl}
            role={user?.role}
            size={32}
            shape="square"
            fallback="initials"
          />

          <div className={cx("user-info")}>
            <span className={cx("user-name")} title={displayName}>
              {displayName}
            </span>

            <span className={cx("user-role")}>{ROLE_LABELS[displayRole]}</span>
          </div>
        </div>

        {/* NAVIGATION */}
        <nav className={cx("navigation")} aria-label="Menu chính">
          {menuItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === homePath}
              title={collapsed ? item.label : undefined}
              className={({ isActive }) =>
                cx("nav-item", {
                  active: isActive,
                })
              }
              onClick={onNavigate}
            >
              {item.icon && (
                <span className={cx("nav-icon")} aria-hidden="true">
                  <Icon name={item.icon} width={24} height={24} />
                </span>
              )}

              <span className={cx("nav-label")}>{item.label}</span>
            </NavLink>
          ))}
        </nav>

        {/* SIDEBAR BOTTOM */}
        <div className={cx("sidebar-bottom")}>
          {/* LOGOUT */}
          <button
            type="button"
            className={cx("logout-button")}
            onClick={handleOpenLogoutModal}
            title={collapsed ? "Đăng xuất" : undefined}
            aria-label="Đăng xuất"
          >
            <span className={cx("nav-icon")} aria-hidden="true">
              <Icon name="logout" width={24} height={24} />
            </span>

            <span>Đăng xuất</span>
          </button>

          {/* COLLAPSE */}
          <button
            type="button"
            className={cx("collapse-button")}
            onClick={onToggleCollapse}
            title={collapsed ? "Mở rộng menu" : undefined}
            aria-label={collapsed ? "Mở rộng menu" : "Thu gọn menu"}
          >
            <span className={cx("nav-icon")} aria-hidden="true">
              <Icon
                name={collapsed ? "sidebarOpen" : "sidebarClose"}
                width={24}
                height={24}
              />
            </span>

            <span>Thu gọn menu</span>
          </button>
        </div>
      </aside>

      {/* CONFIRM LOGOUT MODAL */}
      {showLogoutModal && (
        <Modal
          title="Xác nhận đăng xuất"
          description="Bạn có chắc chắn muốn đăng xuất khỏi tài khoản EduLearning?"
          onClose={handleCloseLogoutModal}
          footer={
            <>
              <button
                type="button"
                className={cxModal("action-button", "button-secondary")}
                onClick={handleCloseLogoutModal}
              >
                Hủy
              </button>

              <button
                type="button"
                className={cxModal("action-button", "button-danger")}
                onClick={handleConfirmLogout}
              >
                Đăng xuất
              </button>
            </>
          }
        />
      )}
    </>
  );
}

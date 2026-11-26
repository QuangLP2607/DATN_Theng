import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import classNames from "classnames/bind";

import Dropdown from "@/components/common/Dropdown";
import Icon from "@/components/common/Icon";
import Modal from "@/components/feedback/Modal";
import UserAvatar from "@/components/common/UserAvatar";

import type { IconName } from "@/components/common/Icon";
import type { User } from "@/interfaces/user";

import { useAuth } from "@/app/providers/Auth/useAuth";

import styles from "./UserMenu.module.scss";
import modalStyles from "@/components/feedback/Modal/Modal.module.scss";

const cx = classNames.bind(styles);
const cxModal = classNames.bind(modalStyles);

export interface MenuItem {
  icon: IconName;
  label: string;
  href?: string;
  onClick?: () => void;
}

interface UserMenuProps {
  user: User;
  menuItems?: MenuItem[];
}

export default function UserMenu({ user, menuItems = [] }: UserMenuProps) {
  const { logout } = useAuth();
  const navigate = useNavigate();

  const [showLogoutModal, setShowLogoutModal] = useState(false);

  const handleConfirmLogout = () => {
    setShowLogoutModal(false);
    logout();

    navigate("/", {
      replace: true,
    });
  };

  return (
    <>
      <Dropdown
        align="end"
        offset={8}
        trigger={({ open, toggle }) => (
          <button
            type="button"
            className={cx("user-menu__trigger", {
              "user-menu__trigger--active": open,
            })}
            onClick={toggle}
            aria-label="Tài khoản"
            aria-expanded={open}
          >
            <UserAvatar
              name={user.name}
              avatarUrl={user.avatarUrl}
              role={user.role}
              size={36}
              shape="circle"
              fallback="icon"
            />
          </button>
        )}
      >
        {({ close }) => (
          <div className={cx("user-menu__content")}>
            {menuItems.map((item, index) =>
              item.href ? (
                <Link
                  key={`${item.label}-${index}`}
                  to={item.href}
                  className={cx("user-menu__item")}
                  onClick={() => {
                    item.onClick?.();
                    close();
                  }}
                >
                  <Icon name={item.icon} />
                  <span>{item.label}</span>
                </Link>
              ) : (
                <button
                  key={`${item.label}-${index}`}
                  type="button"
                  className={cx("user-menu__item")}
                  onClick={() => {
                    item.onClick?.();
                    close();
                  }}
                >
                  <Icon name={item.icon} />
                  <span>{item.label}</span>
                </button>
              ),
            )}

            {menuItems.length > 0 && (
              <div className={cx("user-menu__divider")} />
            )}

            <button
              type="button"
              className={cx("user-menu__item", "user-menu__item--logout")}
              onClick={() => {
                close();
                setShowLogoutModal(true);
              }}
            >
              <Icon name="logout" />
              <span>Đăng xuất</span>
            </button>
          </div>
        )}
      </Dropdown>

      {showLogoutModal && (
        <Modal
          title="Xác nhận đăng xuất"
          description="Bạn có chắc chắn muốn đăng xuất khỏi tài khoản EduLearning?"
          onClose={() => setShowLogoutModal(false)}
          footer={
            <>
              <button
                type="button"
                className={cxModal("action-button", "button-secondary")}
                onClick={() => setShowLogoutModal(false)}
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

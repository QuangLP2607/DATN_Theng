import { useState } from "react";
import { Navigate, Outlet } from "react-router-dom";
import classNames from "classnames/bind";

import { useAuth } from "@/app/providers/Auth";

import Sidebar from "./components/Sidebar";
import Header from "./components/Header";

import styles from "./MainLayout.module.scss";

const cx = classNames.bind(styles);

const SIDEBAR_STORAGE_KEY = "sidebar-collapsed";

function getInitialCollapsed(): boolean {
  return localStorage.getItem(SIDEBAR_STORAGE_KEY) === "true";
}

export default function MainLayout() {
  const { user, isSignedIn } = useAuth();

  const [collapsed, setCollapsed] = useState<boolean>(getInitialCollapsed);
  const [mobileOpen, setMobileOpen] = useState(false);

  /*
   * ==================== SIDEBAR ====================
   */

  const handleToggleCollapse = () => {
    setCollapsed((prev) => {
      const next = !prev;

      localStorage.setItem(SIDEBAR_STORAGE_KEY, String(next));

      return next;
    });
  };

  const handleCloseMobile = () => {
    setMobileOpen(false);
  };

  /*
   * ==================== AUTH ====================
   */

  if (!isSignedIn || !user) {
    return <Navigate to="/" replace />;
  }

  /*
   * ==================== RENDER ====================
   */

  return (
    <div
      className={cx("layout", {
        "layout-collapsed": collapsed,
      })}
    >
      {/* MOBILE OVERLAY */}
      {mobileOpen && (
        <button
          type="button"
          aria-label="Đóng menu"
          className={cx("overlay")}
          onClick={handleCloseMobile}
        />
      )}

      {/* SIDEBAR */}
      <Sidebar
        role={user.role}
        collapsed={collapsed}
        mobileOpen={mobileOpen}
        onToggleCollapse={handleToggleCollapse}
        onNavigate={handleCloseMobile}
      />

      {/* MAIN CONTENT */}
      <div className={cx("main")}>
        <Header user={user} />

        <main className={cx("content")}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}

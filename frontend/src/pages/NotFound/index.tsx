import { useNavigate } from "react-router-dom";

import Icon from "@/components/common/Icon";
import styles from "./NotFound.module.scss";

export default function NotFound() {
  const navigate = useNavigate();

  return (
    <main className={styles.page}>
      <div className={styles.content}>
        <span className={styles.badge}>404 · PAGE NOT FOUND</span>

        <h1 className={styles.errorCode}>404</h1>

        <h2>Oops! Không tìm thấy trang.</h2>

        <p>
          Trang bạn đang tìm kiếm không tồn tại hoặc đã được di chuyển. Hãy kiểm
          tra lại đường dẫn hoặc quay về trang chủ nhé.
        </p>

        <button
          type="button"
          className={styles.homeButton}
          onClick={() => navigate("/")}
        >
          <Icon name="home" />
          <span>Quay về trang chủ</span>
          <Icon name="arrowRight" />
        </button>

        <span className={styles.footer}>
          EduLearning · Nền tảng học tập trực tuyến
        </span>
      </div>
    </main>
  );
}

import { Link } from "react-router-dom";
import classNames from "classnames/bind";
import { Icon } from "@iconify/react";

import CardGrid from "@/components/data-display/CardGrid";
import type { ClassListItem } from "@/services/class";

import styles from "./ClassCard.module.scss";

const cx = classNames.bind(styles);

interface ClassCardProps {
  classes: ClassListItem[];
}

export default function ClassCard({ classes }: ClassCardProps) {
  return (
    <CardGrid>
      {classes.map((item) => (
        <Link to={`${item.id}`} className={cx("class-card")} key={item.id}>
          {/* HEADER */}
          <div className={cx("class-card__header")}>
            <div className={cx("class-card__icon")}>
              <Icon icon="solar:users-group-rounded-linear" />
            </div>

            <div className={cx("class-card__info")}>
              <h3 className={cx("class-card__name")} title={item.name}>
                {item.name}
              </h3>

              <span className={cx("class-card__code")} title={item.code}>
                {item.code}
              </span>
            </div>
          </div>

          {/* COURSE */}
          <div className={cx("class-card__course")}>
            <Icon icon="solar:book-2-linear" />

            <span title={item.course.title}>{item.course.title}</span>
          </div>

          {/* FOOTER */}
          <div className={cx("class-card__footer")}>
            <div className={cx("class-card__statistics")}>
              <span>
                <Icon icon="solar:user-group-rounded-linear" />
                {item._count.enrollments} học viên
              </span>

              <span>
                <Icon icon="solar:users-group-two-rounded-linear" />
                {item._count.teachers} giảng viên
              </span>
            </div>
          </div>
        </Link>
      ))}
    </CardGrid>
  );
}

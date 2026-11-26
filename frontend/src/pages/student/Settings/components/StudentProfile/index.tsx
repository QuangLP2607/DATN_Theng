import classNames from "classnames/bind";

import Icon from "@/components/common/Icon";
import Input from "@/components/common/Input";

import styles from "./StudentProfile.module.scss";

const cx = classNames.bind(styles);

interface StudentProfileProps {
  grade: string;
  schoolName: string;
  onGradeChange: (grade: string) => void;
  onSchoolNameChange: (schoolName: string) => void;
  onSave: () => void;
  isSaving?: boolean;
}

const GRADE_OPTIONS = [
  { value: "GRADE_10", label: "Grade 10" },
  { value: "GRADE_11", label: "Grade 11" },
  { value: "GRADE_12", label: "Grade 12" },
];

const StudentProfile = ({
  grade,
  schoolName,
  onGradeChange,
  onSchoolNameChange,
  onSave,
  isSaving = false,
}: StudentProfileProps) => {
  return (
    <section className={cx("section")}>
      <div className={cx("sectionHeader")}>
        <div className={cx("sectionIcon")}>
          <Icon name="graduation" />
        </div>

        <div>
          <h2>Student profile</h2>
          <p>Manage your academic information.</p>
        </div>
      </div>

      <div className={cx("sectionBody")}>
        <div className={cx("formGrid")}>
          {/* Grade */}
          <div className={cx("formGroup")}>
            <label htmlFor="grade">Grade</label>

            <div className={cx("selectWrapper")}>
              <select
                id="grade"
                value={grade}
                onChange={(event) => onGradeChange(event.target.value)}
              >
                <option value="" disabled>
                  Select your grade
                </option>

                {GRADE_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>

              <Icon name="chevronDown" />
            </div>
          </div>

          {/* School */}
          <div className={cx("formGroup")}>
            <Input
              label="School name"
              leftIcon="graduation"
              value={schoolName}
              onChange={(event) => onSchoolNameChange(event.target.value)}
              placeholder="Enter your school name"
              maxLength={255}
              showCharacterCount={false}
            />
          </div>
        </div>

        <div className={cx("sectionFooter")}>
          <button
            type="button"
            className={cx("primaryButton")}
            onClick={onSave}
            disabled={isSaving}
          >
            {isSaving ? "Saving..." : "Save changes"}
          </button>
        </div>
      </div>
    </section>
  );
};

export default StudentProfile;

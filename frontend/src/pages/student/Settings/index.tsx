import { useState } from "react";
import classNames from "classnames/bind";

import Alert from "@/components/feedback/Alert";

import type { AlertData } from "@/components/feedback/Alert";

import { useAuth } from "@/app/providers/Auth/useAuth";
import userService from "@/services/users";

import PersonalInformation from "./components/PersonalInformation";
import StudentProfile from "./components/StudentProfile";
import Security from "./components/Security";

import styles from "./Settings.module.scss";

const cx = classNames.bind(styles);

const Settings = () => {
  const { user, updateUser } = useAuth();

  // Personal information
  const [name, setName] = useState(user?.name ?? "");
  const [pendingAvatar, setPendingAvatar] = useState<File | null>(null);
  const [avatarVersion, setAvatarVersion] = useState(0);

  // Student profile
  const [grade, setGrade] = useState("");
  const [schoolName, setSchoolName] = useState("");

  // Security
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  // UI states
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);

  const [alert, setAlert] = useState<AlertData | null>(null);

  /*
   * ==================== ALERT ====================
   */

  const clearAlert = () => {
    setAlert(null);
  };

  const showAlert = (data: AlertData) => {
    setAlert(data);
  };

  /*
   * ==================== AVATAR ====================
   */

  const handleChangeAvatar = (file: File) => {
    const allowedMimeTypes = ["image/jpeg", "image/png", "image/webp"];

    if (!allowedMimeTypes.includes(file.type)) {
      showAlert({
        type: "warning",
        title: "Ảnh không hợp lệ",
        content: "Avatar chỉ hỗ trợ JPG, PNG hoặc WEBP.",
      });

      return;
    }

    setPendingAvatar(file);
  };

  /*
   * ==================== SAVE PERSONAL INFORMATION ====================
   */

  const handleSavePersonalInformation = async () => {
    if (!user || isSavingProfile) return;

    const trimmedName = name.trim();

    if (!trimmedName) {
      showAlert({
        type: "warning",
        title: "Thông tin không hợp lệ",
        content: "Tên không được để trống.",
      });

      return;
    }

    const hasNameChanged = trimmedName !== user.name;
    const hasAvatarChanged = pendingAvatar !== null;

    // Không có thay đổi thì không gọi API.
    if (!hasNameChanged && !hasAvatarChanged) return;

    setIsSavingProfile(true);

    try {
      let updatedUser = user;

      // Update name
      if (hasNameChanged) {
        updatedUser = await userService.updateMe({
          name: trimmedName,
        });

        updateUser(updatedUser);
        setName(updatedUser.name);
      }

      // Upload avatar
      if (pendingAvatar) {
        setIsUploadingAvatar(true);

        const file = pendingAvatar;

        // Create upload session
        const session = await userService.createAvatarUpload({
          fileName: file.name,
          mimeType: file.type as "image/jpeg" | "image/png" | "image/webp",
          size: file.size,
        });

        // Upload file directly to S3
        await userService.uploadAvatarFile(session.url, session.fields, file);

        // Complete upload and receive updated user
        updatedUser = await userService.completeAvatarUpload({
          sessionId: session.sessionId,
        });

        updateUser(updatedUser);
        setPendingAvatar(null);

        // Remount PersonalInformation to reset avatar preview
        setAvatarVersion((prev) => prev + 1);
      }

      showAlert({
        type: "success",
        title: "Thành công",
        content: "Cập nhật thông tin cá nhân thành công.",
      });
    } catch (error) {
      console.error("Failed to update personal information:", error);

      showAlert({
        type: "error",
        title: "Cập nhật thất bại",
        content: "Không thể cập nhật thông tin cá nhân. Vui lòng thử lại.",
      });
    } finally {
      setIsSavingProfile(false);
      setIsUploadingAvatar(false);
    }
  };

  /*
   * ==================== STUDENT PROFILE ====================
   */

  const handleSaveStudentProfile = () => {
    showAlert({
      type: "warning",
      title: "Chưa hỗ trợ",
      content: "API cập nhật Student Profile chưa được tích hợp.",
    });
  };

  /*
   * ==================== SECURITY ====================
   */

  const handleChangePassword = () => {
    showAlert({
      type: "warning",
      title: "Chưa hỗ trợ",
      content: "API đổi mật khẩu chưa được tích hợp.",
    });
  };

  /*
   * ==================== RENDER ====================
   */

  if (!user) return null;

  return (
    <main className={cx("wrapper")}>
      {alert && <Alert alert={alert} clearAlert={clearAlert} />}

      <PersonalInformation
        key={avatarVersion}
        name={name}
        email={user.email}
        role={user.role}
        status={user.status}
        avatarUrl={user.avatarUrl}
        hasPendingAvatar={pendingAvatar !== null}
        hasUnsavedChanges={name.trim() !== user.name || pendingAvatar !== null}
        onNameChange={setName}
        onSave={handleSavePersonalInformation}
        onChangeAvatar={handleChangeAvatar}
        isSaving={isSavingProfile}
        isUploadingAvatar={isUploadingAvatar}
      />

      <StudentProfile
        grade={grade}
        schoolName={schoolName}
        onGradeChange={setGrade}
        onSchoolNameChange={setSchoolName}
        onSave={handleSaveStudentProfile}
      />

      <Security
        email={user.email}
        isEmailVerified={false}
        currentPassword={currentPassword}
        newPassword={newPassword}
        confirmPassword={confirmPassword}
        onCurrentPasswordChange={setCurrentPassword}
        onNewPasswordChange={setNewPassword}
        onConfirmPasswordChange={setConfirmPassword}
        onChangePassword={handleChangePassword}
      />
    </main>
  );
};

export default Settings;

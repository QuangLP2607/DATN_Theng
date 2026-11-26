import { useContext } from "react";

import UploadProgressContext from "./Context";

export default function useUploadProgress() {
  const context = useContext(UploadProgressContext);

  if (!context) {
    throw new Error(
      "useUploadProgress phải được sử dụng bên trong UploadProgressProvider.",
    );
  }

  return context;
}

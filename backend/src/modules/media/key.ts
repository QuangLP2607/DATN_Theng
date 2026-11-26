import { generateId, sanitizeFileName, sanitizeFolder } from "./utils";

export const generateMediaKey = (folder: string, fileName: string): string => {
  const safeFolder = sanitizeFolder(folder);
  const safeFileName = sanitizeFileName(fileName);

  return `${safeFolder}/${generateId()}-${safeFileName}`;
};

import { z, ZodRawShape, ZodObject } from "zod";

// --------------------- UUID ---------------------

export const uuidSchema = z.uuid("ID không hợp lệ.");

export const uuidParamSchema = (field = "id") =>
  z.object({
    [field]: uuidSchema,
  });

// --------------------- Email ---------------------

export const emailSchema = z
  .email({
    error: "Email không đúng định dạng.",
  })
  .transform((value) => value.trim().toLowerCase());

// --------------------- Password ---------------------

export const passwordSchema = z.string().min(6, {
  message: "Mật khẩu phải có ít nhất 6 ký tự.",
});

// --------------------- Username ---------------------

export const usernameSchema = (min = 3, max = 50) =>
  z
    .string()
    .trim()
    .min(min, {
      message: `Tên phải có ít nhất ${min} ký tự.`,
    })
    .max(max, {
      message: `Tên không được vượt quá ${max} ký tự.`,
    });

// --------------------- Phone ---------------------

export const phoneSchema = z
  .string()
  .trim()
  .regex(/^(?:0(?:3|5|7|8|9)\d{8}|\+[1-9]\d{1,14})$/, {
    message: "Số điện thoại không hợp lệ.",
  });

// --------------------- String ---------------------

export const stringSchema = (fieldName = "Trường này", min = 1, max = 255) =>
  z
    .string()
    .trim()
    .min(min, {
      message: `${fieldName} phải có ít nhất ${min} ký tự.`,
    })
    .max(max, {
      message: `${fieldName} không được vượt quá ${max} ký tự.`,
    });

// --------------------- Number ---------------------

export const numberSchema = (
  fieldName = "Trường này",
  min = 0,
  max = Number.MAX_SAFE_INTEGER,
) =>
  z
    .number()
    .min(min, {
      message: `${fieldName} phải lớn hơn hoặc bằng ${min}.`,
    })
    .max(max, {
      message: `${fieldName} không được vượt quá ${max}.`,
    });

export const positiveIntegerSchema = (
  fieldName = "Trường này",
  max = Number.MAX_SAFE_INTEGER,
) =>
  z
    .number()
    .int({
      message: `${fieldName} phải là số nguyên.`,
    })
    .positive({
      message: `${fieldName} phải lớn hơn 0.`,
    })
    .max(max, {
      message: `${fieldName} không được vượt quá ${max}.`,
    });

// --------------------- Pagination ---------------------

export const paginationQuerySchema = z.object({
  page: z.coerce
    .number()
    .int()
    .min(1, {
      message: "Số trang phải lớn hơn hoặc bằng 1.",
    })
    .default(1),

  limit: z.coerce
    .number()
    .int()
    .min(1, {
      message: "Số lượng mỗi trang phải lớn hơn 0.",
    })
    .max(100, {
      message: "Số lượng mỗi trang không được vượt quá 100.",
    })
    .default(10),

  sortBy: z
    .string()
    .trim()
    .min(1, {
      message: "Trường sắp xếp không hợp lệ.",
    })
    .default("createdAt"),

  order: z
    .enum(["asc", "desc"], {
      message: "Thứ tự sắp xếp không hợp lệ.",
    })
    .default("desc"),

  search: z
    .string()
    .trim()
    .max(255, {
      message: "Từ khóa tìm kiếm không được vượt quá 255 ký tự.",
    })
    .optional(),
});

export type PaginationQueryInput = z.infer<typeof paginationQuerySchema>;

export interface Pagination {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

// --------------------- ISO Date ---------------------

export const isoDateSchema = z.preprocess(
  (arg) => {
    if (typeof arg === "string") {
      const isoRegex = /^\d{4}-\d{2}-\d{2}$/;

      if (!isoRegex.test(arg)) return arg;

      return new Date(arg);
    }

    return arg;
  },
  z.date().refine((date) => !isNaN(date.getTime()), {
    message: "Ngày không hợp lệ.",
  }),
);

// --------------------- MIME Type ---------------------

export const mimeTypeSchema = z.string().refine(
  (value) => {
    if (!value) return false;

    const [type] = value.split("/");

    const allowedTopLevel = ["video", "image", "application", "audio", "text"];

    return allowedTopLevel.includes(type);
  },
  {
    message: "Định dạng tệp không được hỗ trợ.",
  },
);

// --------------------- File Size ---------------------

export const fileSizeSchema = (maxSize = 100 * 1024 * 1024) =>
  positiveIntegerSchema("Dung lượng tệp", maxSize);

// --------------------- Non-empty Object ---------------------

export const nonEmptyObject = <T extends ZodRawShape>(schema: ZodObject<T>) =>
  schema.refine(
    (data) =>
      Object.keys(data).some(
        (key) => data[key as keyof typeof data] !== undefined,
      ),
    {
      message: "Vui lòng cung cấp ít nhất một trường dữ liệu.",
    },
  );

import { z } from "zod";

export const USER_EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 72;

export const userInputSchema = z.object({
  name: z.string().trim().min(1, "请填写姓名").max(20, "姓名最多 20 个字符"),
  email: z.string().trim().toLowerCase().regex(USER_EMAIL_RE, "邮箱格式不正确"),
  password: z.string().optional(),
  phone: z.string().trim().max(20, "手机号最多 20 个字符").optional(),
  departmentId: z.string().trim().optional(),
  roleCodes: z.array(z.string().trim()).min(1, "至少选择一个角色"),
  status: z.enum(["ACTIVE", "DISABLED"]),
});

export type UserInput = z.infer<typeof userInputSchema>;

/** 新建时必须给密码；编辑时留空表示不改 */
export function validatePassword(password: string | undefined, required: boolean): string | null {
  if (!password) {
    return required ? "请设置初始密码" : null;
  }
  if (password.length < PASSWORD_MIN_LENGTH) return `密码至少 ${PASSWORD_MIN_LENGTH} 位`;
  if (password.length > PASSWORD_MAX_LENGTH) return `密码最多 ${PASSWORD_MAX_LENGTH} 位`;
  return null;
}

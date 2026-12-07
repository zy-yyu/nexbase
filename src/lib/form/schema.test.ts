import { describe, expect, it } from "vitest";
import { MAX_FILES, validateValues, type FormSchema } from "./schema";

const schema: FormSchema = {
  title: "测试表单",
  fields: [
    { id: "name", type: "text", label: "姓名", required: true, rules: { minLength: 2 } },
    { id: "age", type: "number", label: "年龄", rules: { min: 1, max: 120 } },
    {
      id: "type",
      type: "select",
      label: "类型",
      required: true,
      options: [
        { label: "甲", value: "a" },
        { label: "乙", value: "b" },
      ],
    },
    { id: "needMail", type: "switch", label: "需要邮寄" },
    {
      id: "address",
      type: "textarea",
      label: "收件地址",
      required: true,
      visibleWhen: { field: "needMail", equals: true },
    },
  ],
};

describe("validateValues", () => {
  it("必填字段缺失时报错", () => {
    const result = validateValues(schema, { needMail: false });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.name).toBe("请填写姓名");
      expect(result.errors.type).toBe("请填写类型");
    }
  });

  it("条件字段隐藏时不参与校验", () => {
    const result = validateValues(schema, { name: "张三", type: "a", needMail: false });
    expect(result.ok).toBe(true);
  });

  it("条件字段显示后变为必填", () => {
    const result = validateValues(schema, { name: "张三", type: "a", needMail: true });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors.address).toBe("请填写收件地址");
  });

  it("隐藏字段不进入结果集", () => {
    const result = validateValues(schema, {
      name: "张三",
      type: "a",
      needMail: false,
      address: "不该出现的地址",
    });
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.data.address).toBeUndefined();
  });

  it("数字字段转换成 number", () => {
    const result = validateValues(schema, { name: "张三", type: "a", age: "30" });
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.data.age).toBe(30);
  });

  it("数字超出区间时报错", () => {
    const result = validateValues(schema, { name: "张三", type: "a", age: "200" });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors.age).toContain("不能大于");
  });

  it("选项不在可选范围时报错", () => {
    const result = validateValues(schema, { name: "张三", type: "c" });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors.type).toContain("有效");
  });

  it("文本长度不足时报错", () => {
    const result = validateValues(schema, { name: "张", type: "a" });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors.name).toContain("至少");
  });

  it("文本会去除首尾空格", () => {
    const result = validateValues(schema, { name: "  张三  ", type: "a" });
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.data.name).toBe("张三");
  });
});

describe("多附件字段", () => {
  const multi: FormSchema = {
    title: "多附件",
    fields: [{ id: "attach", type: "file", label: "证明材料", multiple: true }],
  };

  it("接受多个有效附件 id", () => {
    const result = validateValues(multi, { attach: ["abcdefgh", "ijklmnop"] });
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.data.attach).toEqual(["abcdefgh", "ijklmnop"]);
  });

  it("单个字符串会规范成数组", () => {
    const result = validateValues(multi, { attach: "abcdefgh" });
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.data.attach).toEqual(["abcdefgh"]);
  });

  it("超过上限时报错", () => {
    const tooMany = Array.from({ length: MAX_FILES + 1 }, (_, i) => `fileid${String(i).padStart(3, "0")}`);
    const result = validateValues(multi, { attach: tooMany });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors.attach).toContain(`最多上传 ${MAX_FILES}`);
  });

  it("含非法 id 时报错", () => {
    const result = validateValues(multi, { attach: ["abcdefgh", "bad id!"] });
    expect(result.ok).toBe(false);
  });

  it("必填但为空时报错", () => {
    const required: FormSchema = {
      title: "多附件",
      fields: [{ id: "attach", type: "file", label: "证明材料", multiple: true, required: true }],
    };
    expect(validateValues(required, { attach: [] }).ok).toBe(false);
  });

  it("单选附件字段仍按字符串处理", () => {
    const single: FormSchema = {
      title: "单附件",
      fields: [{ id: "attach", type: "file", label: "证明材料" }],
    };
    const result = validateValues(single, { attach: "abcdefgh" });
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.data.attach).toBe("abcdefgh");
  });
});

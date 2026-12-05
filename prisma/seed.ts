import "dotenv/config";
import { hashSync } from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";
import {
  DataScope,
  PermissionType,
  PrismaClient,
  TenantStatus,
  UserStatus,
} from "../src/generated/prisma/client";

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL as string,
});
const prisma = new PrismaClient({ adapter });

type PermissionSpec = {
  code: string;
  name: string;
  path: string;
  sort: number;
  parent?: string;
};

const PERMISSIONS: PermissionSpec[] = [
  { code: "console", name: "工作台", path: "/console", sort: 1 },
  { code: "hall", name: "办事大厅", path: "/console/hall", sort: 2 },
  { code: "workflow", name: "流程管理", path: "/console/workflow", sort: 3 },
  { code: "form", name: "表单管理", path: "/console/form", sort: 4 },
  { code: "system", name: "系统管理", path: "/console/system", sort: 9 },
  { code: "system.user", name: "用户管理", path: "/console/system/users", sort: 1, parent: "system" },
  { code: "system.role", name: "角色管理", path: "/console/system/roles", sort: 2, parent: "system" },
  { code: "system.audit", name: "审计日志", path: "/console/system/audit", sort: 3, parent: "system" },
];

const ALL = PERMISSIONS.map((p) => p.code);

type RoleSpec = {
  code: string;
  name: string;
  description: string;
  scope: (typeof DataScope)[keyof typeof DataScope];
  permissions: string[];
};

type UserSpec = {
  email: string;
  name: string;
  password: string;
  role: string;
  department?: string;
};

type TenantSpec = {
  code: string;
  name: string;
  departments: { code: string; name: string; parent?: string }[];
  roles: RoleSpec[];
  users: UserSpec[];
};

const TENANTS: TenantSpec[] = [
  {
    code: "demo",
    name: "云枢演示大学",
    departments: [
      { code: "xxgc", name: "信息工程学院" },
      { code: "cs", name: "计算机科学系", parent: "xxgc" },
      { code: "jwc", name: "教务处" },
    ],
    roles: [
      {
        code: "platform_admin",
        name: "平台管理员",
        description: "管理租户、系统配置与审计",
        scope: DataScope.ALL,
        permissions: ALL,
      },
      {
        code: "tenant_admin",
        name: "租户管理员",
        description: "维护本单位的组织、角色与流程",
        scope: DataScope.ALL,
        permissions: ALL,
      },
      {
        code: "approver",
        name: "审批人",
        description: "处理待办审批，可查看本部门及下级数据",
        scope: DataScope.DEPARTMENT_AND_CHILDREN,
        permissions: ["console", "hall", "workflow"],
      },
      {
        code: "staff",
        name: "教职工",
        description: "发起事项并查看本人办理记录",
        scope: DataScope.SELF,
        permissions: ["console", "hall"],
      },
      {
        code: "student",
        name: "学生",
        description: "发起办事申请并查看进度",
        scope: DataScope.SELF,
        permissions: ["console", "hall"],
      },
    ],
    users: [
      { email: "admin@demo.edu", name: "平台管理员", password: "Admin@123", role: "platform_admin" },
      { email: "dean@demo.edu", name: "信息工程学院管理员", password: "Dean@123", role: "tenant_admin", department: "xxgc" },
      { email: "teacher@demo.edu", name: "张老师", password: "Teacher@123", role: "approver", department: "cs" },
      { email: "student@demo.edu", name: "李同学", password: "Student@123", role: "student", department: "cs" },
    ],
  },
  {
    code: "qinglan",
    name: "青岚职业学院",
    departments: [
      { code: "root", name: "校务办公室" },
      { code: "xs", name: "学生工作处", parent: "root" },
    ],
    roles: [
      {
        code: "tenant_admin",
        name: "租户管理员",
        description: "维护本单位的组织、角色与流程",
        scope: DataScope.ALL,
        permissions: ALL,
      },
      {
        code: "student",
        name: "学生",
        description: "发起办事申请并查看进度",
        scope: DataScope.SELF,
        permissions: ["console", "hall"],
      },
    ],
    users: [
      { email: "admin@qinglan.edu", name: "青岚管理员", password: "Qinglan@123", role: "tenant_admin", department: "root" },
    ],
  },
];

async function seedPermissions() {
  const idByCode = new Map<string, string>();

  for (const spec of PERMISSIONS.filter((p) => !p.parent)) {
    const row = await prisma.permission.upsert({
      where: { code: spec.code },
      update: { name: spec.name, path: spec.path, sort: spec.sort, type: PermissionType.MENU },
      create: {
        code: spec.code,
        name: spec.name,
        path: spec.path,
        sort: spec.sort,
        type: PermissionType.MENU,
      },
    });
    idByCode.set(spec.code, row.id);
  }

  for (const spec of PERMISSIONS.filter((p) => p.parent)) {
    const parentId = idByCode.get(spec.parent as string);
    if (!parentId) throw new Error(`父级权限不存在: ${spec.parent}`);
    const row = await prisma.permission.upsert({
      where: { code: spec.code },
      update: { name: spec.name, path: spec.path, sort: spec.sort, parentId },
      create: {
        code: spec.code,
        name: spec.name,
        path: spec.path,
        sort: spec.sort,
        parentId,
        type: PermissionType.MENU,
      },
    });
    idByCode.set(spec.code, row.id);
  }

  return idByCode;
}

async function seedTenant(spec: TenantSpec, permissionIds: Map<string, string>) {
  const tenant = await prisma.tenant.upsert({
    where: { code: spec.code },
    update: { name: spec.name, status: TenantStatus.ACTIVE },
    create: { code: spec.code, name: spec.name, status: TenantStatus.ACTIVE },
  });

  const deptIds = new Map<string, string>();
  for (const dept of spec.departments.filter((d) => !d.parent)) {
    const row = await prisma.department.upsert({
      where: { tenantId_code: { tenantId: tenant.id, code: dept.code } },
      update: { name: dept.name },
      create: { tenantId: tenant.id, code: dept.code, name: dept.name },
    });
    deptIds.set(dept.code, row.id);
  }
  for (const dept of spec.departments.filter((d) => d.parent)) {
    const parentId = deptIds.get(dept.parent as string);
    if (!parentId) throw new Error(`父级部门不存在: ${dept.parent}`);
    const row = await prisma.department.upsert({
      where: { tenantId_code: { tenantId: tenant.id, code: dept.code } },
      update: { name: dept.name, parentId },
      create: { tenantId: tenant.id, code: dept.code, name: dept.name, parentId },
    });
    deptIds.set(dept.code, row.id);
  }

  const roleIds = new Map<string, string>();
  for (const role of spec.roles) {
    const row = await prisma.role.upsert({
      where: { tenantId_code: { tenantId: tenant.id, code: role.code } },
      update: { name: role.name, description: role.description, dataScope: role.scope },
      create: {
        tenantId: tenant.id,
        code: role.code,
        name: role.name,
        description: role.description,
        dataScope: role.scope,
      },
    });
    roleIds.set(role.code, row.id);

    await prisma.rolePermission.deleteMany({ where: { roleId: row.id } });
    await prisma.rolePermission.createMany({
      data: role.permissions.map((code) => ({
        roleId: row.id,
        permissionId: permissionIds.get(code) as string,
      })),
      skipDuplicates: true,
    });
  }

  for (const user of spec.users) {
    const roleId = roleIds.get(user.role);
    if (!roleId) throw new Error(`角色不存在: ${user.role}`);
    const row = await prisma.user.upsert({
      where: { tenantId_email: { tenantId: tenant.id, email: user.email } },
      update: {
        name: user.name,
        status: UserStatus.ACTIVE,
        departmentId: user.department ? deptIds.get(user.department) : null,
      },
      create: {
        tenantId: tenant.id,
        email: user.email,
        name: user.name,
        passwordHash: hashSync(user.password, 10),
        status: UserStatus.ACTIVE,
        departmentId: user.department ? deptIds.get(user.department) : null,
      },
    });
    await prisma.userRole.createMany({
      data: [{ userId: row.id, roleId }],
      skipDuplicates: true,
    });
  }

  return tenant.id;
}

const DEMO_FORMS = [
  {
    code: "certificate",
    name: "在读证明申请",
    description: "申请开具在读证明，支持自取或邮寄。",
    schema: {
      title: "在读证明申请",
      description: "填写后由院系与教务处审核，通常 3 个工作日内办结。",
      submitLabel: "提交申请",
      fields: [
        { id: "studentNo", type: "text", label: "学号", required: true, width: "half", placeholder: "例如 2023010101" },
        { id: "name", type: "text", label: "姓名", required: true, width: "half" },
        {
          id: "purpose",
          type: "select",
          label: "用途",
          required: true,
          options: [
            { label: "出国留学", value: "abroad" },
            { label: "实习", value: "intern" },
            { label: "考研", value: "postgrad" },
            { label: "其他", value: "other" },
          ],
        },
        { id: "copies", type: "number", label: "份数", required: true, width: "half", defaultValue: 1, rules: { min: 1, max: 5 } },
        { id: "needMail", type: "switch", label: "需要邮寄", width: "half" },
        {
          id: "address",
          type: "textarea",
          label: "收件地址",
          required: true,
          rows: 2,
          visibleWhen: { field: "needMail", equals: true },
          help: "仅在选择邮寄时填写。",
        },
        { id: "remark", type: "textarea", label: "备注", rows: 3, rules: { maxLength: 200 } },
      ],
    },
  },
  {
    code: "leave",
    name: "学生请假申请",
    description: "三天以内由辅导员审批，超过三天需院系复核。",
    schema: {
      title: "学生请假申请",
      description: "请如实填写请假事由与联系方式。",
      submitLabel: "提交请假",
      fields: [
        { id: "reason", type: "textarea", label: "请假事由", required: true, rows: 3, rules: { minLength: 5, maxLength: 200 } },
        { id: "startDate", type: "date", label: "开始日期", required: true, width: "half" },
        { id: "endDate", type: "date", label: "结束日期", required: true, width: "half" },
        { id: "contact", type: "phone", label: "联系电话", required: true, width: "half" },
        {
          id: "type",
          type: "radio",
          label: "请假类型",
          required: true,
          options: [
            { label: "事假", value: "personal" },
            { label: "病假", value: "sick" },
            { label: "公假", value: "public" },
          ],
        },
      ],
    },
  },
];


const DEMO_WORKFLOWS = [
  {
    code: "leave-approval",
    name: "请假审批",
    description: "辅导员审批后，病假追加院系复核，其余直接结束。",
    schema: {
      nodes: [
        { id: "start", type: "start", name: "发起" },
        { id: "counselor", type: "approval", name: "辅导员审批", assignee: { type: "role", value: "approver" } },
        { id: "college", type: "approval", name: "院系复核", assignee: { type: "role", value: "tenant_admin" } },
        { id: "end", type: "end", name: "结束" },
      ],
      edges: [
        { from: "start", to: "counselor" },
        {
          from: "counselor",
          to: "college",
          label: "病假需院系复核",
          condition: { field: "type", op: "eq", value: "sick" },
        },
        { from: "counselor", to: "end", label: "其他情况" },
        { from: "college", to: "end" },
      ],
    },
  },
  {
    code: "certificate-approval",
    name: "在读证明审批",
    description: "教务处一級审批后办结。",
    schema: {
      nodes: [
        { id: "start", type: "start", name: "发起" },
        { id: "office", type: "approval", name: "教务处审核", assignee: { type: "role", value: "tenant_admin" } },
        { id: "end", type: "end", name: "结束" },
      ],
      edges: [
        { from: "start", to: "office" },
        { from: "office", to: "end" },
      ],
    },
  },
];

const DEMO_SERVICES = [
  {
    code: "certificate",
    name: "在读证明",
    description: "开具在读证明，支持自取或邮寄，教务处审核后办结。",
    category: "证明办理",
    formCode: "certificate",
    workflowCode: "certificate-approval",
    sort: 1,
  },
  {
    code: "leave",
    name: "学生请假",
    description: "三天以内辅导员审批，病假追加院系复核。",
    category: "学籍事务",
    formCode: "leave",
    workflowCode: "leave-approval",
    sort: 2,
  },
];

async function seedServices(tenantId: string) {
  for (const service of DEMO_SERVICES) {
    await prisma.serviceItem.upsert({
      where: { tenantId_code: { tenantId, code: service.code } },
      update: { ...service, tenantId, status: "ACTIVE" },
      create: { ...service, tenantId, status: "ACTIVE" },
    });
  }
}

async function seedWorkflows(tenantId: string) {
  for (const workflow of DEMO_WORKFLOWS) {
    await prisma.workflowDefinition.upsert({
      where: { tenantId_code: { tenantId, code: workflow.code } },
      update: {
        name: workflow.name,
        description: workflow.description,
        schema: workflow.schema,
        status: "PUBLISHED",
      },
      create: {
        tenantId,
        code: workflow.code,
        name: workflow.name,
        description: workflow.description,
        schema: workflow.schema,
        status: "PUBLISHED",
      },
    });
  }
}

async function seedForms(tenantId: string) {
  for (const form of DEMO_FORMS) {
    await prisma.formDefinition.upsert({
      where: { tenantId_code: { tenantId, code: form.code } },
      update: { name: form.name, description: form.description, schema: form.schema, status: "PUBLISHED" },
      create: {
        tenantId,
        code: form.code,
        name: form.name,
        description: form.description,
        schema: form.schema,
        status: "PUBLISHED",
      },
    });
  }
}

async function main() {
  const permissionIds = await seedPermissions();
  for (const spec of TENANTS) {
    const tenantId = await seedTenant(spec, permissionIds);
    console.log(`[seed] 租户 ${spec.name} (${spec.code}) -> ${tenantId}`);
    if (spec.code === "demo") {
      await seedForms(tenantId);
      await seedWorkflows(tenantId);
      await seedServices(tenantId);
      console.log("[seed] 演示表单、流程与事项已写入");
    }
  }

  const counts = {
    tenants: await prisma.tenant.count(),
    users: await prisma.user.count(),
    roles: await prisma.role.count(),
    permissions: await prisma.permission.count(),
    departments: await prisma.department.count(),
    forms: await prisma.formDefinition.count(),
    workflows: await prisma.workflowDefinition.count(),
    services: await prisma.serviceItem.count(),
  };
  console.log("[seed] 完成", counts);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

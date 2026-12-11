# 云枢 NexBase

> 一套底座，跑通每一个场景。

[![CI](https://github.com/zy-yyu/nexbase/actions/workflows/ci.yml/badge.svg)](https://github.com/zy-yyu/nexbase/actions/workflows/ci.yml)
[![License](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Next.js](https://img.shields.io/badge/Next.js-16.5-black.svg)](https://nextjs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178c6.svg)](https://www.typescriptlang.org)

云枢把身份、权限、表单、流程、AI 与数据能力沉淀为可复用的基础设施，业务场景以模块方式接入。换一个比赛、换一个行业，只需要换模块。

## 在线演示

**http://101.37.32.204**

| 角色 | 账号 | 密码 |
|---|---|---|
| 学生 | student@demo.edu | Student@123 |
| 审批人 | teacher@demo.edu | Teacher@123 |
| 管理员 | admin@demo.edu | Admin@123 |

演示数据在首次部署时灌入，之后的部署不会清库（可放心改密码、长期使用）。

![云枢 NexBase 首页](docs/assets/home-desktop.png)

## 现在能做什么

整套业务闭环**在界面上完成，不改代码**：

```text
建部门 → 建角色 → 勾权限 → 建账号 → 分配角色
                              ↓
                    建表单 → 建流程 → 配事项 → 大厅可办理
```

| 能力 | 说明 |
|---|---|
| 多租户 | 数据按租户隔离；**平台管理员可在界面上开新租户**（自动建好默认角色与管理员账号） |
| 认证 | 邮箱密码登录、会话存库可撤销、失败锁定 + **IP 限流**、**邮件自助找回密码**、**登录设备管理** |
| 授权 | 权限码驱动菜单与守卫；**数据范围**（本人/本部门/含下级/全部）在查询层生效 |
| 表单引擎 | **15 种字段**（含金额、日期区间、人员选择）、**联动显示四种判断**、前后端共用校验、可视化设计器、附件类型限制 |
| 流程引擎 | 节点连线可配、条件分支、审批/驳回、**会签/或签/转办**、**发起人撤回**、**流程图可视化**、流转日志 |
| 办事大厅 | 事项目录、在线办理、**提交前预览审批链**、我的申请与进度 |
| 通知 | 待办分派、审批结果、撤回提醒、**超时催办**；**按类型自选站内信/邮件**；消息中心支持筛选与分页 |
| 导入导出 | 部门/用户批量导入、**配置包导出导入**（组织+权限+表单+流程+事项）、**用户/审计/申请数据 CSV 导出** |
| 审计 | 20+ 类动作留痕，可按租户、用户、动作查询，支持 CSV 导出 |
| AI 问答 | 知识库检索 + 可降级抽取式回答；**知识库在界面上自助维护**；能查「我的申请到哪了」 |
| 数据看板 | 申请趋势、状态分布、审批时长、流程与部门排行；**效率分析**（通过率、节点瓶颈） |
| 运维 | 每日自动备份（库+附件）、**备份可恢复性校验**、**运行状态页**、健康检查、压测工具、多实例部署脚本 |

## 质量与运维

```text
单元测试   296 个（36 个文件）
端到端     CI 每次推送跑 12 个套件、约 147 项断言；另有 80 余个专项脚本按需执行
CI         类型检查 · ESLint · 单测 · 构建 · 12 个端到端套件
部署       服务器只拉镜像，不再编译；镜像由 GitHub Actions 构建并推送 ACR
备份       每日 03:00 自动备份数据库与附件，保留 14 份，附恢复演练
压测       读路径 155 QPS / 写路径 309 QPS，容量结论见文档
```

## 质量保障

```bash
pnpm test        # 单元测试
pnpm check       # 路由类型 + ESLint + TypeScript
pnpm build       # 生产构建
```

三道关口都在 CI 里跑，PR 不绿不能合并。测试范围与取舍见 [测试说明](docs/04-测试/01-测试说明.md)。

## 快速开始

### 1. 启动数据库

本地使用 scoop 安装的 PostgreSQL 19（数据目录在安装目录下）：

```bash
pg_ctl -D "D:\VirtualC\AppAndPkg\Language\scoop\apps\postgresql\current\data" -l pg.log start
```

首次初始化角色与库：

```bash
psql -U postgres -h 127.0.0.1 -d postgres -f scripts/db-init.sql
```

### 2. 安装依赖并初始化数据

```bash
pnpm install
pnpm db:migrate   # 应用迁移
pnpm db:seed      # 灌入演示数据
```

### 把它变成你自己的项目

```bash
node scripts/init-project.mjs \
  --name "实训管理平台" --short "实训" \
  --tenant-name "示例学院" --tenant-code example \
  --admin admin@example.edu --password "Init@2026" --minimal

pnpm db:reset     # 建表 + 灌入你的租户与管理员（无演示数据）
```

完整步骤见 [改造为新项目](docs/03-开发/03-改造为新项目.md)。

### 3. 启动

```bash
pnpm dev          # http://localhost:3000
```

生产构建：

```bash
pnpm build
pnpm start
```

质量检查：

```bash
pnpm lint         # ESLint
pnpm typecheck    # tsc --noEmit
pnpm check        # 两者一起跑
```

## 技术栈

| 项 | 选型 | 说明 |
|---|---|---|
| 框架 | Next.js 16.5（App Router + Turbopack） | 前后端一套代码，路由、服务端渲染与服务端函数开箱可用 |
| 运行时 | React 19.3 | 服务端组件为主，交互局部水合 |
| 语言 | TypeScript 5.9 | 全量严格模式 |
| 样式 | Tailwind CSS 4.3 | 设计令牌走 CSS 变量，主题可换 |
| 包管理 | pnpm 10.32 | 硬链接存储，安装快 |
| 数据库 | PostgreSQL 19 | 本地由 scoop 安装，生产可平滑换到云数据库 |
| 数据访问 | Prisma 7.10 + `@prisma/adapter-pg` | Schema 即文档，迁移 SQL 可审阅 |

## 目录结构

```text
src/
  app/                 路由与页面（App Router）
    layout.tsx         根布局：字体、元信息、全局样式
    page.tsx           官网首页
    globals.css        设计令牌与全局样式
  components/
    site/              官网类组件（页头、页脚、标识）
  lib/
    db.ts              Prisma 客户端单例
    site.ts            站点元信息
prisma/
  schema.prisma        数据模型
  seed.ts              种子数据
  migrations/          迁移记录
scripts/               开发与运维脚本
docs/                  项目文档（按阶段归档）
_planning/             选题期的调研笔记
```

## 文档

| 分类 | 文档 |
|---|---|
| 项目管理 | [项目章程](docs/00-项目管理/01-项目章程.md) |
| 需求 | [需求规格说明书](docs/01-需求/01-需求规格说明书.md) |
| 设计 | [概要设计](docs/02-设计/03-概要设计说明书.md) · [数据库设计](docs/02-设计/02-数据库设计.md) · [接口文档](docs/02-设计/04-接口文档.md) |
| 决策记录 | [ADR-001 技术选型](docs/02-设计/ADR-001-技术选型.md) · [ADR-002 数据访问层](docs/02-设计/ADR-002-数据访问层.md) · [ADR-003 渲染边界与状态码](docs/02-设计/ADR-003-渲染边界与状态码.md) |
| 开发 | [新增业务模块](docs/03-开发/02-新增业务模块.md) · [改造为新项目](docs/03-开发/03-改造为新项目.md) · [开发环境](docs/03-开发/01-开发环境.md) |
| 测试 | [测试说明](docs/04-测试/01-测试说明.md) · [测试报告](docs/04-测试/02-测试报告.md) |
| 部署 | [部署手册](docs/05-部署/01-部署手册.md) · [已知取舍与待接通](docs/05-部署/06-已知取舍与待接通.md) · [容量压测报告](docs/05-部署/04-容量压测报告.md) · [用户手册](docs/05-部署/02-用户手册.md) |
| 答辩 | [演示脚本](docs/06-答辩/01-演示脚本.md) · [答辩幻灯片](docs/06-答辩/云枢NexBase-答辩.pptx) |
| 软著 | [申请表信息](docs/07-软著/01-申请表信息.md) · 源程序清单.docx · 软件说明书.docx |
| 商业 | [商业计划书](docs/08-商业计划/云枢NexBase-商业计划书.docx) |

## 命名与约定

- 组件文件使用 kebab-case，导出使用 PascalCase
- 服务端组件为默认，需要交互才加 `"use client"`
- 业务逻辑不进 `app/`，统一放 `features/`（阶段 2 起启用）
- 提交信息遵循 `type(scope): subject`，例如 `feat(form): 支持字段联动`

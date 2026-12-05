# 云枢 NexBase

> 一套底座，跑通每一个场景。

云枢把身份、权限、表单、流程、AI 与数据能力沉淀为可复用的基础设施，业务场景以模块方式接入。换一个比赛、换一个行业，只需要换模块。

## 当前进度

- [x] **阶段 0** 工程骨架、设计令牌、官网首页、构建与 Lint 通过
- [ ] 阶段 1 文档体系、数据模型、多租户与 RBAC
- [ ] 阶段 2 认证、登录、菜单与按钮级权限
- [ ] 阶段 3 低代码表单引擎
- [ ] 阶段 4 可视化流程引擎
- [ ] 阶段 5 AI 中台（知识库问答 + 智能体）
- [ ] 阶段 6 垂直模块：校园办事大厅
- [ ] 阶段 7 测试体系与质量门禁
- [ ] 阶段 8 部署上线与演示环境
- [ ] 阶段 9 答辩材料（PPT、演示脚本、软著、计划书）

## 快速开始

```bash
pnpm install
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

## 目录结构

```text
src/
  app/                 路由与页面（App Router）
    layout.tsx         根布局：字体、元信息、全局样式
    page.tsx           官网首页
    globals.css        设计令牌与全局样式
  components/
    site/              官网类组件（页头、页脚、标识）
  lib/                 通用工具与配置
docs/                  项目文档（按阶段归档）
_planning/             选题期的调研笔记
```

## 文档

- [项目章程](docs/00-项目管理/01-项目章程.md)
- [技术选型决策记录 ADR-001](docs/02-设计/ADR-001-技术选型.md)
- [需求规格说明书](docs/01-需求/01-需求规格说明书.md)

## 命名与约定

- 组件文件使用 kebab-case，导出使用 PascalCase
- 服务端组件为默认，需要交互才加 `"use client"`
- 业务逻辑不进 `app/`，统一放 `features/`（阶段 2 起启用）
- 提交信息遵循 `type(scope): subject`，例如 `feat(form): 支持字段联动`

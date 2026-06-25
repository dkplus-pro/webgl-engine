# Lesson 09 — Hardening、Performance 与 Release Candidate

## 学习目标

- 把前八课产物整理成可发布、可回归、可维护的 release candidate。
- 建立 demo regression、package boundary、performance baseline 和 release dry-run 检查。
- 冻结 public API，区分 public、experimental、internal。
- 用 stress demo 暴露 entity count、draw call、resource churn 等风险。

## 本课交付

- Demo: `apps/demo-09-stress-and-regression`。
- Docs: package README/API notes、course lessons、architecture notes 与实际 exports 对齐。
- Validation: 全仓库 build/typecheck/test/lint、全部 demo smoke、package dry-run 或独立消费测试、performance baseline。

> 当前文档约束：发布说明必须以实际 package manifests、exports 和 build artifacts 为准。未实现或未稳定的 API 只能标为 experimental 或留在 course notes，不能写入稳定 reference。

## Public API snapshot（合并前复核）

Lesson 09 does not add a new engine API by itself. It freezes and verifies the root exports introduced by Lessons 01-08. Before marking this lesson implemented, confirm that `apps/demo-09-stress-and-regression` exists, has `test`/`build`/`lint` scripts, and records a stress or regression baseline using public APIs only.

## 核心概念

### Regression suite

课程到最后不能只靠“我看到了画面”。每个 demo 至少要有自动 smoke 或边界测试，核心 packages 要有 deterministic unit/integration tests。

### Performance baseline

Performance baseline 不是盲目优化，而是记录当前实体数量、draw calls、frame time 或资源 churn 指标，为后续改动提供对比。

### API freeze

Release candidate 前必须审查 package root exports。稳定 public API 需要文档化；experimental API 必须标注不稳定；internal 不能从 root export 暴露给 demo。

## 实现步骤

1. 创建 `demo-09-stress-and-regression`，覆盖实体数量、draw call、resource churn 或 remount cleanup。
2. 为所有 demo 建立 smoke 命令，并确保根 `pnpm test` 能调度关键回归。
3. 审查每个 package 的 `exports`、README、types 和 Rollup build artifacts。
4. 更新 architecture/course docs，使 public API、demo 名称和验证命令与仓库实际状态一致。
5. 运行 release-candidate verification，并记录无法自动验证的手动视觉 gap。

## Demo 验收

运行：

```bash
pnpm --filter demo-09-stress-and-regression dev
```

浏览器应展示 stress/regression 场景与基本指标。压力参数改变时，demo 不应崩溃；route remount 后 resource/listener/RAF 不应倍增。

## 自动验证

```bash
pnpm build
pnpm typecheck
pnpm test
pnpm lint
pnpm format
```

如果仓库提供 smoke 汇总脚本，也应运行：

```bash
pnpm smoke
```

若某些 browser/manual visual 检查无法在当前环境运行，必须在验收报告中写明原因和替代证据。

## 常见错误

- package README 宣称的 API 与 `exports` 不一致。
- demo smoke 只跑 Lesson 01，后续 demo 没有自动回归。
- release 前没有检查 package 是否引入 app/React/Next 依赖。
- performance 数据没有 baseline，后续无法判断退化。

## 延伸练习

添加一个独立 consumer example，只通过已构建 package `exports` 导入引擎并运行最小 smoke。

## 本课提交

`chore(release): prepare engine packages`

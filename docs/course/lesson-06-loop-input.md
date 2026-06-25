# Lesson 06 — Game Loop、时间步与输入状态

## 学习目标

- 把 RAF loop、delta time、pause/resume 和 fixed/variable tick 边界讲清楚。
- 建立 keyboard/pointer input state：pressed、released、held、axis/delta。
- 让输入通过 ECS/engine 系统影响 actor，而不是让 React 事件直接改世界内部状态。
- 处理 blur/focus 和 frame spike，避免 stuck key 与物理跳变。

## 本课交付

- Engine modules: `packages/input`，并扩展 `packages/engine` 的 loop/time/input composition。
- Demo: `apps/demo-06-interactive-controller`。
- Validation: input diff 测试、blur cleanup 测试、timestep clamp 测试、demo public-import 测试、Next build、全仓库 typecheck/lint。

> 当前文档约束：input source、engine loop 和 time resource 的具体名称必须以实际 public exports 为准。未合并实现前，本课只描述行为契约。

## Public API snapshot（合并前复核）

当前 input lane 暴露的 root exports 包括：

- Types/interfaces: `InputPhase`、`PointerPosition`、`PointerSnapshot`、`InputSnapshot`、`DomInputTarget`、`DomInputBinding`。
- Class/factories: `InputState`、`createInputState`、`createMovementVector`、`attachDomInput`。
- `InputState` behavior: `beginFrame`、`keyDown`、`keyUp`、`blur`、pointer move/down/up、`keyPhase`、`isKeyHeld`、`snapshot`。

Docs should use `pressed | held | released | idle` as the key phase vocabulary and keep DOM listener details inside adapter examples.

## 核心概念

### Delta time

每帧间隔不是常数。引擎需要 clamp 极端 frame spike，并在系统中明确使用 delta，而不是把“每帧移动多少像素”写死。

### Input diff

`pressed` 表示本帧刚按下，`released` 表示本帧刚释放，`held` 表示持续按住。三者混用会导致交互手感和测试不稳定。

### Adapter boundary

DOM listener 只应在 adapter 层。核心 input state 要能通过 synthetic source 在 Node/Vitest 中测试。

## 实现步骤

1. 创建 `packages/input`，把 DOM adapter 与纯 input state 分离。
2. 在 `packages/engine` 中组合 loop、time resource 和 input update 顺序。
3. 写测试覆盖 key down/up、pointer move、blur 清理和 timestep clamp。
4. 创建 `demo-06-interactive-controller`，用键盘/鼠标控制 3D actor。
5. 在页面状态区展示 delta time、held keys 或 pointer state，方便手动验收。

## Demo 验收

运行：

```bash
pnpm --filter demo-06-interactive-controller dev
```

浏览器中 actor 应能响应键盘或鼠标移动。切出页面再切回后，按键不应卡住；短暂卡顿后移动距离不应异常跳变。

## 自动验证

```bash
pnpm --filter @webgl-engine/input test
pnpm --filter @webgl-engine/engine test
pnpm --filter demo-06-interactive-controller test
pnpm --filter demo-06-interactive-controller build
pnpm build
pnpm typecheck
pnpm test
pnpm lint
```

## 常见错误

- blur 后没有清空 held keys，actor 自动持续移动。
- input package 直接依赖 React synthetic event。
- 系统顺序错误：gameplay 先读 input，input diff 后更新，导致一帧延迟或漏事件。
- delta 没有 clamp，tab 恢复后 actor 瞬移。

## 延伸练习

添加一个 deterministic input replay：用 synthetic events 驱动固定 tick，验证 actor 最终 transform。

## 本课提交

`feat(input): add interactive controls`

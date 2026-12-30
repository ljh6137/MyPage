---
layout: post
title: Harness：套在模型外面的那层壳
subtitle: TRACK C · C1 · 核心章节
author: Jiehong Lin
categories: 学习
banner: "/assets/images/banners/academy.svg"
banner_caption: ACADEMY PLATE · C1 · HARNESS
tags: LLM Agent Harness
---

> **本章坐标**：TRACK C · 第 7 章 ｜ 前置：B1–B2 ｜ 建议用时：35 分钟（本空间核心章）
> **本章要回答的问题**：Harness 到底指什么？它包含哪些组件？为什么换个壳表现差十倍？怎么从零搭一个、又怎么评价它？

同一份模型权重，放在聊天框里是个会跑偏的聊天机器人，套进编程工具里却能自己改代码、跑测试、修到通过——**变的不是大脑，是壳**。这个壳，业内叫 Harness。它是本空间里最值得你亲手摸一遍的概念。

## 一、三个容易混的词

| 词 | 是什么 | 类比 |
| --- | --- | --- |
| 模型（Model） | 训练好的权重，只负责“看输入、吐输出” | 发动机 |
| 框架（Framework） | 帮你拼装 Agent 的编程库（LangChain 一类） | 零部件超市 |
| **Harness** | 围着模型转的那套**运行时系统 + 设计策略**：循环、上下文、工具执行、沙箱、状态、终止、评测 | 整车与底盘调校 |

框架与 Harness 的关系最容易绕：**框架是造壳的零件，Harness 是壳本身及其调校思路**。用框架可以搭出一个 harness，但“怎么裁上下文、怎么设终止、怎么算预算”这些决定——框架不管，那是 harness 的设计。讨论“这个 Agent 为什么不行”时，真正该拆开看的，几乎总是壳。

## 二、Harness 解剖图

![Harness 分层架构]({{ '/assets/images/learn/harness-stack.svg' | relative_url }})

自上而下三层：**模型**（可替换的大脑）、**Harness**、**环境**（文件系统、终端、网页、API）。中间那层通常包含八件事：

1. **Agent 循环**：规划 → 行动 → 观察的节拍器，决定多久想一次、多久看一眼结果；
2. **上下文管理**：谁进窗口、谁被摘要、谁被丢弃——窗口是稀缺资源，这是壳里最考手艺的部分；
3. **工具运行时**：工具的注册、参数校验、执行、结果裁剪与回传；
4. **沙箱与权限**：模型能碰什么（只读？能否执行？能否联网？），碰坏了怎么办；
5. **状态与记忆**：任务进行到哪、结论存哪、跨会话怎么接续；
6. **日志与可观测**：每一步的轨迹、耗时、token 消耗——出事时的黑匣子；
7. **终止与预算**：步数上限、成本上限、完成判据、失败重试；
8. **评测回路**：跑一批任务，打分，回归——壳自己也要被测。

八件事里，**2、3、7 是日常性能的决定因素，4 是安全的决定因素，6、8 是迭代能力的决定因素**——一个团队的 Agent 水平，基本可以从这几项的完成度看出来。

## 三、为什么换个壳，表现能差十倍

- **上下文纪律**：好壳会把工具返回裁成结构化摘要，坏壳把整页 HTML 原样塞进去——同样的模型，前者记得住任务，后者第三步就失忆；
- **提示装配**：规则、工具说明、任务状态分层注入，模型不用在万字堆里找那句“不要改测试文件”；
- **权限边界**：只读默认、写操作确认、危险命令拦截——安全不是模型的自觉，是壳的强制；
- **终止设计**：明确的完成判据 + 步数/成本预算，防止原地打转烧钱；
- **错误处理**：工具失败时，壳决定是重试、换路还是上报，而不是让模型对着报错文本即兴发挥。

业界那句“同一个模型，不同产品体验天差地别”，差的就是这五条。**模型能力决定上限，harness 决定你实际能拿到多少。**

## 四、两种 Harness：干活的与考试的

**干活的 harness**（coding agent、研究 agent）追求完成任务：给它文件、终端、网络，看它把 issue 修没修好。[SWE-agent](https://arxiv.org/abs/2405.15793) 是代表作——它专门设计了“代理-计算机接口（ACI）”：把编辑器、查看器、执行器做成**恰好适合模型使用**的命令集，而不是把人类的终端原样丢给它。这个思路很关键：**接口是给人设计的，给模型就要重新设计**。[Terminal-Bench](https://www.tbench.ai/) 则把考场设在真实终端里，多步、会翻车、有环境反馈。

**考试的 harness**（eval harness）追求公平：固定提示、固定工具、固定解码参数与随机种子策略，让不同模型在完全相同的壳里比分数。壳一变，分数就不可比——所以严肃的排行榜会把 harness 一并公开。裁判也分两种：可执行的任务用**程序判**（测试过没过），开放任务用 **LLM 当裁判**——但裁判模型自己会偏，要抽样人审校准。

一句话记住：**干活的壳越聪明越好，考试的壳越死板越好。**

## 五、一个最小 harness 的骨架

```python
while not done and steps < MAX_STEPS and cost < BUDGET:
    messages = assemble(system_prompt, task, memory, trimmed_history)   # 上下文装配
    reply = model.generate(messages, tools=registry.schemas())          # 模型出招
    if reply.wants_tool:                                                # 工具分支
        result = sandbox.run(reply.tool, reply.args)                    # 沙箱里执行
        history.add(trim(reply), trim(result))                          # 裁剪后回填
    else:
        done = judge.is_complete(reply)                                 # 完成判据
    steps += 1
    trace.log(...)                                                      # 黑匣子
```

二十行伪代码，八件事全在里面。**任何 Agent 产品，本质上都是这段循环的工程放大版。**往上叠的第一批东西通常是：工具白名单、失败重试与换路、断点续跑、成本报表。

## 六、设计难题与经验法则

| 难题 | 经验法则 |
| --- | --- |
| 上下文爆预算 | 先裁剪工具返回，再摘要历史，最后才考虑换更长窗口的模型 |
| 工具噪音 | 工具描述当 API 文档写；返回值只给模型“做下一步需要的字段” |
| 权限失控 | 默认只读；写操作走白名单；沙箱与宿主机隔离 |
| 循环打转 | 同一工具连续失败两次就强制换路或上报 |
| 算不清账 | 每任务记 token/时延/步数，p50 与 p95 一起看 |
| 改了不知道好坏 | 固定一套回归任务（golden set），壳的每次改动都跑一遍 |
| 长任务中断 | 关键状态可序列化，支持从断点续跑 |
| 模型要升级 | 壳里与模型相关的部分（提示、示例、解码参数）集中配置，一处切换 |

## 七、怎么判断一个壳好不好

把模型钉死，换壳对比：同一批任务，看**完成率、平均步数、单任务成本、失败轨迹的可解释性**。完成率上不去而模型没变，问题一定在壳上——顺着轨迹找第一步偏航的地方，通常十分钟就有结论。

自建 harness 的路线图可以这么走：**第 1 周**，20 行循环 + 一个工具，跑通端到端；**第 2 周**，加裁剪、步数预算、trace；**第 3 周**，加沙箱与权限、golden set 回归；**之后**，按失败轨迹逐项修——永远从轨迹出发，别从灵感出发。

## 八、案例解剖：一个 coding harness 的日常

把八组件装进一个具体场景——“把这个 issue 修了”：

| 步骤 | 模型做什么 | 壳做什么 | 环境做什么 |
| --- | --- | --- | --- |
| 1. 接单 | 理解 issue | 注入仓库约定、红线、完成判据 | 提供 issue 文本 |
| 2. 勘察 | 决定先看哪 | 提供 ACI 命令（列目录/搜符号/读文件），裁剪返回 | 返回截断后的文件片段 |
| 3. 定位 | 指认问题文件与改法 | 校验路径在白名单内 | 执行只读操作 |
| 4. 编辑 | 给出 diff | 应用补丁，拒绝越界路径 | 写入工作副本 |
| 5. 验证 | 看测试输出 | **跑测试是壳的活**，返回失败摘要而非全量日志 | 执行测试套件 |
| 6. 收工 | 声明完成 | 用“测试全绿”当客观完成判据，产出 PR 描述 | 提交 diff |

三个设计细节值得抄作业：**测试由壳来跑**——把客观裁判握在壳手里，模型只负责解读结果；**完成判据是可执行的**（测试通过），不是模型自己说“我修好了”；**网络默认关闭**——修仓库不需要上网，砍掉一整类风险。权限模型相应分级：读文件全放开、写文件限工作副本、执行命令走白名单、网络与外发一律人工确认。**能力给到刚好够用，是 harness 设计的第一原则。**

## 实战：50 行最小 harness（OpenAI 兼容接口）

把全章压进一段可运行的骨架——**注释标出八组件各在哪几行**：

```python
import json, os, openai
client = openai.OpenAI(api_key=os.environ["OPENAI_API_KEY"])

SYSTEM = "你是运维助手。只用提供的工具；不确定就说不确定；任务完成即停止。"
TOOLS = [{"type": "function", "function": {
    "name": "read_file", "description": "读取工作副本内的文本文件",
    "parameters": {"type": "object",
                   "properties": {"path": {"type": "string"}},
                   "required": ["path"]}}}]

def trim(s, n=800):                                  # ② 上下文管理：裁剪
    return s if len(s) <= n else s[:n] + "…[truncated]"

def dispatch(name, args):                            # ③④ 工具运行时 + 权限
    if name == "read_file" and not args["path"].startswith("/workspace/"):
        return "DENIED: 只允许读取 /workspace 内的文件"
    if name == "read_file":
        try:
            with open(args["path"], encoding="utf-8") as f:
                return f.read()
        except FileNotFoundError:
            return "NOT_FOUND: 路径不存在，先用 list_files 确认"
    return "UNKNOWN_TOOL"

def run(task, max_steps=10):                         # ① Agent 循环 + ⑦ 预算
    msgs = [{"role": "system", "content": SYSTEM},
            {"role": "user", "content": task}]
    trace = []                                       # ⑥ 可观测
    for step in range(max_steps):
        r = client.chat.completions.create(
            model="gpt-4o-mini", messages=msgs, tools=TOOLS)
        m = r.choices[0].message
        trace.append({"step": step, "msg": m.model_dump()})
        if not m.tool_calls:
            return {"status": "done", "answer": m.content,   # 完成判据：模型收工
                    "steps": step + 1, "trace": trace}
        msgs.append(m)
        for tc in m.tool_calls:
            args = json.loads(tc.function.arguments or "{}")
            out = dispatch(tc.function.name, args)
            msgs.append({"role": "tool", "tool_call_id": tc.id,
                         "content": trim(str(out))})
    return {"status": "budget_out", "steps": max_steps, "trace": trace}

print(run("读取 /workspace/report.md，用三句话总结"))
# {"status": "done", "answer": "……", "steps": 3, "trace": [...]}
```

一次典型运行三步：读文件 → 总结 → 收工；如果文件不存在，你会看到 `NOT_FOUND` 回填后模型**换路**（先列目录）而不是瞎编——**这就是“错误是信息”落地的样子**。跑通之后，往下长的第一批功能按此顺序：工具白名单与危险确认 → 成本累计 → 断点续跑 → golden set 回归（C2）。

**顺手加两刀（进阶）**：把 `max_steps` 换成 `cost_usd` 累计预算；把 `trace` 落成 JSONL 文件——这两行改动，就是从 demo 跨向工程的第一步。

## 本章小结

| 你该记住的 | 一句话 |
| --- | --- |
| 定义 | Harness = 模型外面的运行时系统 + 设计策略 |
| 与框架 | 框架是零件，壳是整车；调校思路属于壳 |
| 八组件 | 循环、上下文、工具、沙箱、状态、日志、预算、评测 |
| 两种壳 | 干活的越聪明越好，考试的越死板越好 |
| 核心权衡 | 上下文预算、权限边界、终止判据 |
| 迭代方法 | 钉死模型换壳对比，从轨迹找第一处偏航 |

## 自测三问

1. 为什么“把人类终端原样给模型”通常不如重新设计接口（ACI）？
2. eval harness 为什么要固定解码参数，而干活的 harness 反而要灵活？
3. 一个 Agent 完成率上不去，模型没换过——你的排查顺序是什么？

<details><summary>参考答案</summary>

1. 人类界面为视觉与交互习惯优化（长输出、菜单、快捷键），对模型是噪音与低效；重新设计的接口用结构化、可组合、低冗余的命令，同样的信息用更少 token 拿到，错误也更易恢复。
2. 考试要比分数：参数一变，分布就变，比较失效；干活要因任务制宜——难任务开深度思考、长输出，简单任务走快路径，灵活性直接换完成率与成本。
3. ① 看 trace 找第一步偏航；② 分类偏航原因（上下文丢信息/工具失败/判据不清/预算不够）；③ 只改那一环；④ 跑 golden set 回归确认不倒退；⑤ 仍不行才考虑换模型。

</details>

## 延伸阅读

- 论文：[SWE-agent](https://arxiv.org/abs/2405.15793)（Agent-Computer Interface）
- 实战：[Anthropic Engineering — Building Effective Agents 及系列](https://www.anthropic.com/engineering)
- 协议：[MCP 官方文档](https://modelcontextprotocol.io/)
- 课程：[Hugging Face Agents 课程](https://huggingface.co/learn/agents-course)
- 下一章：[C2 评测与安全]({{ '/学习/2027/01/15/evals-safety.html' | relative_url }})
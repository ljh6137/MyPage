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

同一份模型权重，放在聊天框里是个会跑偏的聊天机器人，套进编程工具里却能自己改代码、跑测试、修到通过——**变的不是大脑，是壳**。这个壳，业内叫 Harness。它是本空间里最值得你亲手摸一遍的概念。

## 三个容易混的词

| 词 | 是什么 | 类比 |
| --- | --- | --- |
| 模型（Model） | 训练好的权重，只负责“看输入、吐输出” | 发动机 |
| 框架（Framework） | 帮你拼装 Agent 的编程库（LangChain 一类） | 零部件超市 |
| **Harness** | 围着模型转的那套**运行时系统**：循环、上下文、工具执行、沙箱、状态、终止、评测 | 整车与底盘调校 |

框架是造壳的工具，Harness 是壳本身。讨论“这个 Agent 为什么不行”时，真正该拆开看的，几乎总是壳。

## Harness 解剖图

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

## 为什么换个壳，表现能差十倍

- **上下文纪律**：好壳会把工具返回裁成结构化摘要，坏壳把整页 HTML 原样塞进去——同样的模型，前者记得住任务，后者第三步就失忆；
- **提示装配**：规则、工具说明、任务状态分层注入，模型不用在万字堆里找那句“不要改测试文件”；
- **权限边界**：只读默认、写操作确认、危险命令拦截——安全不是模型的自觉，是壳的强制；
- **终止设计**：明确的完成判据 + 步数/成本预算，防止原地打转烧钱；
- **错误处理**：工具失败时，壳决定是重试、换路还是上报，而不是让模型对着报错文本即兴发挥。

业界那句“同一个模型，不同产品体验天差地别”，差的就是这五条。

## 两种 Harness：干活的与考试的

**干活的 harness**（coding agent、研究 agent）追求完成任务：给它文件、终端、网络，看它把 issue 修没修好。[SWE-agent](https://arxiv.org/abs/2405.15793) 是代表作——它专门设计了“代理-计算机接口”，让模型用得惯的编辑与查看命令刚好映射到真实仓库操作；[Terminal-Bench](https://www.tbench.ai/) 则把考场设在真实终端里，多步、会翻车、有环境反馈。

**考试的 harness**（eval harness）追求公平：固定提示、固定工具、固定解码参数，让不同模型在完全相同的壳里比分数。壳一变，分数就不可比——所以严肃的排行榜会把 harness 一并公开。

一句话记住：**干活的壳越聪明越好，考试的壳越死板越好。**

## 一个最小 harness 的骨架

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

二十行伪代码，八件事全在里面。**任何 Agent 产品，本质上都是这段循环的工程放大版。**

## 设计难题与经验法则

| 难题 | 经验法则 |
| --- | --- |
| 上下文爆预算 | 先裁剪工具返回，再摘要历史，最后才考虑换更长窗口的模型 |
| 工具噪音 | 工具描述当 API 文档写；返回值只给模型“做下一步需要的字段” |
| 权限失控 | 默认只读；写操作走白名单；沙箱与宿主机隔离 |
| 循环打转 | 同一工具连续失败两次就强制换路或上报 |
| 算不清账 | 每任务记 token/时延/步数，p50 与 p95 一起看 |
| 改了不知道好坏 | 固定一套回归任务（golden set），壳的每次改动都跑一遍 |

## 怎么判断一个壳好不好

把模型钉死，换壳对比：同一批任务，看**完成率、平均步数、单任务成本、失败轨迹的可解释性**。完成率上不去而模型没变，问题一定在壳上——顺着轨迹找第一步偏航的地方，通常十分钟就有结论。

## 延伸阅读

- 论文：[SWE-agent](https://arxiv.org/abs/2405.15793)（Agent-Computer Interface）
- 实战：[Anthropic Engineering — Building Effective Agents 及系列](https://www.anthropic.com/engineering)
- 协议：[MCP 官方文档](https://modelcontextprotocol.io/)
- 课程：[Hugging Face Agents 课程](https://huggingface.co/learn/agents-course)
- 下一章：[C2 评测与安全]({{ '/学习/2027/01/15/evals-safety.html' | relative_url }})
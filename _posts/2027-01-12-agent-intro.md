---
layout: post
title: Agent 入门：让模型自己动手
subtitle: TRACK B · B1 · 智能体基础
author: Jiehong Lin
categories: 学习
banner: "/assets/images/banners/academy.svg"
banner_caption: ACADEMY PLATE · B1 · AGENTS
tags: LLM Agent
---

聊天机器人答完就停；**智能体（Agent）答完还会接着做**。把“预测下一个词”的机器接上工具、接上循环，它就能查资料、跑代码、调接口——这一章讲这套循环是怎么转起来的。

## 定义：四件套

一个最小可用的 Agent = **LLM（大脑）+ 工具（手脚）+ 循环（心跳）+ 目标（终点）**。

工具让它突破窗口的限制：搜索、执行代码、读写文件、调 API。循环让它可以“做错了再看一眼结果，换个做法”。目标（加上终止条件）决定它什么时候停——没有终止条件的循环，我们一般叫它失控。

## ReAct：想一步，做一步

2022 年的 ReAct 给出了沿用至今的基本节奏：

> Thought（我需要先知道今天的天气）→ Action（调用 weather API）→ Observation（返回：小雨，22℃）→ Thought（那建议带伞）→ ……

关键洞察是**把推理和行动交替起来**：模型先说打算，再动手，看到结果再修正。纯推理容易空想，纯行动容易瞎试，交替进行，轨迹就稳了。

![智能体循环：目标、规划、行动、观察、记忆]({{ '/assets/images/learn/agent-loop.svg' | relative_url }})

## function calling：工具是怎么“接上”的

模型本身不会执行任何东西，它只会**输出一段结构化文本**。工具调用的实现分两层：

1. **API 层**：把工具的名字、参数的 JSON Schema 写进提示词（或专用字段），模型输出一个 JSON，宿主程序解析后真正执行，再把结果塞回对话。模型从头到尾只负责“填表”。
2. **训练层**：在 SFT/RL 阶段用大量“该调工具”的样本教会模型：什么时候调、参数怎么编、拿到结果怎么改口。

所以工具调用的失败，通常不是“模型不会用”，而是**说明书没写清**（描述含糊、参数语义不清）或者**结果回传太烂**（一大坨 HTML 直接塞回上下文，把预算吃光）。

## 记忆：两层，别混用

- **短期记忆 = 上下文窗口**：本轮任务的一切都在里面，窗口满了就得压缩（摘要、丢弃、外置），这是下一章“上下文工程”的主战场；
- **长期记忆 = 外部存储**：向量库、文件、数据库。RAG 是它最常见的一种读法——本站有完整的工程长文：[RAG 工程化实战]({{ '/ai/2026/12/12/rag-engineering.html' | relative_url }})。

## 现实中的失败模式

| 症状 | 常见病因 |
| --- | --- |
| 原地打转，反复调同一个工具 | 结果里没有“这条路走不通”的信号，或没有步数上限 |
| 参数瞎编 | 工具描述不清，或没给 few-shot 示例 |
| 越做越慢、越贵 | 上下文只增不减，历史结果全量回填 |
| 提前放弃 | 终止条件过松，或把“不确定”当成了失败 |

修法都指向同一件事：**循环要有人管**——步数预算、成本预算、结果裁剪、明确的完成判据。谁来管？就是 C 轨的主角 Harness。

## 延伸阅读

- 综述：[Lilian Weng — LLM Powered Autonomous Agents](https://lilianweng.github.io/posts/2023-06-23-agent/)
- 论文：[ReAct](https://arxiv.org/abs/2210.03629) · [Toolformer](https://arxiv.org/abs/2302.04761) · [Generative Agents（斯坦福小镇）](https://arxiv.org/abs/2304.03442)
- 实践：[Hugging Face Agents 课程](https://huggingface.co/learn/agents-course) · [Function Calling 指南](https://platform.openai.com/docs/guides/function-calling)
- 下一章：[B2 Agent 工程]({{ '/学习/2027/01/13/agent-engineering.html' | relative_url }})
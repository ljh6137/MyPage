---
layout: post
title: Agent 工程：上下文、多智能体与工具生态
subtitle: TRACK B · B2 · 智能体工程
author: Jiehong Lin
categories: 学习
banner: "/assets/images/banners/academy.svg"
banner_caption: ACADEMY PLATE · B2 · AGENT ENGINEERING
tags: LLM Agent 工程
---

B1 讲了循环怎么转，本章讲**怎么让它转得久、转得稳、转得起**。工程现实是：决定 Agent 上下限的，往往不是模型，而是你喂给它什么、让它同时干几件事、以及出事时看不看得见。

## 上下文工程：最稀缺的资源是窗口

上下文不是越多越好，它是**预算**。一次任务里，系统提示、工具说明、对话历史、工具返回都在抢地方。常见手法：

- **裁剪**：工具返回只留结构化摘要，HTML/日志截断后再进窗口；
- **压缩**：长对话定期摘要，保留“决定与理由”，丢掉寒暄；
- **外置**：把中间结论写进文件/笔记，下一轮只带指针回来；
- **分层**：系统提示写规则，工具说明写接口，任务状态用结构化字段——各归各位，别让模型在一万字里找那句关键约束。

判断标准很朴素：**删掉这段，模型会不会做错事？**不会，就该删。

## 多智能体：拆任务，不是拆寂寞

把大任务分给多个子智能体（各带自己的上下文与工具），并行探索、汇总结果——检索类、研究类任务收益明显。但账要算清：

- **通信也是成本**：子智能体之间的转述会损耗信息，汇总者可能成为瓶颈；
- **一致性风险**：各自为政，最后拼出来的东西互相矛盾；
- **经验法则**：任务能被干净切分成互不依赖的子问题，才值得多智能体；否则一个细心的单智能体 + 好的上下文管理更便宜也更稳。

## 工具生态与协议层

早期每个应用私接一套工具，模型换一家就得重写。**MCP（Model Context Protocol）**把“工具说明书”标准化成一种协议：服务器声明能力，客户端按需接入，一次开发多处复用——相当于给模型世界装了 USB 口。想深入，站内有专文：[Agentic AI 与 MCP]({{ '/ai/2026/12/15/agentic-ai-mcp.html' | relative_url }})。

## 可观测：出事时你在哪

Agent 的错误是**轨迹级**的：单看最后一步都对，串起来才发现第 3 步就跑偏了。所以要记：

- 完整轨迹（每步的思考、调用、返回、耗时、token 数）；
- 关键断点（哪一步开始偏航、哪次工具返回异常）；
- 成本曲线（单任务烧了多少，p95 是多少）。

没有这些，调 Agent 只能靠“再跑一次看看”——那是玄学，不是工程。

## 延伸阅读

- 站内：[RAG 工程化实战]({{ '/ai/2026/12/12/rag-engineering.html' | relative_url }}) · [Agentic AI 与 MCP]({{ '/ai/2026/12/15/agentic-ai-mcp.html' | relative_url }})
- 实践：[Anthropic Engineering Blog](https://www.anthropic.com/engineering)（含 Building Effective Agents 一线经验）
- 下一章进入 C 轨：[C1 Harness 架构]({{ '/学习/2027/01/14/harness-architecture.html' | relative_url }})
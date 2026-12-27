---
layout: post
title: 推理与部署：一个词一个词「挤」出来的艺术
subtitle: TRACK A · A4 · 推理系统
author: Jiehong Lin
categories: 学习
banner: "/assets/images/banners/academy.svg"
banner_caption: ACADEMY PLATE · A4 · INFERENCE
tags: LLM 基础 推理
---

训练是一次性的，推理是每一天。本章讲清楚一次生成在机器里到底发生了什么，以及为什么“快”和“省”永远在打架。

## 解码循环

每生成一个 token，都要跑一遍完整的前向计算：注意力 + 前馈，然后在几万维的词表上取概率分布，按 temperature / top-k / top-p 采样出一个词，拼回上下文，再来一轮——直到吐出结束符。**首 token 之前那段时间**叫 TTFT（首 token 延迟），用户感知的“卡不卡”主要看它；**之后的速度**是 tokens/s，决定“读得累不累”。

![解码循环与 KV Cache]({{ '/assets/images/learn/decode-loop.svg' | relative_url }})

## KV Cache：推理的命根子

自回归下，第 N 步的历史 K/V 在第 N+1 步还要用。与其重算，不如存下来——这就是 KV Cache。代价立刻显现：**显存随序列长度线性增长**，而且每个请求、每层、每个头都要占一份。长上下文之所以贵，一半的账记在这里。

于是所有推理优化几乎都在解同一道题：**怎么在有限显存里塞下更多并发**。连续批处理（新请求随到随插进正在跑的批次）、PagedAttention（把缓存像内存分页一样管理）都是这个思路。

## 吞吐与延迟的博弈

- 想要**低延迟**（聊天）：批次小、模型大、单独伺候；
- 想要**高吞吐**（离线批处理）：攒一大批一起算，延迟可以慢慢来。

同一个模型，这两种部署方式的成本能差好几倍。做产品前先问清楚：用户在等一句话，还是一次跑一万条？

## 压缩三板斧

| 手段 | 做法 | 代价 |
| --- | --- | --- |
| 量化 | 权重从 16 位压到 8/4 位 | 质量轻微下降，显存近乎减半 |
| 投机采样 | 小模型先草拟，大模型批量验证 | 工程复杂，但延迟可显著下降 |
| 蒸馏 | 用大模型的输出教小模型 | 上限被老师锁死 |

三者经常叠加使用：量化保底、投机提速、蒸馏换体积。

## 自己部署，还是用 API

判断标准就三条：**数据能不能出域、调用量大不大、要不要定制**。数据敏感或量大到能摊平固定成本，自托管才划算；否则 API 的迭代速度和隐性运维成本优势太大。想深入，站内有完整的工程长文：[大模型推理加速：量化、KV Cache 与投机采样]({{ '/ai/2026/12/10/llm-inference-optimization.html' | relative_url }})。

## 延伸阅读

- 本站深水区：[大模型推理加速]({{ '/ai/2026/12/10/llm-inference-optimization.html' | relative_url }})
- 文档：[HF Transformers 文档](https://huggingface.co/docs/transformers)
- 读完本章，基础轨结束，进入 [B1 Agent 入门]({{ '/学习/2027/01/12/agent-intro.html' | relative_url }})
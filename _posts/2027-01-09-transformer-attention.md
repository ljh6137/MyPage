---
layout: post
title: Transformer 与注意力：模型怎么「看」上下文
subtitle: TRACK A · A2 · 架构核心
author: Jiehong Lin
categories: 学习
banner: "/assets/images/banners/academy.svg"
banner_caption: ACADEMY PLATE · A2 · ARCHITECTURE
tags: LLM 基础 Transformer
---

2017 年那篇《Attention Is All You Need》干掉了一整个时代：从此处理语言不再需要一个词一个词地“走”，而是**整句话同时互相看**。这一章讲清楚它看的方式，以及为什么“看”得贵。

## 旧方案的痛

在 Transformer 之前，主流是 RNN/LSTM：按顺序读，读到后面忘前面。句子短还行，一到几百词，早期信息就被稀释得差不多了；更糟的是**没法并行**——第 100 个词必须等第 99 个算完，训练想快也快不起来。

Transformer 的解法粗暴有效：既然上下文里每个词都可能影响当前词，那就**让每个词直接和所有词算一遍相关度**。代价是从 O(n) 的顺序依赖变成 O(n²) 的两两计算——这个账，后来成了长上下文贵的根源之一。

## 自注意力：一次看全句

对每个词，模型生成三个向量：

- **Query（我在找什么）**：当前词发出的查询；
- **Key（我是什么）**：每个词挂出的标签；
- **Value（我的内容）**：真正被搬运的信息。

Q 和 K 做点积得到匹配分，softmax 归一化成权重，再用权重对所有 V 加权求和——这就是当前词“看过上下文”之后的样子。像查字典：你带着问题（Q）去对词条名（K），命中后取出内容（V）。

![自注意力：QKV 与权重]({{ '/assets/images/learn/attention.svg' | relative_url }})

## 多头、层堆叠与残差

一次注意力只能从一个角度切：**多头**就是同时开八到一百多个“观察窗口”，有的盯语法，有的盯指代，有的盯远距离搭配，最后拼起来。再往上堆几十层，每层做一次注意力 + 一次前馈网络，浅层学搭配、深层学语义——像流水线，逐层把“字面”加工成“意思”。

工程上的两个护身符别忘了：**残差连接**让梯度能绕过深层传回去，**层归一化**让数值别飘。没有它们，几百层根本训不动。

## 位置：顺序是怎么塞进去的

注意力本身对位置是瞎的——把句子打乱，分数一样算得出来。所以每个 token 都要额外加一份**位置编码**（有的用固定三角函数，有的用可学习的），告诉模型“你在第几个”。这也是为什么有些模型换成长上下文要“位置插值”：刻度不够用了，得重新校准。

## 一次生成，只算一个词

训练时整句并行，**推理时却是自回归**：每生成一个新 token，就要把它拼回输入、再算一遍注意力。于是直觉立刻告诉你两件事：

1. 生成第 1000 个词时，前面 999 个词的 Q/K/V 已经算过了，**没必要重算**——把它们的“笔记”存下来，这就是 KV Cache（A4 详讲）。
2. 每一步都只是在重复同一个动作，所以“思考”其实是**循环次数**问题，这也埋下了后来推理模型“多想一会儿”的伏笔。

## 延伸阅读

- 论文：[Attention Is All You Need](https://arxiv.org/abs/1706.03762)
- 图解：[The Illustrated Transformer](https://jalammar.github.io/illustrated-transformer/) · [The Annotated Transformer](https://nlp.seas.harvard.edu/annotated-transformer/)（逐行实现）
- 视频：[3Blue1Brown — Attention 机制](https://www.youtube.com/@3blue1brown) · [Karpathy — Let's build GPT](https://www.youtube.com/watch?v=kCc8FmEb1nY)
- 交互图解：[Distill — Attention and Augmented RNNs](https://distill.pub/2016/augmented-rnns/)
- 下一章：[A3 训练三部曲]({{ '/学习/2027/01/10/training-pipeline.html' | relative_url }})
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

> **本章坐标**：TRACK B · 第 5 章 ｜ 前置：A1–A4 ｜ 建议用时：25 分钟
> **本章要回答的问题**：Agent 和聊天机器人差在哪？ReAct 循环怎么转？工具调用是怎么实现的？记忆分几层？

聊天机器人答完就停；**智能体（Agent）答完还会接着做**。把“预测下一个词”的机器接上工具、接上循环，它就能查资料、跑代码、调接口——这一章讲这套循环是怎么转起来的，以及它会在哪里翻车。

## 一、先分清：工作流、Agent、模型

很多讨论乱，是因为把三个词混着用：

- **模型**：只负责“看输入、吐输出”，没有任何主动性；
- **工作流（workflow）**：**人编排**的固定流水线——先检索、再生成、格式化输出，路径写死在代码里，模型只在节点上出场。能预知步骤的活，用工作流，便宜又稳；
- **Agent**：**模型自己决定**下一步——调哪个工具、要不要继续、什么时候收工。路径不可预知，适合“步骤没法提前写死”的活。

经验法则一句话：**能画成流程图的用工作流，画不出来的才上 Agent**。把所有任务都 Agent 化，是当下最常见的浪费。

## 二、定义：四件套

一个最小可用的 Agent = **LLM（大脑）+ 工具（手脚）+ 循环（心跳）+ 目标（终点）**。

工具让它突破窗口的限制：搜索、执行代码、读写文件、调 API。循环让它可以“做错了再看一眼结果，换个做法”。目标（加上终止条件）决定它什么时候停——没有终止条件的循环，我们一般叫它失控。

## 三、ReAct：想一步，做一步

2022 年的 ReAct 给出了沿用至今的基本节奏：

> Thought（我需要先知道今天的天气）→ Action（调用 weather API）→ Observation（返回：小雨，22℃）→ Thought（那建议带伞）→ ……

拿一个真实任务完整走一遍——“帮我查一下上周团队周报里提到的三个风险点，整理成表格”：

1. Thought：需要先找到周报文件 → Action：`list_files("reports/")` → Obs：7 个文件；
2. Thought：按日期锁定上周那份 → Action：`read_file("reports/2026-w51.md")` → Obs：正文 4000 字；
3. Thought：逐条抽取风险 → Thought：直接抽容易漏，先列再核 → …… → Thought：完成，输出表格。

关键洞察是**把推理和行动交替起来**：纯推理容易空想，纯行动容易瞎试，交替进行，轨迹就稳了。后来的变体（CoT-SC 多数投票、Plan-and-Execute 先列计划再执行、Reflexion 做错写进记忆）都是在这个骨架上加料。

![智能体循环：目标、规划、行动、观察、记忆]({{ '/assets/images/learn/agent-loop.svg' | relative_url }})

## 四、function calling：工具是怎么“接上”的

模型本身不会执行任何东西，它只会**输出一段结构化文本**。工具调用分两层实现：

**API 层**：把工具的名字、参数的 JSON Schema 写进请求，模型返回一段 JSON，宿主程序解析后真正执行，结果再塞回对话。一个最小示例：

```json
{
  "name": "get_weather",
  "description": "查询指定城市今天的天气",
  "parameters": {
    "type": "object",
    "properties": {
      "city": { "type": "string", "description": "城市名，如：深圳" },
      "unit": { "type": "string", "enum": ["c", "f"] }
    },
    "required": ["city"]
  }
}
```

**训练层**：在 SFT/RL 阶段用大量“该调工具”的样本教会模型——什么时候调、参数怎么编、拿到结果怎么改口。

所以工具调用的失败，通常不是“模型不会用”，而是**说明书没写清**（描述含糊、参数语义不清、缺 few-shot）或者**结果回传太烂**（一大坨 HTML 原样塞回上下文，把预算吃光）。写工具描述要按写 API 文档的标准来：什么时候用、什么时候别用、参数怎么填、错误长什么样。

## 五、记忆：三层，别混用

| 层 | 载体 | 特点 | 对应机制 |
| --- | --- | --- | --- |
| 工作记忆 | 上下文窗口 | 最快、最贵、会满 | 摘要、裁剪、结构化状态 |
| 情景记忆 | 会话日志/轨迹库 | 可回放、可审计 | trace 存储与检索 |
| 长期记忆 | 向量库/文件/数据库 | 海量、要检索才可用 | RAG（见站内长文） |

人类的记忆是“忘掉不重要的”，LLM 的记忆是“窗口装不下就得显式管理”——**忘什么、留什么，是工程决策，不是自然发生的事**。

## 六、现实中的失败模式

| 症状 | 常见病因 | 修法 |
| --- | --- | --- |
| 原地打转，反复调同一个工具 | 结果里没有“此路不通”的信号，或没有步数上限 | 结果带结构化状态；硬性 MAX_STEPS |
| 参数瞎编 | 工具描述不清，没给示例 | 重写描述 + few-shot |
| 越做越慢越贵 | 上下文只增不减 | 裁剪历史、外置中间结论 |
| 提前放弃 | 终止条件过松，把“不确定”当失败 | 明确完成判据，允许“带着问题上报” |
| 半途而废忘了目标 | 长任务里目标被挤出注意力 | 每轮把目标重新钉在系统提示末尾 |

修法都指向同一件事：**循环要有人管**——步数预算、成本预算、结果裁剪、明确的完成判据。谁来管？就是 C 轨的主角 Harness。

## 七、从 demo 到可用：一份工程清单

跑通“模型调工具”的 demo 只要一下午，从 demo 到上线隔着一份清单。先把循环的骨架看仔细——消息列表里其实有四个区：

```text
[system]    角色、规则、红线（每轮都在）
[tools]     工具清单与 Schema（由 API 托管）
[history]   思考与行动轨迹（滚动压缩）
[task]      当前目标与最新观察（每轮刷新）
```

状态机也别省：`READY → THINKING → ACTING → OBSERVING →（循环）→ DONE / FAILED / BUDGET_OUT`。把状态显式写进代码，而不是散落在 if-else 里——后面加断点续跑、加埋点都会感谢这个决定。

一个最小任务的完整走法（“统计仓库里所有 TODO 并分优先级”）：

1. 壳装配上下文 → 模型决定先列文件；
2. 工具返回文件清单（已裁剪，只留路径与大小）→ 模型挑出候选；
3. 逐个读取（每步历史都被裁剪，只留“文件 X：N 条 TODO”摘要）；
4. 模型汇总排序 → 壳判定“输出结构完整”→ DONE。
全程步数 6～9，成本大头在第 3 步的并行读——**壳的裁剪决定了它是 30k token 还是 300k token**。

上线前的检查清单，缺一条都别放量：**终止判据明确 · 步数与成本双预算 · 工具白名单与危险确认 · 失败重试有界且会换路 · 全量 trace 可回放 · golden set 回归 · 流式与超时处理 · 降级预案（模型挂了走备用）**。

## 实战：一次完整的工具调用往返

**例子一：看清楚“模型只是在填表”。** 下面是一次真实形状的往返（省略部分字段）：

```json
// ① 模型决定调工具（注意：它没有执行任何东西，只是输出这段 JSON）
{"role": "assistant",
 "tool_calls": [{"id": "call_01", "type": "function",
   "function": {"name": "search_orders",
                "arguments": "{\"customer\": \"深圳禾木餐饮\", \"limit\": 5}"}}]}

// ② 宿主程序真正执行，把结果作为“工具消息”回填
{"role": "tool", "tool_call_id": "call_01",
 "content": "{\"orders\": [{\"id\": \"A1023\", \"status\": \"已签收\"}], \"total\": 1}"}

// ③ 模型看到结果，用人话收尾
{"role": "assistant", "content": "深圳禾木餐饮最近有 1 笔订单 A1023，已签收。"}
```

三行看完，工具调用就再无神秘：**模型出题、程序答题、模型总结**。

**例子二：25 行 mini agent（带步数预算）。**

```python
import json, openai
client = openai.OpenAI()
TOOLS = [{"type": "function", "function": {
    "name": "search_orders",
    "description": "按客户名查询订单。客户名需与系统登记完全一致，查不到返回空数组。",
    "parameters": {"type": "object",
                   "properties": {"customer": {"type": "string"},
                                  "limit": {"type": "integer", "default": 5}},
                   "required": ["customer"]}}}]

def run(user_msg, max_steps=8):
    msgs = [{"role": "user", "content": user_msg}]
    for _ in range(max_steps):                       # 步数预算：循环要有人管
        r = client.chat.completions.create(model="gpt-4o-mini",
                                           messages=msgs, tools=TOOLS)
        m = r.choices[0].message
        if not m.tool_calls:
            return m.content                         # 模型收工
        msgs.append(m)
        for tc in m.tool_calls:
            args = json.loads(tc.function.arguments or "{}")
            result = fake_search(args)               # 换成你的真实函数
            msgs.append({"role": "tool", "tool_call_id": tc.id,
                         "content": json.dumps(result, ensure_ascii=False)})
    return "已达步数上限，任务未完成——请人工介入"
```

注意最后那行返回：**“未完成也要有明确出口”**，这就是终止条件的最小心智模型。真实产品还会加：成本累计、错误重试上限、以及把每次循环写进 trace（B2）。

**例子三：把工具描述当 API 文档写。** 对比一下——差的：`"查询订单"`（什么时候用？查不到返回什么？客户名格式？）；好的见上面 `TOOLS` 定义：**用途、约束、默认值、失败语义**四件齐全。工具调用失败率高的案例里，八成是描述问题，两成才是模型问题。

## 本章小结

| 你该记住的 | 一句话 |
| --- | --- |
| 三词分清 | 模型出主意，工作流走死路，Agent 自己找路 |
| ReAct | Thought → Action → Observation 循环，想一步做一步 |
| 工具调用 | 模型只“填表”，执行与回传都在壳里 |
| 记忆 | 窗口=工作记忆，日志=情景，库=长期 |
| 失败模式 | 打转、瞎编、变贵、早退——都要靠预算与判据治 |

## 自测三问

1. “把 PDF 转成摘要再存进数据库”——该用工作流还是 Agent？为什么？
2. 工具返回了一段 50KB 的 HTML，接下来会发生什么？怎么改？
3. 为什么说“记忆管理是工程决策”？

<details><summary>参考答案</summary>

1. 工作流：步骤固定（转→摘要→入库），路径可预知，Agent 的自由度毫无收益，反而增加不稳定与成本。
2. 窗口被瞬间挤爆：历史被截断或稀释、成本飙升、后续工具调用质量下降。改法：在壳层把 HTML 转成结构化摘要（标题、关键字段、链接），只回传模型下一步需要的部分。
3. 因为窗口有限且不会自然遗忘：留什么、压什么、丢什么决定了 Agent 的行为连续性，这些规则必须由人显式设计（滚动摘要、状态外置、目标重申），而不是指望模型自己“记性好”。

</details>

## 延伸阅读

- 综述：[Lilian Weng — LLM Powered Autonomous Agents](https://lilianweng.github.io/posts/2023-06-23-agent/)
- 论文：[ReAct](https://arxiv.org/abs/2210.03629) · [Toolformer](https://arxiv.org/abs/2302.04761) · [Generative Agents（斯坦福小镇）](https://arxiv.org/abs/2304.03442)
- 实践：[Hugging Face Agents 课程](https://huggingface.co/learn/agents-course) · [Function Calling 指南](https://platform.openai.com/docs/guides/function-calling)
- 下一章：[B2 Agent 工程]({{ '/学习/2027/01/13/agent-engineering.html' | relative_url }})
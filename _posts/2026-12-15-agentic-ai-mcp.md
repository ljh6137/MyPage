---
layout: post
title: Agentic AI 与 MCP：大模型应用的下一站
subtitle: Model Context Protocol 深度入门
author: Jiehong Lin
categories: AI
banner: "/assets/images/banners/background-min.jpg"
tags: AI Agent MCP LLM
---

大模型最早只会聊天，后来学会了调用工具、访问数据、跨系统执行任务。让这套能力得以普及的关键，是一个叫 **MCP（Model Context Protocol）** 的协议。本文按顺序讲四件事：Agent 到底是怎么工作的，MCP 解决了什么问题，一个能跑的最小实现，以及真正上线时绕不开的安全问题。

## 📌 什么是 AI Agent？

一个 Agent 是一个**感知 → 决策 → 行动**的闭环系统：

- **大脑**：LLM 负责理解任务、拆解步骤、判断当前进展、决定下一步
- **双手**：工具调用（Function Calling）让模型能查数据库、发请求、执行代码、操作浏览器
- **记忆**：短期上下文与长期存储（向量库、文件）让任务可以跨多轮推进

它与传统"一问一答"的本质区别在于：**Agent 会根据行动结果动态调整计划**。搜索结果不理想就换个关键词，代码报错了就读错误信息重写——每一步的观察都会回流到决策环节。

业界常用 ReAct 模式概括这个循环：**Reason（推理）→ Act（行动）→ Observe（观察）**，如此反复直到任务完成。再往上，一个完整的 Agent 系统通常还包含：

1. **规划（Planning）**：任务拆解、子目标排序、失败回溯
2. **工具使用（Tool Use）**：选择并正确调用工具，处理返回结果
3. **记忆（Memory）**：短期靠上下文窗口，长期靠检索与结构化存储
4. **自我反思（Reflection）**：检查结果是否达标，决定重试还是收尾

## 🎯 MCP 解决了什么问题？

在 MCP 出现之前，每个 AI 应用都要为每个数据源单独写集成：N 个模型应用 × M 个工具 = **N×M 的连接地狱**。MCP 把它变成 N+M：

```
AI 应用（MCP Client）
        ↕  MCP 协议（JSON-RPC 2.0）
MCP Server：文件系统 / 数据库 / 浏览器 / GitHub / Slack / 自定义API...
```

对比一下历史上的几种方案：

- **插件/扩展**（如 ChatGPT Plugins）：绑定单一厂商，生态难以互通
- **裸 Function Calling**：只定义了"怎么调"，没有统一的"工具从哪来、怎么发现"
- **OpenAPI**：面向人类与服务集成，对 LLM 的语义描述（何时用、副作用）支持不足

MCP 的设计哲学是 **"把上下文与能力像 USB 设备一样即插即用"**：Server 自描述（提供工具清单与说明），Client 自动发现，应用无需为每个数据源硬编码。

## 🔧 协议深读：MCP 是怎么工作的？

MCP 基于 **JSON-RPC 2.0**，一次典型会话分三步：

```
1. initialize     Client ↔ Server 交换协议版本与能力（Capabilities）
2. list/request   Client 请求工具清单（tools/list）、资源列表等
3. call           Client 调用具体工具（tools/call），返回结构化结果
```

传输层有两种：**stdio**（本地子进程，桌面应用常用）和 **Streamable HTTP**（远程服务，适合团队共享）。三大核心原语：

- **Tools**：模型可调用的函数，带 JSON Schema 参数描述——最常用
- **Resources**：模型可读取的数据源（文件、数据库记录），类似 REST 的 GET
- **Prompts**：可复用的提示词模板，供用户一键发起常见任务

工具的 **description 就是给模型看的 API 文档**——写得含糊，模型就会乱调；写清输入输出与副作用，调用准确率会显著提升。

## 💡 动手写一个 MCP Server（Python）

官方 Python SDK 提供了非常简洁的 FastMCP 写法：

```python
from mcp.server.fastmcp import FastMCP

mcp = FastMCP("demo")

@mcp.tool()
def get_weather(city: str) -> str:
    """查询城市的当前天气（只读，无副作用）"""
    return f"{city}：晴，25°C"

@mcp.tool()
def read_notes(keyword: str) -> str:
    """按关键词搜索我的笔记，返回最相关的 5 条"""
    return f"包含 '{keyword}' 的笔记：..."

@mcp.tool()
def add_todo(text: str, due: str = "") -> str:
    """新增一条待办；due 格式 YYYY-MM-DD。写操作，调用前应向用户确认"""
    return f"已添加待办：{text} {due}"

if __name__ == "__main__":
    mcp.run()  # 默认 stdio 传输
```

客户端侧在 Claude Desktop 等应用里注册即可：

```json
{
  "mcpServers": {
    "demo": {
      "command": "python",
      "args": ["server.py"]
    }
  }
}
```

启动后模型会自动发现三个工具，并根据用户意图选择调用。**docstring 就是工具的说明书**——注意我在 `add_todo` 里明确写了"写操作，调用前应向用户确认"，这不是给用户看的，是给模型看的行为约束。

## 🧩 多 Server 组合与工程实践

真实项目里往往同时挂多个 Server：一个管文件、一个管数据库、一个管内部 API。实践建议：

1. **工具粒度**：5~20 个职责清晰的工具是甜点区。工具太多会稀释模型注意力，把"查订单"和"改订单"拆开而不是做一个万能 `order_tool`
2. **错误要可读**：返回 `"库存不足，当前 3 件"` 比 `Error 500` 有用得多——模型读得懂才能自我修正
3. **幂等设计**：网络抖动会导致重复调用，写接口带 idempotency key
4. **超时与降级**：工具响应慢会拖垮整个 Agent 循环，设置超时并给模型可理解的失败信息

## ⚠️ 安全：Agent 时代的头号问题

1. **提示注入（Prompt Injection）**：从网页、邮件、文档读回的内容都可能夹带"忽略之前的指令"之类的恶意指令。原则：**检索内容永远只能作为资料，不能直接变成行动指令**
2. **最小权限**：MCP Server 用只读账号起步；写操作（发邮件、删数据、转账）必须人工确认（Human-in-the-loop）
3. **审计日志**：记录每次工具调用的参数与结果，出问题能回放
4. **沙箱执行**：涉及代码执行的工具放在容器里跑，限制网络与文件系统

## 🔍 怎么评估与调试？

- **工具调用准确率**：固定一组任务，统计"选对工具 + 参数正确"的比例
- **MCP Inspector**：官方调试器，可以手动触发 tools/list、tools/call，观察报文
- **轨迹追踪（Trace）**：把每一步的推理与调用记录下来，失败案例逐条分析——多数问题出在工具描述不清，而不是模型不够强

## 🧪 实战复盘：一次工具调用的完整旅程

以"明天北京适合跑步吗？"为例，走一遍完整链路：

```
用户提问
 → 系统提示词注入工具清单（来自 tools/list）
 → 模型输出 tool_call = get_weather(city="北京")
 → MCP Client 把 JSON-RPC 报文发给 Server
 → Server 执行函数，返回 { "result": "晴，25°C，轻度污染" }
 → 结果拼回上下文，模型生成最终回答
```

三个容易被忽视的细节：

1. **模型并没有"联网"**：它只是在格式化地"决定调用什么"，真正的联网动作是 Server 完成的——理解这一点，才能理解为什么工具描述如此重要
2. **一轮可以多次调用**：复杂任务里模型会连续调用多个工具，甚至并行发出多个 tool_call（查天气 + 查日程，然后综合）
3. **上下文会膨胀**：每次工具结果都会进入后续提示词，长任务必须设计结果的**截断与摘要策略**，否则几轮就把窗口吃光

## 🧭 什么时候"不该"用 MCP？

MCP 不是银弹，判断标准是：**你的工具是否会跨应用复用、是否会被多个模型客户端共享**。

- 单一应用对单一 API 的简单调用 → 直接 Function Calling 更轻，引入 MCP 纯属增加复杂度
- 工具几十上百个 → 先做**工具路由**（按任务域分组、按语义检索），而不是全量塞进上下文——上下文里的工具越多，选择准确率越低
- 高频实时场景（如游戏每帧决策）→ 协议握手与网络往返的开销要掂量，本地调用更合适
- 内部一次性脚本 → 一个 CLI 工具 + 提示词可能就够了

反过来说，当你发现自己在为"工具清单怎么发给不同客户端"写第二遍代码时，就该考虑 MCP 了。

## 🌍 生态速览与选型

- **官方 SDK**：Python、TypeScript、Java、Kotlin、C# 等主流语言都有，Python 的 FastMCP 上手最快
- **传输方式**：stdio（本地子进程，零配置）与 Streamable HTTP（远程服务，可加鉴权、支持流式）
- **调试工具**：官方 MCP Inspector 可以手工触发 tools/list、tools/call，逐帧查看报文——排查问题时比日志快十倍
- **与框架的关系**：LangChain、Claude Agent SDK 等框架都把 MCP 作为标准工具层接入，业务代码不必绑定某一家模型厂商

选型口诀：**本地桌面工具用 stdio，团队共享服务用 HTTP，先把 description 写好再谈架构。**
## 🌈 总结与展望

MCP 之于 AI 应用，就像 USB 之于外设——它不聪明，但它让"连接"这件事变得可组合、可复用。往前看，**多 Agent 协作**（Agent 之间互相调用）、**跨组织的 Agent 网络**正在成为新前沿，而 MCP 与 A2A 一类协议正是这块拼图的地基。

想入门 Agent，我的建议是三步走：搞懂这个循环、亲手写一个 Server、把安全边界想清楚——顺序别反，安全放在最后补是很多演示项目翻车的原因。

**延伸阅读**：MCP 官方文档（modelcontextprotocol.io）值得逐节精读；Anthropic 的 Building Effective Agents 总结了几种经过验证的工程模式；安全方面，OWASP LLM Top 10 中关于提示注入的条目建议反复看——绝大多数 Agent 事故都栽在这里。
# AI Translator · 综合翻译

为 DeepSeek Harness 增加一个侧边栏翻译工作台 **AI Translator**，并保留 **translation-suite** 综合翻译技能：既可以在图形界面里直接翻译，也可以让 Agent 在对话中按技能规范完成翻译。

## 功能介绍

- **侧边栏工作台**：安装后在左侧栏出现「AI Translator」分区，桌面端与手机端自适应布局，无需切换到其他页面。
- **界面语言切换**：插件主页面右上角提供 **CH / EN** 切换按钮，一键在中文与英文界面之间切换；与 DSH「设置 → 通用 → 语言」保持同步，选择会自动保存。
- **四类翻译模式**
  - 通用直译（默认）：信息、逻辑、语气强度与修辞意图忠实，自然但不逐词死译；可按需填写领域、术语表与风格补充。
  - 新闻意译：事实准确第一，按目标语新闻写作习惯调整句长、句序与语态，不删信息、不改重点；原文有标题才译标题。
  - 方言俚语：保留口语感、语用功能与人物口吻差异；俚语、脏话按原强度处理；必要时在文末附 `[注]`；可按需填写场景、人物关系与风格补充。
  - 垂直领域：按专业术语与格式规范翻译，覆盖科技、学术、新闻媒体、音乐、医学、法律、游戏、金融、小说、电商、设计 11 个领域。
- **多语言互译**：支持自动识别，以及简体中文、日语、英语、韩语、法语、德语、西班牙语、俄语；还可以填写其他自定义目标语言。
- **默认使用 DeepSeek Harness**：不配置外部服务时，翻译直接调用 DSH 内置模型服务并跟随 DSH 当前的默认模型，无需填写任何 API Key。
- **外部模型 API 接入（可选）**：需要其他服务商时，在面板中选择服务商、填写 API Key，再从自动获取的模型列表中选择模型并保存即可；支持 OpenAI 兼容、Anthropic 与 Google Gemini 三种接口协议，内置 OpenAI、DeepSeek、Anthropic Claude、Google Gemini、通义千问、智谱 GLM、Moonshot Kimi、硅基流动、OpenRouter、xAI Grok、Groq、Mistral AI、Together AI、Ollama、LM Studio 与自定义服务等预设。服务名称、协议与 Base URL 收在「高级选项」中，模型列表不可用时可手动填写模型 ID。
 - **API Key 获取入口与自定义指南**：选择服务商后，表单会直接给出该服务商的 API Key 获取链接与步骤；面板底部附「自定义大模型怎么添加？」分步说明和 Base URL 示例，0 基础也能接入自定义模型或自建网关。
- **灵活选择模型**：可在面板中选择 DSH 已配置的其他模型，或选择已接入的外部 API 服务与模型；刷新模型列表即可更新可选范围。
- **长文本与输出操作**：单次最多 20,000 字；支持 Ctrl / ⌘ + Enter 快速翻译、字数统计、清空原文、复制译文和截断提示。
- **隐私友好**：翻译请求由本机 DSH Host 调用所选模型完成。外部 API 的密钥保存在本机 DSH Host 的凭据存储中，不会写入浏览器本地存储；界面仅显示密钥末 4 位，不展示明文。手机端通过同一 Host 访问时同样如此，请只在信任的设备上录入密钥。
- **技能能力**：`translation-suite` 技能支持通用直译、新闻意译、方言俚语、11 个垂直领域，可供 Agent 在任意会话中按需使用。

## 使用说明

### 在面板中翻译

1. 打开左侧栏的 **AI Translator**。
2. 如需切换界面语言，点击主页面右上角的 **CH / EN**（CH 为中文，EN 为英文）；该选项与 DSH 的界面语言设置同步。
3. 在顶部选择翻译模型；默认使用 DeepSeek Harness（跟随 DSH 设置），也可以指定某个模型。
4. 选择源语言和目标语言。
5. 选择翻译模式：通用直译、新闻意译、方言俚语、垂直领域。
   - 选择「垂直领域」后，再选择具体领域；
   - 通用直译 / 新闻意译 / 方言俚语下可填写对应参数（领域、媒体类型、场景、人物关系、术语表、风格补充，均为可选，留空即按原文判断）；
   - 目标语言选「其他语言…」时，填写语言名称。
6. 在「原文」中输入或粘贴文本，点击「开始翻译」，译文会显示在右侧（手机端在下方）。
7. 按需点击「复制」复制译文，或点击「清空」重新开始。

### 接入自己的模型 API

1. 点击模型选择区右侧的 **API 接入** 按钮，展开「外部模型服务（可选）」面板；面板顶部会显示默认的 DeepSeek Harness（无需 API Key）。
2. 点击「添加其他服务商」，在「服务商」中选择常见服务（如 OpenAI、DeepSeek、Anthropic Claude、Google Gemini、通义千问、智谱 GLM、Kimi、硅基流动、OpenRouter、Ollama、LM Studio 或自定义服务）。
3. 点击表单中的「获取 <服务商> 的 API Key ↗」打开服务商控制台，按提示创建并复制 Key，然后粘贴到 API Key 输入框（Ollama / LM Studio 等本机服务可留空）。离开输入框后会自动获取模型列表，也可以点击「获取模型列表」重试。
4. 在「模型」下拉框中选择一个模型；列表不可用时可选择「手动填写模型 ID…」自行输入。
5. 点击「保存」。返回翻译界面后，模型下拉框会自动切换到刚选择的模型；也可以随时选择顶部的「DeepSeek Harness（默认）」切回默认模型。
6. 需要修改服务名称、接口协议或 Base URL 时，展开「高级选项」；编辑服务时留空密钥表示不修改，也可以勾选「清除已保存的密钥」或输入新密钥替换。删除服务后，其对应模型会从列表中移除。

> 外部模型连接配置与密钥由本机 DSH Host 保存和管理（密钥存放在 DSH 凭据存储中）。请在可信网络中填写 API Key，并确认所访问接口服务的可信度。

#### 常见服务商 API Key 获取地址

| 服务商 | API Key 获取地址 |
| --- | --- |
| OpenAI | <https://platform.openai.com/api-keys> |
| DeepSeek | <https://platform.deepseek.com/api_keys> |
| Anthropic Claude | <https://console.anthropic.com/settings/keys> |
| Google Gemini | <https://aistudio.google.com/app/apikey> |
| 通义千问（阿里云百炼） | <https://bailian.console.aliyun.com/?apiKey=1> |
| 智谱 GLM | <https://open.bigmodel.cn/usercenter/apikeys> |
| Moonshot Kimi | <https://platform.moonshot.cn/console/api-keys> |
| 硅基流动 SiliconFlow | <https://cloud.siliconflow.cn/account/ak> |
| OpenRouter | <https://openrouter.ai/keys> |
| xAI Grok | <https://console.x.ai/> |
| Groq | <https://console.groq.com/keys> |
| Mistral AI | <https://console.mistral.ai/api-keys> |
| Together AI | <https://api.together.ai/settings/api-keys> |

#### 自定义大模型添加说明

适用于列表中没有的服务商、学校/公司内部网关或自建推理服务。以接入一个 OpenAI 兼容服务为例：

1. **确认接口协议**：查看服务商文档，确定它是 OpenAI 兼容（`/chat/completions`）、Anthropic Messages（`/v1/messages`）还是 Google Gemini 原生（`/v1beta/models/...`）。多数中转网关兼容 OpenAI 协议，选择「自定义 OpenAI 兼容 API」即可。
2. **准备两个信息**：API Key（服务无需鉴权时可留空）和 Base URL。Base URL 是接口根地址，通常以 `/v1` 结尾；不要把 `/chat/completions`、`/v1/messages` 这类完整对话路径填进来。
3. **填写表单**：点击模型区右侧「API 接入」→「添加其他服务商」；「服务商」选择「自定义 OpenAI 兼容 API」（如为 Anthropic / Gemini 协议，展开「高级选项」切换协议并填写对应 Base URL）；填写 API Key；点击「获取模型列表」并选择模型；点击「保存」。插件会自动切换到该模型，之后可在模型下拉框随时切换。
4. **模型 ID 从哪里来**：优先用「获取模型列表」自动读取；列表为空或服务商不提供 `/models` 接口时，在模型下拉框选择「手动填写模型 ID…」，填入服务商文档中的模型 ID（例如 `gpt-4o-mini`、`deepseek-chat`、`Qwen/Qwen2.5-7B-Instruct`）。
5. **参考示例**：

| 场景 | 协议 | Base URL | 模型 ID 示例 |
| --- | --- | --- | --- |
| 自建 / 中转 OpenAI 兼容网关 | OpenAI 兼容 | `https://api.example.com/v1` | `gpt-4o-mini` |
| Anthropic 官方 | Anthropic Messages | `https://api.anthropic.com` | 以 Anthropic 文档为准（如 `claude-*`） |
| Google Gemini 官方 | Google Gemini 原生 | `https://generativelanguage.googleapis.com/v1beta` | 以 Gemini 文档为准（如 `gemini-*`） |
| 本机 Ollama | OpenAI 兼容 | `http://localhost:11434/v1` | `ollama list` 显示的模型名 |
| 本机 LM Studio | OpenAI 兼容 | `http://localhost:1234/v1` | LM Studio 中已加载的模型 ID |

> 自定义服务的模型列表来自服务商的 `/models` 接口，并非所有服务商都支持；获取失败时会显示服务端返回的具体原因（例如 API Key 无效），这种情况下可改用「手动填写模型 ID…」。

### 在对话中使用技能

直接说出翻译需求即可，例如：

- 「把这段日语翻译成中文」
- 「把这篇英文通讯稿意译成中文新闻」
- 「把这段方言俚语翻成英语，保留口语感」
- 「把这份医学文献忠实翻译成中文」

也可以直接使用技能命令：`/translation-suite`。

### 手机端使用

手机端无需单独安装插件：只要电脑上的 DSH Host 已安装并启用本插件，手机通过 DSH 移动端连接同一个 Host，即可在移动端侧边栏打开 **AI Translator**。面板已针对窄屏适配为单列布局，语言、模式、模型选择、「API 接入」配置和译文操作都可以在手机上完成。

## 安装与更新

从 npm 安装或更新到已安装的 profile：

```sh
dsh plugin --profile desktop add dsh-translation-suite@0.5.0
```

> 新版本发布后的 24 小时内，建议按上面的命令明确写上版本号安装；24 小时后可直接写 `dsh-translation-suite`。

也可以让 Agent 调用插件安装工具，目标填写包名 `dsh-translation-suite`。安装完成后重启 DSH，在侧边栏看到 **AI Translator** 即可使用。

> 翻译前请确认 DSH 已配置可用的 AI 模型（默认使用 DeepSeek Harness），或在面板中接入可用的外部 API 服务。AI 翻译可能存在偏差，正式场合请核对术语与事实。

## License

Apache-2.0

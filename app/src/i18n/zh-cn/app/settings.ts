import type { settingsText } from "../../en/app/settings";
import type { TranslationOf } from "../../messages";

const settings: TranslationOf<typeof settingsText> = {
  groups: {
    sound: {
      title: "音频与文件",
      description: "在这里如何播放音频，以及生成的文件采用什么规格。",
    },
    performance: {
      title: "性能",
      description: "生成在哪里运行，以及占用内存多久。",
    },
    models: {
      title: "模型与引擎",
      description: "模型的来源：audio.cpp、你自己的服务器、Hugging Face。",
    },
    helpers: {
      title: "提示词助手与图像",
      description: "可选的辅助模型，默认都关闭。",
    },
    home: {
      title: "Home Assistant",
      description: "为 Home Assistant 和其他 Wyoming 客户端提供语音。默认关闭。",
    },
    setup: {
      title: "使用方式",
      description: "音频在哪里生成：用这台电脑上的模型，或只用在别处运行的模型。",
    },
    storage: {
      title: "存储",
      description: "音频、权重和索引在磁盘上的位置。",
    },
    interface: {
      title: "界面",
      description: "保存在此浏览器中，不在服务器上。",
    },
    privacy: {
      title: "更新与遥测",
      description: "所有可能离开这台电脑的数据，以及如何关闭。",
    },
    danger: {
      title: "重置",
      description: "无法撤销的操作，每一项执行前都会先询问。",
    },
  },

  settings: {
    "setup-simple": {
      label: "简易模式",
      description: "只用在别处运行的模型：你自己的服务器或托管 API。无需下载，并隐藏在本机运行模型的相关设置。",
    },
    "setup-include-local": {
      label: "同时使用这台电脑上的模型",
      description: "在简易模式中，也提供本机已安装的模型。",
    },
    "output-device": {
      label: "播放设备",
      description: "Mirli 播放音频的设备。只影响试听，生成的文件不变。",
    },
    "output-format": {
      label: "文件格式",
      description: "WAV 保留完整音质。MP3、OGG 和 Opus 需要 ffmpeg。",
    },
    normalize: {
      label: "响度标准化",
      description: "将每个音频调整到一致的综合响度，单位为 LUFS。",
    },
    "trim-silence": {
      label: "裁剪静音",
      description: "去除生成音频开头和结尾的静音。",
    },
    "read-numbers": {
      label: "语音中的数字",
      description: "将数字、日期、金额和单位读作英文单词。“自动”会跳过能自行处理的模型。",
    },
    pronunciation: {
      label: "读音",
      description: "名称和单词在语音中的读法（通话除外）。有声书自己的规则优先。",
    },
    device: {
      label: "计算设备",
      description: "生成在哪里运行。“自动”会选择可用的最快设备。",
    },
    "auto-unload": {
      label: "自动卸载模型",
      description: "空闲达到此分钟数后释放显存。设为 0 则模型常驻。",
    },
    "audiocpp-mode": {
      label: "音频引擎",
      description: "“本地”使用 Mirli 管理的运行时；“外部”使用你自己的 audio.cpp。",
    },
    "models-dir": {
      label: "模型文件夹",
      description: "模型权重的存放位置。在“外部”模式下可以修改，以便共用一套权重。",
    },
    endpoints: {
      label: "自定义端点",
      description: "将生成任务发送到你运行的服务器，或用你自己的密钥发送给服务商。每个端点都会出现在模型选择器中。",
    },
    "hf-token": {
      label: "Hugging Face 令牌",
      description: "访问受限仓库时需要。只能写入，保存后不再显示。",
    },
    "hf-endpoint": {
      label: "下载镜像",
      description: "适用于无法访问 huggingface.co 的网络。留空则使用 Hugging Face。",
    },
    "llm-mode": {
      label: "提示词助手",
      description: "一个小模型，把简短的提示词改写得更具体。",
    },
    artwork: {
      label: "图像",
      description: "音乐封面和声音头像，由本地的小型图像模型绘制。",
    },
    "data-dir": {
      label: "数据目录",
      description: "当前个人资料的文件夹。用 MIRLI_DATA_DIR 设置安装根目录。",
    },
    "sounds-dir": {
      label: "音频文件夹",
      description: "生成的音频写入的位置。更改时会移动现有音频，因此生成过程中无法更改。",
    },
    "weights-dir": {
      label: "模型权重",
      description: "由所有个人资料共用，也是这里占用空间最大的部分。在“模型文件夹”中更改。",
    },
    language: {
      label: "语言",
      description: "在你选择之前跟随系统。",
    },
    "sidebar-keep": {
      label: "在 Studio 中保持侧边栏展开",
      description: "关闭时，在 Studio、音乐和 Voice Lab 页面，导航会收起为图标栏，为时间线留出宽度。",
    },
    background: {
      label: "背景",
      description:
        "面板后面的动态效果。“烟雾”从一角飘入，指针可以把它吹散；“液体”是可以搅动的暖色；“渐变”是从四角晕开的淡淡强调色；“像素”是柔和的光点网格，显示正在播放内容的频谱。“无”保留纯色背景。",
    },
    "background-reactive": {
      label: "互动背景",
      description: "背景会随指针和正在播放的内容而动。关闭后只会自行缓缓飘动。",
    },
    wyoming: {
      label: "Wyoming 服务器",
      description: "文字转语音和语音转文字。没有密码：能连接到该端口的任何设备都可以使用。",
    },
    "wyoming-lan": {
      label: "允许其他设备",
      description: "网络中的任何设备，无需密码。关闭时仅限这台电脑。",
    },
    "wyoming-port": {
      label: "端口",
      description: "1024 到 65535。",
    },
    "update-check": {
      label: "检查更新",
      description: "每天查询一次是否有新版本。",
    },
    "otel-endpoint": {
      label: "MCP 遥测",
      description: "将智能体的工具调用以 OpenTelemetry 追踪和指标的形式导出到你自己的收集器。",
    },
    "clear-hf-token": {
      label: "清除 Hugging Face 令牌",
      description: "移除已保存的令牌。重新添加之前，无法下载受限模型。",
    },
    "rerun-setup": {
      label: "重新运行首次设置",
      description: "重新走一遍模型选择。只有在未安装任何模型时才会自动打开。",
    },
  },

  page: {
    title: "设置",
    subtitle: "与你的音频一起保存在本地。更改会即时保存。",
    loadFailed: "无法加载设置",
    saveFailed: "无法保存设置",
    groupsNav: "设置分组",
    search: "搜索设置",
    jumpToGroup: "跳转到分组",
    found: { other: "{groups}中的 {count} 项设置" },
    groupCount: { other: "{count} 个分组" },
    noMatch: "没有与“{query}”匹配的设置",
    noMatchHint: "试试更短的词，例如“gpu”“文件夹”或“令牌”。",
    saved: "已保存",
    changed: "已更改",
    changedTitle: "与默认值不同",
    resetSetting: "将“{setting}”恢复为默认值",
    reset: "恢复默认值",
  },

  modes: {
    off: "关闭",
    local: "本地",
    external: "外部",
  },

  form: {
    baseUrl: "基础 URL",
    apiKeyOptional: "API 密钥（可选）",
    replaceKey: "替换已保存的密钥",
    keyNotNeeded: "大多数本地服务器不需要",
    detected: "<name>{name}</name> 已在 <url>{url}</url> 运行。",
    useIt: "使用",
  },

  home: {
    address: "地址",
  },

  sound: {
    targetLoudness: "目标响度（LUFS）",
    numbersAuto: "自动",
    numbersOn: "开启",
    numbersOff: "关闭",
  },

  output: {
    description: "Mirli 播放音频的设备。只影响试听，生成的文件不变。",
    unsupported: "此浏览器不支持选择输出设备，因此播放跟随系统默认设备。Chrome 和 Edge 支持此功能。",
    output: "输出",
    systemDefault: "系统默认",
    unnamed: "未命名的输出设备",
    refresh: "刷新设备列表",
    labelsHidden:
      "在你授予一次媒体权限之前，浏览器会隐藏设备名称。<show>显示设备名称</show>。不会录制任何内容，麦克风会立即释放。",
    permissionDenied: "权限被拒绝，设备名称将继续隐藏",
    playTest: "播放测试音",
    playing: "正在播放…",
    testHint: "1 秒的测试音，用来确认此设备确实发出声响。",
    testPlayed: "测试音已播放",
    testPlayedDetail: "此输出设备工作正常。如果没有听到，请检查音量。",
    testSilent: "此输出设备没有发出声响",
    testSilentDetail:
      "播放已开始，但没有推进：设备接收了音频，随后停止。这通常说明耳机已关机或断开连接。请选择其他输出设备。",
    testFailed: "无法播放测试音",
  },

  performance: {
    auto: "自动",
    gpuFound: "检测到 GPU：{name}",
    noGpu: "未检测到 GPU，改用 CPU。",
    runningOn: "正在 <device>{device}</device> 上运行。",
    runningOnFallback: "正在 <device>{device}</device> 上运行。请求的 {requested} 不可用，因此改用 CPU。",
    minutes: "分钟",
  },

  models: {
    using: {
      managed: {
        plain: "正在使用<b>托管运行时 {version}</b>。",
        backend: "正在使用<b>托管运行时 {version}</b>，后端为 {backend}。",
      },
      env: {
        plain: "正在使用<b>你自己的程序（MIRLI_AUDIOCPP_BIN）</b>。",
        backend: "正在使用<b>你自己的程序（MIRLI_AUDIOCPP_BIN）</b>，后端为 {backend}。",
        version: "正在使用<b>你自己的程序（MIRLI_AUDIOCPP_BIN），版本 {version}</b>。",
        versionBackend: "正在使用<b>你自己的程序（MIRLI_AUDIOCPP_BIN），版本 {version}</b>，后端为 {backend}。",
      },
      path: {
        plain: "正在使用<b>在 PATH 中找到的 audiocpp_cli</b>。",
        backend: "正在使用<b>在 PATH 中找到的 audiocpp_cli</b>，后端为 {backend}。",
        version: "正在使用<b>在 PATH 中找到的 audiocpp_cli，版本 {version}</b>。",
        versionBackend: "正在使用<b>在 PATH 中找到的 audiocpp_cli，版本 {version}</b>，后端为 {backend}。",
      },
    },
    overrideMissing:
      "未找到 audio.cpp 运行时：MIRLI_AUDIOCPP_BIN 设为 <path>{path}</path>，但该位置没有文件。请修正路径，或取消设置，让 Mirli 安装自己的副本。",
    noRuntime: "未找到 audio.cpp 运行时。首次下载模型时会自动安装，也可以现在安装。",
    versionAvailable: "{version} 可用",
    folderExternal: "指向你的 audio.cpp 模型文件夹，两个应用即可共用相同的下载。留空则恢复默认位置。",
    folderManaged: "由 Mirli 管理。将音频引擎切换为“外部”，即可与你已在运行的 audio.cpp 共用文件夹。",
    tokenSaved: "已保存令牌。",
    noToken: "未保存令牌。",
    replaceToken: "替换已保存的令牌",
    saveToken: "保存令牌",
  },

  assistant: {
    modesHint:
      "“本地”运行由 Mirli 管理的小模型；“外部”连接你自己的 OpenAI 兼容服务器（Ollama、LM Studio 等）。",
    detectedModels: {
      other: "<name>{name}</name> 已在 <url>{url}</url> 运行，已加载 {count} 个模型。",
    },
    using: "正在使用 {model}。",
    install: "在<link>模型页面</link>安装引擎和模型。",
    modelName: "模型名称",
    apiKeySaved: "API 密钥（可选）· <note>已保存密钥</note>",
    apiKeyNone: "API 密钥（可选）· <note>未保存密钥</note>",
  },

  artwork: {
    description:
      "为你生成的音乐绘制封面，为保存的声音绘制头像，由小型图像模型在本地完成。默认关闭，开启之前不会下载任何内容。分轨的乐器图标由应用自己绘制，不需要此功能。",
    mode: "模式",
    modeHint:
      "“本地”运行由 Mirli 安装的图像模型；“外部”连接你已在运行的服务器（Automatic1111、ComfyUI 的 API，或任何 OpenAI 兼容服务）。",
    detectedCheckpoints: {
      other: "<name>{name}</name> 已在 <url>{url}</url> 运行，有 {count} 个 checkpoint。",
    },
    engine: "引擎",
    engineOwnBuild: "sd-server（你自己的构建）",
    engineAbout: "stable-diffusion.cpp：单个原生程序，无需 Python。",
    installed: "已安装",
    install: "安装",
    installing: "正在安装…",
    model: "模型",
    api: "API",
    apiHint: "图像 API 不像聊天 API 那样有通用标准，因此无法根据 URL 自动识别。",
    openaiCompatible: "OpenAI 兼容",
    checkpoint: "Checkpoint（可选）",
    checkpointPlaceholder: "留空则使用当前已加载的",
    keySaved: "已保存密钥。",
    noKey: "未保存密钥。",
    auto: "自动绘制封面",
    autoHint:
      "每次渲染音乐后，将封面加入队列。默认关闭：图像模型与音频模型争用同一块显存，因此只会在音频完成后运行，绝不会抢先。",
    onDisk: "已在你的磁盘上",
    sizeAcross: { other: "{count} 个文件，共 {size}" },
    custom: "自定义",
    recommended: "推荐",
    filesNotFound: "未找到文件",
    download: "下载",
    active: "使用中",
    use: "使用",
    deleteModel: "删除 {name}",
  },

  endpoints: {
    description:
      "将生成任务发送到你已在运行的服务器（LocalAI、OpenAI 兼容的语音服务器或网关），或用你自己的密钥发送给 ElevenLabs、fal 等服务商，而不在本机运行模型。每个端点都会与本地模型一起出现在模型选择器中。",
    none: "还没有端点。",
    tasks: {
      sfx: "音效",
      music: "音乐",
      speech: "语音",
    },
    offNetwork: "外部网络",
    enable: "启用 {name}",
    disable: "停用 {name}",
    edit: "编辑 {name}",
    remove: "删除 {name}",
    removedDetail: "用它生成的音频仍保留在作品库中。",
    add: "添加端点",
    addTitle: "添加端点",
    about:
      "Mirli 将下面的请求体 POST 到该 URL，并期望返回音频，或包含音频或其链接的 JSON。WAV 可直接读取；MP3、FLAC 等格式需要本机装有 ffmpeg。",
    startFrom: "起始模板",
    pickPreset: "选择预设（可选）",
    presetGroups: {
      own: "你运行的服务器",
      hosted: "你在服务商处的账户（由其计费）",
    },
    apiDocs: "API 文档",
    billed:
      "这会使用你自己在 {host} 的账户。每次渲染都由对方向你收费，包括“测试”。Mirli 不抽成，也看不到账单。<link>对方的价格</link>",
    name: "名称",
    usedFor: "用途",
    id: "ID",
    idTaken: "已有其他端点使用此 ID。",
    idInvalid: "只能使用小写字母、数字和连字符。",
    idHint: "用它生成的音频会将模型记录为 endpoint:{id}。保存后无法更改。",
    url: "URL",
    outside:
      "<host>{host}</host> 不在这台电脑和你的本地网络内。你用于此端点的提示词、歌词和声音片段都会发送到那里，该服务保留哪些内容、如何收费由其自行决定。",
    keySaved: "已保存密钥。留空则保留原密钥。",
    keySentAs: "发送形式：{header}: {prefix}…",
    keyHeader: "密钥请求头",
    beforeKey: "密钥前缀",
    beforeKeyNothing: "无",
    bodyTemplate: "请求体模板",
    variables: "变量：结果为空的字段不会包含在请求中",
    longestClip: "最长片段（秒）",
    responsePath: "响应路径（仅 JSON）",
    responsePathPlaceholder: "响应本身就是音频时留空",
    responsePathTitle: "base64 音频或音频文件链接在 JSON 响应中的位置",
    voices: "声音",
    voicesHint: "用逗号分隔，第一个为默认值。会填入 {{voice}}。",
    showInPickers: "在模型选择器中显示",
    test: "测试",
    testedMono: "收到 {seconds} 秒音频，{khz} kHz，单声道。",
    testedChannels: {
      other: "收到 {seconds} 秒音频，{khz} kHz，{count} 个声道。",
    },
  },

  storage: {
    copyDataDir: "复制数据目录路径",
    copyFailed: "无法复制到剪贴板",
    profilesHint:
      "点击顶部栏的个人资料标签进行切换，即可让应用使用另一个作品库。下载的模型和运行时位于安装根目录，由所有个人资料共用。",
    browse: "浏览",
    soundsPickerHint: "这里是运行 Mirli 的电脑上的文件夹，音频就写入那里。如果你选择的文件夹不存在，会自动创建。",
    changeWeights: "在“模型文件夹”中更改",
  },

  folder: {
    title: "选择文件夹",
    home: "主目录",
    up: "上一级",
    upLabel: "前往上级文件夹",
    readFailed: "无法读取该文件夹",
    empty: "这里没有文件夹。可以直接选用当前文件夹，或在下方输入名称新建一个。",
    folder: "文件夹",
    notWritable: "服务器可能无法写入此处。",
    use: "使用此文件夹",
    newIn: "在 {parent} 中新建文件夹",
    usePath: "使用 {path}",
    add: "添加",
  },

  interface: {
    languageSystem: "跟随系统（{language}）",
    languagePartial: "尚未全部翻译",
    languageFailed: "无法更改语言",
    backgrounds: {
      smoke: "烟雾",
      liquid: "液体",
      gradient: "渐变",
      pixel: "像素",
      none: "无",
    },
  },

  updates: {
    title: "更新",
    automatic: "自动安装更新",
    forcedOff: "已由此服务器环境中的 MIRLI_UPDATE_CHECK=0 关闭。",
    onByDefault: "默认开启。关闭后，Mirli 不会发送任何内容。",
    sends:
      "<b>发送什么。</b>向 <code>{host}</code> 发送一个请求，包含两个值：你正在运行的版本（{version}）和你的平台，例如 <code>win32-x64</code>。没有账户、安装 ID 或 Cookie，也不涉及你的音频、提示词或文件。响应会给出最新版本号。开启时，Mirli 还会每 15 分钟查询一次项目的 GitHub 星标数，用于顶部栏的星标按钮；该请求不携带任何信息，也不计入统计。",
    keeps:
      "<b>项目保留什么。</b>按版本和平台统计的每日数量，让我们大致了解有多少份 Mirli 在运行、分别是哪些版本。与任何网络请求一样，服务器能看到你的 IP 地址，但不会存储。同一天内重启不会再次发送请求。",
    available: "Mirli {latest} 可用。你当前的版本是 {current}。",
    seeChanges: "查看更新内容",
    latest: "你使用的是最新版本（{current}）。",
    failed: "上次检查未成功。",
    never: "尚未检查。",
    checked: "上次检查：{when}。",
    checkNow: "立即检查",
    checking: "正在检查…",
  },

  telemetry: {
    endpoint: "OTLP/HTTP 收集器端点",
    about:
      "追踪发送到 <code>/v1/traces</code>，指标发送到 <code>/v1/metrics</code>（Jaeger、Tempo、Honeycomb 和 OTel Collector 都支持）。调用日志本身在<link>智能体</link>页面。",
    exporting: "正在导出到 <code>{endpoint}</code>",
    exportingEnv: "正在导出到 <code>{endpoint}</code>（来自 OTEL_EXPORTER_OTLP_ENDPOINT）",
    off: "未导出。设置端点即可开启。",
    envWins: "服务器环境中已设置 OTEL_EXPORTER_OTLP_ENDPOINT，其优先级高于此字段。",
  },

  danger: {
    tokenCleared: "已清除 Hugging Face 令牌",
    tokenClearedDetail: "重新保存令牌之前，从受限仓库下载会失败。",
    tokenClearFailed: "无法清除令牌",
    setupWillRun: "将重新运行首次设置",
    setupWillRunDetail: "只有在未安装任何模型时才会自动打开。",
    clearToken: "清除令牌",
    runSetup: "重新运行首次设置",
    completed: "完成于 {date}。",
    notCompleted: "尚未完成。",
  },
};

export default settings;

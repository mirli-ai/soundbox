import type { Messages } from "../en";

const developers: Messages["developers"] = {
  seo: {
    title: "Mirli للمطورين ووكلاء الذكاء الاصطناعي: خادم MCP وواجهة HTTP API والتثبيت",
    description:
      "كل ما يحتاجه وكيل الذكاء الاصطناعي لتثبيت Mirli وتشغيله في صفحة واحدة: التثبيت على سطح المكتب وعبر Docker ومن المصدر، وإعداد MCP لـClaude Code و Cursor و VS Code و Codex، وكل أدوات MCP، وواجهة HTTP API مع curl، ومتغيرات البيئة وحدود العتاد.",
  },
  hero: {
    eyebrow: "المطورون · لوكلاء الذكاء الاصطناعي",
    title: "كل ما يحتاجه الوكيل لتشغيل Mirli",
    summary:
      "Mirli تطبيق مجاني ومفتوح المصدر (MIT) يولّد المؤثرات الصوتية والموسيقى والكلام والأصوات المستنسخة على جهازك من نماذج مفتوحة الأوزان. يجري الاستدلال محليًا عبر محرك audio.cpp على واجهة خلفية NVIDIA أو Apple أو CPU، فلا حساب ولا مفتاح API ولا تكلفة لكل عملية توليد. وعملية خادم محلية واحدة تخدم واجهة سطح المكتب والويب، وواجهة HTTP API، وخادم MCP، كلها على 127.0.0.1:17494، وكل نتيجة ملف WAV على القرص بمسار مطلق.",
    identifiers:
      "بعض المعرّفات احتفظت بالاسم القديم، وهي ما تكتبه: أدوات MCP هي <code>soundbox.*</code>، وواجهة سطر الأوامر <code>soundbox</code>، والصورة <code>{image}</code>. متغيرات البيئة هي <code>MIRLI_*</code>، والأسماء القديمة <code>SOUNDBOX_*</code> ما زالت تعمل، وهي الوحيدة التي يقرؤها الإصدار 0.5.0 وما قبله. الإصدار {version}.",
    connect: "اربط خادم MCP",
    markdown: "هذه الصفحة بصيغة Markdown",
  },
  facts: [
    { label: "الخادم" },
    { label: "نقطة نهاية MCP", value: "`{url}` (Streamable HTTP)" },
    { label: "فحص الحالة" },
    {
      label: "المصادقة",
      value:
        "لا شيء افتراضيًا، فالخادم مرتبط بواجهة الاسترجاع المحلية (loopback). اضبط `MIRLI_API_TOKEN` لاشتراط `Authorization: Bearer <token>`.",
    },
    { label: "المخرجات", value: "ملفات WAV على القرص المحلي، تُعاد كمسارات مطلقة" },
    { label: "الترخيص", value: "MIT (للتطبيق). ولكل نموذج ترخيصه الخاص." },
    { label: "صورة Docker", value: "`{image}:latest` (amd64)، و`:cuda` لـNVIDIA" },
    { label: "المصدر" },
  ],
  nav: {
    label: "في هذه الصفحة",
  },
  sections: {
    install: "التثبيت",
    connect: "ربط خادم MCP",
    tools: "أدوات MCP ({count})",
    api: "واجهة HTTP API",
    env: "متغيرات البيئة",
    limits: "العتاد والحدود",
    docs: "الوثائق الكاملة",
  },
  copy: {
    step: "نسخ: {title}",
    config: "انسخ إعدادات {client}",
    configFile: "انسخ ملف إعدادات {client}",
  },
  install: {
    intro:
      "ثلاث طرق للبدء، وكلها تنتهي بالخادم نفسه على 127.0.0.1:17494، وهو أيضًا خادم MCP.",
    paths: {
      desktop: {
        title: "تطبيق سطح المكتب (Windows، macOS)",
        when: "جهاز شخصي يعمل بنظام Windows 10/11 x64 أو macOS (Apple silicon أو Intel).",
        steps: [
          "نزّل المثبّت المناسب للجهاز من https://mirli.app/download/ (أحدث إصدار على GitHub: `x64-setup.exe` أو `aarch64.dmg` أو `x64.dmg`) وشغّله. يحمل التطبيق Node والخادم الخاصين به.",
          "مثبّت Windows غير موقّع رقميًا بعد، لذا يُظهر تشغيله الأول SmartScreen. لا يستطيع الوكيل تجاوز ذلك بالنقر، فاطلب من الشخص تأكيده. أما تطبيق macOS فموقّع وموثّق.",
          "والتطبيق مفتوح، يستجيب الخادم على `127.0.0.1:17494`:",
        ],
      },
      docker: {
        title: "Docker (خادم Linux، أو NAS، أو GPU مستأجر)",
        when: "جهاز بلا واجهة رسومية. الخادم وواجهة الويب في حاوية واحدة، بلا تطبيق سطح مكتب. الصور الجاهزة لـamd64 فقط.",
        steps: [
          "صورة CPU، والمنفذ منشور على واجهة الاسترجاع المحلية فقط:",
          "GPU من NVIDIA (يتطلب NVIDIA Container Toolkit وبرنامج تشغيل يدعم CUDA 12.9، أي الإصدار 575 أو أحدث على GeForce):",
          "بيئة تشغيل audio.cpp موجودة مسبقًا في الصورة. اسحب نموذجًا داخل الحاوية:",
          "كل إصدار موسوم أيضًا برقمه (`:vX.Y.Z`، `:vX.Y.Z-cuda`). لا مصادقة ما لم يُضبط `MIRLI_API_TOKEN`، فلا تنشر `0.0.0.0:17494` أبدًا دون رمز أو خادم وسيط يتحقق من الهوية. والوصول إلى `/mcp` بأي اسم غير localhost يتطلب إضافة ذلك الاسم إلى `MIRLI_ALLOWED_HOSTS`.",
        ],
      },
      source: {
        title: "من المصدر (Linux، أو أي نظام)",
        when: "أجهزة Linux المكتبية، أو التطوير، أو arm64. يتطلب Node 22.12+ و git. وواجهة سطر الأوامر غير منشورة على npm.",
        steps: [
          "انسخ المستودع، وابنِه، وثبّت بيئة تشغيل audio.cpp لهذا الجهاز، وشغّل الخادم:",
          "يشغّل `npx mirli` الخادم على المنفذ 17494 ويخدم تطبيق الويب على العنوان نفسه. ويسرد `npx mirli --help` الأوامر الفرعية.",
        ],
      },
    },
    rulesTitle: "قواعد للوكيل الذي يثبّت Mirli",
    rules: [
      "افحص العتاد أولًا. يُبلغ `GET /api/health` عن `device` (`cuda` أو `metal` أو `cpu`) و`gpu_name` و`vram_total_mb` و`vram_free_mb`.",
      "اذكر تكلفة كل نموذج قبل تنزيله: يعطي `GET /api/models` القيم `vram_estimate_mb` و`license.name` و`license.commercial` (`yes` أو `conditional` أو `no`). وانتظر الموافقة.",
      "لا تقبل ترخيص نموذج أبدًا نيابةً عن الشخص.",
      "أعد استخدام الأوزان المثبّتة مسبقًا، فهي موجودة في `~/.mirli/models` وتتشاركها كل الملفات الشخصية.",
      "لا تغيّر إعدادات الشبكة أو جدار الحماية. الخادم مرتبط بواجهة الاسترجاع المحلية ولا يحتاج إلى فتح أي شيء.",
    ],
    walkthrough: "الدليل الكامل: <link>docs/INSTALL-AGENT.md</link>.",
  },
  connect: {
    intro:
      "نقطة نهاية واحدة، <code>{url}</code>، عبر Streamable HTTP، بلا مفتاح افتراضيًا. ويجب أن يكون التطبيق أو خادم <code>soundbox</code> قيد التشغيل.",
    orIn: "أو في {where}:",
    source: "الصياغة مأخوذة من <docs>وثائق {client}</docs>.",
    clients: {
      "claude-code": {
        where: "شغّل في الطرفية",
        note: 'أضف `--scope user` لإتاحته في كل مشروع. ومع رمز وصول، أضف `--header "Authorization: Bearer <token>"`.',
      },
      cursor: {
        where: "`~/.cursor/mcp.json` (لكل المشاريع) أو `.cursor/mcp.json` (لمشروع واحد)",
        install: "أضِف إلى Cursor",
      },
      vscode: {
        where: "شغّل في الطرفية",
        file: "`.vscode/mcp.json`",
        install: "أضِف إلى VS Code",
      },
      codex: {
        where: "شغّل في الطرفية",
        file: "`~/.codex/config.toml`",
      },
      gemini: {
        where: "شغّل في الطرفية",
        file: "`~/.gemini/settings.json` (`httpUrl` تعني Streamable HTTP، أما `url` فتعني SSE)",
      },
      zed: {
        where: "ملف `settings.json` الخاص بـZed",
      },
      stdio: {
        where: "`claude_desktop_config.json`، أو ملف إعدادات MCP الخاص بالعميل",
        note: "يقبل ملف إعدادات Claude Desktop خوادم stdio، وموصلاته المخصصة تتصل من سحابة Anthropic التي لا تستطيع الوصول إلى 127.0.0.1. يمرّر جسر stdio الطلبات إلى الخادم العامل ولا يحمّل أي نماذج. ويتطلب نسخة من المصدر بعد `npm run build` ومسارًا مطلقًا، ويغطي ست أدوات: `generate` و`enhance_prompt` و`list_models` و`list_sounds` و`get_sound` و`delete_sound`. استخدم HTTP لبقية الأدوات. ويوجّهه `MIRLI_URL` و`MIRLI_API_TOKEN` إلى خادم آخر.",
      },
    },
    notes: [
      "يعمل خادم MCP داخل عملية Mirli الرئيسية. لا توجد خدمة خلفية منفصلة: إن كان التطبيق أو خادم `soundbox` يعمل، فالأدوات موجودة، وإلا يفشل الاتصال.",
      "لا ينتهي العنوان بشرطة مائلة.",
      "اسم الخادم في الإعدادات أعلاه (`soundbox`) تسمية من جهة العميل، أما أسماء الأدوات فهي `soundbox.*` أيًا كان ما تسميه.",
      "التوليد متسلسل: GPU واحد، ومهمة واحدة في كل مرة. والاستدعاءات المتوازية تنتظر في طابور. استخدم `variations` لعدة نسخ من فكرة واحدة.",
      "تبقى استدعاءات الأدوات معلّقة حتى يصبح الصوت على القرص، ثم تعيد مسارات ملفات مطلقة، فلا معرّف مهمة لمتابعته عبر MCP.",
      "التراخيص لكل نموذج. تُبلغ `mirli.list_models` عن `commercial_use` بقيمة yes أو conditional أو no، فتحقق منها قبل التوليد لعمل تجاري.",
      "تأتي مع الخادم مهارات اختيارية للوكلاء: ينسخها `mirli skills install` إلى `~/.claude/skills/` (و`--target cursor` ينسخها إلى `~/.cursor/skills/`).",
    ],
  },
  tools: {
    intro:
      "تُقرأ من شيفرة الخادم المصدرية وقت البناء، فهذه القائمة هي ما يسجّله الخادم فعلًا. والأوصاف هي التي يرسلها الخادم إلى النموذج. تشير <code>?</code> إلى وسيط اختياري. والشرح المجمّع موجود في <reference>مرجع MCP</reference>.",
    noArgs: "بلا وسائط.",
  },
  api: {
    intro:
      "الخادم نفسه، دون MCP. مفيد من السكربتات ومحركات الألعاب وأي شيء ليس عميل MCP.",
    rules: [
      "العنوان الأساسي `http://127.0.0.1:17494`، و JSON للإدخال والإخراج.",
      "يجب أن تكون قيمة ترويسة `Host` هي `localhost` أو `127.0.0.1` أو `[::1]` (أو اسمًا في `MIRLI_ALLOWED_HOSTS`)، وأي قيمة أخرى تعطي `403`. هذا يمنع هجمات DNS rebinding.",
      "طلبات `POST` و`PUT` و`PATCH` و`DELETE` تحت `/api/` تحتاج إلى `Content-Type: application/json` (أو نوع صوت خام عند الرفع) أو ترويسة `X-Soundbox`، وإلا تحصل على `403`.",
      "عند ضبط `MIRLI_API_TOKEN`، تحتاج `/api/*` و`/v1/*` و`/mcp` و`/files` و`/artwork` إلى `Authorization: Bearer <token>`، ويبقى `GET /api/health` مفتوحًا.",
    ],
    examples: [
      {
        title: "هل يعمل، وعلى أي عتاد؟",
        text: "الإصدار، و`device` (`cuda` أو `metal` أو `cpu`)، واسم GPU، و VRAM، والنموذج المحمّل، وطول الطابور. يبقى مفتوحًا حتى عند ضبط رمز.",
      },
      {
        title: "ما النماذج الموجودة؟",
        text: "كل نموذج مفعّل مع `status` (`installed`، `loaded`، …)، والترخيص، و`max_duration_s` و`vram_estimate_mb`.",
      },
      {
        title: "نزّل نموذجًا",
        text: "يعيد `202 { job_id }`. وطلب POST بلا جسم JSON يحتاج إلى ترويسة `X-Soundbox`.",
      },
      {
        title: "ولّد واستلم ملف WAV في استدعاء واحد",
        text: "يشغّل `POST /api/render` مهمة واحدة، وينتظر، ويجيب بـ`200 audio/wav`. والجسم هو جسم `/api/generate` أو `/api/speak`. ويعيد `400` عند إدخال خاطئ، و`429` عند امتلاء الطابور.",
      },
      {
        title: "ضع توليدًا في الطابور وتابع المهمة",
        text: "يعيد `POST /api/generate` القيمة `202 { job_id }`. استعلم من `GET /api/jobs/{id}` (أو `GET /api/jobs/{id}/events` للأحداث المرسلة من الخادم) حتى تصبح `status` هي `done`، ثم اقرأ `result.sounds`.",
      },
      {
        title: "ابحث عن صوت وملفه",
        text: "يبحث `GET /api/sounds` في المكتبة، ويحمل كل صوت `path` (مطلق) و`duration_s`.",
      },
      {
        title: "ابثّ الكلام أثناء توليده",
        text: 'يرسل `POST /api/speak/stream` أحداثًا من الخادم تحمل PCM بعمق 16 بت بترميز base64، أو PCM خامًا مع `format: "pcm"`. وهو ليس مهمة: يحجز GPU، ولا يدخل الطابور أبدًا (`409` عند الانشغال)، وإغلاق الاتصال يلغيه.',
      },
    ],
    reference: "كل مسار، مع أجسام الطلبات والردود: <link>مرجع HTTP API</link>.",
  },
  env: {
    intro: "تُقرأ وقت البناء من الجدول في <link>صفحة متغيرات البيئة</link>.",
  },
  limits: [
    { label: "GPU من NVIDIA", value: "CUDA. تكفي بضعة غيغابايتات من VRAM للنماذج المتحقق منها، ويحتاج MiniMax Music 3 إلى نحو 10 GB." },
    { label: "Apple silicon", value: "Metal، مع مثبّتات لـApple silicon و Intel." },
    {
      label: "GPU من AMD أو Intel",
      value: "يعمل على CPU ما لم يُضبط `MIRLI_AUDIOCPP_BACKEND=vulkan`. ولم يُؤكَّد Vulkan بعد على النماذج المتحقق منها.",
    },
    { label: "بلا GPU", value: "يعمل، لكن ببطء: المقطع الذي يستغرق ثواني على GPU يستغرق دقائق على CPU." },
    { label: "القرص", value: "أوزان كل نموذج بين غيغابايت واحد وعشرة غيغابايتات، في `~/.mirli/models`." },
    { label: "طول المقطع", value: "`duration_s` من 0.5 إلى 300، مقيّدًا بالحد `max_duration_s` الخاص بكل نموذج (انظر `mirli.list_models`)." },
    { label: "التزامن", value: "مهمة واحدة في كل مرة على GPU واحد، والبقية تنتظر في الطابور. والبث لا يدخل الطابور أبدًا ويجيب بـ`409` حين يكون GPU مشغولًا." },
    { label: "التوليد الطويل", value: "يُبقي `/api/render` الطلب مفتوحًا. وخلف خادم وسيط بمهلة نحو 100 ثانية، استخدم `/api/generate` وتابع المهمة." },
    { label: "الأنظمة", value: "مثبّتات سطح المكتب لـWindows 10/11 x64 و macOS و Linux x64 (AppImage و ‎.deb). ويعمل Linux arm64 من المصدر أو عبر Docker. صور Docker لمعمارية amd64 فقط." },
  ],
  docs: {
    items: [
      { label: "التثبيت باستخدام وكيل برمجة", blurb: "دليل خطوة بخطوة مكتوب للوكيل." },
      { label: "التثبيت", blurb: "واجهة سطر الأوامر، وواجهات audio.cpp الخلفية، والنماذج، و Docker، ورموز الوصول، وكل متغيرات البيئة." },
      { label: "مرجع MCP", blurb: "كل أداة مع وسائطها، وجسر stdio، والقياس عن بُعد، والمهارات." },
      { label: "HTTP API", blurb: "كل مسار، وقواعد الطلبات، وأشكال المهام والنماذج." },
      { label: "بث الكلام", blurb: "بث الكلام عبر SSE و PCM الخام، مع أمثلة للعملاء." },
      { label: "audio.cpp", blurb: "المحرك الأصلي، وواجهاته الخلفية، وكيفية اختيار إحداها." },
      { label: "النماذج", blurb: "كل نموذج يشغّله، مع ترخيصه." },
    ],
    filesTitle: "ملفات قابلة للقراءة آليًا",
    files: [
      "المحتوى نفسه، بصيغة Markdown عادية.",
      "خريطة منتقاة للموقع موجهة للنماذج اللغوية (llmstxt.org).",
      "هذه الصفحة مع وثائق MCP والـAPI والتثبيت في ملف واحد.",
      "مُدخل الخادم في MCP Registry.",
      "كيفية بناء الشيفرة واختبارها وتغييرها، لوكلاء البرمجة.",
    ],
  },
};

export default developers;

<div align="center">

# Mirli

**بديل مجاني ومفتوح المصدر يعمل محليًا لـElevenLabs و Suno.**

تطبيق لتوليد المؤثرات الصوتية والموسيقى والأغاني بالذكاء الاصطناعي، ولتحويل النص إلى كلام
واستنساخ الصوت، يشغّل نماذج مفتوحة الأوزان على حاسوبك. رتّب كل شيء
على خط زمني متعدد المسارات، أو ابثّ الكلام إلى لعبة أو وكيل محادثة، أو دع
Claude Code أو Cursor أو أي وكيل MCP يتولى القيادة. بلا حساب ولا رصيد، ويعمل
دون اتصال. مرخّص بموجب MIT.

[التنزيل](#التنزيل) · [الميزات](#الميزات) · [للوكلاء](#للوكلاء) · [النماذج](#النماذج) · [الوثائق](#الوثائق) · [الموقع](https://mirli.app/ar/) · [Patreon](https://patreon.com/soundboxai)

[English](../../README.md) · [Español](README.es.md) · [Deutsch](README.de.md) · [Português (Brasil)](README.pt-br.md) · [简体中文](README.zh-cn.md) · [Français](README.fr.md) · **العربية** · [日本語](README.ja.md) · [한국어](README.ko.md) · [Türkçe](README.tr.md) · [Bahasa Indonesia](README.id.md) · [Tiếng Việt](README.vi.md) · [Polski](README.pl.md)

[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-mirli-ai-soundbox-07cf9153/badge.svg)](https://www.tensorblock.co/mcp/servers/github-mirli-ai-soundbox-07cf9153)

[![أحدث إصدار](https://img.shields.io/github/v/release/mirli-ai/soundbox?label=release)](https://github.com/mirli-ai/soundbox/releases/latest)
[![ترخيص MIT](https://img.shields.io/badge/licence-MIT-2ea44f)](../../LICENSE)
[![خادم MCP](https://img.shields.io/badge/MCP-27%20tools-6b4fbb)](../../docs/MCP.md)
[![Patreon](https://img.shields.io/badge/Patreon-support-f96854?logo=patreon&logoColor=white)](https://patreon.com/soundboxai)

<img src="../../site/public/product/app-studio.webp" alt="استوديو Mirli: سيناريو موزّع على ثلاثة أصوات فوق خط زمني فيه سرد وحوار وخلفية موسيقية وأجواء محيطة ومؤثرات صوتية على خمسة مسارات، والمكتبة بجانبه" width="880">

</div>

> كان اسم Mirli سابقًا Soundbox، وما زال المستودع يحمل ذلك الاسم. الأمر هو
> `mirli` وأدوات MCP هي `mirli.*`، والأمر القديم `soundbox` وأسماء الأدوات
> `soundbox.*` ما زالت تعمل.
> متغيرات البيئة هي `MIRLI_*`، والأسماء القديمة `SOUNDBOX_*` ما زالت تعمل.

## الميزات

**المؤثرات الصوتية والأجواء المحيطة.** اكتب المادة والحركة والمكان، واحصل على
مؤثرات فولي ومؤثرات ألعاب وأصوات واجهات وحلقات أجواء محيطة متصلة بلا فواصل، كلها ملفات WAV.
[استمع إلى العينات](https://mirli.app/ar/sfx/) · [دليل كتابة الأوصاف](../../docs/GENERATING.md)

**الموسيقى والأغاني.** مقطوعات آلية وحلقات من وصف للأسلوب، أو أغانٍ كاملة
بغناء من ورقة كلمات. أطِل مقطوعة، أو أعد أداءها بأسلوب آخر، أو أعد رسم
جزء منها. [استمع إلى المقطوعات](https://mirli.app/ar/music/)

**تحويل النص إلى كلام واستنساخ الصوت.** 45 نموذجًا للكلام، من Kokoro إلى
Chatterbox و IndexTTS 2 و Fish Audio S2 Pro. استنسخ صوتًا من خمسة مقاطع
كحد أقصى، مسجّلة أو مرفوعة، واحفظه في Voice Lab لتعيد استخدامه في أي مكان.
وتحويل الصوت يحوّل تسجيلًا واحدًا إلى صوت آخر.

**بث الكلام.** يرسل `POST /api/speak/stream` الصوت بينما لا يزال السطر
قيد التوليد، كأحداث مرسلة من الخادم أو PCM خام بعمق 16 بت، لحوارات الألعاب
ووكلاء المحادثة الحية. يُخرج VoxCPM2 أول صوت في نحو 0.2
ثانية على RTX 5080. [وثائق البث](../../docs/STREAMING.md)

**فصل المكوّنات.** افصل أي مقطوعة إلى غناء وطبول وباص وبقية الأصوات باستخدام
نماذج HTDemucs أو RoFormer.

**استوديو متعدد المسارات.** خط زمني مع رفوف مؤثرات و MIDI ومحرر نوتات (piano roll)،
ومزج نهائي وتصدير. الصق سيناريو، وأسند الأصوات المحفوظة إلى سطوره، وضع
الموسيقى والأجواء المحيطة والمؤثرات تحته.
[وثائق الاستوديو](../../docs/STUDIO.md)

**الوكلاء و MCP والـAPI.** خادم MCP يضم 27 أداة لـClaude Code و Cursor
وعملاء آخرين، وثلاث مهارات للوكلاء منها مهارة تصمم أصوات لعبة كاملة، وواجهة
HTTP API محلية، ومسارات `/v1/audio/speech` و
`/v1/audio/transcriptions` متوافقة مع OpenAI.

**ملكك، على جهازك.** 67 نموذجًا في الكتالوج، أربعة منها متحقق منها ومفعّلة
افتراضيًا، ويُعرض ترخيص كل منها قبل التنزيل. كل شيء محفوظ في ملف
SQLite واحد ومجلد من ملفات WAV داخل `~/.mirli`. والملفات الشخصية تحفظ مكتبة
منفصلة لكل لعبة أو عميل. وإن أردت نموذجًا مستضافًا أيضًا، فاستخدم مفتاحك الخاص لـElevenLabs أو fal
عبر نقاط نهاية مخصصة.

<picture>
  <source media="(prefers-color-scheme: light)" srcset="site/public/product/app-dashboard-light.webp">
  <img src="../../site/public/product/app-dashboard.webp" alt="لوحة Mirli الرئيسية: شريط جانبي من الأيقونات، واختصارات Studio و Music و SFX، ورف من بطاقات الوسوم، وقائمة بالأصوات الأخيرة مع شارات التراخيص والنماذج والمدد" width="880">
</picture>

<details>
<summary><b>مزيد من لقطات الشاشة</b> · المكتبة، والموسيقى، والمؤثرات الصوتية، والنماذج، والتفاصيل، والأصوات</summary>
<br>

| | |
|---|---|
| <img src="../../site/public/product/app-library.webp" alt="المكتبة (Library): تبويبات حسب النوع، ومربع بحث مع أزرار تصفية، والموسيقى والمؤثرات الصوتية والكلام في قائمة واحدة مع وسومها وترخيصها ونموذجها، ومشغّل في الأسفل يعرض Low Tide"> | <img src="../../site/public/product/app-music.webp" alt="صفحة Music: لوحة الإنشاء مع النموذج ومفتاح الكلمات والأنماط وسرعة الإيقاع، بجانب سبع مقطوعات مع ترخيصها ونموذجها ومدتها، واللحن الرئيسي في المشغّل"> |
| **المكتبة.** كل مقطع في قائمة واحدة، والمشغّل في الأسفل. | **الموسيقى.** لوحة الإنشاء بجانب المقطوعات التي صنعتها. |
| <img src="../../site/public/product/app-sfx.webp" alt="صفحة SFX: مربع الوصف مع المدة وعدد النسخ والبذرة والخطوات و CFG، بجانب عشرة مؤثرات صوتية من نموذجين مع شارات تراخيصها ومددها"> | <img src="../../site/public/product/app-models.webp" alt="صفحة Models: الحزم Fast و Balanced و Quality و Max، كل منها تسمّي نموذجًا واحدًا للمؤثرات الصوتية والموسيقى والصوت مع حجمه"> |
| **المؤثرات الصوتية.** صِفه، وحدد مدته، وولّده. | **النماذج.** أربع حزم، أو اختر النماذج واحدًا تلو الآخر. |
| <img src="../../site/public/product/app-details.webp" alt="لوحة التفاصيل على يمين المكتبة: شكل موجي لمقطع Rain on tin roof مع أدوات القص، وإعدادات توليده: النموذج والوصف والبذرة والخطوات والمدة"> | <img src="../../site/public/product/app-voice-lab.webp" alt="Voice Lab: خمسة أصوات في بطاقات وفي جدول مع نوع كل منها ونموذجه وعدد قراءاته"> |
| **التفاصيل.** الشكل الموجي، والتعديلات، والإعدادات الدقيقة التي صنعته. | **Voice Lab.** أصواتك، المستنسخة أو المدمجة، وكم قرأ كل منها. |
| <img src="../../site/public/product/app-voice-new.webp" alt="إنشاء صوت: ثلاث بطاقات، الاستنساخ من مقاطع، وصوت مدمج من نموذج، واستيراد ملف صوت"> | <img src="../../site/public/product/app-voice-clone.webp" alt="استنساخ صوت: منطقة لرفع أو تسجيل ما يصل إلى خمسة مقاطع، ومؤقّت للمقطع، وحقول للاسم والنموذج والملاحظات"> |
| **صوت جديد.** استنسخه، أو اختر صوتًا مدمجًا، أو استورد واحدًا. | **الاستنساخ.** ما يصل إلى خمسة مقاطع لمتحدث واحد، مسجّلة أو مرفوعة. |

</details>

## التنزيل

تختار [صفحة التنزيل](https://mirli.app/ar/download/) المثبّت المناسب لنظامك. أو نزّله مباشرة:

| النظام | المثبّت |
|---|---|
| **Windows** 10 و 11 (x64) | [`Mirli_x.y.z_x64-setup.exe`](https://mirli.app/ar/download/) |
| **macOS**، Apple silicon | [`Mirli_x.y.z_aarch64.dmg`](https://mirli.app/ar/download/) |
| **macOS**، Intel | [`Mirli_x.y.z_x64.dmg`](https://mirli.app/ar/download/) |
| **Linux** x64 (glibc 2.35+) | [`Mirli_x.y.z_amd64.AppImage` أو `.deb`](https://github.com/mirli-ai/soundbox/releases/latest) |

يحمل المثبّت بيئة التشغيل الخاصة به. الإصدارات غير موقّعة بعد، لذا يطلب منك
التشغيل الأول التأكيد ([أين](../../docs/DESKTOP.md#installation)). افتح
SFX، وصِف المادة والحركة والمكان، ثم ولّد: يُنزَّل أول نموذج عندما
تختاره، ويُعرض ترخيصه أولًا.

| العتاد | ما تتوقعه |
|---|---|
| GPU من NVIDIA (Windows، Linux) | CUDA. تكفي بضعة غيغابايتات من VRAM للنماذج المتحقق منها، ويحتاج MiniMax Music 3 إلى نحو 10 GB. |
| GPU من AMD أو Intel | يعمل على CPU ما لم تضبط `MIRLI_AUDIOCPP_BACKEND=vulkan` ([كيف](../../docs/AUDIOCPP-BINARY.md#choose-a-backend)). لم يُؤكَّد Vulkan بعد على النماذج المتحقق منها، ونرحب بتقاريركم. |
| Apple silicon | Metal. |
| بلا GPU مخصص | يعمل، لكن ببطء. المقطع الذي يستغرق ثواني على GPU يستغرق دقائق على CPU. |

التشغيل عبر Docker ومن المصدر (بما في ذلك Linux arm64) مشروح في [التشغيل من المصدر](#التشغيل-من-المصدر).

### التثبيت عبر وصف نصي

الصق هذا في Claude Code أو Cursor أو Codex:

```text
ثبّت Mirli على هذا الجهاز وتأكد من أنه يعمل، باتباع
https://github.com/mirli-ai/soundbox/blob/main/docs/INSTALL-AGENT.md
```

يطلب الدليل من الوكيل أن يفحص GPU و VRAM أولًا، وأن يعرض عليك حجم كل
نموذج وترخيصه قبل تنزيله، وألا يقبل أبدًا ترخيصًا غير تجاري نيابةً عنك،
وأن ينهي العمل بتوليد صوت واحد وإخبارك بمكان ملف WAV.

## للوكلاء

شغّل Mirli، ثم أضفه إلى عميلك.

```bash
claude mcp add --transport http mirli http://127.0.0.1:17494/mcp
```

يقبل Cursor وعملاء MCP الآخرون `{ "type": "http", "url": "http://127.0.0.1:17494/mcp" }`.
ثم اطلب مثلًا: «أضف صوت صفق باب وصوت التقاط عملة إلى هذه اللعبة»، «اقرأ هذه السطور
الثلاثة بصوتي شخصيتين»، «اكتب حلقة مدتها 20 ثانية لشاشة التحميل». يحصل الوكيل
على 27 أداة للأصوات والكلام والقصص متعددة المسارات والاستوديو المفتوح لديك، وثلاث مهارات:
`soundbox-sfx` و `soundbox-sound-pass` و `soundbox-voice-story`. كل الأدوات
وجسر stdio والمهارات موثقة في [docs/MCP.md](../../docs/MCP.md).

<img src="../../site/public/product/app-agents.webp" alt="صفحة Agents: أعداد الاستدعاءات لليوم، وعنوان MCP وأمر Claude Code الجاهز للنسخ، وثلاثة وكلاء اتصلوا" width="880">

## النماذج

كل نموذج يعمل عبر [audio.cpp](../../docs/AUDIOCPP.md)، وهو بيئة تشغيل أصلية، فلا
حاجة لإعداد Python. النماذج المتحقق منها بالكامل والمفعّلة افتراضيًا:

| النموذج | مناسب لـ | الترخيص | الاستخدام التجاري |
|---|---|---|---|
| **Stable Audio 3.0 SFX** | المؤثرات الصوتية، فولي، الأجواء المحيطة | Stability AI Community | ⚠️ لإيرادات دون 1 مليون دولار |
| **Stable Audio 3.0 Small Music** | الموسيقى الآلية، الحلقات | Stability AI Community | ⚠️ لإيرادات دون 1 مليون دولار |
| **ACE-Step 1.5 Turbo** | أغانٍ بكلمات، والإطالة وإعادة الأداء وإعادة الرسم | MIT | ✅ نعم |
| **MiniMax Music 3** | أغانٍ بكلمات، ويحتاج نحو 10 GB من VRAM | MiniMax-Music3 Community | ⚠️ مشروط |

<details>
<summary><b>63 نموذجًا آخر في الكتالوج</b> · 45 لتحويل النص إلى كلام، و6 للموسيقى، و2 للمؤثرات الصوتية، و4 لفصل المكوّنات، و5 لتحويل الصوت، و1 لتحويل الكلام إلى نص</summary>
<br>

| النوع | العدد | يشمل |
|---|---|---|
| تحويل النص إلى كلام | 45 | Chatterbox و Fish Audio S2 Pro و IndexTTS 2 و VibeVoice و Higgs Audio v3 و Qwen3-TTS و CosyVoice 3 و Kokoro وغيرها، وعدة منها تستنسخ من مقطع مرجعي |
| الموسيقى | 6 | ACE-Step 1.5 Base و XL، و Stable Audio 3.0 Medium، و HeartMuLa، و MiniMax H3 |
| المؤثرات الصوتية | 2 | MiDashengLM-Gen، ControlFoley |
| فصل المكوّنات | 4 | HTDemucs (بأربعة مكوّنات وستة)، BS-RoFormer، Mel-Band RoFormer |
| تحويل الصوت | 5 | RVC، Seed-VC (نموذجان)، MioCodec، MeanVC2 |
| تحويل الكلام إلى نص | 1 | Qwen3-ASR |

شُغّلت أيضًا VibeVoice 1.5B و MiDashengLM-Gen و HTDemucs 6-stem و Chatterbox Turbo
بالكامل، أما البقية فمعلَّمة بأنها غير متحقق منها حتى يرسل أحدٌ تقريرًا. والنماذج
الـ19 المضافة في أكتوبر 2026 تحتاج إلى audio.cpp 0.9.2 أو أحدث
(يجلب `mirli model install audiocpp` أحدث إصدار).

</details>

أي نموذج تعذّر التثبت من ترخيصه يُعامل على أنه غير تجاري.
هذا ملخص وليس استشارة قانونية: اقرأ كل ترخيص قبل أن تنشر ما صنعه
النموذج.

## مقارنة بخدمة مستضافة

| | مستضافة (ElevenLabs و Suno وما شابه) | Mirli |
|---|---|---|
| تعمل على | وحدات GPU لديهم | جهازك |
| التكلفة | اشتراك أو رصيد | كهرباؤك |
| الحساب | مطلوب | لا يوجد |
| النماذج | مغلقة ومضبوطة ومتسقة | أوزان مفتوحة، وتتفاوت الجودة حسب النموذج |
| حقوق المخرجات | شروط الخدمة لديهم | ترخيص النموذج الذي صنعها، معروض مسبقًا |
| دون اتصال | لا | نعم، بعد تنزيل الأوزان |
| الوكلاء | HTTP API | HTTP API وخادم MCP |
| الشيفرة المصدرية | مغلقة | MIT |

## التشغيل من المصدر

<details>
<summary><b>Node و Docker وواجهة HTTP API</b></summary>
<br>

يتطلب Node 22.12 أو أحدث. بلا Python وبلا CUDA toolkit.

```bash
git clone https://github.com/mirli-ai/soundbox
cd soundbox
npm install
npm run dev
```

يشغّل هذا الخادم على المنفذ 17494 والواجهة على <http://localhost:5174>.
ويشغّل `npm run dev:mock` الواجهة بلا GPU وبلا خادم (انظر [CONTRIBUTING.md](../../CONTRIBUTING.md)).

**Docker.** يعمل الخادم وواجهة الويب بلا واجهة رسومية في حاوية واحدة تضم
بيئة تشغيل audio.cpp. يعمل على CPU افتراضيًا، وأضف ملف CUDA الإضافي لاستخدام GPU. وكلاهما
يسحب الصورة الجاهزة من GHCR (`:latest` أو `:cuda` أو إصدار محدد مثل
`:v0.4.0` و `:v0.4.0-cuda`).

```bash
docker compose up -d
docker compose -f docker-compose.yml -f docker-compose.cuda.yml up -d
```

للبناء من نسختك المحلية بدلًا من ذلك، أضف `-f docker-compose.build.yml`
(و `-f docker-compose.build-cuda.yml` لـCUDA) و `--build`، وانظر
[docs/INSTALL.md](../../docs/INSTALL-DOCKER.md).

لا توجد مصادقة ما لم تضبط `MIRLI_API_TOKEN`، لذا أبقِ
المنفذ على localhost، أو اضبط رمزًا وقدّمه عبر HTTPS، واضبط
`MIRLI_ALLOWED_HOSTS` على الاسم الذي تصل به إليه. التفاصيل في
[docs/INSTALL.md](../../docs/INSTALL-ACCESS.md#access-token).

**HTTP API.** كل ما يفعله التطبيق متاح على المنفذ 17494:

```bash
curl -X POST http://127.0.0.1:17494/api/generate \
  -H 'Content-Type: application/json' \
  -d '{"model":"audiocpp-stable-audio-3-sfx","prompt":"heavy wooden door slamming in a stone corridor","duration_s":3}'
```

المهام الطويلة تعيد معرّفًا مع تدفق من الأحداث المرسلة من الخادم. وكل المسارات موثقة في
[docs/API.md](../../docs/API.md).

أي برنامج فيه إعداد لعنوان OpenAI الأساسي يمكنه استخدام Mirli للكلام: وجّهه إلى
`http://127.0.0.1:17494/v1` لمساري `/v1/audio/speech` و
`/v1/audio/transcriptions`. انظر
[المسارات المتوافقة مع OpenAI](../../docs/API-OPENAI.md).

يمكن لأي تطبيق مكتوب لـ ElevenLabs أن يستخدم `http://127.0.0.1:17494/elevenlabs` عنوانًا أساسيًا. انظر
[المسارات المتوافقة مع ElevenLabs](../../docs/API-ELEVENLABS.md).

</details>

## الوثائق

| إن أردت أن | اقرأ |
|---|---|
| تشغّله، أو تصلح مشكلة في أول تشغيل | [التشغيل من المصدر](../../docs/INSTALL.md) · [سطح المكتب](../../docs/DESKTOP.md) · [استكشاف الأخطاء وإصلاحها](../../docs/INSTALL-TROUBLESHOOTING.md) |
| تكتب أوصافًا تستجيب لها هذه النماذج | [التوليد](../../docs/GENERATING.md) |
| ترتّب وتمزج وتصدّر | [الاستوديو](../../docs/STUDIO.md) · [المكتبة](../../docs/LIBRARY.md) |
| تقوده من وكيل أو سكربت | [MCP](../../docs/MCP.md) · [HTTP API](../../docs/API.md) |
| تضيف نموذجًا أو تتحقق منه | [audio.cpp](../../docs/AUDIOCPP.md) · [المساهمة](../../CONTRIBUTING.md) |
| تفهم كيف تتكامل الأجزاء | [البنية](../../docs/ARCHITECTURE.md) |

## الأسئلة الشائعة

**هل يمكنني بيع ما أصنعه؟** يعتمد ذلك على النموذج. Stable Audio مجاني لمن تقل
إيراداته عن 1 مليون دولار، و ACE-Step 1.5 مرخّص بموجب MIT، والنماذج التي لم يُتثبَّت من ترخيصها
معلَّمة بأنها غير تجارية. وشروط كل نموذج مذكورة في بطاقته داخل التطبيق.

**هل أحتاج إلى GPU؟** لا، لكن التوليد على CPU بطيء. وجدول العتاد أعلاه
يوضح ما تتوقعه.

**هل يعمل على Mac؟** توجد مثبّتات لـApple silicon و Intel،
و audio.cpp يعمل على Metal.

**كيف أزيله؟** احذف التطبيق والمجلد `~/.mirli`. لا يوجد حساب
لإغلاقه ولم يُرفع أي شيء.

## سجل النجوم

<a href="https://www.star-history.com/#mirli-ai/soundbox&Date">
 <picture>
   <source media="(prefers-color-scheme: dark)" srcset="https://api.star-history.com/svg?repos=mirli-ai/soundbox&type=Date&theme=dark" />
   <source media="(prefers-color-scheme: light)" srcset="https://api.star-history.com/svg?repos=mirli-ai/soundbox&type=Date" />
   <img alt="مخطط سجل النجوم لـmirli-ai/soundbox" src="https://api.star-history.com/svg?repos=mirli-ai/soundbox&type=Date" />
 </picture>
</a>

## الترخيص

Mirli مرخّص بموجب [MIT](../../LICENSE). أما أوزان النماذج فلا ([التفاصيل](../../MODEL-WEIGHTS.md)): لكل منها ترخيصه
الخاص، وما يحق لك فعله بالصوت المولَّد يحكمه ترخيص
النموذج الذي صنعه. لا تستنسخ إلا الأصوات التي لديك إذن باستخدامها. ينزّل Mirli
الأوزان بناءً على طلبك ولا يعيد توزيعها. والوسائط التوضيحية
في `site/public/` وُلّدت بنماذج من أطراف أخرى، ومصدرها موثق في [ASSETS.md](../../ASSETS.md).

اسم Mirli وشعاره علامتان تجاريتان ولا يشملهما ترخيص MIT.
يشرح [TRADEMARK.md](../../TRADEMARK.md) كيفية استخدامهما، وباختصار: تحدّث عن Mirli
بحرية، وامنح أي نسخة متفرعة اسمًا خاصًا بها.

<div align="center">

# Mirli

**اصنع المؤثرات الصوتية والموسيقى والكلام على حاسوبك.**

مجاني ومفتوح المصدر. بلا حساب ولا رصيد، ويعمل دون اتصال.

[التثبيت](#التثبيت) · [الوكلاء](#استخدمه-من-وكيل) · [النماذج](#النماذج) · [الوثائق](#الوثائق) · [الموقع](https://mirli.app/ar/) · [Patreon](https://patreon.com/soundboxai)

[![أحدث إصدار](https://img.shields.io/github/v/release/mirli-ai/soundbox?label=release)](https://github.com/mirli-ai/soundbox/releases/latest)
[![ترخيص MIT](https://img.shields.io/badge/licence-MIT-2ea44f)](../../LICENSE)
[![Mirli MCP server](https://glama.ai/mcp/servers/mirli-ai/soundbox/badges/score.svg)](https://glama.ai/mcp/servers/mirli-ai/soundbox)
[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-mirli-ai-soundbox-07cf9153/badge.svg)](https://www.tensorblock.co/mcp/servers/github-mirli-ai-soundbox-07cf9153)

<img src="../../site/public/product/app-studio.webp" alt="استوديو Mirli: نص تقرؤه ثلاثة أصوات فوق خط زمني للسرد والحوار والموسيقى والأجواء والمؤثرات" width="880">

<sub>[English](../../README.md) · [Español](README.es.md) · [Deutsch](README.de.md) · [Português (Brasil)](README.pt-br.md) · [简体中文](README.zh-cn.md) · [Français](README.fr.md) · **العربية** · [日本語](README.ja.md) · [한국어](README.ko.md) · [Türkçe](README.tr.md) · [Bahasa Indonesia](README.id.md) · [Tiếng Việt](README.vi.md) · [Polski](README.pl.md)</sub>

</div>

## ماذا يفعل

- **المؤثرات الصوتية.** صِف المادة والحركة والمكان، واحصل على ملف WAV. [استمع](https://mirli.app/ar/sfx/)
- **الموسيقى والأغاني.** مقطوعات من وصف للأسلوب، أو أغانٍ كاملة من كلماتك. أطِلها أو أعد أداءها أو أعد صنع جزء منها. [استمع](https://mirli.app/ar/music/)
- **الكلام.** 45 نموذجًا لتحويل النص إلى كلام. استنسخ صوتًا من تسجيل قصير، أو [ابثّ الكلام](../../docs/STREAMING.md) إلى لعبة أثناء توليده.
- **الاستوديو.** الأصوات والموسيقى والأجواء والمؤثرات على خط زمني واحد، مع رفوف مؤثرات و MIDI و piano roll.
- **الكتب الصوتية.** استورد كتابًا، وأعطِ كل شخصية صوتًا، وصدّره بصيغة MP3 أو M4B مع الفصول.
- **فصل المسارات.** افصل المقطوعة إلى غناء وطبول وباص وما تبقى.
- **الوكلاء.** يستطيع Claude Code و Cursor وغيرهما من عملاء MCP صنع الأصوات وترتيبها نيابة عنك.

كل ما تصنعه يبقى على قرصك، وتحتفظ المكتبة بالوصف والنموذج والبذرة لكل صوت.

**في الإصدار القادم** (موجود الآن في `main`): وصف صوت بالكلمات، وصنع حلقات متصلة، والتصدير إلى Godot و Unity و Unreal، وإتقان المزيج النهائي.

| | |
|---|---|
| <img src="../../site/public/product/app-sfx.webp" alt="صفحة SFX: مربع الوصف بجانب قائمة المؤثرات"> | <img src="../../site/public/product/app-music.webp" alt="صفحة Music: الأسلوب والكلمات والإيقاع بجانب قائمة المقطوعات"> |
| المؤثرات الصوتية | الموسيقى |
| <img src="../../site/public/product/app-audiobook-cast.webp" alt="محرر الكتب الصوتية: الفصول والفقرات مع متحدثيها وتوزيع الأصوات"> | <img src="../../site/public/product/app-voice-design.webp" alt="صوت موصوف بالكلمات وثلاث محاولات للاختيار منها"> |
| الكتب الصوتية | صِف صوتًا (الإصدار القادم) |

## التثبيت

| النظام | التنزيل |
|---|---|
| **Windows** 10 و 11 | [`Mirli_x.y.z_x64-setup.exe`](https://mirli.app/ar/download/) |
| **macOS**، Apple silicon | [`Mirli_x.y.z_aarch64.dmg`](https://mirli.app/ar/download/) |
| **macOS**، Intel | [`Mirli_x.y.z_x64.dmg`](https://mirli.app/ar/download/) |
| **Linux** x64، glibc 2.35+ | [`.AppImage` أو `.deb`](https://github.com/mirli-ai/soundbox/releases/latest) |

افتح SFX، وصِف صوتًا، واضغط Generate. يُنزَّل النموذج الأول عندما تختاره، بعد عرض ترخيصه عليك.

تطبيق macOS موقّع وموثّق من Apple. مثبّت Windows غير موقّع بعد، لذلك يطلب منك Windows تأكيد التشغيل الأول ([الطريقة](../../docs/DESKTOP.md#installation)).

تستخدم بطاقات NVIDIA تقنية CUDA، ويستخدم Apple silicon تقنية Metal. تعمل بطاقات AMD و Intel على المعالج ما لم [تفعّل Vulkan](../../docs/AUDIOCPP-BINARY.md#choose-a-backend). يعمل التطبيق أيضًا بلا بطاقة رسومية، لكن مقطعًا يستغرق ثواني قد يستغرق دقائق.

يمكنك أيضًا تشغيله [عبر Docker](../../docs/INSTALL-DOCKER.md) أو [من المصدر](../../docs/INSTALL.md)، أو لصق هذا في وكيل البرمجة لديك:

```text
Install Mirli on this machine and confirm it works, following
https://github.com/mirli-ai/soundbox/blob/main/docs/INSTALL-AGENT.md
```

## استخدمه من وكيل

شغّل Mirli، ثم صِل Claude Code به:

```bash
claude mcp add --transport http mirli http://127.0.0.1:17494/mcp
```

اطلب الآن شيئًا: «أضف صوت باب يُغلق بقوة وصوت التقاط عملة إلى هذه اللعبة»، أو «أدِّ هذه الأسطر الثلاثة بصوتي شخصيتين». بقية العملاء وكل الأدوات والمهارات في [دليل MCP](../../docs/MCP.md).

هناك أيضًا [واجهة HTTP](../../docs/API.md)، مع [مسارات متوافقة مع OpenAI](../../docs/API-OPENAI.md) للكلام والتفريغ النصي.

## النماذج

تعمل كل النماذج عبر [audio.cpp](../../docs/AUDIOCPP.md)، فلا حاجة إلى إعداد Python. هذه الأربعة جرى التحقق منها من البداية إلى النهاية وهي مفعّلة افتراضيًا:

| النموذج | مناسب لـ | الاستخدام التجاري |
|---|---|---|
| Stable Audio 3.0 SFX | المؤثرات الصوتية والأجواء | للإيرادات دون مليون دولار |
| Stable Audio 3.0 Small Music | المقطوعات والحلقات | للإيرادات دون مليون دولار |
| ACE-Step 1.5 Turbo | أغانٍ بكلمات | نعم (MIT) |
| MiniMax Music 3 | أغانٍ بكلمات، نحو 10 غيغابايت من VRAM | بشروط |

في [الفهرس](../../docs/AUDIOCPP-CATALOG.md) 63 نموذجًا آخر. معظمها معلَّم بأنه غير مُتحقَّق منه إلى أن يخبرنا أحد كيف يعمل. لكل نموذج ترخيصه الخاص، ويُعرض قبل التنزيل. وإذا كان الترخيص غير واضح، يعامل Mirli النموذج على أنه غير تجاري.

## الوثائق

[البداية](../../docs/GET-STARTED.md) · [كتابة الأوصاف](../../docs/GENERATING.md) · [الاستوديو](../../docs/STUDIO.md) · [الكتب الصوتية](../../docs/AUDIOBOOKS.md) · [حل المشكلات](../../docs/TROUBLESHOOTING.md) · [المساهمة](../../CONTRIBUTING.md)

## الترخيص

‏Mirli مرخّص بموجب [MIT](../../LICENSE). أما النماذج فلا ([التفاصيل](../../MODEL-WEIGHTS.md))، وترخيص النموذج الذي صنع الصوت هو ما يحدد ما يمكنك فعله به. لا تستنسخ إلا الأصوات التي لديك إذن باستخدامها.

كان اسم Mirli سابقًا Soundbox، وما زال المستودع يحمل ذلك الاسم. اسم Mirli وشعاره [علامتان تجاريتان](../../TRADEMARK.md).

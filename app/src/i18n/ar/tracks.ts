import type { Messages } from "../en";

const tracks: Messages["tracks"] = {
  player: {
    position: "الموضع",
    positionValue: "{time} من {duration}",
    play: "تشغيل {title}",
    pause: "إيقاف {title} مؤقتًا",
    nowPlaying: "قيد التشغيل",
    closePlayer: "أغلق المشغّل",
    previous: "السابق",
    next: "التالي",
  },
  rail: {
    label: "في هذه الصفحة",
  },
  shelf: {
    back: "مرّر للخلف",
    forward: "مرّر للأمام",
    backNamed: "مرّر {title} للخلف",
    forwardNamed: "مرّر {title} للأمام",
  },
  voices: {
    search: "ابحث في الأصوات",
    filters: "عوامل التصفية",
    count: "{shown} من {total} صوتًا",
    none: "لا توجد أصوات مطابقة",
    clear: "مسح عوامل التصفية",
  },
  samples: {
    placeholder: "عنصر مؤقت",
    placeholderLog: "عنصر مؤقت",
    placeholderNote: "ليس من توليد نموذج.",
    otherModel: "استمع إلى {title} على نموذج آخر",
    copyPrompt: "انسخ الوصف",
    download: "نزّل {title}",
    filter: "تصفية العينات ({count})",
    filterLabel: "تصفية العينات",
    byModel: "حسب النموذج",
    allModels: "كل النماذج",
    comparedOne:
      "أحد الأوصاف هنا مولَّد على أكثر من نموذج. بدّل من أسفل الوصف لتسمع الكلمات نفسها على نموذج آخر.",
    comparedMany:
      "{count} من الأوصاف هنا مولَّدة على أكثر من نموذج. بدّل من أسفل الوصف لتسمع الكلمات نفسها على نموذج آخر.",
    showMore: "عرض {count} إضافية",
    none: "لا توجد عينة في هذه المجموعة تطابق ذلك. كل وصف في الصفحة نقطة انطلاق: غيّر كلمة وولّد الصوت الذي تحتاجه فعلًا.",
  },
};

export default tracks;

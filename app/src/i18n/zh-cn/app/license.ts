import type { licenseText } from "../../en/app/license";
import type { TranslationOf } from "../../messages";

const license: TranslationOf<typeof licenseText> = {
  yes: { label: "可商用", short: "可商用" },
  conditional: { label: "有条件商用", short: "有条件" },
  no: { label: "仅限非商用", short: "非商用" },
  conditionalAbout: "满足许可证的条件后，可用于商业用途。",
  read: "阅读许可证",
};

export default license;

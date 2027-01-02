import type { licenseText } from "../../en/app/license";
import type { TranslationOf } from "../../messages";

const license: TranslationOf<typeof licenseText> = {
  yes: { label: "可商用", short: "可商用" },
  conditional: { label: "有条件商用", short: "有条件" },
  no: { label: "仅限非商用", short: "非商用" },
  read: "阅读许可证",
};

export default license;

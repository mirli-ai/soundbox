import type { failureText } from "../../en/app/failure";
import type { TranslationOf } from "../../messages";

const failure: TranslationOf<typeof failureText> = {
  somethingWentWrong: "出错了",
  retry: "重试",
  details: "详情",
  copyDiagnostic: "复制诊断信息",
  copyDiagnosticLabel: "复制诊断信息，用于提交错误报告",
  copied: "已复制",
  dismiss: "关闭此失败提示（音频未生成）",
};

export default failure;

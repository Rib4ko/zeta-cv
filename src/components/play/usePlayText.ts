import { useI18n } from "@/lib/i18n/context";
import { PLAY_MESSAGES } from "@/lib/i18n/play";

export const usePlayText = () => PLAY_MESSAGES[useI18n().lang];

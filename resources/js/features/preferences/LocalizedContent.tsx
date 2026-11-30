import type { ReactNode } from "react";
import { localizeTree } from "./localization";
import { usePreferences } from "./usePreferences";

function LocalizedContent({ children }: { children: ReactNode }) {
  const { language } = usePreferences();
  return <>{localizeTree(children, language)}</>;
}

export default LocalizedContent;

import { templateFontVariables } from "@/components/fonts/TemplateFonts";

export default function RenderLayout({ children }: { children: React.ReactNode }) {
  return <div className={templateFontVariables}>{children}</div>;
}
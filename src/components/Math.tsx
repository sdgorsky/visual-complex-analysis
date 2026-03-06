import { memo } from "react";
import katex from "katex";

interface Props {
  latex: string;
}

export const Math = memo(function Math({ latex }: Props) {
  const html = katex.renderToString(latex, { throwOnError: false });
  return <span dangerouslySetInnerHTML={{ __html: html }} />;
});

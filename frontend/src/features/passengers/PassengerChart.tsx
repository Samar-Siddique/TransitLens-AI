import { useRef } from "react";
import ReactECharts from "echarts-for-react";
import type { EChartsOption } from "echarts";
import { Card } from "../../components/ui/card";
import { Button } from "../../components/ui/button";
import { Lightbulb } from "lucide-react";

interface Props {
  title: string;
  description: string;
  insight: string;
  option: EChartsOption;
  dark: boolean;
}

export function PassengerChart({ title, description, insight, option, dark }: Props) {
  const chart = useRef<ReactECharts>(null);

  function exportImage() {
    const instance = chart.current?.getEchartsInstance();
    if (!instance) return;
    const link = document.createElement("a");
    link.href = instance.getDataURL({ pixelRatio: 2, backgroundColor: dark ? "#121f30" : "#ffffff" });
    link.download = `${title}.png`;
    link.click();
  }

  return (
    <Card className="min-w-0 p-4 max-sm:p-3">
      <div className="flex items-start justify-between gap-3 max-sm:flex-wrap">
        <div>
          <h3 className="font-semibold">{title}</h3>
          <p className="text-xs text-muted-foreground">{description}</p>
        </div>
        <Button variant="outline" onClick={exportImage}>PNG</Button>
      </div>
      <ReactECharts ref={chart} option={option} notMerge style={{ height: 350 }} />
      <div className="flex gap-2 rounded-lg border border-border p-3 text-xs">
        <Lightbulb size={17} className="shrink-0 text-amber-500" />
        <div><strong>Key insight</strong><p>{insight}</p></div>
      </div>
    </Card>
  );
}

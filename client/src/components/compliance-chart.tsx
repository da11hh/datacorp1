import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { PieChart, Pie, Cell, ResponsiveContainer, Legend } from "recharts";
import { BarChart3 } from "lucide-react";

interface ComplianceChartProps {
  data: {
    approved: number;
    rejected: number;
    manual_review: number;
    error: number;
  };
  isLoading?: boolean;
}

const COLORS = {
  approved: "hsl(var(--chart-2))",    // Verde
  rejected: "hsl(var(--destructive))", // Vermelho
  manual_review: "hsl(var(--chart-4))", // Laranja
  error: "hsl(var(--chart-5))",        // Rosa
};

export function ComplianceChart({ data, isLoading }: ComplianceChartProps) {
  const chartData = [
    { name: "Aprovados", value: data.approved, fill: COLORS.approved },
    { name: "Rejeitados", value: data.rejected, fill: COLORS.rejected },
    { name: "Revisão Manual", value: data.manual_review, fill: COLORS.manual_review },
    { name: "Erros", value: data.error, fill: COLORS.error },
  ].filter(item => item.value > 0); // Remove itens com valor 0

  const total = Object.values(data).reduce((sum, val) => sum + val, 0);

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Distribuição de Status</CardTitle>
          <CardDescription>Resultados das análises de compliance</CardDescription>
        </CardHeader>
        <CardContent className="h-[300px] flex items-center justify-center">
          <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full" />
        </CardContent>
      </Card>
    );
  }

  if (total === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Distribuição de Status</CardTitle>
          <CardDescription>Resultados das análises de compliance</CardDescription>
        </CardHeader>
        <CardContent className="h-[300px] flex items-center justify-center" data-testid="chart-empty-state">
          <div className="text-center">
            <div className="h-16 w-16 mx-auto mb-4 rounded-full bg-muted flex items-center justify-center">
              <BarChart3 className="h-8 w-8 text-muted-foreground" />
            </div>
            <p className="text-sm text-muted-foreground">Nenhum dado disponível ainda</p>
            <p className="text-xs text-muted-foreground mt-1">Consulte um CPF para ver estatísticas</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card data-testid="compliance-chart">
      <CardHeader>
        <CardTitle>Distribuição de Status</CardTitle>
        <CardDescription>
          {total.toLocaleString("pt-BR")} consulta{total !== 1 ? "s" : ""} analisada{total !== 1 ? "s" : ""}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ChartContainer
          config={{
            approved: { label: "Aprovados", color: COLORS.approved },
            rejected: { label: "Rejeitados", color: COLORS.rejected },
            manual_review: { label: "Revisão Manual", color: COLORS.manual_review },
            error: { label: "Erros", color: COLORS.error },
          }}
          className="h-[300px]"
        >
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={chartData}
                cx="50%"
                cy="50%"
                innerRadius={60}
                outerRadius={100}
                paddingAngle={2}
                dataKey="value"
                label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(1)}%`}
                labelLine={false}
              >
                {chartData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.fill} />
                ))}
              </Pie>
              <ChartTooltip content={<ChartTooltipContent />} />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </ChartContainer>
      </CardContent>
    </Card>
  );
}

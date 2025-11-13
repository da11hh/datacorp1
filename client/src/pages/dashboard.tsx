import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { MetricCard } from "@/components/metric-card";
import { CpfForm } from "@/components/cpf-form";
import { ComplianceChart } from "@/components/compliance-chart";
import { ProcessDetailsModal } from "@/components/process-details-modal";
import { HistoryTable } from "@/components/history-table";
import { Badge } from "@/components/ui/badge";
import { BarChart3, TrendingDown, Clock, DollarSign } from "lucide-react";
import type { DatacorpCheck } from "@shared/schema";

export default function DashboardPage() {
  const [selectedCheck, setSelectedCheck] = useState<DatacorpCheck | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const { data: stats, isLoading: statsLoading, refetch: refetchStats } = useQuery({
    queryKey: ["/api/compliance/stats"],
    queryFn: async () => {
      const response = await fetch("/api/compliance/stats");
      if (!response.ok) throw new Error("Erro ao buscar estatísticas");
      return response.json();
    },
  });

  const { data: recentChecks, isLoading: checksLoading, refetch: refetchChecks } = useQuery({
    queryKey: ["/api/compliance/recent"],
    queryFn: async () => {
      const response = await fetch("/api/compliance/recent?limit=10");
      if (!response.ok) throw new Error("Erro ao buscar consultas recentes");
      return response.json();
    },
  });

  const handleSubmitCpf = async (cpf: string) => {
    try {
      const response = await fetch("/api/compliance/check", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ cpf }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Erro ao consultar CPF");
      }

      const result = await response.json();
      
      await refetchStats();
      await refetchChecks();
      
      if (result) {
        setSelectedCheck(result);
        setIsModalOpen(true);
      }
    } catch (error) {
      console.error("Erro ao consultar CPF:", error);
      alert(error instanceof Error ? error.message : "Erro ao processar consulta");
    }
  };

  const handleViewDetails = (check: DatacorpCheck) => {
    setSelectedCheck(check);
    setIsModalOpen(true);
  };

  const cacheSavingsPercent = stats?.totalChecks 
    ? ((stats.cacheSavings / (stats.totalChecks * 0.07)) * 100).toFixed(0)
    : "0";

  return (
    <div className="flex-1 space-y-6 p-6">
      {/* Header */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight" data-testid="page-title">Dashboard</h1>
            <p className="text-muted-foreground">
              Monitoramento em tempo real de compliance e análise de risco jurídico
            </p>
          </div>
          <Badge variant="outline" className="gap-2">
            <div className="h-2 w-2 rounded-full bg-accent animate-pulse" />
            Sistema Operacional
          </Badge>
        </div>
      </div>

      {/* Metrics Grid */}
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          title="Total de Consultas"
          value={stats?.totalChecks.toLocaleString("pt-BR") || "0"}
          description="Consultas realizadas"
          icon={BarChart3}
          isLoading={statsLoading}
        />
        <MetricCard
          title="Economia com Cache"
          value={`R$ ${stats?.cacheSavings.toFixed(2) || "0.00"}`}
          description={`${cacheSavingsPercent}% de economia`}
          icon={TrendingDown}
          trend={{ value: 12.5, label: "vs. mês anterior" }}
          isLoading={statsLoading}
        />
        <MetricCard
          title="Tempo Médio"
          value={`${stats?.avgResponseTime.toFixed(0) || "0"}ms`}
          description="Tempo de resposta médio"
          icon={Clock}
          isLoading={statsLoading}
        />
        <MetricCard
          title="Custo por Consulta"
          value="R$ 0,07"
          description="Tabela Bigdatacorp"
          icon={DollarSign}
          isLoading={false}
        />
      </div>

      {/* Main Content Grid */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Left Column: CPF Form */}
        <div className="lg:col-span-1">
          <CpfForm onSubmit={handleSubmitCpf} isLoading={false} />
        </div>

        {/* Right Column: Chart */}
        <div className="lg:col-span-2">
          <ComplianceChart 
            data={stats?.statusDistribution || {
              approved: 0,
              rejected: 0,
              manual_review: 0,
              error: 0,
            }}
            isLoading={statsLoading}
          />
        </div>
      </div>

      {/* Recent Checks Table */}
      <div>
        <h2 className="text-xl font-semibold mb-4">Consultas Recentes</h2>
        <HistoryTable
          data={recentChecks || []}
          isLoading={checksLoading}
          onViewDetails={handleViewDetails}
        />
      </div>

      {/* Process Details Modal */}
      <ProcessDetailsModal
        check={selectedCheck}
        open={isModalOpen}
        onOpenChange={setIsModalOpen}
      />
    </div>
  );
}

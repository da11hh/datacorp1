import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { HistoryTable } from "@/components/history-table";
import { ProcessDetailsModal } from "@/components/process-details-modal";
import { EmptyState } from "@/components/empty-state";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { History as HistoryIcon, Download, Filter } from "lucide-react";
import type { DatacorpCheck } from "@shared/schema";

export default function HistoryPage() {
  const [selectedCheck, setSelectedCheck] = useState<DatacorpCheck | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Mock query - será substituído na Task 3
  const { data: allChecks, isLoading } = useQuery({
    queryKey: ["/api/compliance/history"],
    queryFn: async () => [] as DatacorpCheck[],
  });

  const handleViewDetails = (check: DatacorpCheck) => {
    setSelectedCheck(check);
    setIsModalOpen(true);
  };

  const handleExportData = () => {
    console.log("Exportar dados para CSV/Excel");
    // Será implementado em fase futura
  };

  return (
    <div className="flex-1 space-y-6 p-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2" data-testid="page-title">
            <HistoryIcon className="h-8 w-8" />
            Histórico Completo
          </h1>
          <p className="text-muted-foreground mt-1">
            Todas as consultas de compliance realizadas na plataforma
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" className="gap-2">
            <Filter className="h-4 w-4" />
            Filtros Avançados
          </Button>
          <Button 
            variant="outline" 
            size="sm" 
            className="gap-2"
            onClick={handleExportData}
            data-testid="button-export"
          >
            <Download className="h-4 w-4" />
            Exportar
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      {allChecks && allChecks.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardContent className="p-4">
              <div className="text-xs text-muted-foreground mb-1">Total de Registros</div>
              <div className="text-2xl font-bold">{allChecks.length}</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="text-xs text-muted-foreground mb-1">Consultas do Cache</div>
              <div className="text-2xl font-bold text-accent">
                {allChecks.filter(c => Number(c.apiCost) === 0).length}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="text-xs text-muted-foreground mb-1">Aprovados</div>
              <div className="text-2xl font-bold text-accent">
                {allChecks.filter(c => c.status === "approved").length}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="text-xs text-muted-foreground mb-1">Rejeitados</div>
              <div className="text-2xl font-bold text-destructive">
                {allChecks.filter(c => c.status === "rejected").length}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Main Content */}
      {isLoading ? (
        <HistoryTable data={[]} isLoading={true} />
      ) : allChecks && allChecks.length > 0 ? (
        <HistoryTable
          data={allChecks}
          isLoading={false}
          onViewDetails={handleViewDetails}
        />
      ) : (
        <Card>
          <CardContent className="p-0">
            <EmptyState
              icon={HistoryIcon}
              title="Nenhuma consulta realizada ainda"
              description="Comece consultando um CPF no Dashboard para visualizar o histórico de análises de compliance"
              action={{
                label: "Ir para Dashboard",
                onClick: () => window.location.href = "/",
              }}
            />
          </CardContent>
        </Card>
      )}

      {/* Process Details Modal */}
      <ProcessDetailsModal
        check={selectedCheck}
        open={isModalOpen}
        onOpenChange={setIsModalOpen}
      />
    </div>
  );
}

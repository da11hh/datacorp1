import { useState } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { StatusBadge } from "@/components/status-badge";
import { Badge } from "@/components/ui/badge";
import { Search, Eye, TrendingDown, TrendingUp } from "lucide-react";
import { formatCPF } from "@shared/schema";
import type { DatacorpCheck } from "@shared/schema";

interface HistoryTableProps {
  data: DatacorpCheck[];
  isLoading?: boolean;
  onViewDetails?: (check: DatacorpCheck) => void;
}

export function HistoryTable({ data, isLoading, onViewDetails }: HistoryTableProps) {
  const [searchTerm, setSearchTerm] = useState("");

  const filteredData = data.filter(check => {
    if (!searchTerm) return true;
    // Busca APENAS pelo ID (NUNCA usar cpfHash por conformidade LGPD)
    return check.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
           check.status.toLowerCase().includes(searchTerm.toLowerCase());
  });

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Histórico de Consultas</CardTitle>
          <CardDescription>Carregando consultas...</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="h-16 bg-muted/50 rounded-lg animate-pulse" />
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card data-testid="history-table">
      <CardHeader>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <CardTitle>Histórico de Consultas</CardTitle>
            <CardDescription>
              {filteredData.length} consulta{filteredData.length !== 1 ? "s" : ""} encontrada{filteredData.length !== 1 ? "s" : ""}
            </CardDescription>
          </div>
          <div className="relative max-w-xs w-full">
            <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Buscar por ID..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9"
              data-testid="input-search-history"
              aria-label="Buscar consultas por ID"
            />
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="rounded-md border">
          <Table>
            <TableHeader className="sticky top-0 bg-card z-10">
              <TableRow>
                <TableHead>Data/Hora</TableHead>
                <TableHead>ID da Consulta</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Score</TableHead>
                <TableHead className="text-right">Processos</TableHead>
                <TableHead className="text-right">Custo</TableHead>
                <TableHead className="text-right">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredData.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                    Nenhuma consulta encontrada
                  </TableCell>
                </TableRow>
              ) : (
                filteredData.map((check) => {
                  const payload = check.payload as any;
                  const totalLawsuits = payload?.Result?.TotalLawsuits || 0;
                  const costSaved = check.apiCost === "0.00";
                  
                  return (
                    <TableRow 
                      key={check.id} 
                      className="hover-elevate cursor-pointer even:bg-muted/30"
                      onClick={() => onViewDetails?.(check)}
                      data-testid={`row-check-${check.id}`}
                    >
                      <TableCell className="font-mono text-xs">
                        {new Date(check.consultedAt).toLocaleString("pt-BR", {
                          day: "2-digit",
                          month: "2-digit",
                          year: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </TableCell>
                      <TableCell>
                        <code className="text-xs bg-muted px-2 py-1 rounded" data-testid={`check-id-${check.id}`}>
                          {check.id.substring(0, 8)}...
                        </code>
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={check.status} />
                      </TableCell>
                      <TableCell className="text-right">
                        <span className={`font-semibold ${
                          Number(check.riskScore) <= 3 ? "text-accent" :
                          Number(check.riskScore) <= 6 ? "text-chart-4" :
                          "text-destructive"
                        }`}>
                          {Number(check.riskScore).toFixed(1)}
                        </span>
                      </TableCell>
                      <TableCell className="text-right font-medium">
                        {totalLawsuits}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1">
                          {costSaved ? (
                            <Badge variant="secondary" className="gap-1 bg-accent/10 text-accent">
                              <TrendingDown className="h-3 w-3" />
                              R$ 0,00
                            </Badge>
                          ) : (
                            <Badge variant="outline" className="gap-1">
                              <TrendingUp className="h-3 w-3" />
                              R$ {Number(check.apiCost).toFixed(2)}
                            </Badge>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            onViewDetails?.(check);
                          }}
                          data-testid={`button-view-${check.id}`}
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}

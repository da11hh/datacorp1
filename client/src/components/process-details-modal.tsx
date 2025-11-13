import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { StatusBadge } from "@/components/status-badge";
import { Calendar, Gavel, User, FileText, Code } from "lucide-react";
import type { DatacorpCheck } from "@shared/schema";

interface ProcessDetailsModalProps {
  check: DatacorpCheck | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ProcessDetailsModal({ check, open, onOpenChange }: ProcessDetailsModalProps) {
  if (!check) return null;

  const payload = check.payload as any;
  const result = payload?.Result || {};
  const lawsuits = result.Lawsuits || [];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[85vh]" data-testid="modal-process-details">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Gavel className="h-5 w-5" />
            Detalhes da Consulta
          </DialogTitle>
          <DialogDescription>
            Análise completa de processos judiciais e risco jurídico
          </DialogDescription>
        </DialogHeader>

        <Tabs defaultValue="summary" className="w-full">
          <TabsList className="grid w-full grid-cols-3" data-testid="modal-tabs">
            <TabsTrigger value="summary" data-testid="tab-summary" aria-label="Ver resumo da consulta">
              <FileText className="h-4 w-4 mr-2" />
              Resumo
            </TabsTrigger>
            <TabsTrigger value="processes" data-testid="tab-processes" aria-label="Ver lista de processos">
              <Gavel className="h-4 w-4 mr-2" />
              Processos
            </TabsTrigger>
            <TabsTrigger value="raw" data-testid="tab-raw" aria-label="Ver dados brutos JSON">
              <Code className="h-4 w-4 mr-2" />
              Dados Brutos
            </TabsTrigger>
          </TabsList>

          <TabsContent value="summary" className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <div className="text-xs font-medium text-muted-foreground">Status</div>
                <div data-testid="modal-status">
                  <StatusBadge status={check.status} />
                </div>
              </div>
              <div className="space-y-2">
                <div className="text-xs font-medium text-muted-foreground">Score de Risco</div>
                <div className="flex items-baseline gap-2" data-testid="modal-risk-score">
                  <span className="text-3xl font-bold">{Number(check.riskScore).toFixed(1)}</span>
                  <span className="text-sm text-muted-foreground">/ 10</span>
                </div>
              </div>
              <div className="space-y-2">
                <div className="text-xs font-medium text-muted-foreground">Total de Processos</div>
                <div className="text-2xl font-semibold" data-testid="modal-total-lawsuits">{result.TotalLawsuits || 0}</div>
              </div>
              <div className="space-y-2">
                <div className="text-xs font-medium text-muted-foreground">Data da Consulta</div>
                <div className="flex items-center gap-2 text-sm" data-testid="modal-consult-date">
                  <Calendar className="h-4 w-4" />
                  {new Date(check.consultedAt).toLocaleString("pt-BR")}
                </div>
              </div>
            </div>

            <Separator />

            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2">
                <div className="text-xs font-medium text-muted-foreground">Como Autor</div>
                <div className="text-xl font-semibold text-primary">
                  {result.TotalLawsuitsAsAuthor || 0}
                </div>
              </div>
              <div className="space-y-2">
                <div className="text-xs font-medium text-muted-foreground">Como Réu</div>
                <div className="text-xl font-semibold text-destructive">
                  {result.TotalLawsuitsAsDefendant || 0}
                </div>
              </div>
              <div className="space-y-2">
                <div className="text-xs font-medium text-muted-foreground">Outros Polos</div>
                <div className="text-xl font-semibold text-muted-foreground">
                  {result.TotalLawsuitsAsOther || 0}
                </div>
              </div>
            </div>

            {(result.FirstLawsuitDate || result.LastLawsuitDate) && (
              <>
                <Separator />
                <div className="grid grid-cols-2 gap-4">
                  {result.FirstLawsuitDate && (
                    <div className="space-y-2">
                      <div className="text-xs font-medium text-muted-foreground">Primeiro Processo</div>
                      <div className="text-sm">{new Date(result.FirstLawsuitDate).toLocaleDateString("pt-BR")}</div>
                    </div>
                  )}
                  {result.LastLawsuitDate && (
                    <div className="space-y-2">
                      <div className="text-xs font-medium text-muted-foreground">Último Processo</div>
                      <div className="text-sm">{new Date(result.LastLawsuitDate).toLocaleDateString("pt-BR")}</div>
                    </div>
                  )}
                </div>
              </>
            )}

            <div className="rounded-lg bg-muted/50 p-4">
              <div className="text-xs font-medium text-muted-foreground mb-2">Informações Técnicas</div>
              <div className="space-y-1 text-xs">
                <div className="flex justify-between">
                  <span>ID da Consulta:</span>
                  <code className="bg-background px-2 py-0.5 rounded">{check.id.substring(0, 8)}...</code>
                </div>
                <div className="flex justify-between">
                  <span>Fonte:</span>
                  <Badge variant="outline" className="text-xs">{check.source}</Badge>
                </div>
                <div className="flex justify-between">
                  <span>Custo da API:</span>
                  <span className="font-mono">R$ {Number(check.apiCost).toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Expira em:</span>
                  <span>{new Date(check.expiresAt).toLocaleDateString("pt-BR")}</span>
                </div>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="processes">
            <ScrollArea className="h-[400px] pr-4">
              {lawsuits.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <Gavel className="h-12 w-12 text-muted-foreground mb-4" />
                  <h3 className="font-semibold mb-2">Nenhum processo encontrado</h3>
                  <p className="text-sm text-muted-foreground">
                    Este CPF não possui processos judiciais registrados na base Bigdatacorp
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {lawsuits.map((lawsuit: any, index: number) => (
                    <div key={index} className="rounded-lg border p-4 space-y-3">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1 space-y-1">
                          <div className="font-medium">{lawsuit.ProcessNumber || "Processo sem número"}</div>
                          {lawsuit.CourtType && (
                            <Badge variant="outline">{lawsuit.CourtType}</Badge>
                          )}
                        </div>
                        {lawsuit.Status && (
                          <Badge variant={lawsuit.Status.toLowerCase().includes("ativo") ? "default" : "secondary"}>
                            {lawsuit.Status}
                          </Badge>
                        )}
                      </div>

                      <div className="grid grid-cols-2 gap-3 text-sm">
                        {lawsuit.Court && (
                          <div>
                            <span className="text-muted-foreground">Tribunal:</span>
                            <div className="font-medium">{lawsuit.Court}</div>
                          </div>
                        )}
                        {lawsuit.DistributionDate && (
                          <div>
                            <span className="text-muted-foreground">Distribuição:</span>
                            <div className="font-medium">{new Date(lawsuit.DistributionDate).toLocaleDateString("pt-BR")}</div>
                          </div>
                        )}
                        {lawsuit.Value && (
                          <div>
                            <span className="text-muted-foreground">Valor:</span>
                            <div className="font-medium">R$ {lawsuit.Value.toLocaleString("pt-BR")}</div>
                          </div>
                        )}
                        {lawsuit.Subject && (
                          <div className="col-span-2">
                            <span className="text-muted-foreground">Assunto:</span>
                            <div className="font-medium">{lawsuit.Subject}</div>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </ScrollArea>
          </TabsContent>

          <TabsContent value="raw">
            <ScrollArea className="h-[400px]">
              <pre className="text-xs font-mono bg-muted/50 p-4 rounded-lg overflow-x-auto">
                {JSON.stringify(payload, null, 2)}
              </pre>
            </ScrollArea>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}

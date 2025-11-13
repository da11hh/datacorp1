import type { Express, Request, Response } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { checkCompliance, reprocessCheck } from "./lib/datacorpCompliance";
import { validateCPF, normalizeCPF } from "./lib/crypto";
import { isBigdatacorpConfigured } from "./lib/bigdatacorpClient";
import { z } from "zod";

const DEMO_TENANT_ID = "00000000-0000-0000-0000-000000000001";

const checkCpfSchema = z.object({
  cpf: z.string().min(11).max(14),
  tenantId: z.string().optional(),
  leadId: z.string().optional(),
  submissionId: z.string().optional(),
});

export async function registerRoutes(app: Express): Promise<Server> {
  app.post("/api/compliance/check", async (req: Request, res: Response) => {
    try {
      const { cpf, tenantId, leadId, submissionId } = checkCpfSchema.parse(req.body);

      const normalizedCpf = normalizeCPF(cpf);
      
      if (!validateCPF(normalizedCpf)) {
        return res.status(400).json({
          error: "CPF inválido. Verifique os dígitos verificadores.",
        });
      }

      if (!isBigdatacorpConfigured()) {
        return res.status(503).json({
          error: "API Bigdatacorp não configurada. Configure BIGDATACORP_ACCESS_TOKEN.",
        });
      }

      const result = await checkCompliance(normalizedCpf, {
        tenantId: tenantId || DEMO_TENANT_ID,
        leadId,
        submissionId,
      });

      return res.json(result);
    } catch (error) {
      console.error("Erro ao consultar CPF:", error);
      return res.status(500).json({
        error: error instanceof Error ? error.message : "Erro ao processar consulta",
      });
    }
  });

  app.get("/api/compliance/stats", async (req: Request, res: Response) => {
    try {
      const tenantId = (req.query.tenantId as string) || DEMO_TENANT_ID;
      const stats = await storage.getComplianceStats(tenantId);
      return res.json(stats);
    } catch (error) {
      console.error("Erro ao buscar estatísticas:", error);
      return res.status(500).json({
        error: "Erro ao buscar estatísticas",
      });
    }
  });

  app.get("/api/compliance/recent", async (req: Request, res: Response) => {
    try {
      const tenantId = (req.query.tenantId as string) || DEMO_TENANT_ID;
      const limit = parseInt(req.query.limit as string) || 10;
      
      const checks = await storage.getChecksByTenant(tenantId, limit);
      return res.json(checks);
    } catch (error) {
      console.error("Erro ao buscar consultas recentes:", error);
      return res.status(500).json({
        error: "Erro ao buscar consultas recentes",
      });
    }
  });

  app.get("/api/compliance/history", async (req: Request, res: Response) => {
    try {
      const tenantId = (req.query.tenantId as string) || DEMO_TENANT_ID;
      const limit = parseInt(req.query.limit as string) || 50;
      
      const checks = await storage.getChecksByTenant(tenantId, limit);
      return res.json(checks);
    } catch (error) {
      console.error("Erro ao buscar histórico:", error);
      return res.status(500).json({
        error: "Erro ao buscar histórico",
      });
    }
  });

  app.get("/api/compliance/check/:id", async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const check = await storage.getCheckById(id);
      
      if (!check) {
        return res.status(404).json({ error: "Consulta não encontrada" });
      }

      return res.json(check);
    } catch (error) {
      console.error("Erro ao buscar consulta:", error);
      return res.status(500).json({
        error: "Erro ao buscar consulta",
      });
    }
  });

  app.post("/api/compliance/reprocess/:id", async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const tenantId = (req.body.tenantId as string) || DEMO_TENANT_ID;
      
      const result = await reprocessCheck(id, tenantId);
      return res.json(result);
    } catch (error) {
      console.error("Erro ao reprocessar consulta:", error);
      return res.status(500).json({
        error: error instanceof Error ? error.message : "Erro ao reprocessar consulta",
      });
    }
  });

  app.get("/api/tenants", async (_req: Request, res: Response) => {
    try {
      const tenants = await storage.getAllTenants();
      return res.json(tenants);
    } catch (error) {
      console.error("Erro ao buscar tenants:", error);
      return res.status(500).json({
        error: "Erro ao buscar tenants",
      });
    }
  });

  app.get("/api/health", (_req: Request, res: Response) => {
    res.json({
      status: "ok",
      bigdatacorpConfigured: isBigdatacorpConfigured(),
      timestamp: new Date().toISOString(),
    });
  });

  const httpServer = createServer(app);

  return httpServer;
}

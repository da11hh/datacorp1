import { sql } from "drizzle-orm";
import { pgTable, text, varchar, uuid, timestamp, numeric, jsonb, boolean, index, uniqueIndex } from "drizzle-orm/pg-core";
import { createInsertSchema, createSelectSchema } from "drizzle-zod";
import { z } from "zod";

// ============================================
// ROW LEVEL SECURITY (RLS) STRATEGY
// ============================================
/*
Esta plataforma implementa isolamento multi-tenant via RLS PostgreSQL.

POLICIES A SEREM APLICADAS (Task 2 - migrations):

1. datacorp_checks:
   - Policy: tenant_isolation_checks
   - Rule: (tenant_id = current_setting('app.current_tenant_id')::uuid)
   - Effect: Cada tenant vê APENAS suas próprias consultas de CPF

2. compliance_audit_log:
   - Policy: tenant_isolation_audit
   - Rule: (tenant_id = current_setting('app.current_tenant_id')::uuid)
   - Effect: Logs de auditoria isolados por tenant

3. tenants_registry:
   - Policy: admin_only_access
   - Acesso controlado em nível de aplicação (admin routes)
   - Queries filtradas via backend authorization middleware

IMPLEMENTAÇÃO:
O backend executa `SET LOCAL app.current_tenant_id = '<uuid>'` antes de cada
transação para ativar automaticamente as RLS policies no PostgreSQL.
*/

// ============================================
// ENUMS
// ============================================
export const complianceStatus = ["approved", "rejected", "manual_review", "error", "pending"] as const;
export type ComplianceStatus = typeof complianceStatus[number];

export const auditAction = ["view", "check", "reprocess", "export", "delete"] as const;
export type AuditAction = typeof auditAction[number];

// ============================================
// TABLE: tenants_registry
// ============================================
export const tenantsRegistry = pgTable("tenants_registry", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  slug: text("slug").notNull().unique(),
  companyName: text("company_name").notNull(),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (table) => ({
  slugIdx: index("idx_tenant_slug").on(table.slug),
  activeIdx: index("idx_tenant_active").on(table.isActive),
}));

// ============================================
// TABLE: datacorp_checks (cache unificado)
// ============================================
export const datacorpChecks = pgTable("datacorp_checks", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  
  // Identificação (NUNCA armazena CPF pleno por segurança LGPD)
  cpfHash: text("cpf_hash").notNull(),  // SHA-256 para lookup de cache
  cpfEncrypted: text("cpf_encrypted").notNull(),  // AES-256 para auditoria (apenas service_role pode descriptografar)
  
  // Multi-tenant isolation
  tenantId: uuid("tenant_id").notNull().references(() => tenantsRegistry.id, { onDelete: "cascade" }),
  leadId: uuid("lead_id"),  // Opcional: referência ao lead no sistema do tenant
  submissionId: uuid("submission_id"),  // Opcional: referência ao formulário
  
  // Resultado da análise Bigdatacorp
  status: text("status").notNull().$type<ComplianceStatus>().default("pending"),
  riskScore: numeric("risk_score", { precision: 5, scale: 2 }),  // 0.00 - 10.00
  payload: jsonb("payload").notNull(),  // Resposta COMPLETA da API Bigdatacorp
  
  // Metadata
  consultedAt: timestamp("consulted_at").notNull().defaultNow(),
  expiresAt: timestamp("expires_at").notNull(),  // Cache expira após N dias (configurável)
  source: text("source").notNull().default("bigdatacorp_v1"),
  apiCost: numeric("api_cost", { precision: 10, scale: 2 }).notNull().default("0.07"),  // R$ 0,07 por consulta
  
  // Auditoria
  createdBy: uuid("created_by"),  // UUID do usuário que solicitou
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
}, (table) => ({
  // Índices críticos para performance e RLS
  cpfHashIdx: index("idx_cpf_hash").on(table.cpfHash),
  tenantIdx: index("idx_tenant_id").on(table.tenantId),
  statusIdx: index("idx_status").on(table.status),
  consultedAtIdx: index("idx_consulted_at").on(table.consultedAt),
  expiresAtIdx: index("idx_expires_at").on(table.expiresAt),
  
  // Índice composto para cache lookups otimizados (tenant + cpf + validade)
  cacheLookupIdx: index("idx_cache_lookup").on(table.tenantId, table.cpfHash, table.expiresAt),
  
  // Constraint único: previne duplicatas no mesmo momento
  uniqueCpfTenantTime: uniqueIndex("unique_cpf_tenant_time").on(table.cpfHash, table.tenantId, table.consultedAt),
}));

// ============================================
// TABLE: compliance_audit_log
// ============================================
export const complianceAuditLog = pgTable("compliance_audit_log", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  checkId: uuid("check_id").references(() => datacorpChecks.id, { onDelete: "cascade" }),
  tenantId: uuid("tenant_id").notNull().references(() => tenantsRegistry.id, { onDelete: "cascade" }),
  action: text("action").notNull().$type<AuditAction>(),
  userId: uuid("user_id"),  // Opcional: usuário que executou a ação
  ipAddress: text("ip_address"),  // IP para rastreamento de segurança
  userAgent: text("user_agent"),  // Browser/device info
  timestamp: timestamp("timestamp").notNull().defaultNow(),
}, (table) => ({
  checkIdx: index("idx_audit_check").on(table.checkId),
  tenantIdx: index("idx_audit_tenant").on(table.tenantId),
  timestampIdx: index("idx_audit_timestamp").on(table.timestamp),
  actionIdx: index("idx_audit_action").on(table.action),
}));

// ============================================
// ZOD SCHEMAS & TYPES
// ============================================

// Tenants Registry
export const insertTenantSchema = createInsertSchema(tenantsRegistry, {
  slug: z.string().min(3).max(50).regex(/^[a-z0-9-]+$/, "Slug deve conter apenas letras minúsculas, números e hífens"),
  companyName: z.string().min(3).max(200),
}).omit({ id: true, createdAt: true });

export const selectTenantSchema = createSelectSchema(tenantsRegistry);

export type InsertTenant = z.infer<typeof insertTenantSchema>;
export type Tenant = typeof tenantsRegistry.$inferSelect;

// Datacorp Checks
export const insertDatacorpCheckSchema = createInsertSchema(datacorpChecks, {
  cpfHash: z.string().length(64, "Hash SHA-256 inválido"),
  cpfEncrypted: z.string(),
  status: z.enum(complianceStatus),
  riskScore: z.string().optional(),
  payload: z.record(z.any()),
  apiCost: z.string().optional(),
}).omit({ 
  id: true, 
  createdAt: true, 
  updatedAt: true,
  consultedAt: true,
});

export const selectDatacorpCheckSchema = createSelectSchema(datacorpChecks);

export type InsertDatacorpCheck = z.infer<typeof insertDatacorpCheckSchema>;
export type DatacorpCheck = typeof datacorpChecks.$inferSelect;

// Compliance Audit Log
export const insertAuditLogSchema = createInsertSchema(complianceAuditLog, {
  action: z.enum(auditAction),
  ipAddress: z.string().ip().optional(),
}).omit({ id: true, timestamp: true });

export const selectAuditLogSchema = createSelectSchema(complianceAuditLog);

export type InsertAuditLog = z.infer<typeof insertAuditLogSchema>;
export type AuditLog = typeof complianceAuditLog.$inferSelect;

// ============================================
// VALIDATION HELPERS
// ============================================

// Validação de CPF com dígitos verificadores
export function validateCPF(cpf: string): boolean {
  const cleaned = cpf.replace(/\D/g, '');
  
  if (cleaned.length !== 11) return false;
  if (/^(\d)\1{10}$/.test(cleaned)) return false; // Rejeita sequências como 111.111.111-11
  
  // Validar primeiro dígito
  let sum = 0;
  for (let i = 0; i < 9; i++) {
    sum += parseInt(cleaned.charAt(i)) * (10 - i);
  }
  let checkDigit = 11 - (sum % 11);
  if (checkDigit >= 10) checkDigit = 0;
  if (checkDigit !== parseInt(cleaned.charAt(9))) return false;
  
  // Validar segundo dígito
  sum = 0;
  for (let i = 0; i < 10; i++) {
    sum += parseInt(cleaned.charAt(i)) * (11 - i);
  }
  checkDigit = 11 - (sum % 11);
  if (checkDigit >= 10) checkDigit = 0;
  if (checkDigit !== parseInt(cleaned.charAt(10))) return false;
  
  return true;
}

// Formatar CPF (000.000.000-00)
export function formatCPF(cpf: string): string {
  const cleaned = cpf.replace(/\D/g, '');
  return cleaned.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4');
}

// Normalizar CPF (remove formatação)
export function normalizeCPF(cpf: string): string {
  return cpf.replace(/\D/g, '').padStart(11, '0');
}

// Schema para input de CPF no frontend
export const cpfInputSchema = z.string()
  .transform(normalizeCPF)
  .refine(validateCPF, { message: "CPF inválido. Verifique os dígitos verificadores." });

import type {
  Tenant,
  InsertTenant,
  DatacorpCheck,
  InsertDatacorpCheck,
  AuditLog,
  InsertAuditLog,
} from "@shared/schema";

// Storage interface for all CRUD operations
export interface IStorage {
  // Tenants
  getTenant(id: string): Promise<Tenant | undefined>;
  getTenantBySlug(slug: string): Promise<Tenant | undefined>;
  getAllTenants(): Promise<Tenant[]>;
  createTenant(tenant: InsertTenant): Promise<Tenant>;
  updateTenantActiveStatus(id: string, isActive: boolean): Promise<Tenant>;

  // Datacorp Checks (cache unificado com RLS)
  getCheckById(id: string): Promise<DatacorpCheck | undefined>;
  getCachedCheck(cpfHash: string, tenantId: string): Promise<DatacorpCheck | undefined>;
  getChecksByTenant(tenantId: string, limit?: number): Promise<DatacorpCheck[]>;
  getAllChecks(): Promise<DatacorpCheck[]>;
  createCheck(check: InsertDatacorpCheck): Promise<DatacorpCheck>;
  
  // Statistics
  getComplianceStats(tenantId?: string): Promise<{
    totalChecks: number;
    cacheSavings: number;
    avgResponseTime: number;
    statusDistribution: {
      approved: number;
      rejected: number;
      manual_review: number;
      error: number;
    };
  }>;

  // Audit Log
  createAuditLog(log: InsertAuditLog): Promise<AuditLog>;
  getAuditLogsByCheck(checkId: string): Promise<AuditLog[]>;
  getAuditLogsByTenant(tenantId: string, limit?: number): Promise<AuditLog[]>;
}

import { DatabaseStorage } from "./lib/databaseStorage";

export const storage = new DatabaseStorage();

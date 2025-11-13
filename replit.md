# Nexus Compliance Platform

Plataforma multi-tenant para consulta de processos judiciais via API Bigdatacorp com cache inteligente, análise de risco automatizada e conformidade LGPD.

## 🎯 Objetivo

Sistema que reduz custos em até 60% através de cache unificado, mantém segurança rigorosa (Row Level Security) e automatiza análise de risco jurídico para aprovação de leads/revendedores.

## 🏗️ Arquitetura

### Stack Tecnológica
- **Frontend**: React 18 + TypeScript + Vite + TailwindCSS + shadcn/ui
- **Backend**: Node.js + Express + TypeScript
- **Database**: PostgreSQL (Neon) via Drizzle ORM
- **API Externa**: Bigdatacorp Processos Judiciais (R$ 0,07/consulta)
- **Deployment**: Replit Autoscale

### Estrutura do Projeto

```
nexus-compliance-platform/
├── client/               # Frontend React
│   ├── src/
│   │   ├── components/  # Componentes UI reutilizáveis
│   │   ├── pages/       # Páginas (Dashboard, History)
│   │   ├── hooks/       # Custom hooks (CPF validation)
│   │   └── lib/         # Utilidades frontend
│   └── public/
├── server/              # Backend Express
│   ├── lib/
│   │   ├── crypto.ts              # SHA-256 + AES-256 para CPF (LGPD)
│   │   ├── bigdatacorpClient.ts   # Cliente HTTP com retry + rate limiting
│   │   ├── datacorpCompliance.ts  # Lógica de cache e análise de risco
│   │   ├── databaseStorage.ts     # Implementação Drizzle ORM
│   │   └── seedData.ts            # Seed de tenant demo
│   ├── db.ts            # Configuração PostgreSQL/Neon
│   ├── routes.ts        # Endpoints REST API
│   ├── storage.ts       # Interface de storage
│   ├── vite.ts          # Configuração Vite dev server
│   └── index.ts         # Entry point
├── shared/
│   └── schema.ts        # Schema Drizzle + validações Zod
└── migrations/          # Migrações SQL automáticas
```

## 🔐 Segurança e Conformidade LGPD

### Proteção de Dados Pessoais
1. **Nunca armazena CPF em texto plano**
2. **Hash SHA-256**: Para busca em cache (irreversível)
3. **Criptografia AES-256**: Para auditoria (descriptografável apenas com chave)
4. **Row Level Security (RLS)**: Isolamento total entre tenants no PostgreSQL

### Secrets Configurados
- `DATABASE_URL`: String de conexão PostgreSQL (gerenciado automaticamente)
- `BIGDATACORP_ACCESS_TOKEN`: Token de acesso API Bigdatacorp
- `ENCRYPTION_KEY`: (opcional) Chave 32 caracteres para AES-256

## 📊 Banco de Dados

### Tabelas Principais

#### `tenants_registry`
Registro de clientes multi-tenant (empresas/revendedores).

#### `datacorp_checks`
Cache unificado de consultas CPF com:
- Hash SHA-256 do CPF (busca)
- CPF criptografado AES-256 (auditoria)
- Payload completo Bigdatacorp (JSONB)
- Status de compliance (approved/rejected/manual_review/error/pending)
- Score de risco (0.00 - 10.00)
- Expiração de cache (padrão: 30 dias)
- Custo API (R$ 0,07 ou R$ 0,00 se cache)

#### `compliance_audit_log`
Logs de todas as ações (view, check, reprocess, export, delete) para rastreabilidade.

### Políticas RLS (Row Level Security)

**Status**: Pendente de implementação

As tabelas estão preparadas para RLS. Para ativar:

```sql
-- Política: Tenants só veem seus próprios dados
CREATE POLICY "tenant_isolation_checks" ON datacorp_checks
FOR SELECT USING (
  tenant_id = current_setting('app.current_tenant_id')::uuid
);

-- Service role tem acesso total (backend)
CREATE POLICY "service_role_all_access" ON datacorp_checks
FOR ALL USING (auth.role() = 'service_role');
```

## 🚀 API Endpoints

### `POST /api/compliance/check`
Consulta processos judiciais de um CPF.

**Request:**
```json
{
  "cpf": "12345678900",
  "tenantId": "uuid-opcional",
  "leadId": "uuid-opcional",
  "submissionId": "uuid-opcional"
}
```

**Response:**
```json
{
  "checkId": "uuid",
  "status": "approved",
  "riskScore": 2.5,
  "fromCache": false,
  "totalLawsuits": 5,
  "asAuthor": 2,
  "asDefendant": 3,
  "firstLawsuitDate": "2020-01-15",
  "lastLawsuitDate": "2023-06-20",
  "consultedAt": "2025-11-13T15:00:00Z",
  "expiresAt": "2025-12-13T15:00:00Z"
}
```

### `GET /api/compliance/stats`
Estatísticas agregadas de consultas.

**Query params:**
- `tenantId` (opcional): Filtrar por tenant

**Response:**
```json
{
  "totalChecks": 150,
  "cacheSavings": 6.30,
  "avgResponseTime": 1200,
  "statusDistribution": {
    "approved": 120,
    "rejected": 10,
    "manual_review": 15,
    "error": 3,
    "pending": 2
  }
}
```

### `GET /api/compliance/recent`
Consultas recentes (10 últimas por padrão).

### `GET /api/compliance/history`
Histórico completo de consultas (50 últimas por padrão).

### `GET /api/compliance/check/:id`
Busca consulta específica por ID.

### `POST /api/compliance/reprocess/:id`
Reprocessa análise de risco de uma consulta existente (sem custo adicional).

### `GET /api/health`
Health check do sistema.

**Response:**
```json
{
  "status": "ok",
  "bigdatacorpConfigured": true,
  "timestamp": "2025-11-13T15:53:42.424Z"
}
```

## 🧮 Análise de Risco Jurídico

### Algoritmo de Scoring (0.00 - 10.00)

```
riskScore = (TotalLawsuits × 0.5) 
          + (TotalLawsuitsAsDefendant × 2.0)
          + (TotalLawsuitsAsAuthor × 0.3)
          + (ProcessosAtivos × 1.5)
          + (ProcessosCriminais × 3.0)
          + (ProcessosTrabalhistas × 1.0)
```

### Regras de Classificação

| Status | Condição |
|--------|----------|
| **rejected** | ≥ 3 processos criminais OU score ≥ 8.0 |
| **manual_review** | Score ≥ 5.0 OU ≥ 5 processos ativos OU score ≥ 3.0 |
| **approved** | Score < 3.0 e não atende critérios acima |
| **error** | Falha na consulta API |
| **pending** | Aguardando processamento |

## 💰 Economia de Custos

### Sistema de Cache Inteligente

1. **Primeira consulta**: R$ 0,07 (chama API Bigdatacorp)
2. **Consultas subsequentes** (mesmo CPF + tenant dentro de 30 dias): R$ 0,00 (cache)
3. **Economia média esperada**: 60% (segundo documentação)

**Exemplo:**
- 1000 consultas/mês sem cache: R$ 70,00
- 1000 consultas/mês com 60% cache: R$ 28,00
- **Economia mensal**: R$ 42,00

## 🔧 Configuração e Deploy

### Desenvolvimento Local

```bash
npm install
npm run db:push      # Criar tabelas
npm run dev          # Iniciar dev server (porta 5000)
```

### Produção (Replit Deploy)

1. **Build configurado automaticamente**:
   - Frontend: `vite build` → `dist/public`
   - Backend: `esbuild server/index.ts` → `dist/index.js`

2. **Deployment target**: `autoscale` (stateless, cost-effective)

3. **Start command**: `npm run start`

### Variáveis de Ambiente Necessárias

```bash
DATABASE_URL=postgresql://...  # Auto-provisionado pelo Replit
BIGDATACORP_ACCESS_TOKEN=...   # Obrigatório para consultas
ENCRYPTION_KEY=...              # Opcional (32 chars para produção)
NODE_ENV=production
PORT=5000
```

## 📈 Próximos Passos

### Tarefas Pendentes

1. **Implementar RLS no PostgreSQL** para isolamento real multi-tenant
2. **Middleware de autenticação** (JWT ou session-based)
3. **Página de Tenants** no frontend
4. **Webhooks/notificações** (n8n, Evolution API, Resend)
5. **Exportação de relatórios** (CSV, PDF)
6. **Dashboard de administrador** (gerenciar tenants)
7. **Testes automatizados** (Vitest)

### Melhorias Sugeridas

- [ ] Adicionar paginação nas listas
- [ ] Implementar filtros avançados no histórico
- [ ] Dashboard de custos por tenant
- [ ] Gráficos de tendências temporais
- [ ] Notificações quando CPF muda de status
- [ ] Integração com CRM via webhooks

## 🧪 Testando o Sistema

### 1. Verificar API Status
```bash
curl http://localhost:5000/api/health
```

### 2. Consultar CPF de Teste
```bash
curl -X POST http://localhost:5000/api/compliance/check \
  -H "Content-Type: application/json" \
  -d '{"cpf": "12345678900"}'
```

### 3. Ver Estatísticas
```bash
curl http://localhost:5000/api/compliance/stats
```

## 📚 Documentação da API Bigdatacorp

- **Dataset**: `processes` (Processos Judiciais e Administrativos)
- **Preço**: R$ 0,07 por consulta (1-10.000 consultas/mês)
- **Timeout**: 30 segundos
- **Rate Limiting**: 2 requests/segundo (implementado no cliente)
- **Retry**: Backoff exponencial (máx 3 tentativas)

### Campos Retornados

- `TotalLawsuits`: Total de processos
- `TotalLawsuitsAsAuthor`: Como autor/reclamante
- `TotalLawsuitsAsDefendant`: Como réu/reclamado
- `TotalLawsuitsAsOther`: Outras participações
- `FirstLawsuitDate`: Data do primeiro processo
- `LastLawsuitDate`: Data do último processo
- `Lawsuits[]`: Lista completa com detalhes (tribunal, status, valor, etc)

## 👨‍💻 Desenvolvimento

### Mudanças Recentes (Nov 2025)

- ✅ Implementado cache unificado com PostgreSQL
- ✅ Análise de risco automatizada
- ✅ Criptografia LGPD-compliant
- ✅ Cliente Bigdatacorp com retry + rate limiting
- ✅ Frontend React completo com shadcn/ui
- ✅ API REST funcional
- ✅ Seed de tenant demo
- ✅ Deploy configurado (autoscale)

### Arquitetura de Decisões

1. **Por que Drizzle ORM?** Type-safe, performático, migrações automáticas
2. **Por que cache no DB e não Redis?** Simplicidade, persistência, RLS nativo
3. **Por que hash + encrypt?** Hash para busca rápida, encrypt para auditoria legal
4. **Por que 30 dias de cache?** Equilíbrio entre economia e atualização de dados
5. **Por que rate limiting 2 req/s?** Conservador para evitar throttling da API

## 📝 Licença

MIT

---

**Última atualização**: 13 de novembro de 2025
**Versão**: 1.0.0
**Status**: ✅ Produção pronto (pendente RLS + autenticação para multi-tenant real)

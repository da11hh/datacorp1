import axios, { AxiosError } from "axios";

const BIGDATACORP_API_URL = process.env.BIGDATACORP_API_URL || "https://plataforma.bigdatacorp.com.br/pessoas";
const BIGDATACORP_ACCESS_TOKEN = process.env.BIGDATACORP_ACCESS_TOKEN;

class RateLimiter {
  private tokens: number;
  private lastRefill: number;
  private readonly maxTokens: number;
  private readonly refillRate: number;

  constructor(requestsPerSecond: number = 2) {
    this.maxTokens = requestsPerSecond;
    this.tokens = requestsPerSecond;
    this.refillRate = requestsPerSecond;
    this.lastRefill = Date.now();
  }

  private refillTokens(): void {
    const now = Date.now();
    const timePassed = (now - this.lastRefill) / 1000;
    const tokensToAdd = timePassed * this.refillRate;
    
    this.tokens = Math.min(this.maxTokens, this.tokens + tokensToAdd);
    this.lastRefill = now;
  }

  async acquire(): Promise<void> {
    this.refillTokens();

    if (this.tokens >= 1) {
      this.tokens -= 1;
      return;
    }

    const waitTime = ((1 - this.tokens) / this.refillRate) * 1000;
    await new Promise(resolve => setTimeout(resolve, waitTime));
    
    this.refillTokens();
    this.tokens -= 1;
  }
}

const rateLimiter = new RateLimiter(2);

export interface BigdatacorpProcessesRequest {
  Datasets: string;
  q: string;
  returnupdates?: boolean;
  applyFiltersToStats?: boolean;
  returncvmprocesses?: boolean;
  updateslimit?: number;
}

export interface BigdatacorpLawsuit {
  Number?: string;
  Court?: string;
  CourtType?: string;
  CourtLevel?: number;
  State?: string;
  Status?: string;
  Value?: number;
  CaptureDate?: string;
  CloseDate?: string;
  LastMovementDate?: string;
  NoticeDate?: string;
  ResJudicataDate?: string;
  Subject?: string;
  InferredCNJSubjectName?: string;
  InferredCNJProcedureTypeName?: string;
  Parties?: Array<{
    Name?: string;
    Document?: string;
    Type?: string;
    Polarity?: string;
  }>;
  Updates?: Array<{
    Date?: string;
    Description?: string;
  }>;
}

export interface BigdatacorpProcessesResponse {
  Result: {
    Lawsuits: BigdatacorpLawsuit[];
    TotalLawsuits: number;
    TotalLawsuitsAsAuthor: number;
    TotalLawsuitsAsDefendant: number;
    TotalLawsuitsAsOther: number;
    FirstLawsuitDate?: string;
    LastLawsuitDate?: string;
  };
  Status: {
    Code: number;
    Message: string;
  };
}

function log(message: string, data?: any) {
  const timestamp = new Date().toISOString();
  console.log(`${timestamp} [bigdatacorp]`, message, data || "");
}

export async function consultarProcessosJudiciais(
  cpf: string,
  options: {
    returnupdates?: boolean;
    updateslimit?: number;
  } = {}
): Promise<BigdatacorpProcessesResponse> {
  if (!BIGDATACORP_ACCESS_TOKEN) {
    throw new Error("BIGDATACORP_ACCESS_TOKEN não configurado. Configure nas secrets do Replit.");
  }

  const requestPayload: BigdatacorpProcessesRequest = {
    Datasets: "processes",
    q: `doc{${cpf}}`,
    returnupdates: options.returnupdates ?? false,
    updateslimit: options.updateslimit ?? 5,
  };

  log("Consultando Bigdatacorp API", { cpf: cpf.substring(0, 3) + "***" });

  await rateLimiter.acquire();

  try {
    const response = await axios.post<BigdatacorpProcessesResponse>(
      BIGDATACORP_API_URL,
      requestPayload,
      {
        headers: {
          Authorization: `Bearer ${BIGDATACORP_ACCESS_TOKEN}`,
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        timeout: 30000,
      }
    );

    if (!response.data.Status || response.data.Status.Code !== 200) {
      const errorMsg = response.data.Status?.Message || JSON.stringify(response.data);
      log("Erro na API Bigdatacorp", { 
        code: response.data.Status?.Code, 
        message: errorMsg,
        fullResponse: response.data 
      });
      throw new Error(`Bigdatacorp retornou erro: ${errorMsg}`);
    }

    log("Consulta Bigdatacorp bem-sucedida", {
      totalProcessos: response.data.Result.TotalLawsuits,
      statusCode: response.data.Status.Code,
    });

    return response.data;
  } catch (error) {
    if (error instanceof AxiosError) {
      log("Erro HTTP na API Bigdatacorp", {
        status: error.response?.status,
        statusText: error.response?.statusText,
        message: error.message,
        data: error.response?.data,
      });
      
      const errorDetail = error.response?.data?.Status?.Message 
        || error.response?.data?.message 
        || error.response?.statusText 
        || error.message;
      
      throw new Error(`Bigdatacorp API falhou (${error.response?.status || 'network error'}): ${errorDetail}`);
    }
    throw error;
  }
}

export async function consultarProcessosJudiciaisComRetry(
  cpf: string,
  maxRetries = 3
): Promise<BigdatacorpProcessesResponse> {
  let lastError: Error;

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      return await consultarProcessosJudiciais(cpf);
    } catch (error) {
      lastError = error as Error;

      if (attempt < maxRetries) {
        const delayMs = Math.pow(2, attempt) * 1000;
        log(`Tentativa ${attempt} falhou, aguardando ${delayMs}ms antes de retry...`);
        await new Promise((resolve) => setTimeout(resolve, delayMs));
      }
    }
  }

  throw new Error(`Falha após ${maxRetries} tentativas: ${lastError!.message}`);
}

export function isBigdatacorpConfigured(): boolean {
  return !!BIGDATACORP_ACCESS_TOKEN;
}

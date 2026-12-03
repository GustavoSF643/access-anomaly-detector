export const VOLUME_RULE = "volume_incomum";
export const OFF_HOURS_RULE = "horario_atipico";

export const VOLUME_LIMIT = 50;
export const WINDOW_MS = 15 * 60 * 1000;
export const TIME_ZONE = "America/Sao_Paulo";

const CLASSIFICATIONS = [
  "Confidencial",
  "Restrito",
  "Interno",
  "Público",
] as const;
const MAX_AHEAD_MS = 5 * 60 * 1000;
const MAX_DELAY_MS = 24 * 60 * 60 * 1000;

export type Classification = (typeof CLASSIFICATIONS)[number];

export type DownloadEvent = {
  account: string;
  action: string;
  occurredAt: string;
  classification: Classification;
  resourceId: string;
};

export type Alert = {
  account: string;
  rule: typeof VOLUME_RULE | typeof OFF_HOURS_RULE;
  count?: number;
  occurredAt: string;
  resourceIds: string[];
};

export type Rejection = {
  reason: string;
};

export type IngestResult = {
  alerts: Alert[];
  rejection?: Rejection;
};

export type Detector = {
  ingest(input: unknown): IngestResult;
};

type AccountState = {
  downloads: { occurredAtMs: number; occurredAt: string; resourceId: string }[];
  lastAlertMs: Partial<Record<Alert["rule"], number>>;
};

type ParseOk = { ok: true; event: DownloadEvent & { occurredAtMs: number } };
type ParseFail = { ok: false; reason: string };

const isoWithOffset =
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(Z|[+-]\d{2}:\d{2})$/;

function parseEvent(input: unknown, nowMs: number): ParseOk | ParseFail {
  if (input === null || typeof input !== "object") {
    return { ok: false, reason: "evento_invalido" };
  }
  const value = input as Record<string, unknown>;
  if (typeof value.account !== "string" || value.account.trim() === "") {
    return { ok: false, reason: "conta_obrigatoria" };
  }
  if (
    typeof value.occurredAt !== "string" ||
    !isoWithOffset.test(value.occurredAt)
  ) {
    return { ok: false, reason: "horario_invalido" };
  }
  const occurredAtMs = Date.parse(value.occurredAt);
  if (Number.isNaN(occurredAtMs)) {
    return { ok: false, reason: "horario_invalido" };
  }
  if (
    occurredAtMs - nowMs > MAX_AHEAD_MS ||
    nowMs - occurredAtMs > MAX_DELAY_MS
  ) {
    return { ok: false, reason: "horario_fora_da_tolerancia" };
  }
  if (
    typeof value.classification !== "string" ||
    !CLASSIFICATIONS.includes(value.classification as Classification)
  ) {
    return { ok: false, reason: "classificacao_invalida" };
  }
  if (value.action !== "download") {
    return { ok: false, reason: "acao_invalida" };
  }
  if (typeof value.resourceId !== "string" || value.resourceId.trim() === "") {
    return { ok: false, reason: "recurso_obrigatorio" };
  }
  return {
    ok: true,
    event: {
      account: value.account,
      action: "download",
      occurredAt: value.occurredAt,
      occurredAtMs,
      classification: value.classification as Classification,
      resourceId: value.resourceId,
    },
  };
}

function zonedHms(ms: number): { weekday: string; hms: number } {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: TIME_ZONE,
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date(ms));
  const get = (type: string) =>
    parts.find((part) => part.type === type)?.value ?? "";
  const hour = Number(get("hour"));
  const minute = Number(get("minute"));
  const second = Number(get("second"));
  return {
    weekday: get("weekday"),
    hms: hour * 3600 + minute * 60 + second,
  };
}

export function isAtypicalHour(occurredAtMs: number): boolean {
  const { weekday, hms } = zonedHms(occurredAtMs);
  const businessDay = ["Mon", "Tue", "Wed", "Thu", "Fri"].includes(weekday);
  const inWindow = hms >= 8 * 3600 && hms <= 18 * 3600;
  return !(businessDay && inWindow);
}

function suppressed(
  lastAlertMs: number | undefined,
  occurredAtMs: number,
): boolean {
  return lastAlertMs !== undefined && occurredAtMs <= lastAlertMs + WINDOW_MS;
}

function alertBase(
  event: DownloadEvent & { occurredAtMs: number },
): Pick<Alert, "account" | "occurredAt"> {
  return { account: event.account, occurredAt: event.occurredAt };
}

/**
 * Avalia cada evento na entrada, em stream, como o ADR-059 descreve.
 * Estado por conta fica em memória. Não persiste depois de um reinício.
 * Não envia e-mail: devolve a decisão. O alerta não copia conteúdo nem título.
 */
export function createDetector(options: { now?: () => Date } = {}): Detector {
  const now = options.now ?? (() => new Date());
  const accounts = new Map<string, AccountState>();

  return {
    ingest(input: unknown): IngestResult {
      const parsed = parseEvent(input, now().getTime());
      if (!parsed.ok) {
        return { alerts: [], rejection: { reason: parsed.reason } };
      }
      const event = parsed.event;
      if (event.classification !== "Confidencial") {
        return { alerts: [] };
      }

      const state = accounts.get(event.account) ?? {
        downloads: [],
        lastAlertMs: {},
      };
      state.downloads = state.downloads.filter(
        (download) => event.occurredAtMs - download.occurredAtMs <= WINDOW_MS,
      );
      state.downloads.push({
        occurredAtMs: event.occurredAtMs,
        occurredAt: event.occurredAt,
        resourceId: event.resourceId,
      });
      accounts.set(event.account, state);

      const alerts: Alert[] = [];

      if (
        state.downloads.length > VOLUME_LIMIT &&
        !suppressed(state.lastAlertMs[VOLUME_RULE], event.occurredAtMs)
      ) {
        alerts.push({
          ...alertBase(event),
          rule: VOLUME_RULE,
          count: state.downloads.length,
          resourceIds: state.downloads.map((download) => download.resourceId),
        });
        state.lastAlertMs[VOLUME_RULE] = event.occurredAtMs;
      }

      if (
        isAtypicalHour(event.occurredAtMs) &&
        !suppressed(state.lastAlertMs[OFF_HOURS_RULE], event.occurredAtMs)
      ) {
        alerts.push({
          ...alertBase(event),
          rule: OFF_HOURS_RULE,
          resourceIds: [event.resourceId],
        });
        state.lastAlertMs[OFF_HOURS_RULE] = event.occurredAtMs;
      }

      return { alerts };
    },
  };
}

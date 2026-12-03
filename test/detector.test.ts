import { describe, expect, it } from "vitest";
import {
  createDetector,
  OFF_HOURS_RULE,
  VOLUME_RULE,
  type DownloadEvent,
} from "../src/detector.ts";

const ACCOUNT = "ana.qa@empresa.test";
const PLANTED = "arquivo de teste";

function confidential(
  resourceId: string,
  occurredAt: string,
): DownloadEvent & { fileContent: string } {
  return {
    account: ACCOUNT,
    action: "download",
    occurredAt,
    classification: "Confidencial",
    resourceId,
    fileContent: PLANTED,
  };
}

function publicDownload(resourceId: string, occurredAt: string) {
  return {
    ...confidential(resourceId, occurredAt),
    classification: "Público" as const,
  };
}

function resourceIds(from: number, to: number): string[] {
  const ids: string[] = [];
  for (let n = from; n <= to; n += 1) {
    ids.push(`DOC-TEST-${String(n).padStart(3, "0")}`);
  }
  return ids;
}

function ingestMany(
  detector: ReturnType<typeof createDetector>,
  events: unknown[],
) {
  let last = detector.ingest(events[0]);
  for (const event of events.slice(1)) {
    last = detector.ingest(event);
  }
  return last;
}

function alertsOf(
  result: ReturnType<ReturnType<typeof createDetector>["ingest"]>,
  rule: string,
) {
  return result.alerts.filter((alert) => alert.rule === rule);
}

describe("volume_incomum", () => {
  it("should not alert when the account finishes 50 confidential downloads in 15 minutes", () => {
    const detector = createDetector({
      now: () => new Date("2026-12-01T10:15:00-03:00"),
    });
    const events = resourceIds(1, 50).map((id, index) =>
      confidential(
        id,
        `2026-12-01T10:00:${String(index).padStart(2, "0")}-03:00`,
      ),
    );

    const result = ingestMany(detector, events);

    expect(alertsOf(result, VOLUME_RULE)).toHaveLength(0);
  });

  it("should alert volume_incomum when the 51st confidential download lands in the 15 minute window", () => {
    const detector = createDetector({
      now: () => new Date("2026-12-01T10:15:00-03:00"),
    });
    const ids = resourceIds(1, 51);
    const events = ids.map((id, index) => {
      const minute = Math.min(index, 14);
      const second = index === 50 ? 59 : 0;
      return confidential(
        id,
        `2026-12-01T10:${String(minute).padStart(2, "0")}:${String(second).padStart(2, "0")}-03:00`,
      );
    });

    const result = ingestMany(detector, events);

    const alerts = alertsOf(result, VOLUME_RULE);
    expect(alerts).toHaveLength(1);
    expect(alerts[0]).toMatchObject({
      account: ACCOUNT,
      rule: VOLUME_RULE,
      count: 51,
      occurredAt: "2026-12-01T10:14:59-03:00",
      resourceIds: ids,
    });
    expect(JSON.stringify(alerts[0])).not.toContain(PLANTED);
  });

  it("should not alert volume when 51 downloads are classified as Público", () => {
    const detector = createDetector({
      now: () => new Date("2026-12-01T10:15:00-03:00"),
    });
    const events = resourceIds(1, 51).map((id, index) =>
      publicDownload(
        id,
        `2026-12-01T10:${String(Math.min(index, 14)).padStart(2, "0")}:00-03:00`,
      ),
    );

    const result = ingestMany(detector, events);

    expect(alertsOf(result, VOLUME_RULE)).toHaveLength(0);
  });
});

describe("horario_atipico", () => {
  it("should not alert off-hours when a confidential download occurs at 18:00:00 on a Tuesday", () => {
    const occurredAt = "2026-12-01T18:00:00-03:00";
    const detector = createDetector({ now: () => new Date(occurredAt) });

    const result = detector.ingest(confidential("DOC-TEST-001", occurredAt));

    expect(alertsOf(result, OFF_HOURS_RULE)).toHaveLength(0);
  });

  it("should alert horario_atipico when a confidential download occurs at 18:00:01 on a Tuesday", () => {
    const occurredAt = "2026-12-01T18:00:01-03:00";
    const detector = createDetector({ now: () => new Date(occurredAt) });

    const result = detector.ingest(confidential("DOC-TEST-001", occurredAt));

    const alerts = alertsOf(result, OFF_HOURS_RULE);
    expect(alerts).toHaveLength(1);
    expect(alerts[0]).toMatchObject({
      account: ACCOUNT,
      rule: OFF_HOURS_RULE,
      occurredAt,
      resourceIds: ["DOC-TEST-001"],
    });
    expect(JSON.stringify(alerts[0])).not.toContain(PLANTED);
  });

  it("should alert horario_atipico when a confidential download occurs at 10:00:00 on a Saturday", () => {
    const occurredAt = "2026-12-05T10:00:00-03:00";
    const detector = createDetector({ now: () => new Date(occurredAt) });

    const result = detector.ingest(confidential("DOC-TEST-001", occurredAt));

    expect(alertsOf(result, OFF_HOURS_RULE)).toHaveLength(1);
  });
});

describe("acesso dentro do padrão", () => {
  it("should not alert when 10 confidential downloads happen at 10:30:00 on a Wednesday", () => {
    const occurredAt = "2026-12-02T10:30:00-03:00";
    const detector = createDetector({ now: () => new Date(occurredAt) });
    const events = resourceIds(1, 10).map((id) => confidential(id, occurredAt));

    const result = ingestMany(detector, events);

    expect(result.alerts).toHaveLength(0);
  });

  it("should not alert when 200 Público downloads happen in 15 minutes during business hours", () => {
    const detector = createDetector({
      now: () => new Date("2026-12-02T10:45:00-03:00"),
    });
    const events = Array.from({ length: 200 }, (_, index) =>
      publicDownload(`PUB-TEST-${index + 1}`, "2026-12-02T10:30:00-03:00"),
    );

    const result = ingestMany(detector, events);

    expect(result.alerts).toHaveLength(0);
  });
});

describe("as duas regras no mesmo acesso", () => {
  it("should emit horario_atipico when the first download occurs at 22:56:00 and only volume_incomum when the 51st occurs at 23:10:00", () => {
    const detector = createDetector({
      now: () => new Date("2026-12-01T23:11:00-03:00"),
    });
    const ids = resourceIds(1, 51);
    const firstOccurredAt = "2026-12-01T22:56:00-03:00";
    const fiftyFirstOccurredAt = "2026-12-01T23:10:00-03:00";
    const events = ids.map((id, index) => {
      const occurredAt =
        index === 50
          ? fiftyFirstOccurredAt
          : `2026-12-01T22:56:${String(index).padStart(2, "0")}-03:00`;
      return confidential(id, occurredAt);
    });

    const first = detector.ingest(events[0]);
    const firstOffHours = alertsOf(first, OFF_HOURS_RULE);
    expect(firstOffHours).toHaveLength(1);
    expect(firstOffHours[0]).toMatchObject({
      account: ACCOUNT,
      rule: OFF_HOURS_RULE,
      occurredAt: firstOccurredAt,
      resourceIds: ["DOC-TEST-001"],
    });
    expect(JSON.stringify(firstOffHours[0])).not.toContain(PLANTED);

    const fiftyFirst = ingestMany(detector, events.slice(1));
    const volume = alertsOf(fiftyFirst, VOLUME_RULE);
    expect(volume).toHaveLength(1);
    expect(volume[0]).toMatchObject({
      account: ACCOUNT,
      rule: VOLUME_RULE,
      count: 51,
      occurredAt: fiftyFirstOccurredAt,
      resourceIds: ids,
    });
    expect(alertsOf(fiftyFirst, OFF_HOURS_RULE)).toHaveLength(0);
    expect(JSON.stringify(fiftyFirst.alerts)).not.toContain(PLANTED);
  });
});

describe("supressão de 15 minutos", () => {
  it("should not send a second volume_incomum before 15 minutes, and should send a new one after", () => {
    const detector = createDetector({
      now: () => new Date("2026-12-01T10:35:00-03:00"),
    });
    const first = resourceIds(1, 51).map((id, index) =>
      confidential(
        id,
        index === 50
          ? "2026-12-01T10:15:00-03:00"
          : `2026-12-01T10:00:${String(index).padStart(2, "0")}-03:00`,
      ),
    );
    ingestMany(detector, first);

    const at1020 = ingestMany(
      detector,
      resourceIds(52, 102).map((id) =>
        confidential(id, "2026-12-01T10:20:00-03:00"),
      ),
    );
    expect(alertsOf(at1020, VOLUME_RULE)).toHaveLength(0);

    const at102959 = ingestMany(
      detector,
      resourceIds(103, 153).map((id) =>
        confidential(id, "2026-12-01T10:29:59-03:00"),
      ),
    );
    expect(alertsOf(at102959, VOLUME_RULE)).toHaveLength(0);

    const at103001 = detector.ingest(
      confidential("DOC-TEST-154", "2026-12-01T10:30:01-03:00"),
    );
    expect(alertsOf(at103001, VOLUME_RULE)).toHaveLength(1);
  });

  it("should still send horario_atipico of the same account during the volume suppression window", () => {
    const detector = createDetector({
      now: () => new Date("2026-12-01T23:20:00-03:00"),
    });
    const first = resourceIds(1, 51).map((id, index) =>
      confidential(
        id,
        index === 50
          ? "2026-12-01T23:00:00-03:00"
          : `2026-12-01T22:45:${String(index).padStart(2, "0")}-03:00`,
      ),
    );
    ingestMany(detector, first);

    const result = detector.ingest(
      confidential("DOC-TEST-060", "2026-12-01T23:05:00-03:00"),
    );

    expect(alertsOf(result, VOLUME_RULE)).toHaveLength(0);
    expect(alertsOf(result, OFF_HOURS_RULE)).toHaveLength(1);
  });
});

describe("validação", () => {
  it("should reject an event without account and not emit an anomaly alert", () => {
    const detector = createDetector({
      now: () => new Date("2026-12-01T10:30:00-03:00"),
    });

    const result = detector.ingest({
      account: "",
      action: "download",
      occurredAt: "2026-12-01T10:30:00-03:00",
      classification: "Confidencial",
      resourceId: "DOC-TEST-001",
    });

    expect(result.rejection).toBeDefined();
    expect(result.alerts).toHaveLength(0);
  });
});

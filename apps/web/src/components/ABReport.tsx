import { useCallback, useEffect, useState } from "react";
import { Trans, useTranslation } from "react-i18next";
import { api, type ABReport as Report } from "../lib/api";
import Tooltip from "./Tooltip";
import Dialog from "./Dialog";
import AsyncState from "./AsyncState";

interface Props {
  open: boolean;
  groupId: string;
  onClose: () => void;
}

const pct = (n: number) => `${Math.round(n * 100)}%`;
const fmtDuration = (ms: number) => {
  if (!ms) return "—";
  if (ms < 1000) return `${Math.round(ms)}ms`;
  const s = ms / 1000;
  if (s < 60) return `${s.toFixed(1)}s`;
  return `${Math.floor(s / 60)}m${Math.round(s % 60)}s`;
};
const fmtCost = (c: number) => (c ? `$${c.toFixed(4)}` : "$0");
const passTone = (rate: number) =>
  rate >= 0.9 ? "good" : rate >= 0.6 ? "warn" : "bad";

export default function ABReport({ open, groupId, onClose }: Props) {
  const { t } = useTranslation();
  const [report, setReport] = useState<Report | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setReport(await api.abReport(groupId));
      setLoadError("");
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : t("modals:abReport.loadFailed"));
    } finally {
      setLoading(false);
    }
  }, [groupId, t]);

  useEffect(() => {
    if (!open || !groupId) return;
    void load();
    const timer = setInterval(() => void load(), 2000);
    return () => clearInterval(timer);
  }, [open, groupId, load]);

  const allDone =
    report != null &&
    report.arms.length > 0 &&
    report.arms.every((a) => a.done === a.runs && a.runs > 0);
  const winner = report?.arms.find((a) => a.arm === report.recommendedArm);

  return (
    <Dialog
      open={open}
      onClose={onClose}
      className="modal modal--wide"
      ariaLabel={t("modals:abReport.title")}
    >
      <div className="modal__header">
        <h2>{t("modals:abReport.title")}</h2>
        <div style={{ display: "flex", gap: 8 }}>
          <button
            className="btn btn--ghost btn--sm"
            onClick={() => void load()}
            disabled={loading}
          >
            {t("common.refresh")}
          </button>
          <Tooltip content={t("common.close")}>
            <button className="icon-btn" onClick={onClose} aria-label={t("common.close")}>
              ✕
            </button>
          </Tooltip>
        </div>
      </div>
      <div className="modal__body">
          {loadError && !report ? (
            <AsyncState
              kind="error"
              title={t("modals:abReport.loadFailed")}
              detail={loadError}
              actionLabel={t("common.refresh")}
              onAction={() => void load()}
            />
          ) : !report ? (
            <AsyncState kind="loading" title={t("modals:reports.loading")} />
          ) : report.arms.length === 0 ? (
            <AsyncState kind="empty" title={t("modals:abReport.empty")} />
          ) : (
            <>
              <p className="muted">
                <Trans
                  i18nKey="modals:abReport.groupLine"
                  values={{ id: report.groupId }}
                  components={{ mono: <span className="mono" /> }}
                />
                {!allDone && t("modals:abReport.partial")}
              </p>
              <table className="run-table abtable">
                <thead>
                  <tr>
                    <th>{t("modals:abReport.arm")}</th>
                    <th>{t("modals:abReport.promptVariant")}</th>
                    <th className="num">{t("modals:reports.runs")}</th>
                    <th className="num">{t("modals:reports.passRate")}</th>
                    <th className="num">{t("modals:abReport.qualityScore")}</th>
                    <th>{t("modals:abReport.gateVerdict")}</th>
                    <th className="num">{t("modals:reports.avgRework")}</th>
                    <th className="num">{t("modals:reports.avgDuration")}</th>
                    <th className="num">{t("modals:abReport.avgCost")}</th>
                  </tr>
                </thead>
                <tbody>
                  {report.arms.map((a) => {
                    const running = a.done < a.runs;
                    const isWinner = a.arm === report.recommendedArm;
                    return (
                      <tr key={a.arm} className={isWinner ? "winner" : ""}>
                        <td className="ab-arm">
                          <span className="ab-arm__label">{a.arm}</span>
                          {isWinner && (
                            <span className="ab-badge is-winner">
                              {t("modals:abReport.recommended")}
                            </span>
                          )}
                          <span
                            className={`ab-badge ${running ? "is-running" : a.done > 0 ? "is-done" : ""}`}
                          >
                            {running
                              ? t("modals:abReport.running", {
                                  done: a.done,
                                  runs: a.runs,
                                })
                              : a.done > 0
                                ? t("modals:abReport.done")
                                : t("modals:abReport.noRuns")}
                          </span>
                        </td>
                        <td className="ab-prompt">{a.prompt ?? "—"}</td>
                        <td>{a.runs}</td>
                        <td
                          className={`num mono eval-rate--${passTone(a.passRate)}`}
                        >
                          {pct(a.passRate)}
                        </td>
                        <td className="num mono">{a.avgScore.toFixed(2)}</td>
                        <td className="ab-gate">
                          {a.gate == null ? (
                            <span className="muted">{t("modals:abReport.gateNone")}</span>
                          ) : a.gate.passed == null ? (
                            <span className="muted">{t("modals:abReport.gateNoVerdict")}</span>
                          ) : (
                            <span className="ab-gate__cell">
                              <span className="ab-gate__row">
                                <span className={`ab-badge ${a.gate.passed ? "is-done" : "is-failed"}`}>
                                  {a.gate.passed
                                    ? t("modals:abReport.gatePassed", { score: a.gate.score ?? "—" })
                                    : t("modals:abReport.gateFailed", { score: a.gate.score ?? "—" })}
                                </span>
                                {a.gate.meetsBar === false && a.gate.minScore != null && (
                                  <span className="ab-gate__below">
                                    {t("modals:abReport.gateBelowBar", { bar: a.gate.minScore })}
                                  </span>
                                )}
                                {a.gate.mutatesInBetween && (
                                  <Tooltip content={t("modals:abReport.gateMutatesHint")}>
                                    <span className="ab-gate__warn" aria-label="mutates">
                                      ⚠
                                    </span>
                                  </Tooltip>
                                )}
                              </span>
                              {a.gate.reason && (
                                <span className="ab-gate__reason" title={a.gate.reason}>
                                  {a.gate.reason}
                                </span>
                              )}
                            </span>
                          )}
                        </td>
                        <td className="num mono">{a.avgRework.toFixed(2)}</td>
                        <td className="num mono">
                          {fmtDuration(a.avgDurationMs)}
                        </td>
                        <td className="num mono">{fmtCost(a.avgCost)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {winner && allDone && (
                <div className="ab-winner-note">
                  <Trans
                    i18nKey="modals:abReport.winnerNote"
                    values={{ arm: winner.arm, rate: pct(winner.passRate) }}
                    components={{ strong: <strong /> }}
                  />
                </div>
              )}
              <p className="form-hint" style={{ marginTop: 8 }}>
                {t("modals:abReport.gateFootnote")}
              </p>
            </>
          )}
      </div>
    </Dialog>
  );
}

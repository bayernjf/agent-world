import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { formatDateTime } from "../i18n/utils";
import type { Graph } from "@agent-world/core";
import { TemplatePreview } from "./TemplatePicker";
import { useToast } from "../store/toast";
import { useConfirmAction } from "./useConfirmAction";
import AsyncState from "./AsyncState";
import {
  diffGraphs,
  diffText,
  formatDiffValue,
  INLINE_DIFF_MIN_CHARS,
  type GraphDiff,
} from "../lib/graph-diff";

interface VersionSummary {
  id: string;
  graphId: string;
  name: string;
  note: string;
  contentHash: string;
  createdAt: number;
}

interface VersionsResponse {
  versions: VersionSummary[];
  /** Content hash of the graph as executed by the most recent run; null if never run. */
  latestRunHash: string | null;
  /** Content hash of the live graph right now. */
  currentHash: string;
}

interface Props {
  open: boolean;
  graphId: string;
  graphName: string;
  onClose: () => void;
  onRestored: () => void;
}

export default function VersionPanel({ open, graphId, graphName, onClose, onRestored }: Props) {
  const { t } = useTranslation();
  const [versions, setVersions] = useState<VersionSummary[]>([]);
  const [latestRunHash, setLatestRunHash] = useState<string | null>(null);
  const [currentHash, setCurrentHash] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [newName, setNewName] = useState("");
  const [newNote, setNewNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [preview, setPreview] = useState<{ name: string; graph: Graph } | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [compareMode, setCompareMode] = useState(false);
  const [baseId, setBaseId] = useState<string | null>(null);
  const [targetId, setTargetId] = useState<string | null>(null);
  const [diffView, setDiffView] = useState<{
    baseName: string;
    targetName: string;
    diff: GraphDiff;
    nameById: Map<string, string>;
  } | null>(null);
  const [diffLoading, setDiffLoading] = useState(false);
  const confirm = useConfirmAction();

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const res = await fetch(`/api/graphs/${graphId}/versions`);
      if (!res.ok) throw new Error(t("errors:api.requestFailed", { status: res.status }));
      const data = (await res.json()) as VersionsResponse;
      setVersions(data.versions ?? []);
      setLatestRunHash(data.latestRunHash ?? null);
      setCurrentHash(data.currentHash ?? null);
    } catch (error) {
      setVersions([]);
      setLatestRunHash(null);
      setCurrentHash(null);
      setLoadError((error as Error).message);
    } finally {
      setLoading(false);
    }
  }, [graphId, t]);

  useEffect(() => {
    if (open && graphId) load();
  }, [open, graphId, load]);

  async function saveVersion() {
    if (!newName.trim()) {
      setNewName(formatDateTime(new Date()));
    }
    setSaving(true);
    try {
      await fetch(`/api/graphs/${graphId}/versions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newName || formatDateTime(new Date()),
          note: newNote,
        }),
      });
      setNewName("");
      setNewNote("");
      load();
    } catch (e) {
      useToast.getState().show(
        t("modals:versionPanel.saveFailed", { message: (e as Error).message }),
        { ttlMs: 6000 },
      );
    } finally {
      setSaving(false);
    }
  }

  async function restoreVersionConfirmed(id: string) {
    try {
      const res = await fetch(`/api/graphs/${graphId}/versions/${id}/restore`, { method: "POST" });
      if (!res.ok) throw new Error(t("modals:versionPanel.restoreError"));
      onRestored();
      onClose();
    } catch (e) {
      useToast.getState().show(
        t("modals:versionPanel.restoreFailed", { message: (e as Error).message }),
        { ttlMs: 6000 },
      );
    }
  }

  function restoreVersion(id: string) {
    confirm.ask(
      { title: t("modals:versionPanel.restoreConfirm"), danger: true },
      () => void restoreVersionConfirmed(id),
    );
  }

  async function deleteVersionConfirmed(id: string) {
    try {
      await fetch(`/api/graphs/${graphId}/versions/${id}`, { method: "DELETE" });
      load();
    } catch (e) {
      useToast.getState().show(
        t("modals:versionPanel.deleteFailed", { message: (e as Error).message }),
        { ttlMs: 6000 },
      );
    }
  }

  function deleteVersion(id: string) {
    confirm.ask(
      { title: t("modals:versionPanel.deleteConfirm"), danger: true },
      () => void deleteVersionConfirmed(id),
    );
  }

  /** Load a version's full snapshot for the preview overlay (read-only). */
  async function openPreview(id: string) {
    setPreviewLoading(true);
    try {
      const res = await fetch(`/api/graphs/${graphId}/versions/${id}`);
      const data = (await res.json()) as { name: string; snapshot: Graph };
      setPreview({ name: data.name, graph: data.snapshot });
    } catch {
      useToast.getState().show(t("modals:versionPanel.previewFailed"), { ttlMs: 6000 });
    } finally {
      setPreviewLoading(false);
    }
  }

  /** Pick a version for slot A/B; once both are picked the diff loads. */
  function pickCompare(slot: "base" | "target", id: string) {
    let nextBase = baseId;
    let nextTarget = targetId;
    if (slot === "base") {
      // Clicking the already-picked base clears it; picking the target as
      // base swaps the two slots.
      if (id === baseId) nextBase = null;
      else if (id === targetId) {
        nextBase = id;
        nextTarget = baseId;
      } else nextBase = id;
    } else {
      if (id === targetId) nextTarget = null;
      else if (id === baseId) {
        nextTarget = id;
        nextBase = targetId;
      } else nextTarget = id;
    }
    setBaseId(nextBase);
    setTargetId(nextTarget);
    if (nextBase && nextTarget && nextBase !== nextTarget) {
      void openDiff(nextBase, nextTarget);
    }
  }

  async function openDiff(aId: string, bId: string) {
    setDiffLoading(true);
    try {
      const [aRes, bRes] = await Promise.all([
        fetch(`/api/graphs/${graphId}/versions/${aId}`),
        fetch(`/api/graphs/${graphId}/versions/${bId}`),
      ]);
      if (!aRes.ok || !bRes.ok) throw new Error("fetch failed");
      const a = (await aRes.json()) as { name: string; snapshot: Graph };
      const b = (await bRes.json()) as { name: string; snapshot: Graph };
      const nameById = new Map<string, string>();
      for (const n of [...a.snapshot.nodes, ...b.snapshot.nodes]) {
        if (!nameById.has(n.id)) nameById.set(n.id, n.name);
      }
      setDiffView({
        baseName: a.name,
        targetName: b.name,
        diff: diffGraphs(a.snapshot, b.snapshot),
        nameById,
      });
    } catch {
      useToast.getState().show(t("modals:versionPanel.diffFailed"), { ttlMs: 6000 });
    } finally {
      setDiffLoading(false);
    }
  }

  function exitCompareMode() {
    setCompareMode(false);
    setBaseId(null);
    setTargetId(null);
  }

  if (!open) return null;

  // Hoisted out of the JSX so the summary line stays a single translated string.
  const previewKinds = preview
    ? Object.entries(
        preview.graph.nodes.reduce<Record<string, number>>((acc, n) => {
          acc[n.kind] = (acc[n.kind] ?? 0) + 1;
          return acc;
        }, {}),
      )
        .map(([kind, count]) => `${kind}×${count}`)
        .join(" / ")
    : "";

  return (
    <>
      <div className="modal-overlay" onClick={onClose}>
        <div className="modal version-panel" onClick={(e) => e.stopPropagation()}>
        <div className="modal__header">
          <h2>{t("modals:versionPanel.title", { name: graphName })}</h2>
          <div className="version-panel__header-actions">
            <button
              className="btn btn--ghost btn--sm"
              onClick={() => (compareMode ? exitCompareMode() : setCompareMode(true))}
            >
              {compareMode
                ? t("modals:versionPanel.exitCompare")
                : t("modals:versionPanel.compareToggle")}
            </button>
            <button className="btn btn--ghost btn--sm" onClick={onClose}>{t("common.close")}</button>
          </div>
        </div>

        <div className="version-panel__save">
          <input
            type="text"
            placeholder={t("modals:versionPanel.namePlaceholder")}
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            className="input"
            style={{ flex: 1 }}
          />
          <input
            type="text"
            placeholder={t("modals:versionPanel.notePlaceholder")}
            value={newNote}
            onChange={(e) => setNewNote(e.target.value)}
            className="input"
            style={{ flex: 1 }}
          />
          <button className="btn btn--sm" onClick={saveVersion} disabled={saving}>
            {saving ? t("modals:versionPanel.saving") : t("modals:versionPanel.saveCurrent")}
          </button>
        </div>

        <div className="version-panel__list">
          {compareMode && (
            <p className="version-panel__compare-hint muted">
              {diffLoading
                ? t("modals:versionPanel.diffLoading")
                : t("modals:versionPanel.compareHint")}
            </p>
          )}
          {loadError && (
            <AsyncState
              kind="error"
              title={t("modals:versionPanel.loadFailed")}
              detail={loadError}
              actionLabel={t("common.refresh")}
              onAction={() => void load()}
            />
          )}
          {!loadError && loading && (
            <AsyncState kind="loading" title={t("common.loading")} />
          )}
          {!loadError && !loading && versions.length === 0 && (
            <AsyncState
              kind="empty"
              title={t("modals:versionPanel.empty", {
                button: t("modals:versionPanel.saveCurrent"),
              })}
            />
          )}
          {versions.map((v) => (
            <div key={v.id} className="version-item">
              <div className="version-item__head">
                <span className="version-item__name">
                  {v.name}
                  {latestRunHash && v.contentHash === latestRunHash && (
                    <span className="version-item__flag version-item__flag--ran">{t("modals:versionPanel.flagLastRun")}</span>
                  )}
                  {currentHash && v.contentHash === currentHash && (
                    <span className="version-item__flag version-item__flag--current">{t("modals:versionPanel.flagCurrent")}</span>
                  )}
                </span>
                <span className="muted">{formatDateTime(v.createdAt)}</span>
              </div>
              {v.note && v.note !== "auto" && <p className="version-item__note muted">{v.note}</p>}
              <div className="version-item__actions">
                {compareMode ? (
                  <>
                    <button
                      className={`btn btn--sm ${baseId === v.id ? "btn--primary" : "btn--ghost"}`}
                      aria-pressed={baseId === v.id}
                      onClick={() => pickCompare("base", v.id)}
                    >
                      {t("modals:versionPanel.compareBase")}
                    </button>
                    <button
                      className={`btn btn--sm ${targetId === v.id ? "btn--primary" : "btn--ghost"}`}
                      aria-pressed={targetId === v.id}
                      onClick={() => pickCompare("target", v.id)}
                    >
                      {t("modals:versionPanel.compareTarget")}
                    </button>
                  </>
                ) : (
                  <>
                    <button className="btn btn--ghost btn--sm" onClick={() => openPreview(v.id)} disabled={previewLoading}>
                      {t("modals:versionPanel.preview")}
                    </button>
                    <button className="btn btn--ghost btn--sm" onClick={() => restoreVersion(v.id)}>{t("modals:versionPanel.restore")}</button>
                    <button className="btn btn--ghost btn--sm btn--danger" onClick={() => deleteVersion(v.id)}>{t("common.delete")}</button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {preview && (
        <div className="modal-overlay" onClick={() => setPreview(null)}>
          <div className="modal version-preview" onClick={(e) => e.stopPropagation()}>
            <div className="modal__header">
              <h2>{preview.name}</h2>
              <button className="btn btn--ghost btn--sm" onClick={() => setPreview(null)}>{t("common.close")}</button>
            </div>
            <div className="version-preview__body">
              <TemplatePreview
                nodes={preview.graph.nodes.map((n) => ({ id: n.id, kind: n.kind, x: n.x, y: n.y }))}
                edges={preview.graph.edges.map((e) => ({ from: e.from, to: e.to, kind: e.kind }))}
              />
              <p className="version-preview__summary muted">
                {t("modals:versionPanel.previewSummary", {
                  nodes: preview.graph.nodes.length,
                  edges: preview.graph.edges.length,
                  kinds: previewKinds,
                })}
              </p>
            </div>
          </div>
        </div>
      )}

      {diffView && (
        <div className="modal-overlay" onClick={() => setDiffView(null)}>
          <div className="modal version-preview version-diff-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal__header">
              <h2>
                {t("modals:versionPanel.diffTitle", {
                  base: diffView.baseName,
                  target: diffView.targetName,
                })}
              </h2>
              <button className="btn btn--ghost btn--sm" onClick={() => setDiffView(null)}>{t("common.close")}</button>
            </div>
            <div className="version-preview__body version-diff__body">
              {diffView.diff.identical && (
                <p className="muted">{t("modals:versionPanel.diffIdentical")}</p>
              )}
              {!diffView.diff.identical && (
                <>
                  <DiffGroup
                    title={t("modals:versionPanel.diffNodesAdded", { n: diffView.diff.nodesAdded.length })}
                    tone="added"
                    hidden={diffView.diff.nodesAdded.length === 0}
                  >
                    {diffView.diff.nodesAdded.map((n) => (
                      <li key={n.id} className="version-diff__item">
                        <span className="version-diff__node-name">{n.name}</span>
                        <span className="muted">{t(`nodes:${n.kind}`)}</span>
                      </li>
                    ))}
                  </DiffGroup>
                  <DiffGroup
                    title={t("modals:versionPanel.diffNodesRemoved", { n: diffView.diff.nodesRemoved.length })}
                    tone="removed"
                    hidden={diffView.diff.nodesRemoved.length === 0}
                  >
                    {diffView.diff.nodesRemoved.map((n) => (
                      <li key={n.id} className="version-diff__item">
                        <span className="version-diff__node-name">{n.name}</span>
                        <span className="muted">{t(`nodes:${n.kind}`)}</span>
                      </li>
                    ))}
                  </DiffGroup>
                  <DiffGroup
                    title={t("modals:versionPanel.diffNodesChanged", { n: diffView.diff.nodesChanged.length })}
                    tone="changed"
                    hidden={diffView.diff.nodesChanged.length === 0}
                  >
                    {diffView.diff.nodesChanged.map((nc) => {
                      const pos = nc.changes.filter((c) => c.path === "x" || c.path === "y");
                      const fields = nc.changes.filter((c) => c.path !== "x" && c.path !== "y");
                      return (
                        <li key={nc.id} className="version-diff__item version-diff__item--block">
                          <div>
                            <span className="version-diff__node-name">{nc.name}</span>
                            <span className="muted">{t(`nodes:${nc.kind}`)}</span>
                          </div>
                          {pos.length === 2 && (
                            <div className="version-diff__field">
                              <span className="muted">{t("modals:versionPanel.diffPosition")}: </span>
                              <code>({formatDiffValue(pos.find((p) => p.path === "x")?.before)}, {formatDiffValue(pos.find((p) => p.path === "y")?.before)})</code>
                              {" → "}
                              <code>({formatDiffValue(pos.find((p) => p.path === "x")?.after)}, {formatDiffValue(pos.find((p) => p.path === "y")?.after)})</code>
                            </div>
                          )}
                          {fields.map((c) => {
                            const longText =
                              typeof c.before === "string" &&
                              typeof c.after === "string" &&
                              (c.before.length >= INLINE_DIFF_MIN_CHARS ||
                                c.after.length >= INLINE_DIFF_MIN_CHARS);
                            return (
                              <div key={c.path} className="version-diff__field">
                                <code>{c.path}</code>:{" "}
                                {longText ? (
                                  <InlineTextDiff before={c.before as string} after={c.after as string} />
                                ) : (
                                  <>
                                    <code className="version-diff__val--old">{formatDiffValue(c.before)}</code>
                                    {" → "}
                                    <code className="version-diff__val--new">{formatDiffValue(c.after)}</code>
                                  </>
                                )}
                              </div>
                            );
                          })}
                        </li>
                      );
                    })}
                  </DiffGroup>
                  <DiffGroup
                    title={t("modals:versionPanel.diffEdgesAdded", { n: diffView.diff.edgesAdded.length })}
                    tone="added"
                    hidden={diffView.diff.edgesAdded.length === 0}
                  >
                    {diffView.diff.edgesAdded.map((e, i) => (
                      <li key={`${e.from}-${e.to}-${i}`} className="version-diff__item">
                        {diffView.nameById.get(e.from) ?? e.from.slice(0, 8)} →{" "}
                        {diffView.nameById.get(e.to) ?? e.to.slice(0, 8)}
                      </li>
                    ))}
                  </DiffGroup>
                  <DiffGroup
                    title={t("modals:versionPanel.diffEdgesRemoved", { n: diffView.diff.edgesRemoved.length })}
                    tone="removed"
                    hidden={diffView.diff.edgesRemoved.length === 0}
                  >
                    {diffView.diff.edgesRemoved.map((e, i) => (
                      <li key={`${e.from}-${e.to}-${i}`} className="version-diff__item">
                        {diffView.nameById.get(e.from) ?? e.from.slice(0, 8)} →{" "}
                        {diffView.nameById.get(e.to) ?? e.to.slice(0, 8)}
                      </li>
                    ))}
                  </DiffGroup>
                  {diffView.diff.triggersChanged && (
                    <p className="version-diff__flag">{t("modals:versionPanel.diffTriggersChanged")}</p>
                  )}
                  {diffView.diff.variablesChanged && (
                    <p className="version-diff__flag">{t("modals:versionPanel.diffVariablesChanged")}</p>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      )}
      </div>
      {confirm.dialog}
    </>
  );
}

/** Collapsible-looking section in the diff overlay; hidden when empty. */
function DiffGroup({
  title,
  tone,
  hidden,
  children,
}: {
  title: string;
  tone: "added" | "removed" | "changed";
  hidden: boolean;
  children: ReactNode;
}) {
  if (hidden) return null;
  return (
    <section className={`version-diff__group version-diff__group--${tone}`}>
      <h3 className="version-diff__heading">{title}</h3>
      <ul className="version-diff__list">{children}</ul>
    </section>
  );
}

/**
 * Inline word/character-level highlighting for long free-text field changes
 * (e.g. prompts): removed tokens are struck through in the error tone, added
 * tokens highlighted in the success tone, shared text rendered plainly.
 */
function InlineTextDiff({ before, after }: { before: string; after: string }) {
  const segments = useMemo(() => diffText(before, after), [before, after]);
  return (
    <code className="version-diff__textdiff">
      {segments.map((seg, idx) =>
        seg.type === "equal" ? (
          <span key={idx}>{seg.text}</span>
        ) : (
          <span
            key={idx}
            className={seg.type === "added" ? "version-diff__seg--ins" : "version-diff__seg--del"}
          >
            {seg.text}
          </span>
        ),
      )}
    </code>
  );
}

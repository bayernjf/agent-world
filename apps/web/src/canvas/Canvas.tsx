import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import type { Diagnostic, Graph, GraphNode } from "@agent-world/core";
import { useGraph } from "../store/graph";
import { useRun, useVisibleRuntime } from "../store/run";
import { MAX_ZOOM, MIN_ZOOM, useCanvas } from "../store/canvas";
import { useToast } from "../store/toast";
import { PLANT_H, PLANT_W, snap } from "../store/graph";
import { boardViewBox, VIEW_H, VIEW_W } from "./board";
import { hiddenLaneNodeIds } from "./layout";
import PacketLayer from "./PacketLayer";
import Pipes from "./Pipes";
import Plants from "./Plants";

/** `undoLabel` comes from the caller: this helper runs outside React, so it has no t(). */
const flashDeleted = (message: string, undoLabel: string) =>
  useToast.getState().show(message, {
    actions: [{ label: undoLabel, onClick: () => useGraph.getState().undo() }],
  });

export type Mode = "select" | "connect" | "rework" | "error" | "delete";

/** Below the drag threshold a pointer gesture counts as a click, not a move. */
const CLICK_SLOP = 5;

/**
 * The board keeps a fixed aspect ratio, so the rendered SVG is letterboxed inside the
 * stage. The truck canvas draws in the same user units and has to be placed on the
 * exact same box, otherwise freight drifts off its pipes.
 */
function fitOf(r: { width: number; height: number }) {
  const scale = Math.min(r.width / VIEW_W, r.height / VIEW_H);
  return {
    scale,
    x: (r.width - VIEW_W * scale) / 2,
    y: (r.height - VIEW_H * scale) / 2,
  };
}

interface Props {
  mode: Mode;
  /** Compile diagnostics, used to red-frame nodes that failed validation (F10). */
  diagnostics?: Diagnostic[];
}

export default function Canvas({ mode, diagnostics = [] }: Props) {
  const {
    graph,
    selectedId,
    selectedNodeIds,
    selectedEdgeIds,
    select,
    toggleNode,
    toggleEdge,
    selectNone,
    selectAllNodes,
    moveNode,
    moveNodes,
    addEdge,
    removeEdge,
    removeNode,
    deleteSelected,
    beginHistoryBatch,
    commitHistoryBatch,
    abortHistoryBatch,
    collapsedFans,
    toggleLaneCollapse,
  } = useGraph();
  const duplicateNode = useGraph((s) => s.duplicateNode);
  const runtime = useVisibleRuntime();
  const scrubbing = useRun((s) => s.scrubSeq !== null);
  const { viewport, setViewport, setFit: syncFit, setStageSize, fitToBounds } = useCanvas();
  const showToast = useToast((s) => s.show);
  const { t } = useTranslation();

  const svgRef = useRef<SVGSVGElement>(null);
  const dragRef = useRef<{
    id: string;
    dx: number;
    dy: number;
    moved: boolean;
    startX: number;
    startY: number;
    startGraph: Graph;
    /** Snapshot of selected node IDs at drag start, so multi-select drag is stable. */
    selectedIds: string[];
  } | null>(null);
  const panRef = useRef<{ startX: number; startY: number; originX: number; originY: number; moved: boolean } | null>(null);
  const pipeDownRef = useRef<{ id: string; sx: number; sy: number } | null>(null);
  /** Marquee selection: drag on empty backdrop in select mode to box-select nodes. */
  const marqueeRef = useRef<{ startX: number; startY: number; curX: number; curY: number; active: boolean; shift: boolean } | null>(null);
  const [marquee, setMarquee] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const [connectFrom, setConnectFrom] = useState<string | null>(null);
  const [_selectedEdgeId, setSelectedEdgeId] = useState<string | null>(null);
  const copyRef = useRef<{ id: string; n: number } | null>(null);
  /** Spacebar held — forces canvas pan on drag (Figma-style) in any tool mode. */
  const spaceRef = useRef(false);
  const [spaceHeld, setSpaceHeld] = useState(false);

  const reworkEdges = new Set(
    graph.edges.filter((e) => e.kind === "rework").map((e) => e.id),
  );

  // Lane nodes hidden by collapsed fanout groups (F10 fold/expand).
  const hiddenNodeIds = hiddenLaneNodeIds(graph, collapsedFans);

  const [fit, setFitState] = useState({ scale: 1, x: 0, y: 0 });
  const [viewBox, setViewBox] = useState({ x: 0, y: 0, width: VIEW_W, height: VIEW_H });

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const measure = () => {
      const r = svg.getBoundingClientRect();
      const f = fitOf(r);
      setFitState(f);
      syncFit(f);
      setStageSize({ width: r.width, height: r.height });
      setViewBox(boardViewBox(r));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(svg);
    return () => ro.disconnect();
  }, [syncFit, setStageSize]);

  // First-load auto-fit: when there is no persisted viewport (new user or
  // cleared storage), frame all nodes so the board is not blank. Runs once.
  const didInitialFit = useRef(false);
  useEffect(() => {
    if (didInitialFit.current) return;
    if (graph.nodes.length === 0) return;
    const persisted = typeof localStorage !== "undefined"
      ? localStorage.getItem("agent-world-canvas-viewport")
      : null;
    if (persisted) return; // returning user keeps their saved viewport
    const xs = graph.nodes.map((n) => n.x);
    const ys = graph.nodes.map((n) => n.y);
    fitToBounds({
      minX: Math.min(...xs) - PLANT_W / 2 - 24,
      maxX: Math.max(...xs) + PLANT_W / 2 + 24,
      minY: Math.min(...ys) - PLANT_H / 2 - 24,
      maxY: Math.max(...ys) + PLANT_H / 2 + 24,
    });
    didInitialFit.current = true;
  }, [graph.nodes, fitToBounds]);

  const beginPan = (clientX: number, clientY: number) => {
    const p = toView(clientX, clientY);
    panRef.current = {
      startX: p.x,
      startY: p.y,
      originX: viewport.panX,
      originY: viewport.panY,
      moved: false,
    };
  };

  // Spacebar toggles pan mode; arrow keys nudge the canvas. Ignored while
  // typing in a field so text editing keeps working.
  useEffect(() => {
    const isTyping = (t: EventTarget | null) => {
      const el = t as HTMLElement | null;
      return el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.isContentEditable);
    };
    const isFocusedPlant = (target: EventTarget | null) => {
      const el = target as SVGGraphicsElement | null;
      return Boolean(el && el.tagName === "g" && el.classList?.contains("plant"));
    };
    const onKeyDown = (e: KeyboardEvent) => {
      // Focus is on a canvas node: its own React key handler owns the event
      // (select/move), so do not also pan the viewport here.
      if (isFocusedPlant(e.target)) return;
      if (e.code === "Space" && !isTyping(e.target)) {
        if (!spaceRef.current) {
          spaceRef.current = true;
          setSpaceHeld(true);
        }
        e.preventDefault();
        return;
      }
      if (isTyping(e.target)) return;
      const mod = e.metaKey || e.ctrlKey;
      if (mod && (e.key === "a" || e.key === "A")) {
        e.preventDefault();
        selectAllNodes();
        return;
      }
      if (mod && (e.key === "c" || e.key === "C") && selectedId) {
        e.preventDefault();
        copyRef.current = { id: selectedId, n: 0 };
        showToast(t("canvas:nodeCopied"));
        return;
      }
      if (mod && (e.key === "v" || e.key === "V") && copyRef.current) {
        e.preventDefault();
        const { id, n } = copyRef.current;
        const offset = 30 + n * 10;
        const newId = duplicateNode(id, offset, offset);
        if (newId) {
          copyRef.current = { id, n: n + 1 };
          setSelectedEdgeId(null);
        }
        return;
      }
      if ((e.key === "f" || e.key === "F") && selectedId && !mod) {
        e.preventDefault();
        const node = graph.nodes.find((n) => n.id === selectedId);
        if (node) {
          fitToBounds({
            minX: node.x - PLANT_W / 2 - 40,
            maxX: node.x + PLANT_W / 2 + 40,
            minY: node.y - PLANT_H / 2 - 40,
            maxY: node.y + PLANT_H / 2 + 40,
          });
        }
        return;
      }
      if (e.key === "Delete" || e.key === "Backspace") {
        if (selectedNodeIds.length > 0 || selectedEdgeIds.length > 0) {
          e.preventDefault();
          const count = selectedNodeIds.length + selectedEdgeIds.length;
          deleteSelected();
          flashDeleted(t("canvas:deletedElements", { count }), t("actions.undo"));
          return;
        }
      }
      const step = e.shiftKey ? 120 : 40;
      let dx = 0;
      let dy = 0;
      if (e.key === "ArrowLeft") dx = step;
      else if (e.key === "ArrowRight") dx = -step;
      else if (e.key === "ArrowUp") dy = step;
      else if (e.key === "ArrowDown") dy = -step;
      else return;
      e.preventDefault();
      useCanvas.setState((s) => ({
        viewport: { ...s.viewport, panX: s.viewport.panX + dx, panY: s.viewport.panY + dy },
      }));
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === "Space") {
        spaceRef.current = false;
        setSpaceHeld(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, [selectedId, selectedNodeIds, selectedEdgeIds, deleteSelected, selectAllNodes, duplicateNode, graph.nodes, fitToBounds, showToast, t]);

  const toView = useCallback((clientX: number, clientY: number) => {
    const svg = svgRef.current;
    if (!svg) return { x: 0, y: 0 };
    const r = svg.getBoundingClientRect();
    const f = fitOf(r);
    return {
      x: (clientX - r.left - f.x) / f.scale,
      y: (clientY - r.top - f.y) / f.scale,
    };
  }, []);

  // Marquee (box) selection is handled via window-level pointer events.
  // React synthetic events + pointer capture on inner <rect> can drop
  // pointerup and leave the marquee stuck to the cursor, so we bypass
  // both and listen on window directly.
  useEffect(() => {
    const finishMarquee = (select: boolean) => {
      const mq = marqueeRef.current;
      if (!mq) return;
      marqueeRef.current = null;
      setMarquee(null);
      if (select && mq.active) {
        const x1 = Math.min(mq.startX, mq.curX);
        const y1 = Math.min(mq.startY, mq.curY);
        const x2 = Math.max(mq.startX, mq.curX);
        const y2 = Math.max(mq.startY, mq.curY);
        const inside = graph.nodes
          .filter((n) => n.x >= x1 && n.x <= x2 && n.y >= y1 && n.y <= y2)
          .map((n) => n.id);
        if (inside.length > 0) {
          // Shift+marquee always toggles (additive) since it requires Shift to start.
          const current = new Set(useGraph.getState().selectedNodeIds);
          for (const id of inside) {
            if (current.has(id)) current.delete(id);
            else current.add(id);
          }
          const next = [...current];
          useGraph.setState({ selectedId: next[0] ?? null, selectedNodeIds: next, selectedEdgeIds: [] });
        }
      }
    };
    const onMove = (e: PointerEvent) => {
      const mq = marqueeRef.current;
      if (!mq) return;
      e.preventDefault();
      const p = toView(e.clientX, e.clientY);
      const cx = (p.x - viewport.panX) / viewport.zoom;
      const cy = (p.y - viewport.panY) / viewport.zoom;
      mq.curX = cx;
      mq.curY = cy;
      if (!mq.active && Math.hypot(cx - mq.startX, cy - mq.startY) >= CLICK_SLOP) {
        mq.active = true;
      }
      if (mq.active) {
        setMarquee({
          x: Math.min(mq.startX, mq.curX),
          y: Math.min(mq.startY, mq.curY),
          w: Math.abs(mq.curX - mq.startX),
          h: Math.abs(mq.curY - mq.startY),
        });
      }
    };
    const onUp = () => {
      const mq = marqueeRef.current;
      if (!mq) return;
      finishMarquee(true);
      if (!mq.active) {
        // Shift+click on empty backdrop (no drag) clears selection.
        selectNone();
        setConnectFrom(null);
      }
    };
    // macOS trackpad gestures / system interruptions can fire pointercancel
    // instead of pointerup, which used to leave the marquee stuck to the
    // cursor. pointercancel must clean up without committing a selection.
    const onCancel = () => finishMarquee(false);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onCancel);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onCancel);
    };
  }, [viewport, graph.nodes, toView, selectNone]);

  /**
   * What activating a node does, per tool mode. Shared by pointer clicks and
   * keyboard Enter/Space (Plants `onActivate`) so both input paths stay in
   * sync — the keyboard model must match the click, not a subset of it.
   */
  const activateNode = (node: GraphNode) => {
    if (mode === "delete") {
      removeNode(node.id);
      flashDeleted(t("canvas:nodeRemoved"), t("actions.undo"));
      return;
    }

    if (mode === "connect" || mode === "rework" || mode === "error") {
      if (!connectFrom) {
        setConnectFrom(node.id);
      } else {
        const res = addEdge(connectFrom, node.id, mode === "connect" ? "flow" : mode);
        if (!res.ok && res.reason) showToast(res.reason);
        setConnectFrom(null);
      }
      return;
    }

    // Select mode: a click selects the node and opens the Inspector panel.
    // (Clicking an already-selected node keeps the selection.)
    const currentSelected = useGraph.getState().selectedNodeIds;
    if (!currentSelected.includes(node.id)) {
      select(node.id);
    }
    useGraph.getState().setInspectorOpen(true);
  };

  const onPlantPointerDown = (node: GraphNode, e: React.PointerEvent) => {
    e.stopPropagation();

    // Space-drag or middle mouse pans the canvas, even over a plant and
    // regardless of the active tool.
    if (spaceRef.current || e.button === 1) {
      e.preventDefault();
      beginPan(e.clientX, e.clientY);
      (e.currentTarget as Element).setPointerCapture?.(e.pointerId);
      return;
    }

    // Delete and connect tools resolve immediately on click — the exact same
    // behavior keyboard activation gets via activateNode.
    if (mode !== "select") {
      activateNode(node);
      return;
    }

    const p = toView(e.clientX, e.clientY);
    // Pointer position in content (graph) space, accounting for pan/zoom.
    const cx = (p.x - viewport.panX) / viewport.zoom;
    const cy = (p.y - viewport.panY) / viewport.zoom;

    // Selection logic:
    // - Shift+click: toggle this node in/out of the multi-selection
    // - Plain click on an already-selected node: keep selection (drag moves all)
    // - Plain click on an unselected node: single-select it
    const currentSelected = useGraph.getState().selectedNodeIds;
    if (e.shiftKey) {
      toggleNode(node.id, true);
    } else if (!currentSelected.includes(node.id)) {
      select(node.id);
    }

    dragRef.current = {
      id: node.id,
      dx: cx - node.x,
      dy: cy - node.y,
      moved: false,
      startX: node.x,
      startY: node.y,
      startGraph: graph,
      // Snapshot latest selection (toggleNode may have just changed it).
      selectedIds: useGraph.getState().selectedNodeIds,
    };
    beginHistoryBatch();
    (e.currentTarget as Element).setPointerCapture?.(e.pointerId);
  };

  const onPointerMove = (e: React.PointerEvent) => {
    const drag = dragRef.current;
    if (drag) {
      const p = toView(e.clientX, e.clientY);
      const nx = (p.x - viewport.panX) / viewport.zoom - drag.dx;
      const ny = (p.y - viewport.panY) / viewport.zoom - drag.dy;
      const node = graph.nodes.find((n) => n.id === drag.id);
      if (!node) return;
      if (!drag.moved && Math.hypot(nx - node.x, ny - node.y) < CLICK_SLOP) return;
      const tx = snap(nx);
      const ty = snap(ny);
      if (node.x === tx && node.y === ty) return;
      drag.moved = true;
      // Multi-select drag: move all selected nodes by the same relative delta.
      // Use the snapshot from drag start so the set is stable during drag.
      if (drag.selectedIds.length > 1) {
        const dx = tx - drag.startX;
        const dy = ty - drag.startY;
        moveNodes(drag.selectedIds, dx, dy);
      } else {
        moveNode(drag.id, tx, ty);
      }
      return;
    }

    const pan = panRef.current;
    if (pan) {
      const p = toView(e.clientX, e.clientY);
      const dx = p.x - pan.startX;
      const dy = p.y - pan.startY;
      if (!pan.moved && Math.hypot(dx, dy) < CLICK_SLOP) return;
      pan.moved = true;
      setViewport({ zoom: viewport.zoom, panX: pan.originX + dx, panY: pan.originY + dy });
    }
  };

  const onPointerUp = () => {
    const drag = dragRef.current;
    const pan = panRef.current;
    const pd = pipeDownRef.current;
    dragRef.current = null;
    panRef.current = null;
    pipeDownRef.current = null;

    if (drag) {
      if (drag.moved) {
        commitHistoryBatch();
      } else {
        abortHistoryBatch();
        // Selection was already handled in onPlantPointerDown (select/toggleNode).
        setSelectedEdgeId(null);
        // A click (no movement) opens the Inspector panel; a drag must not —
        // otherwise dragging a node into place pops the panel open too.
        useGraph.getState().setInspectorOpen(true);
      }
    }
    if (pd) {
      // Edge selection was handled in onPipePointerDown.
      // A drag on a pipe pans the canvas; a click just selects.
      if (pan?.moved) {
        // was a pan drag, selection already set on pointerdown
      }
    } else if (pan && !pan.moved) {
      // A plain click on empty backdrop clears selection / connection.
      selectNone();
      setConnectFrom(null);
    }
  };

  const onBackdropPointerDown = (e: React.PointerEvent) => {
    // Middle mouse or space always pans the canvas.
    if (e.button === 1 || spaceRef.current) {
      if (e.button === 1) e.preventDefault();
      beginPan(e.clientX, e.clientY);
      e.currentTarget.setPointerCapture?.(e.pointerId);
      return;
    }
    // Shift+drag on empty backdrop starts a marquee selection (box select).
    // Plain left-drag still pans the canvas in select mode.
    if (mode === "select" && e.shiftKey) {
      e.preventDefault();
      const p = toView(e.clientX, e.clientY);
      // Convert from viewport (SVG viewBox) coords to content (graph) coords,
      // same as onPlantPointerDown. Node x/y live in content space.
      const cx = (p.x - viewport.panX) / viewport.zoom;
      const cy = (p.y - viewport.panY) / viewport.zoom;
      marqueeRef.current = {
        startX: cx,
        startY: cy,
        curX: cx,
        curY: cy,
        active: false,
        shift: true,
      };
      // No setPointerCapture: we use window-level listeners for marquee,
      // because React synthetic events + pointer capture on inner <rect>
      // can drop pointerup and leave the marquee stuck to the cursor.
      return;
    }
    // Select mode: plain left-drag pans the canvas (original behavior).
    if (mode === "select") {
      beginPan(e.clientX, e.clientY);
      e.currentTarget.setPointerCapture?.(e.pointerId);
      return;
    }
    // Other modes: click clears selection.
    selectNone();
    setConnectFrom(null);
  };

  const onPipePointerDown = (edgeId: string, e: React.PointerEvent<SVGPathElement>) => {
    if (e.button === 1 || spaceRef.current || mode === "select") {
      if (e.button === 1) e.preventDefault();
      // Handle edge selection on pointerdown (same pattern as nodes).
      if (mode === "select" && !spaceRef.current && e.button === 0) {
        if (e.shiftKey) {
          toggleEdge(edgeId, true);
        } else {
          toggleEdge(edgeId, false);
        }
      }
      beginPan(e.clientX, e.clientY);
      e.currentTarget.setPointerCapture?.(e.pointerId);
      pipeDownRef.current = { id: edgeId, sx: e.clientX, sy: e.clientY };
    } else {
      selectNone();
      setConnectFrom(null);
    }
  };

  const onWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const p = toView(e.clientX, e.clientY);
    // Cursor position in content (user) space under current viewport.
    const cx = (p.x - viewport.panX) / viewport.zoom;
    const cy = (p.y - viewport.panY) / viewport.zoom;
    const factor = Math.exp(-e.deltaY * 0.0015);
    const zoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, viewport.zoom * factor));
    setViewport({ zoom, panX: p.x - cx * zoom, panY: p.y - cy * zoom });
  };

  const transform = `translate(${viewport.panX} ${viewport.panY}) scale(${viewport.zoom})`;

  return (
    <div className="canvas">
      <svg
        ref={svgRef}
        viewBox={`${viewBox.x} ${viewBox.y} ${viewBox.width} ${viewBox.height}`}
        className={`canvas__svg mode-${mode} ${spaceHeld ? "is-panning" : ""}`}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onWheel={onWheel}
      >
        <defs>
          <pattern id="grid" width={40} height={40} patternUnits="userSpaceOnUse">
            <path d="M 40 0 L 0 0 0 40" className="grid__line" />
          </pattern>
        </defs>
        {/* Backdrop lives outside the zoom group so it always catches clicks and
            never scales. Panning is a select-mode drag on this surface. */}
        <rect
          x={viewBox.x}
          y={viewBox.y}
          width={viewBox.width}
          height={viewBox.height}
          fill="var(--steel-950)"
          className="canvas__backdrop"
          onPointerDown={onBackdropPointerDown}
        />

        <g className="canvas__viewport" transform={transform}>
          <rect
            x={viewBox.x - VIEW_W}
            y={viewBox.y - VIEW_H}
            width={viewBox.width + VIEW_W * 2}
            height={viewBox.height + VIEW_H * 2}
            fill="url(#grid)"
            className="canvas__pan-surface"
            onPointerDown={onBackdropPointerDown}
          />
          <Pipes
            graph={graph}
            runtime={runtime}
            hiddenNodeIds={hiddenNodeIds}
            onRemove={(id) => {
              removeEdge(id);
              flashDeleted(t("canvas:edgeRemoved"), t("actions.undo"));
            }}
            interactive={mode === "delete"}
            hoverable={mode === "select" || mode === "delete"}
            selectedEdgeIds={selectedEdgeIds}
            onHitPointerDown={onPipePointerDown}
          />
          <Plants
            graph={graph}
            runtime={runtime}
            selectedNodeIds={selectedNodeIds}
            connectFrom={connectFrom}
            onPointerDown={onPlantPointerDown}
            onActivate={activateNode}
            diagnostics={diagnostics}
            hiddenNodeIds={hiddenNodeIds}
            collapsedFans={collapsedFans}
            onToggleCollapse={toggleLaneCollapse}
          />
          {marquee && (
            <rect
              x={marquee.x}
              y={marquee.y}
              width={marquee.w}
              height={marquee.h}
              className="marquee"
              fill="rgba(100, 180, 255, 0.12)"
              stroke="rgba(100, 180, 255, 0.8)"
              strokeWidth={1.5}
              strokeDasharray="6 4"
              pointerEvents="none"
            />
          )}
        </g>
      </svg>

      <PacketLayer
        packets={runtime.packets}
        runId={runtime.runId}
        fit={fit}
        viewport={viewport}
        reworkEdges={reworkEdges}
        frozen={scrubbing}
        running={runtime.status === "running"}
        edgeIds={graph.edges.map((e) => e.id)}
      />

      {graph.nodes.length === 0 && (
        <div className="canvas__empty">
          <p>{t("canvas:emptyCanvas")}</p>
          <p className="muted">
            {t("canvas:emptyCanvasHint", { node: t("nodes:textGen") })}
          </p>
        </div>
      )}
    </div>
  );
}

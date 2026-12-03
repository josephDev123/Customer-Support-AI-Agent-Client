import type { AssistantGraph } from "@langchain/langgraph-sdk"
import { Check, Circle, CircleAlert, LoaderCircle, Pause } from "lucide-react"
import { useGraphPan } from "../hooks/use-graph-pan"

export type NodeStatus =
  "waiting" | "running" | "complete" | "interrupted" | "error"

type GraphCanvasProps = {
  graph: AssistantGraph
  statuses: Record<string, NodeStatus>
}

const NODE_WIDTH = 184
const NODE_HEIGHT = 52
const COLUMN_GAP = 64
const ROW_GAP = 28
const PADDING = 20

const statusLabels: Record<NodeStatus, string> = {
  waiting: "Waiting",
  running: "Running",
  complete: "Complete",
  interrupted: "Paused",
  error: "Failed",
}

function getNodeStatus(
  node: AssistantGraph["nodes"][number],
  statuses: Record<string, NodeStatus>
) {
  const id = String(node.id)
  return statuses[id] ?? statuses[node.name ?? ""] ?? "waiting"
}

function getStatusIcon(status: NodeStatus) {
  if (status === "complete") return <Check aria-hidden="true" />
  if (status === "running") return <LoaderCircle aria-hidden="true" />
  if (status === "interrupted") return <Pause aria-hidden="true" />
  if (status === "error") return <CircleAlert aria-hidden="true" />
  return <Circle aria-hidden="true" />
}

function getLayout(graph: AssistantGraph) {
  const ids = graph.nodes.map((node) => String(node.id))
  const outgoing = new Map(ids.map((id) => [id, [] as string[]]))
  const incomingCount = new Map(ids.map((id) => [id, 0]))

  graph.edges.forEach(({ source, target }) => {
    if (!outgoing.has(source) || !incomingCount.has(target)) return
    outgoing.get(source)?.push(target)
    incomingCount.set(target, (incomingCount.get(target) ?? 0) + 1)
  })

  const levels = new Map(ids.map((id) => [id, 0]))
  const queue = ids.filter((id) => incomingCount.get(id) === 0)
  const visited = new Set<string>()

  for (let cursor = 0; cursor < queue.length; cursor += 1) {
    const source = queue[cursor]
    visited.add(source)

    for (const target of outgoing.get(source) ?? []) {
      levels.set(
        target,
        Math.max(levels.get(target) ?? 0, (levels.get(source) ?? 0) + 1)
      )
      const remaining = (incomingCount.get(target) ?? 1) - 1
      incomingCount.set(target, remaining)
      if (remaining === 0) queue.push(target)
    }
  }

  const maxLevel = Math.max(0, ...levels.values())
  ids.forEach((id) => {
    if (!visited.has(id)) levels.set(id, maxLevel)
  })

  const columns = new Map<number, string[]>()
  ids.forEach((id) => {
    const level = levels.get(id) ?? 0
    columns.set(level, [...(columns.get(level) ?? []), id])
  })

  const positions = new Map<string, { x: number; y: number }>()
  columns.forEach((columnIds, level) => {
    columnIds.forEach((id, row) => {
      positions.set(id, {
        x: PADDING + level * (NODE_WIDTH + COLUMN_GAP),
        y: PADDING + row * (NODE_HEIGHT + ROW_GAP),
      })
    })
  })

  const width =
    PADDING * 2 + (maxLevel + 1) * NODE_WIDTH + maxLevel * COLUMN_GAP
  const height =
    PADDING * 2 +
    Math.max(1, ...Array.from(columns.values(), (column) => column.length)) *
      (NODE_HEIGHT + ROW_GAP) -
    ROW_GAP

  return { positions, width, height }
}

export function GraphCanvas({ graph, statuses }: GraphCanvasProps) {
  const { viewport, isDragging, handlers } = useGraphPan()

  if (!graph.nodes.length) {
    return (
      <div className="agent-graph-empty">
        The assistant graph does not contain any renderable nodes.
      </div>
    )
  }

  const layout = getLayout(graph)
  const nodesById = new Map(graph.nodes.map((node) => [String(node.id), node]))
  const activeNodes = graph.nodes.map((node) => ({
    id: String(node.id),
    label: node.name ?? String(node.id),
    status: getNodeStatus(node, statuses),
  }))

  return (
    <div
      ref={viewport}
      className="graph-scroll"
      onPointerDown={handlers.onPointerDown}
      onPointerMove={handlers.onPointerMove}
      onPointerUp={handlers.onPointerUp}
      onPointerCancel={handlers.onPointerCancel}
      style={{
        cursor: isDragging ? "grabbing" : "grab",
        touchAction: "none",
      }}
    >
      <svg
        className="graph-canvas"
        viewBox={`0 0 ${layout.width} ${layout.height}`}
        width={layout.width}
        height={layout.height}
        role="img"
        aria-label={`Agent workflow graph with ${graph.nodes.length} nodes and ${graph.edges.length} edges`}
      >
        <title>Agent workflow</title>
        <defs>
          <marker
            id="graph-arrowhead"
            markerWidth="7"
            markerHeight="7"
            refX="6"
            refY="3.5"
            orient="auto"
          >
            <path d="M0 0 7 3.5 0 7z" className="graph-arrowhead" />
          </marker>
        </defs>
        {graph.edges.map((edge, index) => {
          const from = layout.positions.get(edge.source)
          const to = layout.positions.get(edge.target)
          if (!from || !to) return null
          const x1 = from.x + NODE_WIDTH
          const y1 = from.y + NODE_HEIGHT / 2
          const x2 = to.x
          const y2 = to.y + NODE_HEIGHT / 2
          const bend = Math.max(24, Math.abs(x2 - x1) / 2)

          return (
            <g key={`${edge.source}-${edge.target}-${index}`}>
              <path
                d={`M ${x1} ${y1} C ${x1 + bend} ${y1}, ${x2 - bend} ${y2}, ${x2} ${y2}`}
                className="graph-edge"
                markerEnd="url(#graph-arrowhead)"
              />
              {edge.conditional && (
                <text
                  x={(x1 + x2) / 2}
                  y={(y1 + y2) / 2 - 7}
                  className="graph-edge-label"
                >
                  branch
                </text>
              )}
            </g>
          )
        })}
        {graph.nodes.map((node) => {
          const id = String(node.id)
          const position = layout.positions.get(id)
          if (!position) return null
          const status = getNodeStatus(node, statuses)
          const label = node.name ?? id

          return (
            <g
              key={id}
              className={`graph-node graph-node--${status}`}
              transform={`translate(${position.x} ${position.y})`}
            >
              <title>{`${label}: ${statusLabels[status]}`}</title>
              <rect width={NODE_WIDTH} height={NODE_HEIGHT} rx="12" />
              <foreignObject x="12" y="0" width="160" height={NODE_HEIGHT}>
                <div className="graph-node-content">
                  <span className="graph-node-icon">
                    {getStatusIcon(status)}
                  </span>
                  <span className="graph-node-name">{label}</span>
                  <span className="graph-node-status">
                    {statusLabels[status]}
                  </span>
                </div>
              </foreignObject>
            </g>
          )
        })}
      </svg>
      <ul className="sr-only">
        {activeNodes.map((node) => (
          <li key={node.id}>
            {node.label}: {statusLabels[node.status]}
          </li>
        ))}
        {graph.edges.map((edge, index) => (
          <li key={`${edge.source}-${edge.target}-${index}`}>
            {nodesById.get(edge.source)?.name ?? edge.source} connects to{" "}
            {nodesById.get(edge.target)?.name ?? edge.target}
            {edge.conditional ? " by a conditional branch" : ""}
          </li>
        ))}
      </ul>
    </div>
  )
}

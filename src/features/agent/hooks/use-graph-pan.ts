import { useRef, useState, type PointerEvent } from "react"

export function useGraphPan() {
  const viewport = useRef<HTMLDivElement>(null)
  const drag = useRef<{
    pointerId: number
    x: number
    y: number
    scrollLeft: number
    scrollTop: number
  } | null>(null)
  const [isDragging, setIsDragging] = useState(false)

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return
    const element = viewport.current
    if (!element) return

    drag.current = {
      pointerId: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      scrollLeft: element.scrollLeft,
      scrollTop: element.scrollTop,
    }
    element.setPointerCapture(event.pointerId)
    setIsDragging(true)
  }

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const current = drag.current
    const element = viewport.current
    if (!current || !element || current.pointerId !== event.pointerId) return

    element.scrollLeft = current.scrollLeft - (event.clientX - current.x)
    element.scrollTop = current.scrollTop - (event.clientY - current.y)
  }

  const stopDragging = (event: PointerEvent<HTMLDivElement>) => {
    const current = drag.current
    if (!current || current.pointerId !== event.pointerId) return
    const element = viewport.current
    if (element?.hasPointerCapture(event.pointerId)) {
      element.releasePointerCapture(event.pointerId)
    }
    drag.current = null
    setIsDragging(false)
  }

  return {
    viewport,
    isDragging,
    handlers: {
      onPointerDown,
      onPointerMove,
      onPointerUp: stopDragging,
      onPointerCancel: stopDragging,
    },
  }
}

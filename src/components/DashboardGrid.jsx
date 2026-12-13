import { useState, useEffect, useMemo, useRef, useCallback, startTransition } from 'react'
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { getDashboardLayout, saveDashboardLayout } from '../lib/dashboardLayout'

const LOCAL_STORAGE_FALLBACK_KEY = 'finio_dashboard_layout_fallback'
const DRAG_ACTIVATION_DELAY = 700
const DRAG_TOLERANCE = 10

function getInitialItems(childIds) {
  if (!childIds || childIds.length === 0) return []

  const saved = localStorage.getItem(LOCAL_STORAGE_FALLBACK_KEY)
  if (saved) {
    try {
      const parsed = JSON.parse(saved)
      const valid = parsed.filter(id => childIds.includes(id))
      if (valid.length > 0 && valid.includes('chart')) {
        return valid
      }
    } catch (e) {}
  }

  return childIds
}

function useScrollLock() {
  const lockedRef = useRef(false)

  const lock = useCallback(() => {
    if (lockedRef.current) return
    lockedRef.current = true
    // Non modifichiamo lo stile inline di document.body per evitare di bloccare lo scroll della pagina
  }, [])

  const unlock = useCallback(() => {
    if (!lockedRef.current) return
    lockedRef.current = false
  }, [])

  useEffect(() => () => unlock(), [unlock])
  return { lock, unlock }
}

function SortableCard({ id, children }) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id })

  const filteredListeners = {
    ...listeners,
    onKeyDown: (event) => {
      const target = event.target
      if (
        target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.tagName === 'SELECT' ||
        target.isContentEditable
      ) {
        return
      }
      if (listeners?.onKeyDown) {
        listeners.onKeyDown(event)
      }
    },
  }

  const style = {
    transform: CSS.Transform.toString(transform),
    transition: isDragging ? 'none' : transition,
    opacity: isDragging ? 0.85 : 1,
    cursor: isDragging ? 'grabbing' : 'default',
    WebkitTouchCallout: 'none',
    WebkitUserSelect: 'none',
    userSelect: 'none',
    ...(isDragging && {
      boxShadow: '0 24px 64px rgba(0,0,0,0.45)',
      zIndex: 100,
      scale: '1.02',
    }),
  }

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="relative select-none"
      {...attributes}
      {...filteredListeners}
    >
      {isDragging && (
        <div
          className="absolute inset-0 rounded-2xl pointer-events-none animate-pulse"
          style={{ background: 'var(--accent, #a78bfa)', opacity: 0.08 }}
        />
      )}
      {children}
    </div>
  )
}

export default function DashboardGrid({ children }) {
  const childIds = useMemo(() => {
    const arr = Array.isArray(children) ? children : children ? [children] : []
    return arr.map((child, i) => {
      if (!child) return `null-${i}`
      return child.props.id || child.key || `component-${i}`
    })
  }, [children])

  const childIdsSerialized = childIds.join(',')
  const [items, setItems] = useState(() => getInitialItems(childIds))
  const [isLoadingLayout, setIsLoadingLayout] = useState(true)
  const supabaseLoadedRef = useRef(false)
  const { lock, unlock } = useScrollLock()

  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: DRAG_ACTIVATION_DELAY, tolerance: DRAG_TOLERANCE } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  )

  useEffect(() => {
    if (supabaseLoadedRef.current) return
    supabaseLoadedRef.current = true

    const saved = localStorage.getItem(LOCAL_STORAGE_FALLBACK_KEY)
    if (saved) {
      try {
        const parsed = JSON.parse(saved)
        const valid = parsed.filter(id => childIds.includes(id))
        if (valid.length > 0 && valid.includes('chart')) {
          setIsLoadingLayout(false)
          return
        }
      } catch (e) {}
    }

    const load = async () => {
      try {
        const layout = await getDashboardLayout()
        if (Array.isArray(layout) && layout.length > 0) {
          const valid = layout.filter(id => childIds.includes(id))
          if (valid.length > 0 && !valid.includes('chart')) {
            const recentIndex = valid.indexOf('recent')
            if (recentIndex !== -1) {
              valid.splice(recentIndex + 1, 0, 'chart')
            } else {
              valid.push('chart')
            }
          }
          if (valid.length > 0) {
            startTransition(() => {
              setItems(valid)
            })
            localStorage.setItem(LOCAL_STORAGE_FALLBACK_KEY, JSON.stringify(valid))
          } else {
            startTransition(() => {
              setItems(childIds)
            })
            localStorage.setItem(LOCAL_STORAGE_FALLBACK_KEY, JSON.stringify(childIds))
          }
        } else {
          startTransition(() => {
            setItems(childIds)
          })
          localStorage.setItem(LOCAL_STORAGE_FALLBACK_KEY, JSON.stringify(childIds))
        }
      } catch {
        const fallback = getInitialItems(childIds)
        startTransition(() => {
          setItems(fallback)
        })
        localStorage.setItem(LOCAL_STORAGE_FALLBACK_KEY, JSON.stringify(fallback))
      } finally {
        setIsLoadingLayout(false)
      }
    }

    load()
  }, [childIdsSerialized])

  useEffect(() => {
    if (items.length === 0 || isLoadingLayout) return
    const id = setTimeout(async () => {
      try { await saveDashboardLayout(items) } catch { /* no-op */ }
      localStorage.setItem(LOCAL_STORAGE_FALLBACK_KEY, JSON.stringify(items))
    }, 500)
    return () => clearTimeout(id)
  }, [items, isLoadingLayout])

  const handleDragStart = useCallback(() => lock(), [lock])
  const handleDragEnd = useCallback((event) => {
    unlock()
    const { active, over } = event
    if (over && active.id !== over.id) {
      setItems(prev => {
        const from = prev.indexOf(active.id)
        const to = prev.indexOf(over.id)
        return arrayMove(prev, from, to)
      })
    }
  }, [unlock])
  const handleDragCancel = useCallback(() => unlock(), [unlock])

  const childrenMap = useMemo(() => {
    const arr = Array.isArray(children) ? children : children ? [children] : []
    const map = {}
    arr.forEach((child, i) => {
      if (child) {
        const id = child.props.id || child.key || `component-${i}`
        map[id] = child
      }
    })
    return map
  }, [children])

  const visible = items.map(id => childrenMap[id]).filter(Boolean)

  if (visible.length === 0) {
    return <div className="space-y-5">{children}</div>
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      onDragCancel={handleDragCancel}
    >
      <SortableContext items={items} strategy={verticalListSortingStrategy}>
        <div className="space-y-5">
          {visible.map((child, index) => {
            const id = items[index]
            return (
              <SortableCard key={id} id={id}>
                {child}
              </SortableCard>
            )
          })}
        </div>
      </SortableContext>
    </DndContext>
  )
}
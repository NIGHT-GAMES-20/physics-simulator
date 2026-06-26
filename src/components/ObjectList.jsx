import useMeshStore from '../store/meshStore'

const MODES = ['translate', 'rotate', 'scale']
const MODE_KEYS = { translate: 'W', rotate: 'E', scale: 'R' }
const MODE_ICONS = { translate: '⊹', rotate: '↻', scale: '⤢' }

export default function ObjectList() {
  const objects       = useMeshStore((s) => s.objects)
  const selectedId    = useMeshStore((s) => s.selectedId)
  const transformMode = useMeshStore((s) => s.transformMode)
  const selectObject  = useMeshStore((s) => s.selectObject)
  const removeObject  = useMeshStore((s) => s.removeObject)
  const setTransformMode = useMeshStore((s) => s.setTransformMode)

  if (objects.length === 0) return null

  return (
    <div style={{
      position: 'fixed', top: 16, right: 16, zIndex: 10,
      background: 'rgba(14,14,26,0.93)',
      border: '1px solid rgba(255,255,255,0.1)',
      borderRadius: 10, padding: '12px 14px',
      fontFamily: 'monospace', fontSize: 12, color: '#fff',
      minWidth: 220, maxWidth: 280,
      maxHeight: 'calc(100vh - 160px)',
      display: 'flex', flexDirection: 'column', gap: 8,
    }}>
      {/* Header */}
      <p style={{ margin: 0, fontWeight: 700, color: '#88aaff', fontSize: 13 }}>
        Objects ({objects.length})
      </p>

      {/* Transform mode buttons */}
      <div style={{ display: 'flex', gap: 4 }}>
        {MODES.map((mode) => (
          <button
            key={mode}
            onClick={() => setTransformMode(mode)}
            title={`${mode[0].toUpperCase() + mode.slice(1)} (${MODE_KEYS[mode]})`}
            style={{
              flex: 1, padding: '4px 0', fontSize: 11,
              borderRadius: 5, cursor: 'pointer',
              border: `1px solid ${transformMode === mode ? '#88aaff' : 'rgba(255,255,255,0.1)'}`,
              background: transformMode === mode ? 'rgba(68,136,255,0.2)' : 'transparent',
              color: transformMode === mode ? '#88aaff' : '#666',
            }}
          >
            {MODE_ICONS[mode]} {mode[0].toUpperCase() + mode.slice(1)}
          </button>
        ))}
      </div>

      {/* Hint */}
      {selectedId && (
        <p style={{ margin: 0, color: '#444', fontSize: 10 }}>
          W move · E rotate · R scale · click scene to deselect
        </p>
      )}

      {/* Object list */}
      <div style={{ overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 4 }}>
        {objects.map((obj) => {
          const isSelected = obj.id === selectedId
          return (
            <div
              key={obj.id}
              onClick={() => selectObject(obj.id)}
              style={{
                display: 'flex', alignItems: 'center', gap: 6,
                padding: '6px 8px', borderRadius: 6, cursor: 'pointer',
                border: `1px solid ${isSelected ? '#4488ff' : 'rgba(255,255,255,0.06)'}`,
                background: isSelected ? 'rgba(68,136,255,0.12)' : 'rgba(255,255,255,0.02)',
              }}
            >
              {/* Colour dot */}
              <div style={{
                width: 8, height: 8, borderRadius: '50%', flexShrink: 0,
                background: isSelected ? '#4488ff' : '#444',
              }} />

              {/* Name */}
              <span style={{
                flex: 1, overflow: 'hidden', textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
                color: isSelected ? '#fff' : '#888',
                fontSize: 12,
              }}>
                {obj.name}
              </span>

              {/* Triangle count */}
              <span style={{ color: '#444', fontSize: 10, flexShrink: 0 }}>
                {obj.decimationStats?.render.toLocaleString() ?? '?'} tri
              </span>

              {/* Remove button */}
              <button
                onClick={(e) => { e.stopPropagation(); removeObject(obj.id) }}
                style={{
                  background: 'none', border: 'none', color: '#555',
                  cursor: 'pointer', fontSize: 14, lineHeight: 1,
                  padding: '0 2px', flexShrink: 0,
                }}
                title="Remove"
              >
                ×
              </button>
            </div>
          )
        })}
      </div>

      {/* Watertight badge for selected */}
      {objects.find((o) => o.id === selectedId)?.watertight && (() => {
        const wt = objects.find((o) => o.id === selectedId).watertight
        return (
          <p style={{
            margin: 0, fontSize: 10,
            color: wt.isWatertight ? '#55dd88' : '#ffaa44',
          }}>
            {wt.isWatertight
              ? `✓ Watertight · ${wt.triangleCount.toLocaleString()} tri`
              : `⚠ ${wt.openEdges} open edges`
            }
          </p>
        )
      })()}
    </div>
  )
}
import { useCallback, useEffect, useRef, useState } from 'react'
import { loadMesh }        from '../lib/loadMesh'
import { checkWatertight } from '../lib/meshRepair'
import { createMeshLODs }  from '../lib/meshDecimate'
import useMeshStore         from '../store/meshStore'

const ACCEPTED = ['stl', 'obj', 'glb', 'gltf']

export default function DropZone() {
  const [isDragging, setIsDragging] = useState(false)
  const [lastLoaded, setLastLoaded] = useState(null)  // { fileName, watertight, stats }
  const fileInputRef = useRef(null)

  const { isLoading, loadError, setLoading, setError, clearError, addObject } = useMeshStore()

  const processFile = useCallback(async (file) => {
    const ext = file.name.split('.').pop().toLowerCase()
    if (!ACCEPTED.includes(ext)) {
      setError(`Unsupported format .${ext} — use STL, OBJ, GLB, or GLTF`)
      return
    }
    setLoading(true)
    setLastLoaded(null)
    try {
      const rawGeo     = await loadMesh(file)
      const watertight = checkWatertight(rawGeo)
      const { renderGeo, physicsGeo, stats } = createMeshLODs(rawGeo)
      rawGeo.dispose()
      addObject(renderGeo, physicsGeo, file.name, watertight, stats)
      setLastLoaded({ fileName: file.name, watertight, stats })
      setLoading(false)
    } catch (err) {
      setError(`Could not load "${file.name}": ${err.message}`)
    }
  }, [setLoading, setError, addObject])

  useEffect(() => {
    const onDragOver  = (e) => { e.preventDefault(); setIsDragging(true) }
    const onDragLeave = (e) => { if (!e.relatedTarget) setIsDragging(false) }
    const onDrop      = (e) => {
      e.preventDefault()
      setIsDragging(false)
      const file = e.dataTransfer.files[0]
      if (file) processFile(file)
    }
    window.addEventListener('dragover',  onDragOver)
    window.addEventListener('dragleave', onDragLeave)
    window.addEventListener('drop',      onDrop)
    return () => {
      window.removeEventListener('dragover',  onDragOver)
      window.removeEventListener('dragleave', onDragLeave)
      window.removeEventListener('drop',      onDrop)
    }
  }, [processFile])

  const pct = (a, b) => b > 0 ? `${Math.round((1 - a / b) * 100)}% fewer` : '—'

  return (
    <>
      {isDragging && (
        <div style={{
          position: 'fixed', inset: 0, zIndex: 100, pointerEvents: 'none',
          background: 'rgba(68,136,255,0.10)',
          border: '3px dashed #4488ff',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <span style={{ color: '#4488ff', fontSize: 28, fontWeight: 700 }}>
            Drop mesh here
          </span>
        </div>
      )}

      <div style={{
        position: 'fixed', top: 16, left: 16, zIndex: 10,
        background: 'rgba(14,14,26,0.93)',
        border: '1px solid rgba(255,255,255,0.1)',
        borderRadius: 10, padding: '12px 16px',
        fontFamily: 'monospace', fontSize: 13, color: '#fff',
        minWidth: 260, maxWidth: 340,
      }}>
        <p style={{ margin: '0 0 10px', fontWeight: 700, fontSize: 14, color: '#88aaff' }}>
          Mesh loader
        </p>

        <button
          onClick={() => { clearError(); fileInputRef.current?.click() }}
          disabled={isLoading}
          style={{
            display: 'block', width: '100%', padding: '8px 0', marginBottom: 10,
            background: '#1a3a88', border: 'none', borderRadius: 6,
            color: '#fff', fontSize: 13,
            cursor: isLoading ? 'wait' : 'pointer',
            opacity: isLoading ? 0.55 : 1,
          }}
        >
          {isLoading ? 'Loading…' : '📂  Add object  (or drop anywhere)'}
        </button>

        <input
          ref={fileInputRef}
          type="file"
          accept=".stl,.obj,.glb,.gltf"
          style={{ display: 'none' }}
          onChange={(e) => { if (e.target.files[0]) processFile(e.target.files[0]); e.target.value = '' }}
        />

        {/* Empty state */}
        {!lastLoaded && !loadError && !isLoading && (
          <p style={{ margin: 0, color: '#444', fontSize: 12 }}>
            STL · OBJ · GLB · GLTF — multiple objects supported
          </p>
        )}

        {/* Error state */}
        {loadError && (
          <p style={{ margin: 0, color: '#ff6644', fontSize: 12, wordBreak: 'break-word' }}>
            ⚠ {loadError}
          </p>
        )}

        {/* Success state — stats for the most recently loaded file */}
        {lastLoaded && !loadError && (
          <>
            <p style={{ margin: '0 0 6px', color: '#55dd88', fontSize: 12 }}>
              ✓ {lastLoaded.fileName}
            </p>

            {lastLoaded.watertight && (
              <p style={{
                margin: '0 0 8px', fontSize: 12,
                color: lastLoaded.watertight.isWatertight ? '#55dd88' : '#ffaa44',
              }}>
                {lastLoaded.watertight.isWatertight
                  ? '✓ Watertight mesh'
                  : `⚠ ${lastLoaded.watertight.openEdges} open edges — convex hull fallback for mass props`
                }
              </p>
            )}

            {lastLoaded.stats && (
              <table style={{
                width: '100%', borderCollapse: 'collapse',
                fontSize: 11, margin: '0 0 4px',
              }}>
                <thead>
                  <tr>
                    {['', 'Triangles', 'Reduction'].map((h) => (
                      <th key={h} style={{
                        textAlign: 'left', color: '#666',
                        borderBottom: '1px solid #222', paddingBottom: 3,
                      }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td style={{ color: '#888', paddingTop: 4 }}>Original</td>
                    <td style={{ color: '#fff' }}>{lastLoaded.stats.original.toLocaleString()}</td>
                    <td style={{ color: '#555' }}>—</td>
                  </tr>
                  <tr>
                    <td style={{ color: '#4488ff' }}>Render</td>
                    <td style={{ color: '#fff' }}>{lastLoaded.stats.render.toLocaleString()}</td>
                    <td style={{ color: '#555' }}>{pct(lastLoaded.stats.render, lastLoaded.stats.original)}</td>
                  </tr>
                  <tr>
                    <td style={{ color: '#ff6644' }}>Physics</td>
                    <td style={{ color: '#fff' }}>{lastLoaded.stats.physics.toLocaleString()}</td>
                    <td style={{ color: '#555' }}>{pct(lastLoaded.stats.physics, lastLoaded.stats.original)}</td>
                  </tr>
                </tbody>
              </table>
            )}
          </>
        )}
      </div>
    </>
  )
}
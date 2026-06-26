import { create } from 'zustand'

let nextId = 1

const useMeshStore = create((set, get) => ({
  objects: [],          // array of object entries
  selectedId: null,     // id of the currently selected object
  transformMode: 'translate', // 'translate' | 'rotate' | 'scale'

  addObject: (renderGeometry, physicsGeometry, fileName, watertight, decimationStats) => {
    const id = nextId++
    const obj = {
      id,
      name: fileName.replace(/\.[^.]+$/, '') + ` #${id}`,
      renderGeometry,
      physicsGeometry,
      fileName,
      watertight,
      decimationStats,
      position: [0, 1, 0],
      rotation: [0, 0, 0],
      scale: [1, 1, 1],
    }
    set((state) => ({
      objects: [...state.objects, obj],
      selectedId: id,
    }))
  },

  removeObject: (id) => {
    const obj = get().objects.find((o) => o.id === id)
    if (obj) {
      obj.renderGeometry?.dispose()
      obj.physicsGeometry?.dispose()
    }
    set((state) => ({
      objects: state.objects.filter((o) => o.id !== id),
      selectedId: state.selectedId === id
        ? (state.objects.find((o) => o.id !== id)?.id ?? null)
        : state.selectedId,
    }))
  },

  selectObject: (id) => set({ selectedId: id }),

  setTransformMode: (mode) => set({ transformMode: mode }),

  updateTransform: (id, position, rotation, scale) =>
    set((state) => ({
      objects: state.objects.map((o) =>
        o.id !== id ? o : {
          ...o,
          position: position ?? o.position,
          rotation: rotation ?? o.rotation,
          scale:    scale    ?? o.scale,
        }
      ),
    })),

  clearAll: () => {
    get().objects.forEach((o) => {
      o.renderGeometry?.dispose()
      o.physicsGeometry?.dispose()
    })
    set({ objects: [], selectedId: null })
  },

  // legacy single-object state for DropZone compatibility
  isLoading: false,
  loadError: null,
  setLoading: (isLoading) => set({ isLoading, loadError: null }),
  setError:   (message)   => set({ loadError: message, isLoading: false }),
  clearError: ()          => set({ loadError: null }),
}))

export default useMeshStore
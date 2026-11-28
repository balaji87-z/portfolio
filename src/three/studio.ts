import { createContext } from 'react'
import type * as THREE from 'three'

/**
 * The studio lighting, for materials that want less of it than the rest of the scene. Three only
 * lets a material dim its reflections when it is given the lighting itself.
 */
export const StudioLight = createContext<THREE.Texture | null>(null)

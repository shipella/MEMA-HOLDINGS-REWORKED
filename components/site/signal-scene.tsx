"use client"

import { useEffect, useRef, useSyncExternalStore } from "react"
import * as THREE from "three"

/** Decorative signal rings, not a substitute for the real router photography. */
const subscribeMotion = (callback: () => void) => {
  const media = matchMedia("(prefers-reduced-motion: reduce)")
  media.addEventListener("change", callback)
  return () => media.removeEventListener("change", callback)
}
const motionSnapshot = () => matchMedia("(prefers-reduced-motion: reduce)").matches
export default function SignalScene({ paused = false }: { paused?: boolean }) {
  const host = useRef<HTMLDivElement>(null)
  const pauseState = useRef(paused)
  const synchronize = useRef<() => void>(() => {})
  const reduced = useSyncExternalStore(subscribeMotion, motionSnapshot, () => true)
  useEffect(() => { pauseState.current = paused; synchronize.current() }, [paused])
  useEffect(() => {
    const el = host.current
    if (!el || reduced) return
    const media = matchMedia("(prefers-reduced-motion: reduce)")
    // A complete CSS poster remains; do not allocate WebGL for reduced motion.
    if (media.matches) return
    let renderer: THREE.WebGLRenderer
    try { renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true }) }
    catch { return } // CSS rings and the product image remain visible without WebGL.
    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(42, 1, .1, 100)
    camera.position.z = 8
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5))
    el.appendChild(renderer.domElement)
    const group = new THREE.Group()
    scene.add(group)
    const geometries: THREE.TorusGeometry[] = []
    const materials: THREE.MeshBasicMaterial[] = []
    for (let i = 0; i < 5; i++) {
      const geo = new THREE.TorusGeometry(1.7 + i * .33, .009, 6, 100)
      const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .25 - i * .035 })
      geometries.push(geo); materials.push(mat)
      const ring = new THREE.Mesh(geo, mat)
      ring.rotation.x = .38; ring.rotation.y = -.4
      group.add(ring)
    }
    let frame = 0, visible = true, contextLost = false, pointer = 0, previous = 0, elapsed = 0
    const resize = () => {
      const { width, height } = el.getBoundingClientRect()
      renderer.setSize(width, height)
      camera.aspect = width / Math.max(height, 1)
      camera.updateProjectionMatrix()
      renderer.render(scene, camera)
    }
    const draw = (now: number) => {
      frame = 0
      elapsed += previous ? Math.min((now - previous) / 1000, .05) : 0
      previous = now
      group.rotation.z = Math.sin(elapsed * .15) * .14
      group.rotation.y += (pointer * .12 - group.rotation.y) * .04
      renderer.render(scene, camera)
      if (visible && !contextLost && !document.hidden && !pauseState.current && !media.matches) frame = requestAnimationFrame(draw)
    }
    const sync = () => {
      if (frame) cancelAnimationFrame(frame)
      frame = 0; previous = 0
      if (visible && !contextLost && !document.hidden && !pauseState.current && !media.matches) frame = requestAnimationFrame(draw)
      else if (!contextLost) renderer.render(scene, camera)
    }
    synchronize.current = sync
    const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync() })
    observer.observe(el)
    const ro = new ResizeObserver(resize); ro.observe(el)
    const pointerHost = el.closest(".cinematic-hero") || el
    const move = (event: Event) => {
      const box = el.getBoundingClientRect()
      pointer = Math.max(-1, Math.min(1, (((event as PointerEvent).clientX - box.left) / Math.max(box.width, 1) - .5) * 2))
    }
    const lost = (event: Event) => { event.preventDefault(); contextLost = true; sync() }
    const restored = () => { contextLost = false; resize(); sync() }
    renderer.domElement.addEventListener("webglcontextlost", lost)
    renderer.domElement.addEventListener("webglcontextrestored", restored)
    pointerHost.addEventListener("pointermove", move)
    document.addEventListener("visibilitychange", sync)
    media.addEventListener("change", sync)
    resize(); sync()
    return () => {
      cancelAnimationFrame(frame); observer.disconnect(); ro.disconnect()
      synchronize.current = () => {}
      pointerHost.removeEventListener("pointermove", move)
      renderer.domElement.removeEventListener("webglcontextlost", lost)
      renderer.domElement.removeEventListener("webglcontextrestored", restored)
      document.removeEventListener("visibilitychange", sync)
      media.removeEventListener("change", sync)
      geometries.forEach(g => g.dispose()); materials.forEach(m => m.dispose())
      renderer.dispose(); renderer.forceContextLoss(); renderer.domElement.remove()
    }
  }, [reduced])
  return <div ref={host} className="signal-canvas" aria-hidden="true" />
}

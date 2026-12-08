"use client"
/**
 * Adapted from React Bits GlassSurface-TS-CSS, retrieved via react-bits MCP.
 * https://reactbits.dev/components/glass-surface — original SVG refraction path
 * with the upstream frosted fallback. Unused shape/WebGL-backdrop modes omitted.
 */
import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from "react"
export default function GlassSurface({children,className="",borderRadius=30,backgroundOpacity=.2,distortionScale=-55}:{children:ReactNode;className?:string;borderRadius?:number;backgroundOpacity?:number;distortionScale?:number}){
  const id=useId().replace(/:/g,"-"),host=useRef<HTMLDivElement>(null)
  const [size,setSize]=useState({width:900,height:70}),[svg,setSvg]=useState(false)
  const filter=`glass-filter-${id}`,red=`red-grad-${id}`,blue=`blue-grad-${id}`,soft=`soft-${id}`
  useEffect(()=>{
    const el=host.current;if(!el)return
    const observer=new ResizeObserver(()=>{
      const width=Math.round(el.clientWidth),height=Math.round(el.clientHeight)
      if(width&&height)setSize(s=>s.width===width&&s.height===height?s:{width,height})
    });observer.observe(el)
    const safari=/Safari/.test(navigator.userAgent)&&!/Chrome/.test(navigator.userAgent)
    setSvg(!safari&&!/Firefox/.test(navigator.userAgent)&&CSS.supports("backdrop-filter",`url(#${filter})`))
    return()=>observer.disconnect()
  },[filter])
  const edge=Math.min(size.width,size.height)*.035
  const map=`<svg xmlns="http://www.w3.org/2000/svg" width="${size.width}" height="${size.height}"><defs><linearGradient id="${red}" x1="100%" y1="0%" x2="0%" y2="0%"><stop offset="0%" stop-color="#0000"/><stop offset="100%" stop-color="red"/></linearGradient><linearGradient id="${blue}" x1="0%" y1="0%" x2="0%" y2="100%"><stop offset="0%" stop-color="#0000"/><stop offset="100%" stop-color="blue"/></linearGradient><filter id="${soft}"><feGaussianBlur stdDeviation="11"/></filter></defs><rect width="100%" height="100%" fill="black"/><rect width="100%" height="100%" rx="${borderRadius}" fill="url(#${red})"/><rect width="100%" height="100%" rx="${borderRadius}" fill="url(#${blue})" style="mix-blend-mode:difference"/><rect x="${edge}" y="${edge}" width="${size.width-edge*2}" height="${size.height-edge*2}" rx="${borderRadius}" fill="hsl(0 0% 50% / .93)" filter="url(#${soft})"/></svg>`
  const style={"--glass-frost":backgroundOpacity,"--filter-id":`url(#${filter})`,borderRadius} as CSSProperties
  return <div ref={host} className={`glass-surface ${svg?"glass-surface--svg":"glass-surface--fallback"} ${className}`} style={style}>
    <svg className="glass-surface__filter" aria-hidden="true" xmlns="http://www.w3.org/2000/svg"><defs><filter id={filter} colorInterpolationFilters="sRGB" x="0%" y="0%" width="100%" height="100%">
      <feImage href={`data:image/svg+xml,${encodeURIComponent(map)}`} x="0" y="0" width="100%" height="100%" preserveAspectRatio="none" result="map"/>
      <feDisplacementMap in="SourceGraphic" in2="map" scale={distortionScale} xChannelSelector="R" yChannelSelector="G" result="dispRed"/>
      <feColorMatrix in="dispRed" type="matrix" values="1 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 0" result="red"/>
      <feDisplacementMap in="SourceGraphic" in2="map" scale={distortionScale+10} xChannelSelector="R" yChannelSelector="G" result="dispGreen"/>
      <feColorMatrix in="dispGreen" type="matrix" values="0 0 0 0 0 0 1 0 0 0 0 0 0 0 0 0 0 0 1 0" result="green"/>
      <feDisplacementMap in="SourceGraphic" in2="map" scale={distortionScale+20} xChannelSelector="R" yChannelSelector="G" result="dispBlue"/>
      <feColorMatrix in="dispBlue" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 1 0 0 0 0 0 1 0" result="blue"/>
      <feBlend in="red" in2="green" mode="screen" result="rg"/><feBlend in="rg" in2="blue" mode="screen" result="output"/><feGaussianBlur in="output" stdDeviation=".4"/>
    </filter></defs></svg>
    <span className="glass-surface__sheen" aria-hidden="true"/>
    <div className="glass-surface__content">{children}</div>
  </div>
}

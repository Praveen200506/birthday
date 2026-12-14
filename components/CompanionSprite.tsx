"use client";
import { useEffect, useRef, useState, type RefObject } from "react";
import MascotSprite from "./MascotSprite";
import { getMascotOutfit, getOutfitPose, type MascotOutfit } from "@/lib/mascotWardrobe";
import type { PetState } from "@/lib/mascotAnimation";

type Props = { outfit: MascotOutfit; state: PetState; facingLeft: boolean; reducedMotion: boolean; travelling: RefObject<boolean> };
function OutfitSprite({ outfit, state, facingLeft, reducedMotion, travelling }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [failed, setFailed] = useState(false);
  const src = getMascotOutfit(outfit).src;
  useEffect(() => {
    const canvas = ref.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context || !src) return;
    const source = new window.Image();
    let request = 0;
    let elapsed = 0;
    let previous = 0;
    let active = true;
    const locomotion = state === "walking" || state === "running" || state === "following";
    function draw(now: number) {
      if (!active || !context || !canvas) return;
      if (previous && !document.hidden && (!locomotion || travelling.current)) elapsed += Math.min(now - previous, 100);
      previous = now;
      const pose = getOutfitPose(state, elapsed, reducedMotion);
      const width = 190 * source.naturalWidth / source.naturalHeight;
      const height = 190;
      const halfHeight = (Math.abs(Math.sin(pose.angle)) * width * pose.scaleX + Math.abs(Math.cos(pose.angle)) * height * pose.scaleY) / 2;
      context.clearRect(0, 0, 256, 256);
      context.save();
      context.translate(128, 234 - pose.lift - halfHeight);
      context.rotate(pose.angle);
      context.scale(pose.scaleX, pose.scaleY);
      context.drawImage(source, -width / 2, -height / 2, width, height);
      context.restore();
      if (!reducedMotion) request = window.requestAnimationFrame(draw);
    }
    source.onload = () => { if (active) request = window.requestAnimationFrame(draw); };
    source.onerror = () => { if (active) setFailed(true); };
    source.src = src;
    return () => { active = false; window.cancelAnimationFrame(request); source.onload = null; source.onerror = null; };
  }, [src, state, reducedMotion, travelling]);
  if (failed) return <MascotSprite state={state} facingLeft={facingLeft} reducedMotion={reducedMotion} travelling={travelling} />;
  return <canvas ref={ref} width={256} height={256} aria-hidden="true"
    className="chibi-pet-portrait relative z-10 block w-full select-none"
    data-outfit={outfit} data-state={state} style={{ transform: "scaleX(" + (facingLeft ? -1 : 1) + ")" }} />;
}

export default function CompanionSprite(props: Props) {
  if (props.outfit === "classic") return <MascotSprite state={props.state} facingLeft={props.facingLeft} reducedMotion={props.reducedMotion} travelling={props.travelling} />;
  return <OutfitSprite key={props.outfit} {...props} />;
}

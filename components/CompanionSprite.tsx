"use client";
import { useEffect, useRef, useState, type RefObject } from "react";
import MascotSprite from "./MascotSprite";
import { animateOutfit } from "@/lib/mascotOutfitCanvas";
import { type MascotOutfit } from "@/lib/mascotWardrobe";
import type { PetState } from "@/lib/mascotAnimation";

type Props = { outfit: MascotOutfit; state: PetState; facingLeft: boolean; reducedMotion: boolean; travelling: RefObject<boolean> };
function OutfitSprite({ outfit, state, facingLeft, reducedMotion, travelling }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    return animateOutfit(canvas, outfit, state, reducedMotion, () => travelling.current, () => setFailed(true));
  }, [outfit, state, reducedMotion, travelling]);
  if (failed) return <MascotSprite state={state} facingLeft={facingLeft} reducedMotion={reducedMotion} travelling={travelling} />;
  return <canvas ref={ref} width={256} height={256} aria-hidden="true" className="chibi-pet-portrait relative z-10 block w-full select-none" data-outfit={outfit} data-state={state} style={{ transform: `scaleX(${facingLeft ? -1 : 1})` }} />;
}
export default function CompanionSprite(props: Props) {
  if (props.outfit === "classic") return <MascotSprite state={props.state} facingLeft={props.facingLeft} reducedMotion={props.reducedMotion} travelling={props.travelling} />;
  return <OutfitSprite key={props.outfit} {...props} />;
}

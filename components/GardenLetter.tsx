"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import { birthdayConfig } from "@/data/birthdayConfig";

export default function GardenLetter() {
  const message = birthdayConfig.letter.message;
  const reducedMotion = useReducedMotion();
  const [visibleCount, setVisibleCount] = useState(0);

  useEffect(() => {
    if (reducedMotion) return;
    const timer = window.setInterval(() => {
      setVisibleCount((count) => {
        if (count >= message.length) {
          window.clearInterval(timer);
          return count;
        }
        return count + 1;
      });
    }, 28);
    return () => window.clearInterval(timer);
  }, [message.length, reducedMotion]);

  return (
    <section className="letter-experience" aria-labelledby="letter-title">
      <div className="letter-experience__photo">
        <Image src="/portrait-garden.png" alt="Sharmila in the garden" fill sizes="(max-width: 800px) 100vw, 44vw" />
        <span>For Sharmila</span>
      </div>
      <div className="letter-experience__page">
        <div className="letter-experience__paper">
          <p className="garden-kicker garden-kicker--dark">A note for your birthday</p>
          <h1 id="letter-title">A letter, just for you.</h1>
          <div className="letter-experience__rule" />
          <p className="letter-experience__salutation">{birthdayConfig.letter.salutation}</p>
          <p className="letter-experience__message" aria-label={message}>
            {reducedMotion ? message : message.slice(0, visibleCount)}
            {!reducedMotion && visibleCount < message.length && <span className="letter-experience__cursor" aria-hidden="true" />}
          </p>
          <p className="letter-experience__signoff">{birthdayConfig.letter.signOff}</p>
          <div className="letter-experience__after">
            <span>Keep this one close.</span>
            <Link href="/surprise">Make a wish <ArrowUpRight size={18} aria-hidden="true" /></Link>
          </div>
        </div>
      </div>
    </section>
  );
}

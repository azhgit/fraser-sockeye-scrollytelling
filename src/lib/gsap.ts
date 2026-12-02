"use client";

import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

// Register once. Every module that animates imports gsap from here, so the plugin is always ready.
gsap.registerPlugin(ScrollTrigger);

export { gsap, ScrollTrigger };

"use client";

import { Component, type ReactNode } from "react";

let webGlSupport: boolean | undefined;

export function supportsWebGl(): boolean {
  webGlSupport ??= Boolean(document.createElement("canvas").getContext("webgl2"));
  return webGlSupport;
}

/** A graphics failure must not take the page down with it. */
export class SceneBoundary extends Component<
  { fallback: ReactNode; children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

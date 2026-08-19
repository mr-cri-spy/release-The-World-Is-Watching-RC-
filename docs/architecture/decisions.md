# Architecture Decisions

## ADR 001: Web-First Architecture
**Date**: 2026-08-18
**Context**: We need to rapidly build a playable 3D sandbox simulation with deep AI integration.
**Decision**: Use React Three Fiber (Three.js) in the browser, with a Node.js backend.
**Reasoning**: Allows for extremely fast iteration, easy testing of UI overlays (Watchr), and simple websocket integration for simulation states without the overhead of compiling a traditional game engine.

# THE WORLD IS WATCHING

> **Do anything. The world will remember.**

The game is a 3D social-simulation sandbox where the player lives inside a persistent world populated by people with personalities, relationships, memories, routines, goals, opinions, and consequences.

## Overview

This repository contains the source code for the game, utilizing a monorepo structure with a React Three Fiber frontend and a Node.js simulation backend.

## Project Structure

- `apps/client`: The React Three Fiber 3D frontend.
- `apps/server`: The Node.js simulation engine and backend.
- `packages/core`: Shared game logic, types, and constants.
- `packages/database`: Database schemas and migrations.
- `packages/ai-tools`: LLM integration tools and prompts.

## Setup

1. Install dependencies: `npm install`
2. Copy `.env.example` to `.env` and fill in your credentials.
3. Start the development server: `npm run dev`

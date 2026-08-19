# AI Architecture

Use a layered AI architecture:

GAME ENGINE
     ↓
NPC STATE
     ↓
RULE-BASED DECISION SYSTEM
     ↓
MEMORY RETRIEVAL
     ↓
SOCIAL CONTEXT
     ↓
LLM REASONING WHEN NEEDED
     ↓
VALIDATION
     ↓
GAME ACTION / DIALOGUE

The LLM must not directly control arbitrary game state. Use structured outputs and validate every generated action.

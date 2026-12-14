---
name: handoff
description: Write a handoff document that summarizes the current conversation so a new agent can continue the work. Produces a HANDOFF.md file with the task, state, and next steps.
license: Complete terms in LICENSE.txt
---

# Handoff

Escribe un documento de traspaso que resuma la conversación actual para que un nuevo agente pueda continuar el trabajo.

## Qué debe contener el documento

El documento de traspaso (`HANDOFF.md`) debe incluir:

1. **La tarea original** — el brief o petición que originó el trabajo, en las palabras del usuario.
2. **El stack y contexto** — technologies, frameworks, y reglas técnicas del proyecto (especialmente las que el nuevo agente debe respetar).
3. **Lo que se hizo** — estado actual: archivos creados/modificados/corregidos, con sus rutas reales.
4. **Estado del build/verificación** — si el build pasa o falla, y cualquier error pendiente.
5. **Pasos siguientes** — tareas pendientes o opcionales que el nuevo agente podría continuar.
6. **Archivos clave** — los archivos que el nuevo agente debe consultar para continuar.
7. **Notas/advertencias** — reglas técnicas, decisiones de diseño, o advertencias que el nuevo agente debe respetar.

## Proceso

1. Lee la conversación actual y extrae el contexto relevante (tarea, estado, archivos, decisiones).
2. Verifica los archivos reales en el proyecto (Glob/Read) para que el documento referencia rutas reales, no inventadas.
3. Escribe el documento en el idioma de la conversación (si la conversación está en español, el documento en español).
4. Crea el archivo `HANDOFF.md` en el root del proyecto con el contenido estructurado.

## Principios

- El documento debe ser **comprehensive pero conciso**: un nuevo agente debe poder leerlo y continuar el trabajo sin needing más contexto.
- Referencia **rutas reales** de archivos (`src/pages/planes.astro`, no inventadas).
- Incluye las **reglas técnicas** que el nuevo agente debe respetar (especialmente las que causaron errores en la sesión actual).
- El estado del **build** debe ser claro: si pasa o falla, y por qué.
- Los **pasos siguientes** deben ser accionables: comandos concretos (`pnpm preview`, `pnpm typecheck`, `pnpm test`).

## Ejemplo de estructura

```markdown
# Documento de traspaso — <proyecto>

## 1. Tarea original
<el brief o petición del usuario>

## 2. Stack y contexto
<technology, reglas técnicas>

## 3. Lo que se hizo
<archivos creados/modificados, con rutas reales>

## 4. Estado del build
<si pasa o falla, y por qué>

## 5. Pasos siguientes
<tareas pendientes, comandos concretos>

## 6. Archivos clave
<archivos que el nuevo agente debe consultar>

## 7. Notas/advertencias
<reglas técnicas, decisiones de diseño>
```

## Notas

- El documento debe ser escrito para un **nuevo agente** que debe continuar el trabajo, no para el usuario actual.
- Si la conversación está en un idioma no-english, el documento debe estar en ese idioma.
- El documento debe estar en el **root del proyecto** (`HANDOFF.md`), no en un subdirectory.
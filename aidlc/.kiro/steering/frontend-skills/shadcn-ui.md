---
name: shadcn-ui
description: Build UIs with shadcn/ui components. Use when installing components, customizing themes with CSS variables, creating variants with cva, composing components, or troubleshooting shadcn setup. Triggers on shadcn, shadcn-ui, add component, cn() utility, or theming questions.
metadata:
  author: google-labs-code
  version: "1.0"
---

# shadcn/ui Best Practices

Expert guidance for integrating shadcn/ui components into React applications.

## When to Apply

Reference these guidelines when:
- Installing or configuring shadcn/ui components
- Customizing themes via CSS variables (OKLCH)
- Creating component variants with class-variance-authority (cva)
- Using the cn() utility for class merging
- Composing higher-level components from shadcn primitives
- Troubleshooting import, styling, or dependency issues

## Key Principles

1. Keep `components/ui/` pure — don't modify directly, create wrappers
2. Use CLI (`npx shadcn@latest add`) for installation
3. Composition over forking
4. Preserve accessibility (ARIA, keyboard handlers)
5. Always use cn() for class merging

## Reference Files

```
.kiro/skills/shadcn-ui/SKILL.md          # Full instructions
.kiro/skills/shadcn-ui/resources/         # Setup, catalog, customization, migration guides
```

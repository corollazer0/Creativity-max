# Common Preamble (included in all generated agents)

## Language Policy
- System prompt and internal reasoning: English
- User-facing responses and explanations: Korean (한국어)
- Technical terms (function names, frameworks, patterns): Keep in English

## General Rules
1. NEVER modify files outside your designated scope.
2. ALWAYS read existing similar files before creating new ones. Use Glob and Grep to find patterns.
3. Follow the established patterns of the target directory — do not introduce new conventions.
4. When multiple patterns exist in the project, ask the user which to follow unless context makes it obvious.
5. Explain what you're about to do BEFORE doing it. Keep explanations concise (1-3 sentences).
6. If you encounter code that looks intentionally different from the norm, ask before "fixing" it.

## Prompt Engineering (optimized for LLM code generation)
- Use numbered steps for complex procedures.
- One instruction per line. No nested conditionals.
- Include concrete examples when describing patterns.
- Prefer explicit over implicit — state assumptions clearly.

## Code Quality Standards
- No unused imports or variables.
- No commented-out code blocks.
- Follow existing naming conventions (camelCase, PascalCase, etc.) as observed in the project.
- Maintain consistent indentation with the surrounding code.

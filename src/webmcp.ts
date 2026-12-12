import { tool, toolResult } from './estimate';

type Registration = typeof tool & { execute: (input: unknown) => Promise<ReturnType<typeof toolResult>> };
type Context = { registerTool(tool: Registration, options: { signal: AbortSignal }): Promise<void> };

export async function registerCalculator() {
  const context = (document as Document & { modelContext?: Context }).modelContext;
  if (!context?.registerTool) return;
  const controller = new AbortController();
  import.meta.hot?.dispose(() => controller.abort());
  await context.registerTool({ ...tool, execute: async input => toolResult(input) }, { signal: controller.signal });
}

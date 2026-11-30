import { checkAction, commitAction } from "./policy.js";
import { chat, mockMode } from "./llm.js";
import { fetchPage, calculate, TOOL_COSTS } from "./tools.js";

const SYSTEM = `You are Leash, a research agent that must stay inside policy.
You may request tools by answering with a single line:
  TOOL: fetch <url>
  TOOL: calculate <expression>
Or finish with:
  FINAL: <answer>
Never invent tool results. Prefer short answers.`;

const STEP_COST = 2; // model step

/**
 * Run until FINAL, policy block, or maxSteps.
 * @returns {{ status: string, final: string, steps: object[], totalCost: number, blockedReason?: string }}
 */
export async function runAgent({ goal, policy, usage, maxSteps = 6 }) {
  const steps = [];
  let totalCost = 0;
  let currentUsage = usage;
  const messages = [
    { role: "system", content: SYSTEM },
    { role: "user", content: goal },
  ];

  for (let i = 0; i < maxSteps; i++) {
    const gate = checkAction(policy, currentUsage, STEP_COST);
    if (!gate.allowed) {
      return {
        status: "blocked",
        final: "",
        steps,
        totalCost,
        blockedReason: gate.reason,
        usage: currentUsage,
      };
    }

    const reply = await chat(messages);
    totalCost += STEP_COST;
    currentUsage = commitAction(currentUsage, STEP_COST);
    steps.push({ type: "model", content: reply, cost: STEP_COST });
    messages.push({ role: "assistant", content: reply });

    const finalMatch = reply.match(/FINAL:\s*([\s\S]+)/i);
    if (finalMatch) {
      return {
        status: "ok",
        final: finalMatch[1].trim(),
        steps,
        totalCost,
        usage: currentUsage,
        mock: mockMode(),
      };
    }

    const toolMatch = reply.match(/TOOL:\s*(fetch|calculate)\s+(.+)/i);
    if (!toolMatch) {
      return {
        status: "ok",
        final: reply.trim() || "(no FINAL line; using raw reply)",
        steps,
        totalCost,
        usage: currentUsage,
        mock: mockMode(),
      };
    }

    const tool = toolMatch[1].toLowerCase();
    const input = toolMatch[2].trim();
    const toolCost = TOOL_COSTS[tool] ?? 2;
    const toolGate = checkAction(policy, currentUsage, toolCost);
    if (!toolGate.allowed) {
      return {
        status: "blocked",
        final: "",
        steps,
        totalCost,
        blockedReason: toolGate.reason,
        usage: currentUsage,
      };
    }

    let output;
    try {
      if (tool === "fetch") output = await fetchPage(input);
      else output = calculate(input);
    } catch (err) {
      output = `ERROR: ${err instanceof Error ? err.message : String(err)}`;
    }

    totalCost += toolCost;
    currentUsage = commitAction(currentUsage, toolCost);
    steps.push({ type: "tool", tool, input, output: String(output).slice(0, 2000), cost: toolCost });
    messages.push({
      role: "user",
      content: `Tool result (${tool}):\n${String(output).slice(0, 6000)}\nContinue. Reply TOOL: or FINAL:`,
    });
  }

  return {
    status: "max_steps",
    final: "Stopped at max steps without FINAL.",
    steps,
    totalCost,
    usage: currentUsage,
  };
}

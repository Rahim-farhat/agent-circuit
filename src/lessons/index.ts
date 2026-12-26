import type { Lesson } from '../types';
import whatIsAnAgent from './what-is-an-agent';
import agentLoop from './agent-loop';
import planning from './planning';
import toolUse from './tool-use';
import toolDesign from './tool-design';
import mcp from './mcp';
import noAgent from './no-agent';
import shortTermMemory from './short-term-memory';
import longTermMemory from './long-term-memory';
import rag from './rag';
import contextEngineering from './context-engineering';
import pipeline from './pipeline';
import routing from './routing';
import supervisor from './supervisor';
import parallel from './parallel';
import debate from './debate';
import reflection from './reflection';
import guardrails from './guardrails';
import promptInjection from './prompt-injection';
import humanApproval from './human-approval';
import whenToolsFail from './when-tools-fail';
import evaluation from './evaluation';
import tracing from './tracing';
import cost from './cost';

/** The order of the sidebar. */
export const LESSONS: Lesson[] = [
  // Single agent basics
  whatIsAnAgent,
  agentLoop,
  planning,
  toolUse,
  toolDesign,
  mcp,
  noAgent,
  // Knowledge
  shortTermMemory,
  longTermMemory,
  rag,
  contextEngineering,
  // Multi-agent patterns
  pipeline,
  routing,
  supervisor,
  parallel,
  debate,
  // Reliability
  reflection,
  guardrails,
  promptInjection,
  humanApproval,
  whenToolsFail,
  // In production
  evaluation,
  tracing,
  cost,
];

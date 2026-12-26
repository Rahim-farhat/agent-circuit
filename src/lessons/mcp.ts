import { bot, defineLesson, tool, BLUE, TEAL, YELLOW } from './define';
import { calc, dayOf, DAYS } from './helpers';

export default defineLesson({
  id: 'mcp',
  group: 'Single agent basics',
  title: 'MCP',
  what: 'MCP (Model Context Protocol) is a shared standard for connecting tools to AI apps. A tool provider builds one MCP server, and every app that speaks MCP can use it.',
  realLife: 'It is USB for AI. Any mouse fits any computer, because both sides agreed on the plug.',
  experiment:
    'Ask the maths question with only the calendar plugged in. Then plug in both. The agent itself never changes.',
  placeholder: 'Ask about maths or a date',
  examples: ['What day is 14 July 2027?', 'What is 48 * 17 + 9?', 'What is the weather in Paris?'],
  option: { label: 'Plugged in', values: ['Both', 'Calendar', 'Nothing'] },
  nodes: [
    bot(
      'agent',
      'Agent',
      BLUE,
      'antenna',
      -20,
      2,
      'Knows no tools of its own. It asks each server what it can do.',
      'Use the tools that the connected servers offer. If none fits, say so.',
    ),
    tool(
      'cal',
      'Calendar server',
      'calendar',
      YELLOW,
      0,
      -5,
      'Built by one company. Offers weekday(date).',
    ),
    tool(
      'math',
      'Maths server',
      'calc',
      TEAL,
      19,
      -5,
      'Built by another company. Offers calculate(sum).',
    ),
  ],
  wires: ['in-agent', 'agent-cal', 'agent-math', 'agent-out'],
  async run(input, option, c) {
    const servers: ('cal' | 'math')[] =
      option === 'Both' ? ['cal', 'math'] : option === 'Calendar' ? ['cal'] : [];
    const offer = { cal: 'weekday(date)', math: 'calculate(sum)' };
    const date = dayOf(input);
    const sum = date ? null : calc(input);
    const needed = date ? 'cal' : sum ? 'math' : null;
    c.quick = 1.2;
    await c.send('you', 'agent', input);

    for (const server of servers) {
      await c.send('agent', server, 'tools/list');
      await c.send(server, 'agent', `I offer ${offer[server]}`);
    }
    if (servers.length)
      c.note(
        'Every server answers the same question in the same format. Real apps ask this once, when they connect.',
      );

    if (!needed || !servers.includes(needed)) {
      const a = await c.ask(
        'agent',
        servers.length ? 'None of my connected tools can do that.' : 'I have no tools connected.',
      );
      await c.send('agent', 'you', a);
      return c.note(
        needed
          ? `The ${c.name(needed).toLowerCase()} exists, but it is not plugged in. Plugging it in needs no change to the agent.`
          : 'Somebody would have to offer an MCP server for this. The agent could use it right away.',
      );
    }
    const [call, result, answer] = date
      ? [`weekday("${date.e}")`, DAYS[date.v], `${date.e} is a ${DAYS[date.v]}.`]
      : [`calculate("${sum!.e}")`, String(sum!.v), `The answer is ${sum!.v}.`];
    await c.work('agent', `${c.name(needed)} has the right tool.`, 1.8);
    await c.send('agent', needed, `tools/call ${call}`);
    await c.work(needed, 'Computing...', 1);
    await c.send(needed, 'agent', result);
    await c.send('agent', 'you', answer);
    c.note(
      'The agent learned about this tool a moment ago. Only plug in servers you trust: they see what the agent sends, and their replies go into its context.',
    );
  },
  code: `# the server, written once by the tool provider
@server.tool()
def weekday(date: str) -> str: ...

# any app that speaks MCP
tools = session.list_tools()                 # tools/list
result = session.call_tool("weekday", args)  # tools/call`,
  quiz: {
    question: 'What problem does MCP solve?',
    answers: [
      'It makes models smarter',
      'It replaces the language model',
      'Without it, every app needs its own connector for every tool',
    ],
    correct: 2,
    why: 'With 10 apps and 10 tools, that could mean 100 connectors. With one shared standard, each side is built once.',
  },
});

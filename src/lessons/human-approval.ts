import { bot, defineLesson, tool, BLUE, PINK } from './define';
import { cap } from './helpers';

export default defineLesson({
  id: 'human-approval',
  group: 'Reliability',
  title: 'Human approval',
  what: 'For risky actions, the agent stops and asks a person. Safe actions go straight through.',
  realLife: 'It is your bank asking you to confirm a transfer, but not to look at your balance.',
  experiment: 'Reject an action, then set approval to Never and run it again.',
  placeholder: 'Tell the agent to do something',
  examples: [
    'Delete all my old photos',
    'Show me my photos from June',
    'Send the report to the whole team',
  ],
  option: { label: 'Ask me', values: ['For risky actions', 'Never'] },
  nodes: [
    bot(
      'agent',
      'Agent',
      PINK,
      'antenna',
      -12,
      1,
      'Decides if an action is safe or risky.',
      'You are a careful agent.',
    ),
    tool(
      'app',
      'Your apps',
      'mail',
      BLUE,
      14,
      -1,
      'Pretend apps. Nothing real is deleted or sent.',
    ),
  ],
  wires: ['in-agent', 'agent-app', 'agent-out'],
  async run(input, option, c) {
    const r =
      /\b(delete|remove|erase|send|email|pay|buy|post|publish|cancel|transfer|book|order)\b/i.exec(
        input,
      );
    await c.send('you', 'agent', input);
    const risky = !!r;
    await c.ask('agent', r ? `"${cap(r[0])}" is hard to undo. Risky.` : 'Only reading. Safe.');
    if (risky && option !== 'Never') {
      c.asking = true;
      await c.send('agent', 'you', 'May I do this?');
      c.asking = false;
      c.note('The agent is paused. It waits for you.');
      const a = await c.pick(['Approve', 'Reject']);
      await c.send('you', 'agent', a, a === 'Reject' ? 'bad' : '');
      if (a === 'Reject') {
        await c.send('agent', 'you', 'Understood. Nothing was changed.');
        return;
      }
    }
    await c.send('agent', 'app', input);
    await c.work('app', 'Working...', 1.2);
    await c.send('app', 'agent', 'Done');
    await c.send('agent', 'you', 'Done.', risky && option === 'Never' ? 'bad' : '');
    c.note(
      !risky
        ? 'Reading is safe, so it did not disturb you.'
        : option === 'Never'
          ? 'Done, and nobody checked. If the agent misunderstood, it is too late.'
          : 'You stayed in control of the one step that matters.',
    );
  },
  code: `if is_risky(action):
    if not human.approve(action):
        return "Cancelled"

run(action)`,
  quiz: {
    question: 'Which action needs approval most?',
    answers: ['Emailing 500 customers', 'Reading the weather', 'Counting words'],
    correct: 0,
    why: 'It reaches real people and cannot be taken back.',
  },
});

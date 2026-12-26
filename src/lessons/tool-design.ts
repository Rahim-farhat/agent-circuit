import { bot, defineLesson, tool, ORANGE, PINK, PURPLE } from './define';
import { cap } from './helpers';

interface Booking {
  people: number | null;
  day: string | null;
  time: string | null;
}
type Field = keyof Booking;

const CHOICES: Record<Field, string[]> = {
  people: ['2', '4', '6'],
  day: ['Friday', 'Saturday'],
  time: ['19:00', '20:30'],
};

/** Turns "7pm" or "19:30" into "19:00" or "19:30". An unclear time such as "at 7" stays empty. */
function readTime(text: string): string | null {
  const m =
    text.match(/\b(\d{1,2})(?::([0-5]\d))?\s*(am|pm)\b/i) ?? text.match(/\b(\d{1,2}):([0-5]\d)\b/);
  if (!m) return null;
  let hour = Number(m[1]);
  const half = m[3]?.toLowerCase();
  if (half && (hour < 1 || hour > 12)) return null;
  if (half) hour = (hour % 12) + (half === 'pm' ? 12 : 0);
  return hour < 24 ? `${hour}:${m[2] ?? '00'}` : null;
}

function readBooking(text: string): Booking {
  const people =
    text.match(/\b([1-9]\d?)\s*(?:people|persons|guests|friends|of us)\b/i) ??
    text.match(/\b(?:for|of)\s+([1-9]\d?)\b(?!\s*(?:am|pm|:))/i);
  const day = text.match(/\b(?:mon|tues|wednes|thurs|fri|satur|sun)day\b|\btoday\b|\btomorrow\b/i);
  return {
    people: people ? Number(people[1]) : null,
    day: day ? cap(day[0].toLowerCase()) : null,
    time: readTime(text),
  };
}

const missingFields = (booking: Booking) =>
  (Object.keys(booking) as Field[]).filter((field) => booking[field] === null);

export default defineLesson({
  id: 'tool-design',
  group: 'Single agent basics',
  title: 'Tool design and structured output',
  shortTitle: 'Tool design',
  what: 'A good tool says exactly what it needs, like a form with fields. The agent then replies with structured output: data in a fixed shape that normal code can check.',
  realLife:
    'A paper form with boxes for name, date and time works better than a blank sheet that says "write what you want".',
  experiment:
    'Book with the vague tool and compare what you asked for with what was booked. Then leave out the time.',
  placeholder: 'Book a table',
  examples: [
    'A table for 4 on Friday at 7pm',
    'Saturday 20:30, we are 2 people',
    'A table for 6 on Sunday',
  ],
  option: { label: 'Tool', values: ['Clear', 'Vague'] },
  check: (input) =>
    missingFields(readBooking(input)).length < 3
      ? ''
      : 'Ask for a table, for example "A table for 4 on Friday at 7pm".',
  view: (memory) =>
    memory.length
      ? {
          heading: 'What the tool receives',
          items: memory.map((text) => ({ text, visible: true })),
        }
      : null,
  nodes: [
    bot(
      'agent',
      'Agent',
      PINK,
      'antenna',
      -20,
      2,
      'Turns your sentence into input for the tool.',
      'Fill in the fields of the tool. If you do not know a value, leave it empty. Never guess.',
    ),
    tool(
      'form',
      'Form check',
      'book',
      PURPLE,
      0,
      -5,
      'Normal code. Checks that every field is there.',
    ),
    tool(
      'table',
      'Booking tool',
      'calendar',
      ORANGE,
      19,
      -5,
      'Books a table in an invented restaurant.',
    ),
  ],
  wires: ['in-agent', 'agent-form', 'agent-table', 'agent-out'],
  async run(input, option, c) {
    const booking = readBooking(input);
    c.quick = 1.2;
    c.memory.length = 0;
    c.refresh();
    await c.send('you', 'agent', input);

    if (option === 'Vague') {
      await c.work('agent', 'The tool wants "text". I pass it on.', 2);
      c.memory.push(`text: "${input}"`);
      c.refresh();
      await c.send('agent', 'table', `book("${input}")`);
      const people = input.match(/\d+/)?.[0] ?? '2';
      await c.work('table', `First number: ${people}. That must be the people.`, 2.4);
      await c.send('table', 'agent', 'OK');
      await c.send('agent', 'you', 'Your table is booked!', 'bad');
      c.note(
        `Really booked: ${people} people, today at 18:00. The tool guessed, and only said "OK".`,
      );
      return c.note(
        'The model did nothing wrong. The tool never said what it needs, and its reply hid the problem.',
      );
    }

    const show = () => {
      c.memory.length = 0;
      for (const [field, value] of Object.entries(booking))
        c.memory.push(`${field}: ${value ?? 'empty'}`);
      c.refresh();
    };
    const asJson = () => JSON.stringify(booking, null, 1).replace(/\n\s*/g, ' ');
    await c.work('agent', 'I fill in the three fields.', 1.8);
    show();
    await c.send('agent', 'form', asJson());
    const missing = missingFields(booking);
    if (missing.length) {
      await c.send('form', 'agent', `Missing: ${missing.join(', ')}`, 'bad');
      c.note('A helpful error: it names the field, so the agent knows what to do next.');
      for (const field of missing) {
        c.asking = true;
        await c.send('agent', 'you', field === 'people' ? 'How many people?' : `Which ${field}?`);
        c.asking = false;
        const answer = await c.pick(CHOICES[field]);
        await c.send('you', 'agent', answer);
        if (field === 'people') booking.people = Number(answer);
        else booking[field] = answer;
        show();
      }
      await c.send('agent', 'form', asJson());
    }
    await c.send('form', 'agent', 'All fields are fine');
    await c.send(
      'agent',
      'table',
      `book_table(${booking.people}, "${booking.day}", "${booking.time}")`,
    );
    await c.work('table', 'Booking...', 1);
    const summary = `${booking.people} people, ${booking.day}, ${booking.time}`;
    await c.send('table', 'agent', `Booked: ${summary}`);
    await c.send('agent', 'you', `Booked: ${summary}.`);
    c.note(
      missing.length
        ? 'An empty field led to a question instead of a guess.'
        : 'Three fields, checked by code, and the reply repeats what was booked.',
    );
  },
  code: `# vague
def book(text): "Books things."

# clear
def book_table(
    people: int,           # 1 to 12
    day: Weekday,          # "Friday"
    time: str,             # "19:00", 24 hours
): "Books one table. Returns the booking, or says what is missing."`,
  quiz: {
    question: 'The agent keeps using a tool in the wrong way. What do you try first?',
    answers: [
      'Improve the name, description and fields of the tool',
      'Write "please be careful" in the prompt',
      'Give it ten more tools',
    ],
    correct: 0,
    why: 'The description is all the model knows about a tool. Clear fields fix more mistakes than warnings.',
  },
});

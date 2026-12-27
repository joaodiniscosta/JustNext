# JustNext

<a href="https://joaodiniscosta.github.io/JustNext/"><img src="docs/demo.webp" width="100%" alt="Demo of JustNext: the machine prints the first ticket, a ticket is swiped away when its task is done, another lets one pass, a new one is written, dated on its own calendar and torn off, and the same line is used on a phone."></a>

**[Open the app](https://joaodiniscosta.github.io/JustNext/)** or [watch the demo as a video](https://joaodiniscosta.github.io/JustNext/demo.mp4).

A to-do app that works like a take-a-number queue. Every task gets a paper ticket, **one ticket is served at a time**, and the rest wait their turn as bands of colour.

## How it works

- **One task fills the screen**, in the colour of its counter: Work, Personal, Studies or Urgent.
- **Swipe right** and the ticket tears along its perforation: done. **Swipe left** to let one pass.
- **Take a number** to add a task, then pull the ticket down until it rips. It hears days and urgency as you type, in English and Portuguese ("pay the rent friday", "ligar ao banco amanhã, urgente").
- **Urgent goes first**, then what's late or due today, then by date, then in order of arrival. The app always says why a ticket is first.
- **Tickets age.** The paper yellows day by day and gets a hole punched each time it lets one pass. After three holes, it asks if the task is still worth doing.
- **Nothing is lost by accident.** Every step can be undone, and served tickets stay on the spike for a week.

Keyboard: `D` done, `P` let one pass, `N` take a number.

## Running it

```bash
npm install
npm run dev            # http://localhost:5173
npm run lint           # ESLint and Prettier
npm test               # queue rules, dates, and the database rules on a real Postgres
npm run build          # production build in ./dist
npm run test:browser   # the built app in a computer's browser and an iPhone's, with accessibility checks
```

Without any configuration you can try the app with sample tasks kept in the browser. For accounts and sync, connect Supabase:

1. In the Supabase SQL editor, run [`supabase/migrations/20261224_line.sql`](supabase/migrations/20261224_line.sql). It upgrades the tables of the first version and keeps every task.
2. Copy `.env.example` to `.env.local` and fill in the project URL and the **publishable** key.
3. In Supabase, under Authentication, URL Configuration, add the address of the app to the redirect URLs.

## Deploying

Every push to `main` goes through all of these, and is only published to GitHub Pages if they pass. This needs, once:

- **Settings, Pages:** source set to _GitHub Actions_.
- **Settings, Secrets and variables, Actions, Variables:** `VITE_SUPABASE_URL` and `VITE_SUPABASE_KEY`.

## Security

- The browser talks to the database directly, so **row level security** is what separates accounts. The tests sign in as one user and try to read, change, plant and give away another's tasks.
- Tasks belong to an account ID. The first version used the part of the email before the @, which two people can share.
- The build stops if it is given a secret key, and the page ships with a content security policy.

## Where things are

| Path                            | What it holds                                                     |
| ------------------------------- | ----------------------------------------------------------------- |
| `src/lib/queue.js`              | Who goes first, and how positions move                            |
| `src/lib/paper.js`, `motion.js` | The cut of the ticket, tearing and flying                         |
| `src/store/`                    | The line in Supabase or in the browser, with undo and rollback    |
| `src/ui/`                       | The counter, the ticket machine, the list, the spike and the door |
| `supabase/migrations/`          | Tables, ticket numbers and access rules                           |

Built with React, Vite and Supabase. Type: Sofia Sans by Lettersoup, under the SIL Open Font License.

© João Dinis Costa. All rights reserved: the code is here to be read, not to be reused. See [LICENSE](LICENSE).

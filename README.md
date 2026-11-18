# Joseph Customer support

Customer-facing React frontend for the Joseph Customer support AI agent. The interface provides a polished support conversation, streamed agent progress, intent visibility, and guided clarification handling.

## Stack

- React 19, TypeScript, and Vite
- Tailwind CSS and shadcn-style UI components
- `@langchain/react` with the `useStream` hook
- LangGraph assistant: `agent`

The visible product name is **Joseph Customer support**. The LangGraph assistant ID remains `agent`, as defined by the backend `langgraph.json`.

## Frontend Setup

- Node.js 22+ and npm
- A running LangGraph server for the `agent` assistant

Install dependencies and start the frontend:

```bash
cd "C:\Users\USER\Desktop\my project\AI-Customer-support-agent-client"
npm install
npm run dev
```

The Vite development server will print the local frontend URL in the terminal.

Configure the LangGraph server URL in `.env` (the same value is provided in
`.env.sample`):

```env
VITE_LANGGRAPH_API_URL=http://localhost:2024
```

Restart Vite after changing environment variables.

The default integration expects the LangGraph development server at
`http://localhost:2024` with assistant ID `agent`. The client uses
`@langchain/react`'s `useStream` hook for conversation runs, streamed values,
interrupt responses, and run cancellation. It uses the SDK client exposed by
the hook to discover the assistant graph and subscribes to task events for live
node status; it does not call the separate customer-support REST API.

The **Graph** inspector shows the server's nodes and edges. The **State**
inspector shows the complete state snapshot returned by the graph, which may
include customer data. Interrupt replies resume the current thread in place.

## Commands

| Command             | Purpose                                       |
| ------------------- | --------------------------------------------- |
| `npm run dev`       | Start the Vite development server.            |
| `npm run build`     | Type-check and create the production bundle.  |
| `npm run typecheck` | Run TypeScript checks without emitting files. |
| `npm run lint`      | Run ESLint.                                   |
| `npm run format`    | Format TypeScript and TSX files.              |
| `npm run preview`   | Preview the production build locally.         |

## Frontend Structure

```text
src/
├── components/          Shared theme and UI components
├── features/agent/      Customer chat and LangGraph stream UI
├── lib/                 Shared utilities
├── App.tsx              Application entry view
└── main.tsx             React bootstrap
```

The agent page uses `useStream` for submission, streamed values, loading/error
state, thread lifecycle, and interrupt responses. Graph topology and task
subscriptions live alongside the agent feature so new nodes are discovered
from the server rather than added to a hard-coded UI trace.

## Troubleshooting

- **Agent cannot be reached:** Confirm the configured LangGraph server is running and reachable at `VITE_LANGGRAPH_API_URL`.
- **Requests go to the wrong port:** Check `.env`; the URL should point to the LangGraph server, commonly `http://localhost:2024`.
- **Assistant not found:** Confirm the configured LangGraph server exposes assistant ID `agent`.
- **Environment changes have no effect:** Restart the Vite development server after editing `.env`.

Do not commit secrets or local `.env` files.

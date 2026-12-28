/**
 * How the panel talks to the app around it: MCP Apps, https://modelcontextprotocol.io/extensions/apps. Only what's used
 * of it, by hand, as its library asks for another version of the MCP SDK than the server has.
 */
import pack from '../../../package.json' with { type: 'json' };

/** The version of MCP Apps that this was written for. */
const VERSION = '2026-01-26';

type Mode = 'inline' | 'fullscreen' | 'pip';

/** What the app says about itself. Any of it can be missing. */
export interface Around {
  theme?: 'light' | 'dark';
  styles?: { variables?: Record<string, string | undefined> };
  displayMode?: Mode;
  availableDisplayModes?: Mode[];
}

interface Message {
  jsonrpc: '2.0';
  id?: number | string;
  method?: string;
  // biome-ignore lint/suspicious/noExplicitAny: each method has its own
  params?: any;
  // biome-ignore lint/suspicious/noExplicitAny: and each answer
  result?: any;
  error?: { message: string };
}

interface Hear {
  /** What the tool was called with. */
  input(given: Record<string, unknown>): void;
  around(now: Around): void;
}

const waiting = new Map<number | string, { done(result: unknown): void; failed(e: Error): void }>();

let last = 0;

let around: Around = {};

let tellsModel = false;

const send = (message: Omit<Message, 'jsonrpc'>) => parent.postMessage({ jsonrpc: '2.0', ...message }, '*');

const ask = (method: string, params: object) =>
  // biome-ignore lint/suspicious/noExplicitAny: each method answers something else
  new Promise<any>((done, failed) => {
    waiting.set(++last, { done, failed });
    send({ id: last, method, params });
  });

export async function connect(hear: Hear) {
  const learn = (now: Around) => {
    around = { ...around, ...now };
    hear.around(around);
  };

  addEventListener('message', ({ source, data }: MessageEvent<Message>) => {
    if (source !== parent || data?.jsonrpc !== '2.0') return;

    const { id, method, params, result, error } = data;

    if (!method) {
      const asked = id !== undefined && waiting.get(id);

      if (!asked) return;
      waiting.delete(id);
      if (error) asked.failed(new Error(error.message));
      else asked.done(result);
    } else if (method === 'ui/notifications/tool-input') hear.input(params?.arguments ?? {});
    else if (method === 'ui/notifications/host-context-changed') learn(params ?? {});
    else if (id !== undefined)
      // It asks before it takes the panel away, and whether it's still there.
      send(
        method === 'ui/resource-teardown' || method === 'ping'
          ? { id, result: {} }
          : { id, error: { code: -32601, message: `No ${method} here.` } as Message['error'] }
      );
  });

  const { hostContext, hostCapabilities } = await ask('ui/initialize', {
    appInfo: { name: pack.name, version: pack.version },
    appCapabilities: { availableDisplayModes: ['inline', 'fullscreen'] },
    protocolVersion: VERSION
  });

  tellsModel = !!hostCapabilities?.updateModelContext;
  learn(hostContext ?? {});
  send({ method: 'ui/notifications/initialized', params: {} });

  // The app makes as much room as the panel takes.
  new ResizeObserver(() => {
    const { width, height } = document.body.getBoundingClientRect();

    send({
      method: 'ui/notifications/size-changed',
      params: { width: Math.ceil(width), height: Math.ceil(height) }
    });
  }).observe(document.body);
}

/** Calls one of the server's tools, and returns the text it answers with. */
export async function tool(name: string, args: Record<string, unknown>): Promise<string> {
  const { content = [], isError } = await ask('tools/call', { name, arguments: args });

  const text = content.find((c: { type: string }) => c.type === 'text')?.text ?? '';

  if (isError) throw new Error(text);
  return text;
}

/** Lets the model know, for when the person writes something next. It takes the place of what it was told before. */
export async function tell(text: string) {
  if (tellsModel) await ask('ui/update-model-context', { content: [{ type: 'text', text }] }).catch(() => {});
}

export async function toggleFull() {
  const { mode } = await ask('ui/request-display-mode', {
    mode: around.displayMode === 'fullscreen' ? 'inline' : 'fullscreen'
  });

  return mode as Mode;
}

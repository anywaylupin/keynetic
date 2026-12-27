import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { createServer } from './server.ts';
import { Studio } from './studio.ts';

type Content = { type: string; text?: string; data?: string; mimeType?: string }[];

/** A client with a server of its own, for tests. `home` is where that one keeps its pages. */
export async function connect(home: string) {
  const { server, studio } = createServer(new Studio(true, home));

  const client = new Client({ name: 'test', version: '0' });

  const [a, b] = InMemoryTransport.createLinkedPair();

  await server.connect(a);
  await client.connect(b);

  const call = async (name: string, args: Record<string, unknown>) =>
    (await client.callTool({ name, arguments: args }, undefined, { timeout: 180_000 })) as {
      content: Content;
      isError?: boolean;
    };

  return {
    client,
    studio,
    call,
    /** The JSON a tool answers with. */
    // biome-ignore lint/suspicious/noExplicitAny: tests read deep into JSON results
    data: async <T = any>(name: string, args: Record<string, unknown>): Promise<T> => {
      const res = await call(name, args);

      if (res.isError) throw new Error(res.content[0].text);
      return JSON.parse(res.content[0].text as string) as T;
    },
    close: async () => {
      await client.close();
      await studio.close();
    }
  };
}

/** Puts files in a folder and returns where that is. */
export async function write(dir: string, files: Record<string, string>) {
  for (const [path, text] of Object.entries(files)) {
    const file = join(dir, path);

    await mkdir(dirname(file), { recursive: true });
    await writeFile(file, text);
  }
  return dir;
}

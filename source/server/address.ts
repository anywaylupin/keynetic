import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { basename, dirname, join } from 'node:path';
import { promisify } from 'node:util';
import { gzip } from 'node:zlib';
import { answer } from './browser.ts';
import { StudioError } from './error.ts';
import { findLocal, type Local, onDisk } from './folder.ts';

const packed = promisify(gzip);

export interface Whereabouts {
  url?: string;
  path?: string;
  page?: string;
  /** A folder that was found already. */
  local?: Local;
}

/**
 * Gives a folder a real address for as long as something is measured or filmed: only what comes over a line can be
 * slowed down, and scripts that are modules need one. Nobody else on the network reaches it.
 */
async function host({ dir, parts, place }: Local) {
  const site = { origin: '', folder: onDisk(join(dir, place.root), parts), base: place.base };

  const server = createServer(async (req, res) => {
    const url = `http://site${req.url}`;

    // A website that's open in another tab can't ask for it under a name of its own.
    if (!/^127\.0\.0\.1:\d+$/.test(req.headers.host ?? '')) return void res.writeHead(403).end();

    // An app has addresses that no file is at. Hosts answer those with its one page.
    const app = req.headers['sec-fetch-dest'] === 'document' && !/\.[^/]+$/.test(new URL(url).pathname);

    const got = (await answer(site, url)) ?? (app ? await answer(site, `http://site${place.base}`) : null);

    if (!got) return void res.writeHead(404).end();

    const text = /^text\/|javascript|json|svg/.test(got.type);

    // As web hosts do it.
    res.writeHead(200, {
      // Or a script that's fetched ahead would come twice.
      'cache-control': 'max-age=600',
      'content-type': got.type + (text ? '; charset=utf-8' : ''),
      ...(text ? { 'content-encoding': 'gzip' } : {})
    });
    res.end(text ? await packed(got.bytes) : got.bytes);
  });

  await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
  return {
    origin: `http://127.0.0.1:${(server.address() as AddressInfo).port}`,
    close: () => {
      server.closeAllConnections();
      server.close();
    }
  };
}

/** What a path on this computer opens, as a folder also when it's a page that would work as a file. */
async function localAt(path: string, page?: string): Promise<Local> {
  const found = await findLocal(path, page);

  if (found.local) return found.local;

  const file = basename(found.file);

  return {
    dir: dirname(found.file),
    parts: true,
    place: { root: '', file, base: '/', address: `/${encodeURIComponent(file)}` }
  };
}

/** The address of a website, or of a folder or a page on this computer, for as long as `work` takes. */
export async function atAddress<T>(
  { url, path, page, local }: Whereabouts,
  work: (url: string, local: boolean) => Promise<T>
): Promise<T> {
  if ([url, path, local].filter((v) => v !== undefined).length !== 1) throw new StudioError('Give either url or path.');
  if (url !== undefined) {
    if (!/^https?:/i.test(url)) throw new StudioError('url must be http(s). For a file on this computer, use path.');
    return work(url, false);
  }

  const there = local ?? (await localAt(path as string, page));

  const { origin, close } = await host(there);

  try {
    return await work(origin + there.place.address, true);
  } finally {
    close();
  }
}

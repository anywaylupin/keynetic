import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

/** The panel as one file, with the script for the page in it as text. */
export async function buildPanel() {
  const { build } = await import('esbuild');

  const script = async (name: string) => {
    const { outputFiles } = await build({
      bundle: true,
      minify: true,
      format: 'iife',
      platform: 'browser',
      target: 'es2022',
      logLevel: 'silent',
      charset: 'utf8',
      write: false,
      entryPoints: [fileURLToPath(new URL(`./${name}.ts`, import.meta.url))]
    });

    // Neither may end the block it's in.
    return outputFiles[0].text
      .trim()
      .replace(/<\/(?=script)/gi, '<\\/')
      .replaceAll('<!--', '<\\!--');
  };

  const [html, stage, panel] = await Promise.all([
    readFile(new URL('./panel.html', import.meta.url), 'utf8'),
    script('stage'),
    script('panel')
  ]);

  return html
    .replaceAll('\r', '')
    .replace('/*stage*/', () => stage)
    .replace('/*panel*/', () => panel);
}

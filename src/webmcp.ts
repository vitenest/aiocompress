/**
 * WebMCP: lets AI assistants in the browser use this site through named actions instead of guessing at buttons.
 * https://webmachinelearning.github.io/webmcp/ is still a draft, so older shapes of it are supported too.
 * Browsers without it ignore all of this.
 */
import type { CompressOptions } from './upload/compressJob';
import { toolPages } from './data/toolPages';
import { SITE_URL } from './routes';

interface Tool {
  name: string;
  description: string;
  inputSchema: object;
  readOnly: boolean;
  run: (input: Record<string, unknown>) => unknown;
}

type Register = (tool: object, options: { signal: AbortSignal }) => unknown;
interface Context { registerTool?: Register; unregisterTool?: (name: string) => unknown }

/** Returns a function that takes the tools away again. */
function register(tools: Tool[]): () => void {
  const manager = (window as { toolManager?: Context }).toolManager;
  const context = manager ?? (document as { modelContext?: Context }).modelContext ?? (navigator as { modelContext?: Context }).modelContext;
  if (!context?.registerTool) return () => {};

  const controller = new AbortController();
  for (const { name, description, inputSchema, readOnly, run } of tools) {
    const about = { description, inputSchema, annotations: { readOnlyHint: readOnly } };
    const execute = async (input: Record<string, unknown>) => ({ content: [{ type: 'text', text: JSON.stringify(run(input ?? {})) }] });
    const tool = manager
      ? { name, naturalLanguageProperties: { ...about, outputSchema: { type: 'object' } }, execute }
      : { name, ...about, execute };
    const options = { signal: controller.signal };
    // Wrapped, because it fails in different ways: not allowed, name in use, or an older browser
    void (async () => context.registerTool!(tool, options))().catch(() => {});
  }
  return () => {
    controller.abort();
    if (context.unregisterTool) for (const { name } of tools) {
      try { context.unregisterTool(name); } catch { /* gone already */ }
    }
  };
}

/** On every page: finds the right page for a task. */
export const registerFinder = () => register([{
  name: 'find_compression_tool',
  description: 'Find the AIOCompress page for a file type or a size limit, such as "pdf 100kb", "discord video" or "png". Returns page addresses to open.',
  inputSchema: { type: 'object', properties: { query: { type: 'string', description: 'File type, app or target size' } }, required: ['query'] },
  readOnly: true,
  run: ({ query }) => {
    const words = String(query).toLowerCase().replace(/(\d)\s+(?=[km]b)/g, '$1').split(/[^a-z0-9]+/).filter(Boolean);
    const pages = toolPages.map((page) => {
      const name = `${page.path} ${page.h1}`.toLowerCase();
      const all = `${name} ${page.formats.join(' ')} ${page.description}`.toLowerCase();
      return { page, score: words.reduce((sum, w) => sum + (name.includes(w) ? 3 : all.includes(w) ? 1 : 0), 0) };
    });
    return {
      pages: pages.filter((p) => p.score).sort((a, b) => b.score - a.score).slice(0, 5)
        .map(({ page }) => ({ name: page.h1, url: SITE_URL + page.path, description: page.description })),
    };
  },
}]);

const LEVELS: Record<string, string> = { best_quality: 'Fast', recommended: 'Balanced', smallest_size: 'Maximum Compression' };

interface Compressor {
  status: () => { state: string };
  compress: (options: Partial<CompressOptions>) => void;
  download: () => void;
}

/** On pages with a compressor: works with the files the person has chosen. */
export const registerTools = ({ status, compress, download }: Compressor) => register([
  {
    name: 'get_compression_status',
    description: 'Says whether files are chosen, being compressed or finished, with their sizes. Only the person can choose files: ask them to add files when the state is waiting_for_files.',
    inputSchema: { type: 'object', properties: {} },
    readOnly: true,
    run: status,
  },
  {
    name: 'compress_files',
    description: 'Start compressing the files the person has chosen on this page. They are compressed on their own device. Then call get_compression_status until the state is completed.',
    inputSchema: {
      type: 'object',
      properties: {
        level: { type: 'string', enum: Object.keys(LEVELS), description: 'Default: recommended' },
        max_size_kb: { type: 'number', exclusiveMinimum: 0, description: 'Largest size for each file in KB. Used instead of the level.' },
      },
    },
    readOnly: false,
    run: ({ level, max_size_kb: size }) => {
      const { state } = status();
      if (state !== 'ready_to_compress' && state !== 'completed') return { started: false, state };
      compress(Number(size) > 0
        ? { method: 'Target file size (MB)', targetSize: String(size), targetUnit: 'KB', targetEach: true }
        : { level: LEVELS[String(level)] ?? LEVELS.recommended });
      return { started: true };
    },
  },
  {
    name: 'download_result',
    description: 'Save the finished result to the downloads of the person.',
    inputSchema: { type: 'object', properties: {} },
    readOnly: false,
    run: () => {
      if (status().state !== 'completed') return { saved: false, state: status().state };
      download();
      return { saved: true };
    },
  },
]);

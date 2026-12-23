import { GoogleGenAI } from '@google/genai';

const VALID_CATEGORIES = [
  'Programming Languages',
  'Version Control',
  'Code Editors',
  'Runtimes & Containers',
  'Package Managers',
  'Databases',
] as const;

const VALID_OS_NAMES = ['macos', 'windows', 'linux'] as const;

export interface GeneratedOsGuide {
  os_name: 'macos' | 'windows' | 'linux';
  method: string;
  install_command: string;
  steps: string[];
  verify_command: string;
  expected_output: string;
}

export interface GeneratedToolEntry {
  name: string;
  slug: string;
  monogram: string;
  category: (typeof VALID_CATEGORIES)[number];
  tagline: string;
  description: string;
  accent_color: string;
  download_url: string;
  download_display: string;
  docs_url: string;
  docs_display: string;
  tutorial_url: string;
  tutorial_display: string;
  verify_command: string;
  expected_output: string;
  setup_time_minutes: number;
  common_pitfalls: string[];
  os_guides: GeneratedOsGuide[];
}

export type ToolGenerationResult =
  | { valid: true; tool: GeneratedToolEntry }
  | { valid: false; reason: string };

const TOOL_SCHEMA = {
  type: 'object',
  properties: {
    is_valid_tool: {
      type: 'boolean',
      description: 'True only if the query refers to a real, legitimate developer tool, language, framework, runtime, package manager, editor, or database.',
    },
    rejection_reason: {
      type: 'string',
      description: 'Short explanation if is_valid_tool is false.',
    },
    name: { type: 'string', description: 'Canonical tool name, e.g. Rust' },
    slug: { type: 'string', description: 'URL-safe lowercase slug, e.g. rust' },
    monogram: { type: 'string', description: '2-3 character monogram, e.g. Rs' },
    category: {
      type: 'string',
      description: 'Must be one of: Programming Languages, Version Control, Code Editors, Runtimes & Containers, Package Managers, Databases',
    },
    tagline: { type: 'string', description: 'Short 1-sentence tagline under 110 characters.' },
    description: { type: 'string', description: 'Two concise sentences describing what it is and why developers use it.' },
    accent_color: { type: 'string', description: 'Dark tasteful 6-digit hex color like #7B341E or #1E4635.' },
    download_url: { type: 'string', description: 'Official HTTPS download or install page URL.' },
    download_display: { type: 'string', description: 'Short domain/path display text without https://.' },
    docs_url: { type: 'string', description: 'Official HTTPS documentation URL.' },
    docs_display: { type: 'string', description: 'Short domain/path display text without https://.' },
    tutorial_url: { type: 'string', description: 'Official HTTPS beginner tutorial or getting started URL.' },
    tutorial_display: { type: 'string', description: 'Short domain/path display text without https://.' },
    verify_command: { type: 'string', description: 'Primary terminal verification command.' },
    expected_output: { type: 'string', description: 'Example expected CLI output.' },
    setup_time_minutes: { type: 'integer', description: 'Estimated beginner setup time in minutes (2-30).' },
    common_pitfalls: {
      type: 'array',
      items: { type: 'string' },
      description: '2-3 concise beginner setup tips or pitfalls.',
    },
    os_guides: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          os_name: { type: 'string', description: 'macos, windows, or linux' },
          method: { type: 'string', description: 'Recommended install method label' },
          install_command: { type: 'string', description: 'Exact command to install (or empty if GUI installer)' },
          steps: {
            type: 'array',
            items: { type: 'string' },
            description: '3 to 4 concise step-by-step instructions.',
          },
          verify_command: { type: 'string' },
          expected_output: { type: 'string' },
        },
        required: ['os_name', 'method', 'install_command', 'steps', 'verify_command', 'expected_output'],
      },
      description: 'Exactly 3 guides: one each for macos, windows, and linux.',
    },
  },
  required: ['is_valid_tool'],
};

function sanitizeSafeHttpUrl(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 300) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return null;
    }
    const host = parsed.hostname.toLowerCase();
    if (!host || host === 'localhost' || host === '127.0.0.1' || host === '0.0.0.0') {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

function displayFromUrl(safeUrl: string, fallback: unknown): string {
  if (typeof fallback === 'string' && fallback.trim().length > 0 && fallback.trim().length <= 120) {
    return fallback.trim().replace(/^https?:\/\//i, '');
  }
  return safeUrl.replace(/^https?:\/\//i, '').replace(/\/$/, '').slice(0, 120);
}

function sanitizeSlug(raw: unknown, fallbackName: string): string {
  const base = (typeof raw === 'string' && raw.trim() ? raw : fallbackName)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
  return base || 'tool';
}

function sanitizeHexColor(raw: unknown): string {
  if (typeof raw === 'string' && /^#[0-9a-fA-F]{6}$/.test(raw.trim())) {
    return raw.trim();
  }
  return '#5B3420';
}

function sanitizeCategory(raw: unknown): (typeof VALID_CATEGORIES)[number] {
  if (typeof raw === 'string') {
    const match = VALID_CATEGORIES.find((c) => c.toLowerCase() === raw.trim().toLowerCase());
    if (match) return match;
  }
  return 'Programming Languages';
}

function sanitizeText(raw: unknown, maxLen: number, fallback = ''): string {
  if (typeof raw !== 'string') return fallback;
  return raw.replace(/\s+/g, ' ').trim().slice(0, maxLen) || fallback;
}

export class GeminiConfigError extends Error {
  statusCode: number;
  constructor(message: string, statusCode = 500) {
    super(message);
    this.statusCode = statusCode;
  }
}

function isTransientHighDemandError(message: string): boolean {
  const lower = message.toLowerCase();
  return (
    lower.includes('503') ||
    lower.includes('unavailable') ||
    lower.includes('high demand') ||
    lower.includes('overloaded') ||
    lower.includes('500') ||
    lower.includes('internal') ||
    lower.includes('timeout') ||
    lower.includes('econnreset') ||
    lower.includes('etimedout') ||
    lower.includes('fetch failed')
  );
}

async function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<T>((_, reject) => {
        timer = setTimeout(() => reject(new Error('Request timeout')), timeoutMs);
      }),
    ]);
  } finally {
    if (timer !== undefined) clearTimeout(timer);
  }
}

export async function generateToolEntryWithGemini(
  queryName: string,
  requesterNote = ''
): Promise<ToolGenerationResult> {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new GeminiConfigError(
      'GEMINI_API_KEY is not configured yet. Please set it in Settings > Secrets.',
      503
    );
  }

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });

  const userPrompt = requesterNote.trim()
    ? `Create a Developer Café catalog entry for: "${queryName}". Note: "${requesterNote.trim()}".`
    : `Create a Developer Café catalog entry for: "${queryName}".`;

  const systemInstruction =
    'You curate Developer Café, a concise beginner developer tool catalog (like Python, Git, VS Code). ' +
    'Check if the query is a real programming language, library, framework, editor, database, runtime, or CLI tool. ' +
    'If not a real developer tool, set is_valid_tool=false and give a brief rejection_reason. ' +
    'If valid, set is_valid_tool=true and output concise fields: official HTTPS URLs (download_url, docs_url, tutorial_url), 2-char monogram, 1-line tagline, 2-sentence description, ' +
    'verify_command, expected_output, 2 short common_pitfalls, and 3 os_guides (macos, windows, linux) with 3 short steps each. ' +
    'Category MUST be one of: "Programming Languages", "Version Control", "Code Editors", "Runtimes & Containers", "Package Managers", "Databases".';

  const attempts: Array<{ model: string; thinkingLow: boolean; timeoutMs: number }> = [
    { model: 'gemini-4-hydrogen', thinkingLow: true, timeoutMs: 9000 },
    { model: 'gemini-3.5-flash-lite', thinkingLow: false, timeoutMs: 9000 },
  ];

  let interaction;
  let lastErrorMessage = '';

  for (const attempt of attempts) {
    try {
      interaction = await withTimeout(
        ai.interactions.create({
          model: attempt.model,
          input: userPrompt,
          system_instruction: systemInstruction,
          ...(attempt.thinkingLow ? { generation_config: { thinking_level: 'low' } } : {}),
          store: false,
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: TOOL_SCHEMA,
          },
        }),
        attempt.timeoutMs
      );
      break;
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      lastErrorMessage = message;
      const lower = message.toLowerCase();

      if (lower.includes('403') || lower.includes('permission_denied') || lower.includes('api_key_invalid')) {
        throw new GeminiConfigError(
          'Gemini API rejected the key. Please check your GEMINI_API_KEY in Settings > Secrets.',
          502
        );
      }
      if (lower.includes('429') || lower.includes('resource_exhausted')) {
        throw new GeminiConfigError(
          'Gemini API quota reached. Check Settings > Secrets or retry shortly.',
          429
        );
      }
      if (isTransientHighDemandError(message)) {
        continue;
      }
      throw new GeminiConfigError(`Gemini AI error: ${message}`, 502);
    }
  }

  if (!interaction) {
    if (isTransientHighDemandError(lastErrorMessage)) {
      throw new GeminiConfigError(
        'Gemini AI is temporarily busy due to high demand. Please click Accept again in a few seconds.',
        503
      );
    }
    throw new GeminiConfigError(`Gemini AI error: ${lastErrorMessage || 'Request failed.'}`, 502);
  }

  const rawText = (interaction.output_text || '').trim();
  if (!rawText) {
    throw new GeminiConfigError('Gemini returned an empty response. Please try again.', 502);
  }

  let parsed: Record<string, unknown>;
  try {
    const cleaned = rawText.replace(/^```(?:json)?\s*/i, '').replace(/```$/i, '').trim();
    parsed = JSON.parse(cleaned) as Record<string, unknown>;
  } catch {
    throw new GeminiConfigError('Gemini returned invalid JSON output. Please retry.', 502);
  }

  if (!parsed.is_valid_tool) {
    return {
      valid: false,
      reason: sanitizeText(
        parsed.rejection_reason,
        240,
        `"${queryName}" was not recognized as a valid developer tool.`
      ),
    };
  }

  const name = sanitizeText(parsed.name, 120, queryName.trim().slice(0, 120));
  const downloadUrl = sanitizeSafeHttpUrl(parsed.download_url);
  const docsUrl = sanitizeSafeHttpUrl(parsed.docs_url);
  const tutorialUrl = sanitizeSafeHttpUrl(parsed.tutorial_url);

  if (!downloadUrl || !docsUrl || !tutorialUrl) {
    throw new GeminiConfigError(
      'Generated links could not be validated as safe HTTPS URLs. Please retry.',
      502
    );
  }

  const rawGuides = Array.isArray(parsed.os_guides) ? parsed.os_guides : [];
  const guidesMap = new Map<string, GeneratedOsGuide>();

  for (const item of rawGuides) {
    if (!item || typeof item !== 'object') continue;
    const g = item as Record<string, unknown>;
    const osRaw = typeof g.os_name === 'string' ? g.os_name.trim().toLowerCase() : '';
    if (!VALID_OS_NAMES.includes(osRaw as (typeof VALID_OS_NAMES)[number])) continue;
    const osName = osRaw as (typeof VALID_OS_NAMES)[number];
    const steps = Array.isArray(g.steps)
      ? g.steps
          .map((s) => sanitizeText(s, 280))
          .filter(Boolean)
          .slice(0, 5)
      : [];
    const verifyCmd = sanitizeText(g.verify_command, 160, sanitizeText(parsed.verify_command, 160));
    const expectedOut = sanitizeText(g.expected_output, 160, sanitizeText(parsed.expected_output, 160));
    guidesMap.set(osName, {
      os_name: osName,
      method: sanitizeText(g.method, 160, `${osName} setup`),
      install_command: sanitizeText(g.install_command, 400, ''),
      steps: steps.length > 0 ? steps : [`Install ${name} from the official site and verify.`],
      verify_command: verifyCmd || `${sanitizeSlug(parsed.slug, name)} --version`,
      expected_output: expectedOut || `${name} version output`,
    });
  }

  const verifyCommand = sanitizeText(
    parsed.verify_command,
    120,
    `${sanitizeSlug(parsed.slug, name)} --version`
  );
  const expectedOutput = sanitizeText(parsed.expected_output, 120, `${name} installed`);

  for (const osName of VALID_OS_NAMES) {
    if (!guidesMap.has(osName)) {
      guidesMap.set(osName, {
        os_name: osName,
        method: 'Official installer',
        install_command: '',
        steps: [
          `Open ${downloadUrl} and download the ${osName} package.`,
          'Follow the official installer prompts.',
          `Verify with "${verifyCommand}" in your terminal.`,
        ],
        verify_command: verifyCommand,
        expected_output: expectedOutput,
      });
    }
  }

  const pitfalls = Array.isArray(parsed.common_pitfalls)
    ? parsed.common_pitfalls
        .map((p) => sanitizeText(p, 240))
        .filter(Boolean)
        .slice(0, 4)
    : [];

  const setupMinutes = Number.isFinite(Number(parsed.setup_time_minutes))
    ? Math.max(1, Math.min(60, Math.round(Number(parsed.setup_time_minutes))))
    : 5;

  const monogramRaw = sanitizeText(parsed.monogram, 4, name.slice(0, 2));
  const monogram =
    monogramRaw.length >= 1
      ? monogramRaw.slice(0, 3)
      : name.slice(0, 2).toUpperCase();

  return {
    valid: true,
    tool: {
      name,
      slug: sanitizeSlug(parsed.slug, name),
      monogram,
      category: sanitizeCategory(parsed.category),
      tagline: sanitizeText(parsed.tagline, 240, `${name} developer tool and environment.`),
      description: sanitizeText(
        parsed.description,
        1200,
        `${name} is a curated developer tool added to the Developer Café menu.`
      ),
      accent_color: sanitizeHexColor(parsed.accent_color),
      download_url: downloadUrl,
      download_display: displayFromUrl(downloadUrl, parsed.download_display),
      docs_url: docsUrl,
      docs_display: displayFromUrl(docsUrl, parsed.docs_display),
      tutorial_url: tutorialUrl,
      tutorial_display: displayFromUrl(tutorialUrl, parsed.tutorial_display),
      verify_command: verifyCommand,
      expected_output: expectedOutput,
      setup_time_minutes: setupMinutes,
      common_pitfalls:
        pitfalls.length > 0
          ? pitfalls
          : ['Open a new terminal window if the command is not recognized immediately.'],
      os_guides: VALID_OS_NAMES.map((os) => guidesMap.get(os)!),
    },
  };
}

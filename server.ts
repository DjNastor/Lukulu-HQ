import express, { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';

function getAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function isSafeHttpUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    // Block localhost and obvious private network ranges
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '0.0.0.0' ||
      host === '::1' ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      host.startsWith('169.254.') ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(host)
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

async function runTextInteraction(
  ai: GoogleGenAI,
  model: string,
  systemInstruction: string,
  input: string,
  tools?: Array<{ type: 'google_search' }>,
  responseSchema?: Record<string, unknown>
): Promise<{ text: string; citations: Array<{ title: string; url: string }> }> {
  const params: Record<string, unknown> = {
    model,
    input,
    system_instruction: systemInstruction,
    store: false,
  };
  if (tools && tools.length > 0) {
    params.tools = tools;
  }
  if (responseSchema) {
    params.response_format = {
      type: 'text',
      mime_type: 'application/json',
      schema: responseSchema,
    };
  }

  const interaction = (await ai.interactions.create(params as never)) as {
    output_text?: string;
    outputs?: Array<{
      type?: string;
      text?: string;
      annotations?: Array<{
        type?: string;
        title?: string;
        uri?: string;
        url?: string;
      }>;
    }>;
  };

  let text = interaction.output_text || '';
  const citations: Array<{ title: string; url: string }> = [];
  const seenUrls = new Set<string>();

  if (Array.isArray(interaction.outputs)) {
    if (!text) {
      text = interaction.outputs
        .filter((o) => o.type === 'text' && typeof o.text === 'string')
        .map((o) => o.text)
        .join('\n');
    }
    for (const out of interaction.outputs) {
      if (!Array.isArray(out.annotations)) continue;
      for (const ann of out.annotations) {
        const url = ann.url || ann.uri;
        if (url && !seenUrls.has(url) && isSafeHttpUrl(url)) {
          seenUrls.add(url);
          citations.push({
            title: ann.title || new URL(url).hostname,
            url,
          });
        }
      }
    }
  }

  return { text: text.trim(), citations };
}

function handleAiError(res: Response, err: unknown) {
  const message = err instanceof Error ? err.message : 'AI request failed.';
  res.status(502).json({ error: message });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '5mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      aiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
    });
  });

  // Safe HTTP endpoint connectivity probe for Ecosystem Hub
  app.post('/api/probe', async (req: Request, res: Response) => {
    const rawUrl = String(req.body?.url ?? '').trim();
    if (!rawUrl || !isSafeHttpUrl(rawUrl)) {
      res.status(400).json({ reachable: false, statusCode: 0, message: 'Invalid or restricted URL' });
      return;
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 7000);
    const start = Date.now();
    try {
      let response = await fetch(rawUrl, {
        method: 'HEAD',
        redirect: 'follow',
        signal: controller.signal,
        headers: { 'User-Agent': 'LukuluHQ/32.0' },
      }).catch(() => null);

      if (!response || response.status === 405 || response.status === 403) {
        response = await fetch(rawUrl, {
          method: 'GET',
          redirect: 'follow',
          signal: controller.signal,
          headers: { 'User-Agent': 'LukuluHQ/32.0' },
        });
      }

      const latencyMs = Date.now() - start;
      const code = response.status;
      const reachable = code >= 200 && code < 500;
      const authRequired = code === 401 || code === 403;
      res.json({
        reachable,
        statusCode: code,
        latencyMs,
        message: authRequired
          ? `HTTP ${code} (login required)`
          : reachable
            ? `HTTP ${code} OK (${latencyMs}ms)`
            : `HTTP ${code}`,
      });
    } catch {
      res.json({
        reachable: false,
        statusCode: 0,
        latencyMs: Date.now() - start,
        message: 'Timeout or unreachable',
      });
    } finally {
      clearTimeout(timeout);
    }
  });

  // GitHub repo sync proxy for DjNastor/Lukulu-office
  app.get('/api/github', async (_req: Request, res: Response) => {
    try {
      const headers = {
        Accept: 'application/vnd.github+json',
        'User-Agent': 'LukuluHQ/32.0',
      };
      const [repoRes, issuesRes] = await Promise.all([
        fetch('https://api.github.com/repos/DjNastor/Lukulu-office', { headers }),
        fetch('https://api.github.com/repos/DjNastor/Lukulu-office/issues?state=open&per_page=10', { headers }),
      ]);
      if (!repoRes.ok) {
        res.status(repoRes.status).json({ error: `GitHub API returned HTTP ${repoRes.status}` });
        return;
      }
      const repo = (await repoRes.json()) as {
        full_name?: string;
        description?: string;
        stargazers_count?: number;
        open_issues_count?: number;
        default_branch?: string;
        pushed_at?: string;
        html_url?: string;
      };
      const issuesRaw = issuesRes.ok ? ((await issuesRes.json()) as Array<Record<string, unknown>>) : [];
      const issues = Array.isArray(issuesRaw)
        ? issuesRaw
            .filter((item) => !item.pull_request)
            .map((item) => ({
              number: Number(item.number || 0),
              title: String(item.title || ''),
              url: String(item.html_url || ''),
              state: String(item.state || 'open'),
            }))
        : [];
      res.json({
        fullName: repo.full_name || 'DjNastor/Lukulu-office',
        description: repo.description || '',
        stars: repo.stargazers_count ?? 0,
        openIssues: repo.open_issues_count ?? 0,
        defaultBranch: repo.default_branch || 'main',
        pushedAt: repo.pushed_at || '',
        htmlUrl: repo.html_url || 'https://github.com/DjNastor/Lukulu-office',
        issues,
      });
    } catch (err) {
      res.status(502).json({
        error: err instanceof Error ? err.message : 'Failed to reach GitHub API.',
      });
    }
  });

  // --- Server-Side Gemini AI Routes ---

  app.post('/api/ai/draft-radio-pitch', async (req: Request, res: Response) => {
    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({ error: 'GEMINI_API_KEY is not configured on the server.' });
      return;
    }
    try {
      const { contact, station, releaseTitle, genre, notes } = req.body ?? {};
      const system =
        'You are a South African dance & AfroTech record label plugger for Lukulu Recordings (Durban). Write concise, warm, authentic radio pitching emails ready to send. Plain text only.';
      const prompt = `Draft a short radio plug email to ${contact || 'Music Compiler'} at ${station || 'Radio Station'}.
Release: ${releaseTitle || 'Digital Retro'} (${genre || 'AfroTech / Afro House'})
Notes: ${notes || 'Priority single, radio edit + clean WAV ready.'}
Include a crisp Subject: line, short body with key highlight, call to action for spin/interview, and sign-off from Lukulu Recordings.`;
      const result = await runTextInteraction(ai, 'gemini-helium', system, prompt);
      res.json({ text: result.text });
    } catch (err) {
      handleAiError(res, err);
    }
  });

  app.post('/api/ai/draft-social-copy', async (req: Request, res: Response) => {
    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({ error: 'GEMINI_API_KEY is not configured on the server.' });
      return;
    }
    try {
      const { platform, title, existingCopy } = req.body ?? {};
      const system =
        'You are the social media director for Lukulu Recordings, an independent Durban Afro House / AfroTech / Gqom label. Write punchy, engaging captions with authentic energy and 4-6 relevant hashtags. Return only the caption.';
      const prompt = `Rewrite this ${platform || 'Instagram'} post caption for "${title || 'Lukulu Release'}":\n\n${existingCopy || ''}`;
      const result = await runTextInteraction(ai, 'gemini-helium', system, prompt);
      res.json({ text: result.text });
    } catch (err) {
      handleAiError(res, err);
    }
  });

  app.post('/api/ai/ops-brief', async (req: Request, res: Response) => {
    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({ error: 'GEMINI_API_KEY is not configured on the server.' });
      return;
    }
    try {
      const { totalTracks, releasedTracks, missingMetaCount, openTasksCount, pendingApprovals, pendingDeals, openPitches } = req.body ?? {};
      const system =
        'You are the operations strategist for Lukulu Recordings (Durban, South Africa). Deliver a crisp executive ops brief (max 180 words) with bulleted next 3 priorities. No fluff.';
      const prompt = `Generate today's Lukulu HQ Operations Brief:
- Total catalog tracks: ${totalTracks ?? 0}
- Released: ${releasedTracks ?? 0}
- Tracks missing metadata (ISRC/UPC/splits): ${missingMetaCount ?? 0}
- Open backlog tasks: ${openTasksCount ?? 0}
- Pending approval gates: ${pendingApprovals ?? 0}
- Active brand deals pending: ${pendingDeals ?? 0}
- Open radio pitches: ${openPitches ?? 0}`;
      const result = await runTextInteraction(ai, 'gemini-helium', system, prompt);
      res.json({ text: result.text });
    } catch (err) {
      handleAiError(res, err);
    }
  });

  app.post('/api/ai/smart-match-rerank', async (req: Request, res: Response) => {
    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({ error: 'GEMINI_API_KEY is not configured on the server.' });
      return;
    }
    try {
      const { query, candidates, imageBase64, imageMimeType } = req.body ?? {};
      const trimmedCandidates = Array.isArray(candidates) ? candidates.slice(0, 12) : [];
      const system =
        'You are Lukulu HQ Smart Match reranker. Given a query and candidate records from a record label catalog/CRM/tasks, return JSON ranking the best matches with concise reasons.';
      const promptText = `Query: "${query || ''}"
Candidates:
${trimmedCandidates
  .map((c: { id: string; entityType: string; title: string; subtitle: string; score: number }, i: number) =>
    `${i + 1}. [${c.id}] (${c.entityType}) ${c.title} — ${c.subtitle} (vec=${c.score})`
  )
  .join('\n')}
Return a JSON object with key "results": array of { id, reason, score (0-100 integer) } sorted by best match.`;

      const schema = {
        type: 'object',
        properties: {
          results: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                id: { type: 'string' },
                reason: { type: 'string' },
                score: { type: 'integer' },
              },
              required: ['id', 'reason', 'score'],
            },
          },
        },
        required: ['results'],
      };

      const input =
        imageBase64 && imageMimeType
          ? [
              { type: 'text', text: promptText },
              { type: 'image', data: String(imageBase64), mime_type: String(imageMimeType) },
            ]
          : promptText;

      const params: Record<string, unknown> = {
        model: 'gemini-3.5-flash-lite',
        input,
        system_instruction: system,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema,
        },
      };
      const interaction = (await ai.interactions.create(params as never)) as {
        output_text?: string;
      };
      const parsed = JSON.parse(interaction.output_text || '{"results":[]}');
      res.json(parsed);
    } catch (err) {
      handleAiError(res, err);
    }
  });

  app.post('/api/ai/deep-research', async (req: Request, res: Response) => {
    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({ error: 'GEMINI_API_KEY is not configured on the server.' });
      return;
    }
    try {
      const { category, prompt } = req.body ?? {};
      const system =
        'You are Lukulu HQ Deep Research analyst specializing in the South African music industry (SAMRO, CAPASSO, SAMPRA, radio compilers, AfroTech/Afro House/Gqom sync licensing, DSP distribution). Produce a crisp, well-structured Markdown report with clear headings, actionable bullets, and verified references where available.';
      const input = `Research Category: ${category || 'General Label Ops'}\n\nBrief:\n${prompt || ''}`;
      const result = await runTextInteraction(ai, 'gemini-4-hydrogen', system, input, [
        { type: 'google_search' },
      ]);
      res.json({
        markdown: result.text,
        citations: result.citations,
      });
    } catch (err) {
      handleAiError(res, err);
    }
  });

  app.post('/api/ai/growth-playbook', async (req: Request, res: Response) => {
    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({ error: 'GEMINI_API_KEY is not configured on the server.' });
      return;
    }
    try {
      const {
        presetFocus = 'Overview',
        totalTracks = 0,
        releasedTracks = 0,
        missingMetaCount = 0,
        socialScheduled = 0,
        radioPitches = 0,
        invitesCount = 0,
        reportedZar = 0,
        activeDeals = 0,
      } = req.body ?? {};

      const system =
        'You are the Executive Growth & Revenue Director for Lukulu Recordings (South Africa — Afro House, AfroTech, 3-Step, Gqom). Use Google Search to surface current 2026 industry tactics, monetization streams, sync/publishing collection opportunities, and high-engagement social/radio fan growth skills. Return ONLY a valid JSON object matching { "headline": string, "techniques": [{ "title": string, "pillar": "INTERACTION"|"REVENUE"|"OPERATIONS", "impact": string, "skillNote": string, "taskTitle": string, "targetRoute": "Catalog"|"SocialDesk"|"RadioPlug"|"RoyaltiesDeals"|"Forms"|"InviteFollowUp"|"GoogleWorkspace" }] } with 4 distinct techniques.';

      const input = `Focus Preset: ${presetFocus}
Current Lukulu HQ Metrics:
- Catalog Tracks: ${totalTracks} (${releasedTracks} released, ${missingMetaCount} missing ISRC/UPC)
- Social Posts Queued/Published: ${socialScheduled}
- Radio Pitches Active: ${radioPitches}
- CRM Invites: ${invitesCount}
- Tracked Royalties: R${reportedZar} | Active Brand Deals: ${activeDeals}

Create 4 practical, modern 2026 skills & techniques tailored specifically to grow Lukulu Recordings fan interaction and label revenue from these exact numbers.`;

      const result = await runTextInteraction(ai, 'gemini-4-hydrogen', system, input, [
        { type: 'google_search' },
      ]);

      let parsed: {
        headline?: string;
        techniques?: Array<{
          title: string;
          pillar: string;
          impact: string;
          skillNote: string;
          taskTitle: string;
          targetRoute: string;
        }>;
      } | null = null;

      try {
        const cleaned = result.text
          .replace(/^```json\s*/i, '')
          .replace(/^```\s*/i, '')
          .replace(/```\s*$/i, '')
          .trim();
        const jsonStart = cleaned.indexOf('{');
        const jsonEnd = cleaned.lastIndexOf('}');
        if (jsonStart >= 0 && jsonEnd > jsonStart) {
          parsed = JSON.parse(cleaned.slice(jsonStart, jsonEnd + 1));
        }
      } catch {
        parsed = null;
      }

      res.json({
        headline: parsed?.headline || `2026 Growth & Revenue Playbook (${presetFocus})`,
        techniques: Array.isArray(parsed?.techniques) ? parsed!.techniques.slice(0, 4) : [],
        rawMarkdown: !parsed?.techniques?.length ? result.text : undefined,
        citations: result.citations,
      });
    } catch (err) {
      handleAiError(res, err);
    }
  });

  app.post('/api/ai/score-decide', async (req: Request, res: Response) => {
    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({ error: 'GEMINI_API_KEY is not configured on the server.' });
      return;
    }
    try {
      const { batchType, items } = req.body ?? {};
      const list = Array.isArray(items) ? items.slice(0, 12) : [];
      const system =
        'You are Lukulu HQ Decision Auditor. Score each item strictly 0-100 based on readiness, compliance, or urgency. Assign verdict "PASS" (>=75), "REVIEW" (45-74), or "BLOCKED" (<45). Return valid JSON.';
      const prompt = `Audit Batch: ${batchType || 'BACKLOG_TRIAGE'}
Items:
${list.map((it: { id: string; title: string; detail: string }, i: number) => `${i + 1}. [${it.id}] ${it.title} — ${it.detail}`).join('\n')}
Return JSON { "audits": [{ "targetId", "title", "score", "verdict", "rationale", "actionLabel" }] }`;
      const schema = {
        type: 'object',
        properties: {
          audits: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                targetId: { type: 'string' },
                title: { type: 'string' },
                score: { type: 'integer' },
                verdict: { type: 'string', enum: ['PASS', 'REVIEW', 'BLOCKED'] },
                rationale: { type: 'string' },
                actionLabel: { type: 'string' },
              },
              required: ['targetId', 'title', 'score', 'verdict', 'rationale', 'actionLabel'],
            },
          },
        },
        required: ['audits'],
      };
      const result = await runTextInteraction(ai, 'gemini-helium', system, prompt, undefined, schema);
      res.json(JSON.parse(result.text || '{"audits":[]}'));
    } catch (err) {
      handleAiError(res, err);
    }
  });

  if (process.env.NODE_ENV === 'production') {
    const distPath = path.join(__dirname, '..', 'dist');
    app.use(express.static(distPath));
    app.get(/^(?!\/api).*/, (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true, host: HOST, port: PORT, allowedHosts: true, hmr: false, ws: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, HOST, () => {
    console.log(`Lukulu HQ listening on http://${HOST}:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});

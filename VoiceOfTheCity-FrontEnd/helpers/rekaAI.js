// rekaAI.js
// Sends the report photo to Reka's multimodal chat API and asks it to
// classify the civic issue. This runs AFTER the photo is uploaded to
// Cloudinary — Reka's image_url field accepts a plain hosted URL just as
// well as a base64 data URL, so there's no need to re-encode the file.
//
// IMPORTANT: REKA_API_KEY is being used directly from the browser here.
// Reka's own docs warn against exposing API keys in client-side code —
// anyone can read it from the network tab. For production, move this
// fetch call into a small server/Cloud Function and call that instead,
// keeping the key server-side. Fine to leave as-is for prototyping.

import { REKA_API_KEY } from '../../Configuration/Configuration.js';

export const ISSUE_TYPES = [
  'pothole',
  'broken_streetlight',
  'graffiti',
  'illegal_dumping',
  'damaged_sidewalk',
  'fallen_tree',
  'flooding',
  'traffic_signal_issue',
  'other',
];

const SEVERITIES = ['low', 'medium', 'high'];

export function formatIssueLabel(issueType) {
  if (!issueType) return 'Unknown issue';
  return issueType
    .split('_')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

export async function analyzeReportImage(imageUrl, location) {
  const locationHint = location
    ? ` The photo was taken at approximately latitude ${location.lat.toFixed(5)}, longitude ${location.lng.toFixed(5)}${location.address ? ` (${location.address})` : ''}.`
    : '';

  const prompt = `You are classifying a photo submitted to a city civic-issue reporting app.${locationHint}
Look at the photo and respond with ONLY a JSON object — no other text, no markdown fences — in exactly this shape:
{"issueType": one of [${ISSUE_TYPES.map((t) => `"${t}"`).join(', ')}], "severity": one of ["low", "medium", "high"], "description": a short one-sentence factual description of what's visible}`;

  const response = await fetch('https://api.reka.ai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${REKA_API_KEY}`,
    },
    body: JSON.stringify({
      model: 'reka-flash',
      temperature: 0.2,
      max_tokens: 300,
      messages: [
        {
          role: 'user',
          content: [
            { type: 'text', text: prompt },
            { type: 'image_url', image_url: { url: imageUrl } },
          ],
        },
      ],
    }),
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    throw new Error(`AI analysis failed (${response.status}). ${errText}`.trim());
  }

  const data = await response.json();
  const raw = data?.choices?.[0]?.message?.content ?? '';
  const cleaned = raw.replace(/```json|```/g, '').trim();

  let parsed;
  try {
    parsed = JSON.parse(cleaned);
  } catch {
    throw new Error('Could not understand the AI response. Please try again.');
  }

  return {
    issueType: ISSUE_TYPES.includes(parsed.issueType) ? parsed.issueType : 'other',
    severity: SEVERITIES.includes(parsed.severity) ? parsed.severity : 'medium',
    description: typeof parsed.description === 'string' ? parsed.description : '',
  };
}
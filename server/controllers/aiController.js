import { GoogleGenAI } from '@google/genai';

const parseAssessment = (text) => {
  const parsed = JSON.parse(text);
  const status = ['pass', 'caution', 'unsafe'].includes(parsed.status) ? parsed.status : 'caution';
  return {
    checked: true,
    safe: status !== 'unsafe',
    status,
    summary: String(parsed.summary || 'Visual inspection could not reach a confident assessment.').slice(0, 500),
    storageTip: String(parsed.storageTip || 'Follow local food-safety guidance and keep food at a safe temperature.').slice(0, 300),
    checkedAt: new Date(),
  };
};

export const checkFoodSafety = async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ message: 'A food photo is required' });
    if (!process.env.GEMINI_API_KEY) {
      return res.status(503).json({ message: 'Food-photo safety checks are not configured on this server' });
    }

    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    const response = await ai.models.generateContent({
      model: process.env.GEMINI_MODEL || 'gemini-2.0-flash',
      contents: [
        {
          inlineData: {
            mimeType: req.file.mimetype,
            data: req.file.buffer.toString('base64'),
          },
        },
        {
          text: `Assess only visible food condition in this photo for a food donation listing. Do not claim that a photo proves food is safe. Return JSON with status ("pass", "caution", or "unsafe"), a concise summary, and a storageTip. If freshness or safety cannot be determined visually, choose "caution". Listing name: ${String(req.body.title || 'Surplus food').slice(0, 140)}.`,
        },
      ],
      config: { responseMimeType: 'application/json' },
    });

    if (!response.text) {
      return res.status(502).json({ message: 'The food safety service returned an empty assessment' });
    }
    let assessment;
    try {
      assessment = parseAssessment(response.text);
    } catch (err) {
      return res.status(502).json({ message: 'The food safety service returned an invalid assessment' });
    }
    return res.json({ assessment });
  } catch (err) {
    return next(err);
  }
};

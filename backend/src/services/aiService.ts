import { GoogleGenerativeAI } from '@google/generative-ai';
import { config } from '../config';
import { AIRecommendation, RiskLevel } from '../types';

const GEMINI_MODELS = ['gemini-2.0-flash', 'gemini-1.5-flash', 'gemini-1.5-flash-latest'];

const genAI = config.geminiApiKey ? new GoogleGenerativeAI(config.geminiApiKey) : null;

const isGeminiConfigured = (): boolean => {
  const key = config.geminiApiKey?.trim();
  return !!key && key !== 'your_gemini_api_key' && !key.startsWith('your_');
};

const parseJSON = (text: string): Record<string, unknown> => {
  try {
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (jsonMatch) return JSON.parse(jsonMatch[0]);
    return {};
  } catch {
    return {};
  }
};

const leaveDurationDays = (fromDate: string, toDate: string): number => {
  const from = new Date(fromDate);
  const to = new Date(toDate);
  const ms = to.getTime() - from.getTime();
  if (Number.isNaN(ms)) return 1;
  return Math.max(1, Math.ceil(ms / (1000 * 60 * 60 * 24)) + 1);
};

const ruleBasedLeaveAnalysis = (data: {
  reason: string;
  leaveType: string;
  fromDate: string;
  toDate: string;
  isEmergency: boolean;
  previousLeaves: number;
  attendancePercentage: number;
  hasDocument: boolean;
}): {
  recommendation: AIRecommendation;
  confidenceScore: number;
  explanation: string;
  abuseDetected: boolean;
  abuseReasons: string[];
} => {
  const days = leaveDurationDays(data.fromDate, data.toDate);
  const abuseReasons: string[] = [];
  let score = 72;

  if (data.attendancePercentage < 65) {
    score -= 28;
    abuseReasons.push('Attendance is below the 65% minimum threshold');
  } else if (data.attendancePercentage < 75) {
    score -= 12;
  }

  if (data.previousLeaves > 5) {
    score -= 22;
    abuseReasons.push('Unusually high number of leave requests this semester');
  } else if (data.previousLeaves > 3) {
    score -= 10;
  }

  if (days > 7) {
    score -= 18;
    abuseReasons.push('Leave duration exceeds one week');
  } else if (days > 3 && data.leaveType === 'personal') {
    score -= 8;
  }

  if (data.reason.trim().length < 10) {
    score -= 18;
    abuseReasons.push('Reason is too brief for review');
  }

  if (data.leaveType === 'medical' && !data.hasDocument && days > 1) {
    score -= 12;
    abuseReasons.push('Medical leave over one day without a supporting document');
  }

  if (data.isEmergency) score += 12;
  if (data.hasDocument) score += 8;
  if (data.leaveType === 'medical' && data.hasDocument) score += 5;

  score = Math.max(5, Math.min(95, score));

  let recommendation: AIRecommendation;
  if (score >= 70) recommendation = AIRecommendation.RECOMMENDED;
  else if (score >= 45) recommendation = AIRecommendation.NEUTRAL;
  else recommendation = AIRecommendation.NOT_RECOMMENDED;

  const parts: string[] = [];
  if (data.attendancePercentage >= 75) {
    parts.push(`Attendance is ${data.attendancePercentage}%, which supports approval.`);
  } else if (data.attendancePercentage < 65) {
    parts.push(`Attendance is ${data.attendancePercentage}%, which is below institute norms.`);
  } else {
    parts.push(`Attendance is ${data.attendancePercentage}%; review with caution.`);
  }

  parts.push(
    days === 1
      ? 'Single-day leave request.'
      : `${days}-day leave from ${data.fromDate.slice(0, 10)} to ${data.toDate.slice(0, 10)}.`
  );

  if (data.hasDocument) parts.push('Supporting document provided.');
  if (data.isEmergency) parts.push('Flagged as emergency leave.');
  if (data.previousLeaves > 0) {
    parts.push(`${data.previousLeaves} prior leave request(s) on record this semester.`);
  }

  parts.push('Final decision rests with faculty and mentor approval.');

  return {
    recommendation,
    confidenceScore: score,
    explanation: parts.join(' '),
    abuseDetected: abuseReasons.length >= 2,
    abuseReasons,
  };
};

const callGemini = async (prompt: string): Promise<Record<string, unknown>> => {
  if (!genAI) throw new Error('Gemini API key not configured');

  let lastError: unknown;
  for (const modelName of GEMINI_MODELS) {
    try {
      const model = genAI.getGenerativeModel({
        model: modelName,
        generationConfig: { responseMimeType: 'application/json' },
      });
      const result = await model.generateContent(prompt);
      const parsed = parseJSON(result.response.text());
      if (Object.keys(parsed).length > 0) return parsed;
    } catch (error) {
      lastError = error;
      console.warn(`Gemini model ${modelName} failed:`, error);
    }
  }
  throw lastError ?? new Error('All Gemini models failed');
};

export const analyzeLeaveRequest = async (data: {
  reason: string;
  leaveType: string;
  fromDate: string;
  toDate: string;
  isEmergency: boolean;
  previousLeaves: number;
  attendancePercentage: number;
  hasDocument: boolean;
}): Promise<{
  recommendation: AIRecommendation;
  confidenceScore: number;
  explanation: string;
  abuseDetected: boolean;
  abuseReasons: string[];
}> => {
  if (!isGeminiConfigured()) {
    return ruleBasedLeaveAnalysis(data);
  }

  try {
    const prompt = `You are an AI assistant for a university leave management system. Analyze this leave request and respond ONLY with valid JSON.

Leave Details:
- Type: ${data.leaveType}
- Reason: ${data.reason}
- From: ${data.fromDate} To: ${data.toDate}
- Emergency: ${data.isEmergency}
- Previous leaves this semester: ${data.previousLeaves}
- Attendance: ${data.attendancePercentage}%
- Document attached: ${data.hasDocument}

Respond with JSON:
{
  "recommendation": "recommended" | "neutral" | "not_recommended",
  "confidenceScore": 0-100,
  "explanation": "brief explanation in 1-2 sentences",
  "abuseDetected": true/false,
  "abuseReasons": ["reason1", "reason2"]
}`;

    const parsed = await callGemini(prompt);

    return {
      recommendation: (parsed.recommendation as AIRecommendation) || AIRecommendation.NEUTRAL,
      confidenceScore: Number(parsed.confidenceScore) || 50,
      explanation: (parsed.explanation as string) || 'AI analysis completed.',
      abuseDetected: Boolean(parsed.abuseDetected),
      abuseReasons: (parsed.abuseReasons as string[]) || [],
    };
  } catch (error) {
    console.error('Gemini leave analysis error:', error);
    const fallback = ruleBasedLeaveAnalysis(data);
    return {
      ...fallback,
      explanation: `${fallback.explanation} (Gemini unavailable — used automated rules.)`,
    };
  }
};

export const analyzeStudentRisk = async (data: {
  attendancePercentage: number;
  leaveCount: number;
  absentCount: number;
  totalClasses: number;
}): Promise<{
  riskLevel: RiskLevel;
  factors: string[];
  analysis: string;
}> => {
  if (!isGeminiConfigured()) {
    const riskLevel =
      data.attendancePercentage < 65 ? RiskLevel.HIGH : data.attendancePercentage < 75 ? RiskLevel.MEDIUM : RiskLevel.LOW;
    return {
      riskLevel,
      factors: [
        `Attendance ${data.attendancePercentage}%`,
        `${data.leaveCount} leave request(s)`,
        `${data.absentCount} absences in ${data.totalClasses} classes`,
      ],
      analysis: 'Risk assessed from attendance and leave patterns.',
    };
  }

  try {
    const prompt = `Analyze student academic risk. Respond ONLY with JSON.

Data:
- Attendance: ${data.attendancePercentage}%
- Leave requests: ${data.leaveCount}
- Absences: ${data.absentCount}/${data.totalClasses} classes

JSON response:
{
  "riskLevel": "low" | "medium" | "high",
  "factors": ["factor1", "factor2"],
  "analysis": "brief analysis"
}`;

    const parsed = await callGemini(prompt);

    return {
      riskLevel: (parsed.riskLevel as RiskLevel) || RiskLevel.LOW,
      factors: (parsed.factors as string[]) || [],
      analysis: (parsed.analysis as string) || 'Risk analysis completed.',
    };
  } catch (error) {
    console.error('Gemini risk analysis error:', error);
    const riskLevel =
      data.attendancePercentage < 65 ? RiskLevel.HIGH : data.attendancePercentage < 75 ? RiskLevel.MEDIUM : RiskLevel.LOW;
    return {
      riskLevel,
      factors: ['Based on attendance threshold'],
      analysis: 'Automated risk assessment based on attendance data.',
    };
  }
};

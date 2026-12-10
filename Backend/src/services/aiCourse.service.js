// Course-outline feature. The prompt and response schema live in
// ./ai/prompts/courseOutline.js, the output validator in ./ai/schemas.js and
// all Gemini transport (client, timeout, retry, error mapping) in
// ./ai/aiClient.js.
import { callModel } from "./ai/aiClient.js";
import { buildCourseOutlinePrompt, COURSE_OUTLINE_RESPONSE_SCHEMA } from "./ai/prompts/courseOutline.js";
import { parseJsonResponse, sanitizeOutline } from "./ai/schemas.js";

// Re-exported so existing imports keep working after the move to aiClient.js.
export { isAiEnabled, generateTextAnswer } from "./ai/aiClient.js";
// Re-exported so existing imports keep working after the move to ai/schemas.js.
export { sanitizeOutline };

// Only anonymous course inputs are sent to Gemini (topic/occupation/level
// plus an optional trimmed course-background context in edit mode).
// No user names, emails, or other personal information are included.
// `userId` is only used for AiUsage logging and the window limit.
export async function generateCourseOutline({ topic, occupation, level, language, lessonCount, context, userId }) {
  const prompt = buildCourseOutlinePrompt({
    topic,
    occupation,
    level,
    language,
    lessonCount,
    ...(typeof context === "string" && context.trim() && { context: context.trim().slice(0, 2000) }),
  });

  // AI_ENABLED / GEMINI_API_KEY / window-limit checks happen inside callModel().
  // Parsing runs as `validate`, so a rejected outline is logged as INVALID_OUTPUT.
  return callModel({
    feature: "COURSE_OUTLINE",
    userId,
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: COURSE_OUTLINE_RESPONSE_SCHEMA,
      maxOutputTokens: 2048,
      temperature: 0.7,
    },
    validate: (response) =>
      sanitizeOutline(parseJsonResponse(response, "AI returned an unreadable outline. Please try again.")),
  });
}

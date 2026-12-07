import asyncHandler from "../utils/asyncHandler.js";
import prisma from "../config/db.js";
import { normalizeWhatsappNumber, validateProfileUpdateInput } from "../utils/validators.js";
import { updateUserProfile } from "../services/user.service.js";
import ApiError from "../utils/ApiError.js";

// Lets a logged-in user edit their own profile fields
// (e.g. fix a typo in district, or update their occupation).
export const updateProfile = asyncHandler(async (req, res) => {
  const body = req.body && typeof req.body === "object" ? req.body : {};
  const { name, shgName, district, state, occupation, phone } = body;
  const isBuyer = req.user.role === "BUYER";

  // Validate only what was actually sent (partial update).
  const validationErrors = validateProfileUpdateInput(
    { name, shgName, district, state, occupation, phone },
    { role: req.user.role }
  );
  if (validationErrors.length > 0) {
    throw new ApiError(400, "Validation failed", validationErrors);
  }

  let normalizedPhone; // undefined = unchanged
  if (phone !== undefined) {
    const digits = phone === null ? "" : normalizeWhatsappNumber(phone);
    normalizedPhone = digits || null; // SHG_MEMBER may clear it; validation stops a BUYER doing so
  }

  const user = await updateUserProfile(req.user.id, {
    name,
    phone: normalizedPhone,
    // A buyer has no SHG fields: ignore them instead of requiring them.
    shgName: isBuyer ? undefined : shgName,
    district,
    state,
    occupation: isBuyer ? undefined : occupation,
  });

  return res.status(200).json({
    success: true,
    message: "Profile updated successfully.",
    data: user,
  });
});

export const listMyEnrollments = asyncHandler(async (req, res) => {
  const enrollments = await prisma.enrollment.findMany({
    where: { userId: req.user.id },
    orderBy: { enrolledAt: "desc" },
    select: {
      course: {
        select: {
          id: true,
          title: true,
          category: true,
          // First lesson only, for the dashboard card thumbnail.
          lessons: {
            orderBy: { order: "asc" },
            take: 1,
            select: { videoId: true, thumbnailUrl: true },
          },
        },
      },
    },
  });

  return res.status(200).json({
    success: true,
    data: {
      enrollments: enrollments.map(({ course }) => ({
        courseId: course.id,
        title: course.title,
        category: course.category,
        thumbnailUrl:
          course.lessons[0]?.thumbnailUrl ||
          (course.lessons[0]?.videoId ? `https://i.ytimg.com/vi/${course.lessons[0].videoId}/hqdefault.jpg` : null),
      })),
    },
  });
});
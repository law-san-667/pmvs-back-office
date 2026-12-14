import {
  B2B_MEETING_SCOPES,
  B2B_MEETING_STATUSES,
  B2B_PROFILE_STATUSES,
  type B2bMeeting,
  type B2bProfile,
  type B2bStats,
} from "@/lib/b2b";
import { callBackend } from "@/server/backend-utils";
import z from "zod";
import { createTRPCRouter, privateProcedure } from "../init";

/** « Rencontres B2B »: moderation of the profiles and follow-up of the meetings. */
export const b2bRouter = createTRPCRouter({
  stats: privateProcedure.query(({ ctx }) =>
    callBackend<B2bStats>(ctx.api.get("/admin/b2b/stats")),
  ),
  /** Pending profiles come first. */
  adminProfiles: privateProcedure
    .input(
      z.object({
        page: z.number().int().positive(),
        limit: z.number().int().positive().max(100),
        status: z.enum(B2B_PROFILE_STATUSES).optional(),
        search: z.string().trim().min(1).max(120).optional(),
      }),
    )
    .query(({ ctx, input }) =>
      callBackend<B2bProfile, "paginated">(
        ctx.api.get("/admin/b2b/profiles", { params: input }),
        { mode: "paginated" },
      ),
    ),
  moderateProfile: privateProcedure
    .input(
      z.object({
        id: z.uuid(),
        status: z.enum(["PUBLISHED", "REJECTED", "SUSPENDED"]),
        reason: z.string().trim().min(1).max(500).optional(),
      }),
    )
    .mutation(({ ctx, input }) => {
      const { id, ...payload } = input;
      return callBackend<B2bProfile>(
        ctx.api.patch(`/admin/b2b/profiles/${id}/moderation`, payload),
      );
    }),
  adminMeetings: privateProcedure
    .input(
      z.object({
        page: z.number().int().positive(),
        limit: z.number().int().positive().max(100),
        status: z.enum(B2B_MEETING_STATUSES).optional(),
        scope: z.enum(B2B_MEETING_SCOPES),
      }),
    )
    .query(({ ctx, input }) =>
      callBackend<B2bMeeting, "paginated">(
        ctx.api.get("/admin/b2b/meetings", { params: input }),
        { mode: "paginated" },
      ),
    ),
  cancelMeeting: privateProcedure
    .input(
      z.object({
        id: z.uuid(),
        reason: z.string().trim().max(500).optional(),
      }),
    )
    .mutation(({ ctx, input }) =>
      callBackend<B2bMeeting>(
        ctx.api.post(`/admin/b2b/meetings/${input.id}/cancel`, {
          reason: input.reason || null,
        }),
      ),
    ),
});

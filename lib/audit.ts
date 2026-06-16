import { query } from "./db";

/**
 * Inserts a new security audit log record in a non-blocking manner.
 * Non-blocking prevents audit-write failures from breaking core transactions.
 */
export async function writeAuditLog(
  actorStaffId: string | null,
  action: string,
  entityType: string | null = null,
  entityId: string | null = null,
  metadata: Record<string, any> = {}
): Promise<void> {
  try {
    const text = `
      INSERT INTO public.audit_log (actor_staff_id, action, entity_type, entity_id, metadata)
      VALUES ($1, $2, $3, $4, $5)
    `;
    const params = [
      actorStaffId,
      action,
      entityType,
      entityId,
      JSON.stringify(metadata),
    ];
    await query(text, params);
  } catch (error: any) {
    console.error("Failed to write audit log entry:", error.message);
  }
}

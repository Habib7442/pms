import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { query } from "@/lib/db";
import { getAbsoluteFilePath } from "@/lib/files";
import { writeAuditLog } from "@/lib/audit";
import fs from "fs";

/**
 * Serves secure file content from the local filesystem to authenticated staff.
 * Validates session context, logs the access event, and streams the file.
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // 1. Authenticate NextAuth session context
    const session = await auth();
    if (!session?.user?.id) {
      return new NextResponse("Unauthorized: Session not found", { status: 401 });
    }

    // Verify staff is active in the local PostgreSQL mirror
    const staffRes = await query(
      "SELECT id, role, is_active FROM public.staff WHERE id = $1",
      [session.user.id]
    );

    if (staffRes.rows.length === 0 || !staffRes.rows[0].is_active) {
      return new NextResponse("Unauthorized: Active staff record not found", { status: 401 });
    }

    const { id: fileId } = await params;

    // 2. Fetch target file record from Postgres
    const fileRes = await query(
      "SELECT id, patient_id, storage_path, file_name, mime_type, category FROM public.patient_files WHERE id = $1",
      [fileId]
    );

    if (fileRes.rows.length === 0) {
      return new NextResponse("File record not found", { status: 404 });
    }

    const fileRecord = fileRes.rows[0];

    // Observation images are clinical content, which receptionists may not view
    if (fileRecord.category === "observation" && !["admin", "doctor"].includes(staffRes.rows[0].role)) {
      return new NextResponse("Forbidden", { status: 403 });
    }

    // 3. Resolve disk path and check file existence
    const absolutePath = getAbsoluteFilePath(fileRecord.storage_path);
    if (!fs.existsSync(absolutePath)) {
      console.error(`Local file missing on disk: ${absolutePath}`);
      return new NextResponse("File content not found on server", { status: 404 });
    }

    // 4. Log audit log trail (non-blocking)
    await writeAuditLog(
      session.user.id,
      "file.download",
      "patient_file",
      fileId,
      { file_name: fileRecord.file_name, patient_id: fileRecord.patient_id }
    );

    // 5. Read file buffer and return stream response
    const fileBuffer = fs.readFileSync(absolutePath);

    return new NextResponse(fileBuffer, {
      headers: {
        "Content-Type": fileRecord.mime_type || "application/octet-stream",
        "Content-Disposition": `inline; filename="${encodeURIComponent(fileRecord.file_name)}"`,
        "Cache-Control": "private, no-store, max-age=0",
      },
    });
  } catch (err: any) {
    console.error("Exception in local file streaming route:", err);
    return new NextResponse("Internal server error", { status: 500 });
  }
}

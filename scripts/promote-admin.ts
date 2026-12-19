import { eq } from "drizzle-orm";
import { getDb } from "../server/db";
import { auditEvents, users } from "../server/db/schema";

async function promoteAdmin() {
  const rawEmail = process.argv[2];
  if (!rawEmail?.trim()) {
    console.error("Usage: npx tsx scripts/promote-admin.ts <user-email>");
    process.exit(1);
  }

  const email = rawEmail.trim().toLowerCase();
  const db = getDb();

  const [existing] = await db
    .select({ id: users.id, email: users.email, role: users.role })
    .from(users)
    .where(eq(users.email, email));

  if (!existing) {
    console.error(`No user found with email: ${email}`);
    process.exit(1);
  }

  if (existing.role === "admin") {
    console.log(`User ${existing.email} (${existing.id}) already has role "admin".`);
    process.exit(0);
  }

  await db.transaction(async (tx) => {
    await tx
      .update(users)
      .set({ role: "admin", updatedAt: new Date() })
      .where(eq(users.id, existing.id));

    await tx.insert(auditEvents).values({
      actorUserId: existing.id,
      action: "user.role_promoted_admin",
      targetType: "user",
      targetId: existing.id,
      metadataJson: { previousRole: existing.role, newRole: "admin", email: existing.email },
    });
  });

  console.log(`Promoted ${existing.email} (${existing.id}) to role "admin" and recorded audit event.`);
  process.exit(0);
}

promoteAdmin().catch((err) => {
  console.error("Failed to promote admin:", err);
  process.exit(1);
});

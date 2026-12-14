export type Permission = "editorial:approve" | "intake:review" | "class:manage" | "class:teach" | "class:learn";
export type Principal = {
  userId: string;
  mfaVerified: boolean;
  staffRoles: Array<"admin" | "editor" | "coordinator">;
  classAssignments: Array<{ classId: string; role: "trainer" | "learner" }>;
};

// Foundation for future authenticated procedures. Never construct Principal from client input.
export function may(principal: Principal | null, permission: Permission, classId?: string) {
  if (!principal?.userId) return false;
  const staff = principal.mfaVerified;
  const roles = principal.staffRoles;
  switch (permission) {
    case "editorial:approve": return staff && (roles.includes("admin") || roles.includes("editor"));
    case "intake:review": return staff && (roles.includes("admin") || roles.includes("coordinator"));
    case "class:manage": return !!classId && staff && (roles.includes("admin") || roles.includes("coordinator"));
    case "class:teach": return !!classId && staff && principal.classAssignments.some(a => a.classId === classId && a.role === "trainer");
    case "class:learn": return !!classId && principal.classAssignments.some(a => a.classId === classId && a.role === "learner");
    default: return false;
  }
}

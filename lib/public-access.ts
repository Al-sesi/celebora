import "server-only";

import { cookies } from "next/headers";
import { accessCookieName, verifyToken } from "@/lib/security";
import type { Project } from "@/lib/types";

export const siteAccessCookie = (projectId: string) => accessCookieName(projectId, "site");
export const galleryAccessCookie = (projectId: string) => accessCookieName(projectId, "gallery");
export const siteAccessPayload = (projectId: string) => `${projectId}:site`;
export const galleryAccessPayload = (projectId: string) => `${projectId}:gallery`;

export async function hasSiteAccess(project: Project): Promise<boolean> {
  if (project.settings.privacy.siteAccess !== "password") return true;
  const value = (await cookies()).get(siteAccessCookie(project.id))?.value;
  return verifyToken(value, "site-access") === siteAccessPayload(project.id);
}

export async function hasGalleryAccess(project: Project): Promise<boolean> {
  if (project.settings.privacy.galleryAccess !== "private") return true;
  const value = (await cookies()).get(galleryAccessCookie(project.id))?.value;
  return verifyToken(value, "gallery-access") === galleryAccessPayload(project.id);
}

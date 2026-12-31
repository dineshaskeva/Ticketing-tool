import {
  ALLOWED_ATTACHMENT_EXTS,
  SUPPORT_LIFECYCLE_STATUSES,
  SUPPORT_SUBCATEGORIES,
} from '@/data/helpCenter'

export function getSupportSubcategories() {
  return SUPPORT_SUBCATEGORIES
}

export function getSupportLifecycleStatuses() {
  return SUPPORT_LIFECYCLE_STATUSES
}

export function getAllowedAttachmentExts() {
  return ALLOWED_ATTACHMENT_EXTS
}

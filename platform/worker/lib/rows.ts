import type { Campaign, Template, WaNumber } from "../../shared/api";

export const toTemplate = (r: any): Template => ({
  id: r.id, accountId: r.account_id, name: r.name, title: r.title, language: r.language, category: r.category,
  status: r.status, reason: r.reason, named: !!r.named, supported: !!r.supported, headerType: r.header_type,
  headerText: r.header_text, headerMediaId: r.header_media_id, body: r.body, footer: r.footer,
  buttons: JSON.parse(r.buttons), examples: JSON.parse(r.examples), updatedAt: r.updated_at,
});
export const toNumber = (r: any): WaNumber => ({
  id: r.id, accountId: r.account_id, displayPhone: r.display_phone ?? "", verifiedName: r.verified_name ?? "",
  nameStatus: r.name_status, quality: r.quality, status: r.status, isOnBizApp: !!r.is_on_biz_app, label: r.label, syncedAt: r.synced_at,
});
export const toCampaign = (r: any): Campaign => ({
  id: r.id, name: r.name, description: r.description, numberId: r.number_id, templateId: r.template_id,
  headerMediaId: r.header_media_id, audience: JSON.parse(r.audience), varMap: JSON.parse(r.var_map), isTest: !!r.is_test,
  rate: r.rate, timezone: r.timezone, scheduledAt: r.scheduled_at, status: r.status, reason: r.reason, total: r.total,
  startedAt: r.started_at, finishedAt: r.finished_at, createdAt: r.created_at,
});

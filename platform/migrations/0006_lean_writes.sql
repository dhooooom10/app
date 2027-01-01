-- كل فهرس على عمود يتغير كتابةٌ إضافية، والخطة المجانية تحسب الكتابات. هذان لا يُقرآن إلا لما قُبل، فلا يلزم أن يشملا ما ينتظر.
DROP INDEX idx_msg_limit;
DROP INDEX idx_msg_tenant_time;
CREATE INDEX idx_msg_limit ON campaign_messages(account_id, accepted_at, phone) WHERE accepted_at IS NOT NULL;
CREATE INDEX idx_msg_tenant_time ON campaign_messages(tenant_id, accepted_at) WHERE accepted_at IS NOT NULL;

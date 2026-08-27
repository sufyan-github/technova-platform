PRAGMA foreign_keys = ON;

CREATE TABLE fixed_super_admin_allowlist (
  email TEXT PRIMARY KEY CHECK (
    email = lower(trim(email))
    AND length(email) BETWEEN 3 AND 254
    AND instr(email, '@') > 1
  )
) STRICT, WITHOUT ROWID;

DROP TRIGGER users_fixed_super_admin_allowlist_insert;
DROP TRIGGER users_fixed_super_admin_allowlist_update;

CREATE TRIGGER users_fixed_super_admin_allowlist_insert
BEFORE INSERT ON users
WHEN NEW.is_fixed_super_admin = 1
  AND NOT EXISTS (
    SELECT 1 FROM fixed_super_admin_allowlist
    WHERE email = NEW.primary_email_normalized
  )
BEGIN
  SELECT RAISE(ABORT, 'fixed super administrator email is not allowlisted');
END;

CREATE TRIGGER users_fixed_super_admin_allowlist_update
BEFORE UPDATE OF is_fixed_super_admin ON users
WHEN NEW.is_fixed_super_admin = 1
  AND NOT EXISTS (
    SELECT 1 FROM fixed_super_admin_allowlist
    WHERE email = NEW.primary_email_normalized
  )
BEGIN
  SELECT RAISE(ABORT, 'fixed super administrator email is not allowlisted');
END;

INSERT INTO platform_settings (setting_key, value_json, is_public, description)
VALUES
  ('website.identity', '{"name":"TechNova","positioning":"Learning, innovation and partnership for a technology-enabled Bangladesh","wings":["Learning","Innovation"],"spine":["Partnership","Events","Policy"]}', 1, 'Public TechNova organisation identity.'),
  ('website.contact', '{"generalEmail":"contact@technova.example","phone":"+880 1700-000000"}', 1, 'Non-production TechNova contact placeholders pending owner confirmation.'),
  ('website.membership', '{"phone":"+880 1700-000000","paymentNumber":"01700000000","paymentMethods":["BKASH","NAGAD"],"paymentInstructions":"Non-production placeholder only. Do not send money until TechNova publishes and verifies an owned payment channel."}', 1, 'Non-production TechNova participation and payment placeholders pending owner confirmation.'),
  ('website.location', '{"address":"TechNova, Bangladesh (address pending owner verification)","mapEmbedUrl":"https://www.google.com/maps?q=Bangladesh&output=embed","mapOpenUrl":"https://www.google.com/maps/search/?api=1&query=Bangladesh"}', 1, 'Non-production TechNova location placeholder pending owner confirmation.')
ON CONFLICT(setting_key) DO UPDATE SET
  value_json = excluded.value_json,
  is_public = excluded.is_public,
  description = excluded.description,
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now');

INSERT INTO website_content_items (
  id, collection_key, data_json, status, sort_order, published_at
) VALUES (
  'technova-home-hero',
  'hero_slides',
  '{"title":"Build what Bangladesh needs next","description":"TechNova connects learning, responsible innovation and partnerships so young people and institutions can turn technology into measurable impact.","image_alt":"TechNova node network connecting learning and innovation"}',
  'PUBLISHED',
  0,
  strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
)
ON CONFLICT(id) DO UPDATE SET
  collection_key = excluded.collection_key,
  data_json = excluded.data_json,
  status = excluded.status,
  sort_order = excluded.sort_order,
  published_at = excluded.published_at,
  archived_at = NULL,
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now');

INSERT INTO platform_settings (setting_key, value_json, is_public, description)
VALUES ('platform.identity.version', '"1.0.0"', 1, 'TechNova identity and configurable fixed administrator allowlist version')
ON CONFLICT(setting_key) DO UPDATE SET
  value_json = excluded.value_json,
  description = excluded.description,
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now');

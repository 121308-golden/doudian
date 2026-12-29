-- 保留原有管理员；最早创建的管理员成为受保护的超级管理员。
ALTER TABLE users ADD COLUMN super_admin boolean NOT NULL DEFAULT false;
ALTER TABLE users ADD COLUMN admin_access jsonb NOT NULL DEFAULT '{}';
ALTER TABLE users ADD COLUMN permission_revision integer NOT NULL DEFAULT 1;
ALTER TABLE users DROP CONSTRAINT users_status_check;
ALTER TABLE users ADD CONSTRAINT users_status_check CHECK(status IN ('active','suspended','deleted'));
UPDATE users SET super_admin=true WHERE id=(SELECT id FROM users WHERE role='admin' ORDER BY created,id LIMIT 1);
UPDATE users SET admin_access='{"enter":true,"modules":{"users":"manage","content":"manage","reports":"manage","support":"manage","categories":"manage","audit":"read"}}' WHERE role='admin';
CREATE UNIQUE INDEX one_super_admin ON users(super_admin) WHERE super_admin;
ALTER TABLE categories ADD COLUMN enabled boolean NOT NULL DEFAULT true;
ALTER TABLE categories ADD COLUMN position integer NOT NULL DEFAULT 0;
WITH ordered AS (SELECT name,row_number() OVER (ORDER BY name) AS n FROM categories)
UPDATE categories c SET position=o.n FROM ordered o WHERE c.name=o.name;
ALTER TABLE audit ADD COLUMN before_value jsonb;
ALTER TABLE audit ADD COLUMN after_value jsonb;

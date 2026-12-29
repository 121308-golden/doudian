-- 统计独立于管理审计；只保存白名单事件和内部去重标识，不保存用户输入。
CREATE TABLE analytics_config (
 singleton boolean PRIMARY KEY DEFAULT true CHECK (singleton),
 started_at bigint NOT NULL
);
INSERT INTO analytics_config(singleton,started_at) VALUES(true,(extract(epoch FROM clock_timestamp())*1000)::bigint);
CREATE TABLE analytics_events (
 id text PRIMARY KEY,
 event text NOT NULL,
 created bigint NOT NULL,
 actor text REFERENCES users(id) ON DELETE CASCADE,
 visitor text,
 CHECK (actor IS NOT NULL OR visitor IS NOT NULL)
);
CREATE INDEX analytics_events_created ON analytics_events(created);
CREATE INDEX analytics_events_actor_created ON analytics_events(actor,created);

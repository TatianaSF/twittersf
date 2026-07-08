CREATE TABLE IF NOT EXISTS authors (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  x_user_id text NOT NULL UNIQUE,
  username text NOT NULL,
  display_name text,
  active boolean NOT NULL DEFAULT true,
  priority integer NOT NULL DEFAULT 0,
  topics text[] NOT NULL DEFAULT '{}',
  language text NOT NULL DEFAULT 'en',
  reply_style text NOT NULL DEFAULT 'manual-review',
  subscription_id text,
  subscription_status text NOT NULL DEFAULT 'pending',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS posts (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  x_post_id text NOT NULL UNIQUE,
  author_id bigint NOT NULL REFERENCES authors(id) ON DELETE RESTRICT,
  post_text text NOT NULL,
  post_url text NOT NULL,
  published_at timestamptz NOT NULL,
  received_at timestamptz NOT NULL DEFAULT now(),
  processing_status text NOT NULL DEFAULT 'received',
  slack_channel_id text,
  slack_message_ts text,
  raw_payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS posts_author_id_idx ON posts(author_id);
CREATE INDEX IF NOT EXISTS posts_processing_status_idx ON posts(processing_status);
CREATE INDEX IF NOT EXISTS posts_published_at_idx ON posts(published_at DESC);

CREATE TABLE IF NOT EXISTS reply_drafts (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  post_id bigint NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  draft_number integer NOT NULL,
  generated_text text,
  draft_type text NOT NULL DEFAULT 'manual-placeholder',
  model text,
  prompt_version text,
  selected boolean NOT NULL DEFAULT false,
  edited_text text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (post_id, draft_number)
);

CREATE TABLE IF NOT EXISTS actions (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  post_id bigint REFERENCES posts(id) ON DELETE SET NULL,
  action_type text NOT NULL,
  source text NOT NULL,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS actions_post_id_idx ON actions(post_id);
CREATE INDEX IF NOT EXISTS actions_action_type_idx ON actions(action_type);

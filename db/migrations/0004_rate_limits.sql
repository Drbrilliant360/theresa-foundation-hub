-- Request counters for rate limiting sign-in, sign-up and the public forms.
-- key is a SHA-256 of "<action>:<ip or email>", so no addresses are stored.
CREATE TABLE public.rate_limits (
  key TEXT NOT NULL,
  window_start TIMESTAMPTZ NOT NULL,
  count INTEGER NOT NULL DEFAULT 1,
  PRIMARY KEY (key, window_start)
);
CREATE INDEX rate_limits_window_start_idx ON public.rate_limits (window_start);
CREATE INDEX sessions_expires_at_idx ON public.sessions (expires_at);

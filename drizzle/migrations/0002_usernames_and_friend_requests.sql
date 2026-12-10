ALTER TABLE public.profiles ADD COLUMN username text;
ALTER TABLE public.profiles ADD CONSTRAINT profiles_username_format CHECK (username IS NULL OR username ~ '^[a-z][a-z0-9_]{2,23}$');
CREATE UNIQUE INDEX profiles_username_unique ON public.profiles(username) WHERE username IS NOT NULL;
CREATE FUNCTION public.protect_profile_username() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF NEW.username IS NOT NULL THEN NEW.username := lower(btrim(NEW.username)); END IF;
  IF TG_OP = 'UPDATE' AND OLD.username IS NOT NULL AND NEW.username IS DISTINCT FROM OLD.username THEN
    RAISE EXCEPTION 'Username cannot be changed';
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER protect_profile_username BEFORE INSERT OR UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.protect_profile_username();
CREATE OR REPLACE FUNCTION public.handle_new_user() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, username)
  VALUES (NEW.id, NEW.email, NEW.raw_user_meta_data ->> 'full_name', nullif(lower(btrim(NEW.raw_user_meta_data ->> 'username')), ''))
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'user') ON CONFLICT DO NOTHING;
  RETURN NEW;
END;
$$;
CREATE TABLE public.friendships (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 requester_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
 recipient_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
 status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','accepted')),
 created_at timestamptz NOT NULL DEFAULT now(),
 CHECK (requester_id <> recipient_id)
);
GRANT SELECT ON public.friendships TO authenticated;
GRANT ALL ON public.friendships TO service_role;
ALTER TABLE public.friendships ENABLE ROW LEVEL SECURITY;
CREATE POLICY "participants read friendships" ON public.friendships FOR SELECT TO authenticated USING ((select auth.uid()) = requester_id OR (select auth.uid()) = recipient_id);
CREATE UNIQUE INDEX friendships_pair_unique ON public.friendships(least(requester_id,recipient_id),greatest(requester_id,recipient_id));
CREATE INDEX friendships_requester_created ON public.friendships(requester_id,created_at DESC);
CREATE INDEX friendships_recipient_created ON public.friendships(recipient_id,created_at DESC);
CREATE FUNCTION public.find_friend(_username text) RETURNS TABLE(user_id uuid, username text) LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
 SELECT p.id,p.username FROM public.profiles p WHERE (select auth.uid()) IS NOT NULL AND p.username = lower(btrim(_username)) AND p.id <> (select auth.uid()) LIMIT 1;
$$;
REVOKE ALL ON FUNCTION public.find_friend(text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.find_friend(text) TO authenticated;
CREATE FUNCTION public.my_friendships() RETURNS TABLE(id uuid, requester_id uuid, recipient_id uuid, status text, username text, created_at timestamptz) LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
 SELECT f.id,f.requester_id,f.recipient_id,f.status,p.username,f.created_at FROM public.friendships f
 JOIN public.profiles p ON p.id = CASE WHEN f.requester_id = (select auth.uid()) THEN f.recipient_id ELSE f.requester_id END
 WHERE (select auth.uid()) = f.requester_id OR (select auth.uid()) = f.recipient_id ORDER BY f.created_at DESC LIMIT 100;
$$;
REVOKE ALL ON FUNCTION public.my_friendships() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.my_friendships() TO authenticated;
CREATE FUNCTION public.send_friend_request(_username text) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE me uuid := (select auth.uid()); target uuid; new_id uuid;
BEGIN
 IF me IS NULL THEN RAISE EXCEPTION 'Not signed in'; END IF;
 IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id=me AND username IS NOT NULL) THEN RAISE EXCEPTION 'Choose your username first'; END IF;
 SELECT id INTO target FROM public.profiles WHERE username=lower(btrim(_username));
 IF target IS NULL THEN RAISE EXCEPTION 'User not found'; END IF;
 IF me=target THEN RAISE EXCEPTION 'You cannot add yourself'; END IF;
 IF (SELECT count(*) FROM public.friendships WHERE requester_id=me AND status='pending') >= 50 THEN RAISE EXCEPTION 'Too many pending requests'; END IF;
 INSERT INTO public.friendships(requester_id,recipient_id) VALUES(me,target) RETURNING id INTO new_id;
 RETURN new_id;
EXCEPTION WHEN unique_violation THEN RAISE EXCEPTION 'A friendship or request already exists';
END;
$$;
REVOKE ALL ON FUNCTION public.send_friend_request(text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.send_friend_request(text) TO authenticated;
CREATE FUNCTION public.respond_friend_request(_id uuid, _action text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE me uuid := (select auth.uid()); affected integer;
BEGIN
 IF me IS NULL THEN RAISE EXCEPTION 'Not signed in'; END IF;
 IF _action='accept' THEN
  UPDATE public.friendships SET status='accepted' WHERE id=_id AND recipient_id=me AND status='pending';
 ELSIF _action='remove' THEN
  DELETE FROM public.friendships WHERE id=_id AND (requester_id=me OR recipient_id=me);
 ELSE RAISE EXCEPTION 'Invalid action';
 END IF;
 GET DIAGNOSTICS affected = ROW_COUNT;
 IF affected=0 THEN RAISE EXCEPTION 'Request not found or action not allowed'; END IF;
END;
$$;
REVOKE ALL ON FUNCTION public.respond_friend_request(uuid,text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.respond_friend_request(uuid,text) TO authenticated;
CREATE TABLE public.username_login_attempts (key text PRIMARY KEY, attempts integer NOT NULL, window_started timestamptz NOT NULL DEFAULT now());
GRANT ALL ON public.username_login_attempts TO service_role;
ALTER TABLE public.username_login_attempts ENABLE ROW LEVEL SECURITY;
CREATE INDEX username_login_attempts_window ON public.username_login_attempts(window_started);
CREATE FUNCTION public.consume_username_login_attempt(_key text, _limit integer) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE n integer;
BEGIN
 DELETE FROM public.username_login_attempts WHERE window_started < now()-interval '1 day';
 INSERT INTO public.username_login_attempts(key,attempts) VALUES(_key,1)
 ON CONFLICT(key) DO UPDATE SET attempts=CASE WHEN username_login_attempts.window_started < now()-interval '15 minutes' THEN 1 ELSE username_login_attempts.attempts+1 END,
 window_started=CASE WHEN username_login_attempts.window_started < now()-interval '15 minutes' THEN now() ELSE username_login_attempts.window_started END
 RETURNING attempts INTO n;
 RETURN n <= _limit;
END;
$$;
REVOKE ALL ON FUNCTION public.consume_username_login_attempt(text,integer) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.consume_username_login_attempt(text,integer) TO service_role;
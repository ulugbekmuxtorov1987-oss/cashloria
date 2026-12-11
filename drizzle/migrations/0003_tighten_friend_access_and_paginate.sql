REVOKE ALL ON public.friendships FROM anon;
REVOKE INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER ON public.friendships FROM authenticated;
REVOKE ALL ON public.username_login_attempts FROM anon, authenticated;
CREATE FUNCTION public.my_friendships_page(_offset integer DEFAULT 0) RETURNS TABLE(id uuid, requester_id uuid, recipient_id uuid, status text, username text, created_at timestamptz) LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
 SELECT f.id,f.requester_id,f.recipient_id,f.status,p.username,f.created_at FROM public.friendships f
 JOIN public.profiles p ON p.id = CASE WHEN f.requester_id = (select auth.uid()) THEN f.recipient_id ELSE f.requester_id END
 WHERE (select auth.uid()) = f.requester_id OR (select auth.uid()) = f.recipient_id ORDER BY f.created_at DESC,f.id LIMIT 100 OFFSET greatest(0,least(_offset,100000));
$$;
REVOKE ALL ON FUNCTION public.my_friendships_page(integer) FROM public,anon;
GRANT EXECUTE ON FUNCTION public.my_friendships_page(integer) TO authenticated;
CREATE OR REPLACE FUNCTION public.send_friend_request(_username text) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE me uuid := (select auth.uid()); target uuid; new_id uuid;
BEGIN
 IF me IS NULL THEN RAISE EXCEPTION 'Not signed in'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(me::text,0));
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
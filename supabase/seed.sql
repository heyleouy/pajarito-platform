-- pajarito seed: the platform super admin, and nothing else. Organizations and users are created
-- from /admin. Credentials are never stored here: scripts/db-seed.sh passes them from .env
-- (SEED_SUPERADMIN_EMAIL, SEED_SUPERADMIN_PASSWORD, optional SEED_SUPERADMIN_NAME) as psql variables.
-- Idempotent: re-running updates the password and keeps the account a super admin.

select set_config('seed.email', lower(btrim(:'admin_email')), false),
       set_config('seed.password', :'admin_password', false),
       set_config('seed.name', :'admin_name', false);

do $$
declare
  v_email text := current_setting('seed.email');
  v_id uuid;
begin
  if v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' or char_length(current_setting('seed.password')) < 8 then
    raise exception 'seed: SEED_SUPERADMIN_EMAIL must be an email and SEED_SUPERADMIN_PASSWORD at least 8 characters';
  end if;
  select id into v_id from auth.users where lower(email) = v_email;
  if v_id is null then
    v_id := gen_random_uuid();
    insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
      confirmation_token, recovery_token, email_change_token_new, email_change, email_change_token_current,
      phone_change, phone_change_token, reauthentication_token)
    values ('00000000-0000-0000-0000-000000000000', v_id, 'authenticated', 'authenticated', v_email,
      extensions.crypt(current_setting('seed.password'), extensions.gen_salt('bf')), now(),
      '{"provider":"email","providers":["email"]}', '{}', now(), now(), '', '', '', '', '', '', '', '');
    insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
    values (gen_random_uuid(), v_id, v_id::text, jsonb_build_object('sub', v_id::text, 'email', v_email, 'email_verified', true),
      'email', now(), now(), now());
  else
    update auth.users set encrypted_password = extensions.crypt(current_setting('seed.password'), extensions.gen_salt('bf')),
      updated_at = now() where id = v_id;
  end if;

  insert into public.professional_profiles (user_id, display_name, category)
  values (v_id, coalesce(nullif(btrim(current_setting('seed.name')), ''), 'Super admin'), 'real_estate_agent')
  on conflict (user_id) do update set status = 'active';
  insert into public.professional_contacts (user_id, email) values (v_id, v_email) on conflict (user_id) do nothing;
  insert into public.platform_admins (user_id) values (v_id) on conflict do nothing;
end $$;

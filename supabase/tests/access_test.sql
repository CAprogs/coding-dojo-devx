begin;
create extension if not exists pgtap with schema extensions;
select plan(24);

select private.set_facilitator_code('correct-horse-battery');

insert into auth.users (id, email, is_anonymous) values
    ('00000000-0000-0000-0000-00000000000a', 'a@test.invalid', false),
    ('00000000-0000-0000-0000-00000000000b', 'b@test.invalid', false),
    ('00000000-0000-0000-0000-00000000000c', 'c@test.invalid', false),
    ('00000000-0000-0000-0000-00000000000f', null, true);

insert into public.cohorts (code, name) values ('FIRST123', 'First'), ('OTHER123', 'Other');

create function pg_temp.act_as(account uuid, anonymous boolean default false) returns void language sql as $$
    select set_config('request.jwt.claims',
        json_build_object('sub', account, 'role', 'authenticated', 'is_anonymous', anonymous)::text, true);
    select set_config('role', 'authenticated', true);
$$;

select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select lives_ok($$ select public.join_cohort('first123', 'Alex') $$, 'a participant joins with the code');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select throws_ok($$ select public.join_cohort('FIRST123', 'alex') $$, 'pseudo_taken', 'pseudo unique in a cohort');
select lives_ok($$ select public.join_cohort('FIRST123', 'Sam') $$, 'second participant');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000c');
select throws_ok($$ select public.join_cohort('NOPE0000', 'Kim') $$, 'unknown_cohort', 'wrong code');
select lives_ok($$ select public.join_cohort('OTHER123', 'Kim') $$, 'participant of another cohort');
select is((select count(*) from public.profiles), 1::bigint, 'another cohort is invisible');

select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select is((select count(*) from public.profiles), 2::bigint, 'a participant sees their cohort');
select throws_ok($$ update public.profiles set state = '{}' $$, '42501', null, 'no direct write');
select throws_ok($$ delete from public.profiles $$, '42501', null, 'no direct delete');
select is((select state from public.save_progress(0, '{"steps":{"s1-0":true}}')), '{"steps":{"s1-0":true}}'::jsonb,
    'own progress is saved');
select throws_ok(
    $$ select public.reset_progress((select id from public.profiles where pseudo = 'Sam')) $$,
    '42501', 'not_allowed', 'cannot reset someone else');
select throws_ok(
    $$ select public.delete_account((select id from public.profiles where pseudo = 'Sam')) $$,
    '42501', 'not_allowed', 'cannot delete someone else');
select throws_ok(
    $$ select public.set_participant_password((select id from public.profiles where pseudo = 'Sam'), 'password123') $$,
    '42501', 'facilitator_only', 'cannot change a password');
select throws_ok($$ select public.create_cohort('Mine') $$, '42501', 'facilitator_only', 'cannot create a cohort');
select throws_ok($$ select private.set_facilitator_code('another-long-code') $$, '42501', null,
    'cannot change the code');

select pg_temp.act_as('00000000-0000-0000-0000-00000000000f', true);
select throws_ok($$ select public.join_cohort('FIRST123', 'Ghost') $$, '42501', 'account_required',
    'an anonymous session is not a participant');
select is((select count(*) from public.profiles), 0::bigint, 'an outsider sees nothing');
select is(public.claim_facilitator('wrong'), false, 'wrong facilitator code');
select is(public.claim_facilitator('correct-horse-battery'), true, 'right facilitator code');
select is((select count(*) from public.profiles), 3::bigint, 'the facilitator sees every cohort');
select lives_ok($$ select public.reset_progress((select id from public.profiles where pseudo = 'Alex')) $$,
    'the facilitator resets a participant');

select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select is((select state from public.save_progress(0, '{"steps":{"s1-0":true}}')), '{}'::jsonb,
    'a stale browser cannot restore a reset progress');

select pg_temp.act_as('00000000-0000-0000-0000-00000000000f', true);
select lives_ok($$ select public.delete_account((select id from public.profiles where pseudo = 'Alex')) $$,
    'the facilitator deletes a participant');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select is_empty($$ select * from public.save_progress(1, '{}') $$, 'a deleted account has no profile left');

select * from finish();
rollback;

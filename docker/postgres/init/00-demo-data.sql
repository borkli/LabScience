--
-- PostgreSQL database dump
--

\restrict 8rFYFriMUO9AbIJ8Jmgxm1A0JdqH6gSBCxlkyWE1A6eRw6HVgZ0CIQqs8aQdQa3

-- Dumped from database version 18.3 (Homebrew)
-- Dumped by pg_dump version 18.3 (Homebrew)

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

ALTER TABLE IF EXISTS ONLY public.token_blacklist_outstandingtoken DROP CONSTRAINT IF EXISTS token_blacklist_outs_user_id_83bc629a_fk_accounts_;
ALTER TABLE IF EXISTS ONLY public.token_blacklist_blacklistedtoken DROP CONSTRAINT IF EXISTS token_blacklist_blacklistedtoken_token_id_3cc7fe56_fk;
ALTER TABLE IF EXISTS ONLY public.studies_study DROP CONSTRAINT IF EXISTS studies_study_department_id_d742b037_fk_organizat;
ALTER TABLE IF EXISTS ONLY public.studies_study DROP CONSTRAINT IF EXISTS studies_study_created_by_id_f5124e47_fk_accounts_user_id;
ALTER TABLE IF EXISTS ONLY public.studies_experiment DROP CONSTRAINT IF EXISTS studies_experiment_study_id_f4bd926c_fk_studies_study_id;
ALTER TABLE IF EXISTS ONLY public.organizations_department DROP CONSTRAINT IF EXISTS organizations_depart_organization_id_28713c14_fk_organizat;
ALTER TABLE IF EXISTS ONLY public.imports_sourcefile DROP CONSTRAINT IF EXISTS imports_sourcefile_uploaded_by_id_1bfc0dfe_fk_accounts_user_id;
ALTER TABLE IF EXISTS ONLY public.imports_sourcefile DROP CONSTRAINT IF EXISTS imports_sourcefile_experiment_id_1ad63bb2_fk_studies_e;
ALTER TABLE IF EXISTS ONLY public.imports_datasettemplate DROP CONSTRAINT IF EXISTS imports_datasettemplate_study_id_b848d85d_fk_studies_study_id;
ALTER TABLE IF EXISTS ONLY public.imports_datasettemplate DROP CONSTRAINT IF EXISTS imports_datasettempl_created_by_id_339687d7_fk_accounts_;
ALTER TABLE IF EXISTS ONLY public.imports_dataset DROP CONSTRAINT IF EXISTS imports_dataset_template_id_fb3f08d0_fk_imports_d;
ALTER TABLE IF EXISTS ONLY public.imports_dataset DROP CONSTRAINT IF EXISTS imports_dataset_source_file_id_45237b34_fk_imports_s;
ALTER TABLE IF EXISTS ONLY public.imports_dataset DROP CONSTRAINT IF EXISTS imports_dataset_experiment_id_4d7621cc_fk_studies_experiment_id;
ALTER TABLE IF EXISTS ONLY public.django_admin_log DROP CONSTRAINT IF EXISTS django_admin_log_user_id_c564eba6_fk_accounts_user_id;
ALTER TABLE IF EXISTS ONLY public.django_admin_log DROP CONSTRAINT IF EXISTS django_admin_log_content_type_id_c4bce8eb_fk_django_co;
ALTER TABLE IF EXISTS ONLY public.auth_permission DROP CONSTRAINT IF EXISTS auth_permission_content_type_id_2f476e4b_fk_django_co;
ALTER TABLE IF EXISTS ONLY public.auth_group_permissions DROP CONSTRAINT IF EXISTS auth_group_permissions_group_id_b120cbf9_fk_auth_group_id;
ALTER TABLE IF EXISTS ONLY public.auth_group_permissions DROP CONSTRAINT IF EXISTS auth_group_permissio_permission_id_84c5c92e_fk_auth_perm;
ALTER TABLE IF EXISTS ONLY public.analysis_computedresult DROP CONSTRAINT IF EXISTS analysis_computedres_analysis_run_id_316cedd9_fk_analysis_;
ALTER TABLE IF EXISTS ONLY public.analysis_analysisrun DROP CONSTRAINT IF EXISTS analysis_analysisrun_started_by_id_3dff1bc7_fk_accounts_user_id;
ALTER TABLE IF EXISTS ONLY public.analysis_analysisrun DROP CONSTRAINT IF EXISTS analysis_analysisrun_dataset_id_3fc20ab6_fk_imports_dataset_id;
ALTER TABLE IF EXISTS ONLY public.accounts_user_user_permissions DROP CONSTRAINT IF EXISTS accounts_user_user_p_user_id_e4f0a161_fk_accounts_;
ALTER TABLE IF EXISTS ONLY public.accounts_user_user_permissions DROP CONSTRAINT IF EXISTS accounts_user_user_p_permission_id_113bb443_fk_auth_perm;
ALTER TABLE IF EXISTS ONLY public.accounts_user_groups DROP CONSTRAINT IF EXISTS accounts_user_groups_user_id_52b62117_fk_accounts_user_id;
ALTER TABLE IF EXISTS ONLY public.accounts_user_groups DROP CONSTRAINT IF EXISTS accounts_user_groups_group_id_bd11a704_fk_auth_group_id;
ALTER TABLE IF EXISTS ONLY public.accounts_user DROP CONSTRAINT IF EXISTS accounts_user_department_id_8dc06840_fk_organizat;
DROP INDEX IF EXISTS public.token_blacklist_outstandingtoken_user_id_83bc629a;
DROP INDEX IF EXISTS public.token_blacklist_outstandingtoken_jti_hex_d9bdf6f7_like;
DROP INDEX IF EXISTS public.studies_study_department_id_d742b037;
DROP INDEX IF EXISTS public.studies_study_created_by_id_f5124e47;
DROP INDEX IF EXISTS public.studies_experiment_study_id_f4bd926c;
DROP INDEX IF EXISTS public.organizations_organization_name_71edc74b_like;
DROP INDEX IF EXISTS public.organizations_department_organization_id_28713c14;
DROP INDEX IF EXISTS public.imports_sourcefile_uploaded_by_id_1bfc0dfe;
DROP INDEX IF EXISTS public.imports_sourcefile_experiment_id_1ad63bb2;
DROP INDEX IF EXISTS public.imports_datasettemplate_study_id_b848d85d;
DROP INDEX IF EXISTS public.imports_datasettemplate_created_by_id_339687d7;
DROP INDEX IF EXISTS public.imports_dataset_template_id_fb3f08d0;
DROP INDEX IF EXISTS public.imports_dataset_source_file_id_45237b34;
DROP INDEX IF EXISTS public.imports_dataset_experiment_id_4d7621cc;
DROP INDEX IF EXISTS public.django_session_session_key_c0390e0f_like;
DROP INDEX IF EXISTS public.django_session_expire_date_a5c62663;
DROP INDEX IF EXISTS public.django_admin_log_user_id_c564eba6;
DROP INDEX IF EXISTS public.django_admin_log_content_type_id_c4bce8eb;
DROP INDEX IF EXISTS public.auth_permission_content_type_id_2f476e4b;
DROP INDEX IF EXISTS public.auth_group_permissions_permission_id_84c5c92e;
DROP INDEX IF EXISTS public.auth_group_permissions_group_id_b120cbf9;
DROP INDEX IF EXISTS public.auth_group_name_a6ea08ec_like;
DROP INDEX IF EXISTS public.analysis_computedresult_analysis_run_id_316cedd9;
DROP INDEX IF EXISTS public.analysis_analysisrun_started_by_id_3dff1bc7;
DROP INDEX IF EXISTS public.analysis_analysisrun_dataset_id_3fc20ab6;
DROP INDEX IF EXISTS public.accounts_user_user_permissions_user_id_e4f0a161;
DROP INDEX IF EXISTS public.accounts_user_user_permissions_permission_id_113bb443;
DROP INDEX IF EXISTS public.accounts_user_login_c2ed0b12_like;
DROP INDEX IF EXISTS public.accounts_user_groups_user_id_52b62117;
DROP INDEX IF EXISTS public.accounts_user_groups_group_id_bd11a704;
DROP INDEX IF EXISTS public.accounts_user_email_b2644a56_like;
DROP INDEX IF EXISTS public.accounts_user_department_id_8dc06840;
ALTER TABLE IF EXISTS ONLY public.organizations_department DROP CONSTRAINT IF EXISTS uniq_department_name_per_organization;
ALTER TABLE IF EXISTS ONLY public.token_blacklist_outstandingtoken DROP CONSTRAINT IF EXISTS token_blacklist_outstandingtoken_pkey;
ALTER TABLE IF EXISTS ONLY public.token_blacklist_outstandingtoken DROP CONSTRAINT IF EXISTS token_blacklist_outstandingtoken_jti_hex_d9bdf6f7_uniq;
ALTER TABLE IF EXISTS ONLY public.token_blacklist_blacklistedtoken DROP CONSTRAINT IF EXISTS token_blacklist_blacklistedtoken_token_id_key;
ALTER TABLE IF EXISTS ONLY public.token_blacklist_blacklistedtoken DROP CONSTRAINT IF EXISTS token_blacklist_blacklistedtoken_pkey;
ALTER TABLE IF EXISTS ONLY public.studies_study DROP CONSTRAINT IF EXISTS studies_study_pkey;
ALTER TABLE IF EXISTS ONLY public.studies_experiment DROP CONSTRAINT IF EXISTS studies_experiment_pkey;
ALTER TABLE IF EXISTS ONLY public.organizations_organization DROP CONSTRAINT IF EXISTS organizations_organization_pkey;
ALTER TABLE IF EXISTS ONLY public.organizations_organization DROP CONSTRAINT IF EXISTS organizations_organization_name_key;
ALTER TABLE IF EXISTS ONLY public.organizations_department DROP CONSTRAINT IF EXISTS organizations_department_pkey;
ALTER TABLE IF EXISTS ONLY public.imports_sourcefile DROP CONSTRAINT IF EXISTS imports_sourcefile_pkey;
ALTER TABLE IF EXISTS ONLY public.imports_datasettemplate DROP CONSTRAINT IF EXISTS imports_datasettemplate_pkey;
ALTER TABLE IF EXISTS ONLY public.imports_dataset DROP CONSTRAINT IF EXISTS imports_dataset_pkey;
ALTER TABLE IF EXISTS ONLY public.django_session DROP CONSTRAINT IF EXISTS django_session_pkey;
ALTER TABLE IF EXISTS ONLY public.django_migrations DROP CONSTRAINT IF EXISTS django_migrations_pkey;
ALTER TABLE IF EXISTS ONLY public.django_content_type DROP CONSTRAINT IF EXISTS django_content_type_pkey;
ALTER TABLE IF EXISTS ONLY public.django_content_type DROP CONSTRAINT IF EXISTS django_content_type_app_label_model_76bd3d3b_uniq;
ALTER TABLE IF EXISTS ONLY public.django_admin_log DROP CONSTRAINT IF EXISTS django_admin_log_pkey;
ALTER TABLE IF EXISTS ONLY public.auth_permission DROP CONSTRAINT IF EXISTS auth_permission_pkey;
ALTER TABLE IF EXISTS ONLY public.auth_permission DROP CONSTRAINT IF EXISTS auth_permission_content_type_id_codename_01ab375a_uniq;
ALTER TABLE IF EXISTS ONLY public.auth_group DROP CONSTRAINT IF EXISTS auth_group_pkey;
ALTER TABLE IF EXISTS ONLY public.auth_group_permissions DROP CONSTRAINT IF EXISTS auth_group_permissions_pkey;
ALTER TABLE IF EXISTS ONLY public.auth_group_permissions DROP CONSTRAINT IF EXISTS auth_group_permissions_group_id_permission_id_0cd325b0_uniq;
ALTER TABLE IF EXISTS ONLY public.auth_group DROP CONSTRAINT IF EXISTS auth_group_name_key;
ALTER TABLE IF EXISTS ONLY public.analysis_computedresult DROP CONSTRAINT IF EXISTS analysis_computedresult_pkey;
ALTER TABLE IF EXISTS ONLY public.analysis_analysisrun DROP CONSTRAINT IF EXISTS analysis_analysisrun_pkey;
ALTER TABLE IF EXISTS ONLY public.accounts_user_user_permissions DROP CONSTRAINT IF EXISTS accounts_user_user_permissions_pkey;
ALTER TABLE IF EXISTS ONLY public.accounts_user_user_permissions DROP CONSTRAINT IF EXISTS accounts_user_user_permi_user_id_permission_id_2ab516c2_uniq;
ALTER TABLE IF EXISTS ONLY public.accounts_user DROP CONSTRAINT IF EXISTS accounts_user_pkey;
ALTER TABLE IF EXISTS ONLY public.accounts_user DROP CONSTRAINT IF EXISTS accounts_user_login_key;
ALTER TABLE IF EXISTS ONLY public.accounts_user_groups DROP CONSTRAINT IF EXISTS accounts_user_groups_user_id_group_id_59c0b32f_uniq;
ALTER TABLE IF EXISTS ONLY public.accounts_user_groups DROP CONSTRAINT IF EXISTS accounts_user_groups_pkey;
ALTER TABLE IF EXISTS ONLY public.accounts_user DROP CONSTRAINT IF EXISTS accounts_user_email_key;
DROP TABLE IF EXISTS public.token_blacklist_outstandingtoken;
DROP TABLE IF EXISTS public.token_blacklist_blacklistedtoken;
DROP TABLE IF EXISTS public.studies_study;
DROP TABLE IF EXISTS public.studies_experiment;
DROP TABLE IF EXISTS public.organizations_organization;
DROP TABLE IF EXISTS public.organizations_department;
DROP TABLE IF EXISTS public.imports_sourcefile;
DROP TABLE IF EXISTS public.imports_datasettemplate;
DROP TABLE IF EXISTS public.imports_dataset;
DROP TABLE IF EXISTS public.django_session;
DROP TABLE IF EXISTS public.django_migrations;
DROP TABLE IF EXISTS public.django_content_type;
DROP TABLE IF EXISTS public.django_admin_log;
DROP TABLE IF EXISTS public.auth_permission;
DROP TABLE IF EXISTS public.auth_group_permissions;
DROP TABLE IF EXISTS public.auth_group;
DROP TABLE IF EXISTS public.analysis_computedresult;
DROP TABLE IF EXISTS public.analysis_analysisrun;
DROP TABLE IF EXISTS public.accounts_user_user_permissions;
DROP TABLE IF EXISTS public.accounts_user_groups;
DROP TABLE IF EXISTS public.accounts_user;
SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: accounts_user; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.accounts_user (
    password character varying(128) NOT NULL,
    last_login timestamp with time zone,
    is_superuser boolean NOT NULL,
    first_name character varying(150) NOT NULL,
    last_name character varying(150) NOT NULL,
    is_staff boolean NOT NULL,
    is_active boolean NOT NULL,
    date_joined timestamp with time zone NOT NULL,
    id uuid NOT NULL,
    email character varying(254) NOT NULL,
    middle_name character varying(150) NOT NULL,
    "position" character varying(255) NOT NULL,
    role character varying(32) NOT NULL,
    created_at timestamp with time zone NOT NULL,
    updated_at timestamp with time zone NOT NULL,
    department_id uuid,
    login character varying(150) NOT NULL
);


--
-- Name: accounts_user_groups; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.accounts_user_groups (
    id bigint NOT NULL,
    user_id uuid NOT NULL,
    group_id integer NOT NULL
);


--
-- Name: accounts_user_groups_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.accounts_user_groups ALTER COLUMN id ADD GENERATED BY DEFAULT AS IDENTITY (
    SEQUENCE NAME public.accounts_user_groups_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: accounts_user_user_permissions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.accounts_user_user_permissions (
    id bigint NOT NULL,
    user_id uuid NOT NULL,
    permission_id integer NOT NULL
);


--
-- Name: accounts_user_user_permissions_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.accounts_user_user_permissions ALTER COLUMN id ADD GENERATED BY DEFAULT AS IDENTITY (
    SEQUENCE NAME public.accounts_user_user_permissions_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: analysis_analysisrun; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.analysis_analysisrun (
    id uuid NOT NULL,
    status character varying(32) NOT NULL,
    method character varying(128) NOT NULL,
    parameters jsonb NOT NULL,
    error_message text NOT NULL,
    created_at timestamp with time zone NOT NULL,
    completed_at timestamp with time zone,
    dataset_id uuid NOT NULL,
    started_by_id uuid NOT NULL
);


--
-- Name: analysis_computedresult; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.analysis_computedresult (
    id uuid NOT NULL,
    metric_name character varying(255) NOT NULL,
    group_name character varying(255) NOT NULL,
    result_type character varying(64) NOT NULL,
    value jsonb NOT NULL,
    created_at timestamp with time zone NOT NULL,
    analysis_run_id uuid NOT NULL
);


--
-- Name: auth_group; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.auth_group (
    id integer NOT NULL,
    name character varying(150) NOT NULL
);


--
-- Name: auth_group_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.auth_group ALTER COLUMN id ADD GENERATED BY DEFAULT AS IDENTITY (
    SEQUENCE NAME public.auth_group_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: auth_group_permissions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.auth_group_permissions (
    id bigint NOT NULL,
    group_id integer NOT NULL,
    permission_id integer NOT NULL
);


--
-- Name: auth_group_permissions_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.auth_group_permissions ALTER COLUMN id ADD GENERATED BY DEFAULT AS IDENTITY (
    SEQUENCE NAME public.auth_group_permissions_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: auth_permission; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.auth_permission (
    id integer NOT NULL,
    name character varying(255) NOT NULL,
    content_type_id integer NOT NULL,
    codename character varying(100) NOT NULL
);


--
-- Name: auth_permission_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.auth_permission ALTER COLUMN id ADD GENERATED BY DEFAULT AS IDENTITY (
    SEQUENCE NAME public.auth_permission_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: django_admin_log; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.django_admin_log (
    id integer NOT NULL,
    action_time timestamp with time zone NOT NULL,
    object_id text,
    object_repr character varying(200) NOT NULL,
    action_flag smallint NOT NULL,
    change_message text NOT NULL,
    content_type_id integer,
    user_id uuid NOT NULL,
    CONSTRAINT django_admin_log_action_flag_check CHECK ((action_flag >= 0))
);


--
-- Name: django_admin_log_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.django_admin_log ALTER COLUMN id ADD GENERATED BY DEFAULT AS IDENTITY (
    SEQUENCE NAME public.django_admin_log_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: django_content_type; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.django_content_type (
    id integer NOT NULL,
    app_label character varying(100) NOT NULL,
    model character varying(100) NOT NULL
);


--
-- Name: django_content_type_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.django_content_type ALTER COLUMN id ADD GENERATED BY DEFAULT AS IDENTITY (
    SEQUENCE NAME public.django_content_type_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: django_migrations; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.django_migrations (
    id bigint NOT NULL,
    app character varying(255) NOT NULL,
    name character varying(255) NOT NULL,
    applied timestamp with time zone NOT NULL
);


--
-- Name: django_migrations_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.django_migrations ALTER COLUMN id ADD GENERATED BY DEFAULT AS IDENTITY (
    SEQUENCE NAME public.django_migrations_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: django_session; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.django_session (
    session_key character varying(40) NOT NULL,
    session_data text NOT NULL,
    expire_date timestamp with time zone NOT NULL
);


--
-- Name: imports_dataset; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.imports_dataset (
    id uuid NOT NULL,
    title character varying(255) NOT NULL,
    status character varying(32) NOT NULL,
    mapping_config jsonb NOT NULL,
    normalized_payload jsonb NOT NULL,
    created_at timestamp with time zone NOT NULL,
    updated_at timestamp with time zone NOT NULL,
    experiment_id uuid NOT NULL,
    source_file_id uuid,
    template_id uuid
);


--
-- Name: imports_datasettemplate; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.imports_datasettemplate (
    id uuid NOT NULL,
    title character varying(255) NOT NULL,
    description text NOT NULL,
    source_sheet_name character varying(255) NOT NULL,
    mapping_config jsonb NOT NULL,
    created_at timestamp with time zone NOT NULL,
    updated_at timestamp with time zone NOT NULL,
    archived_at timestamp with time zone,
    created_by_id uuid NOT NULL,
    study_id uuid NOT NULL
);


--
-- Name: imports_sourcefile; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.imports_sourcefile (
    id uuid NOT NULL,
    file character varying(100) NOT NULL,
    original_name character varying(255) NOT NULL,
    file_type character varying(16) NOT NULL,
    size_bytes bigint NOT NULL,
    checksum character varying(128) NOT NULL,
    parse_status character varying(32) NOT NULL,
    preview_metadata jsonb NOT NULL,
    created_at timestamp with time zone NOT NULL,
    uploaded_by_id uuid NOT NULL,
    experiment_id uuid,
    deleted_at timestamp with time zone,
    CONSTRAINT imports_sourcefile_size_bytes_check CHECK ((size_bytes >= 0))
);


--
-- Name: organizations_department; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.organizations_department (
    id uuid NOT NULL,
    name character varying(255) NOT NULL,
    description text NOT NULL,
    is_active boolean NOT NULL,
    created_at timestamp with time zone NOT NULL,
    updated_at timestamp with time zone NOT NULL,
    organization_id uuid NOT NULL
);


--
-- Name: organizations_organization; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.organizations_organization (
    id uuid NOT NULL,
    name character varying(255) NOT NULL,
    is_active boolean NOT NULL,
    created_at timestamp with time zone NOT NULL,
    updated_at timestamp with time zone NOT NULL
);


--
-- Name: studies_experiment; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.studies_experiment (
    id uuid NOT NULL,
    title character varying(255) NOT NULL,
    description text NOT NULL,
    started_at date,
    finished_at date,
    status character varying(32) NOT NULL,
    created_at timestamp with time zone NOT NULL,
    updated_at timestamp with time zone NOT NULL,
    study_id uuid NOT NULL
);


--
-- Name: studies_study; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.studies_study (
    id uuid NOT NULL,
    title character varying(255) NOT NULL,
    description text NOT NULL,
    status character varying(32) NOT NULL,
    created_at timestamp with time zone NOT NULL,
    updated_at timestamp with time zone NOT NULL,
    created_by_id uuid NOT NULL,
    department_id uuid NOT NULL
);


--
-- Name: token_blacklist_blacklistedtoken; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.token_blacklist_blacklistedtoken (
    id bigint NOT NULL,
    blacklisted_at timestamp with time zone NOT NULL,
    token_id bigint NOT NULL
);


--
-- Name: token_blacklist_blacklistedtoken_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.token_blacklist_blacklistedtoken ALTER COLUMN id ADD GENERATED BY DEFAULT AS IDENTITY (
    SEQUENCE NAME public.token_blacklist_blacklistedtoken_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: token_blacklist_outstandingtoken; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.token_blacklist_outstandingtoken (
    id bigint NOT NULL,
    token text NOT NULL,
    created_at timestamp with time zone,
    expires_at timestamp with time zone NOT NULL,
    user_id uuid,
    jti character varying(255) CONSTRAINT token_blacklist_outstandingtoken_jti_hex_not_null NOT NULL
);


--
-- Name: token_blacklist_outstandingtoken_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.token_blacklist_outstandingtoken ALTER COLUMN id ADD GENERATED BY DEFAULT AS IDENTITY (
    SEQUENCE NAME public.token_blacklist_outstandingtoken_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Data for Name: accounts_user; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.accounts_user (password, last_login, is_superuser, first_name, last_name, is_staff, is_active, date_joined, id, email, middle_name, "position", role, created_at, updated_at, department_id, login) FROM stdin;
pbkdf2_sha256$1000000$e3MWN0Yv888qVciSl8l1CM$OcQNaKN99XD3GZWZ7zE0RHBXNeuS9reFisjaGx2c+w0=	\N	f	UI	Tester	f	t	2026-05-25 17:46:07.331198+03	49cd11ae-4a01-4935-a33e-21adf9111304	researcher@example.com			researcher	2026-05-25 17:46:07.331308+03	2026-05-27 22:01:34.360516+03	d1efb38d-e8b4-4772-bbf8-cb1c591f0524	
\.


--
-- Data for Name: accounts_user_groups; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.accounts_user_groups (id, user_id, group_id) FROM stdin;
\.


--
-- Data for Name: accounts_user_user_permissions; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.accounts_user_user_permissions (id, user_id, permission_id) FROM stdin;
\.


--
-- Data for Name: analysis_analysisrun; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.analysis_analysisrun (id, status, method, parameters, error_message, created_at, completed_at, dataset_id, started_by_id) FROM stdin;
28b3d8a6-0c90-4d88-88f0-0557533fcc05	completed	descriptive	{"source": "normalized_payload", "grouping": "context_without_repeat"}		2026-05-25 17:46:07.520582+03	2026-05-25 17:46:07.525664+03	220dcccd-9d23-42ab-8615-162d9ced9597	49cd11ae-4a01-4935-a33e-21adf9111304
\.


--
-- Data for Name: analysis_computedresult; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.analysis_computedresult (id, metric_name, group_name, result_type, value, created_at, analysis_run_id) FROM stdin;
508a3f65-062d-4719-b529-3be42c615038	Дегенерация	Время: 22 ч; Группа: Контроль	descriptive	{"n": 2, "sd": 1.4142135623730951, "max": 12.0, "min": 10.0, "sem": 1.0, "mean": 11.0, "median": 11.0, "context": {"level_1": "22 ч", "condition": "Контроль"}, "group_order": ["level_1", "condition"], "context_labels": {"level_1": "Время", "condition": "Группа"}, "confidence_interval": {"low": -1.7062047361746941, "high": 23.706204736174694, "level": 0.95}}	2026-05-25 17:46:07.522992+03	28b3d8a6-0c90-4d88-88f0-0557533fcc05
6b6d89de-abb3-490d-865f-3fd20c6fbc7e	Диакинез	Время: 22 ч; Группа: Контроль	descriptive	{"n": 2, "sd": 1.4142135623730951, "max": 50.0, "min": 48.0, "sem": 1.0, "mean": 49.0, "median": 49.0, "context": {"level_1": "22 ч", "condition": "Контроль"}, "group_order": ["level_1", "condition"], "context_labels": {"level_1": "Время", "condition": "Группа"}, "confidence_interval": {"low": 36.2937952638253, "high": 61.7062047361747, "level": 0.95}}	2026-05-25 17:46:07.522999+03	28b3d8a6-0c90-4d88-88f0-0557533fcc05
7d5e3449-3d81-4203-a965-3d1589883776	Дегенерация	Время: 22 ч; Группа: 0,001 Ti	descriptive	{"n": 2, "sd": 1.4142135623730951, "max": 16.0, "min": 14.0, "sem": 1.0, "mean": 15.0, "median": 15.0, "context": {"level_1": "22 ч", "condition": "0,001 Ti"}, "group_order": ["level_1", "condition"], "context_labels": {"level_1": "Время", "condition": "Группа"}, "confidence_interval": {"low": 2.293795263825306, "high": 27.706204736174694, "level": 0.95}}	2026-05-25 17:46:07.523003+03	28b3d8a6-0c90-4d88-88f0-0557533fcc05
3fecbb55-2ca7-4e49-a177-8c25651bbeb3	Диакинез	Время: 22 ч; Группа: 0,001 Ti	descriptive	{"n": 2, "sd": 1.4142135623730951, "max": 46.0, "min": 44.0, "sem": 1.0, "mean": 45.0, "median": 45.0, "context": {"level_1": "22 ч", "condition": "0,001 Ti"}, "group_order": ["level_1", "condition"], "context_labels": {"level_1": "Время", "condition": "Группа"}, "confidence_interval": {"low": 32.2937952638253, "high": 57.7062047361747, "level": 0.95}}	2026-05-25 17:46:07.523007+03	28b3d8a6-0c90-4d88-88f0-0557533fcc05
3bfcdbf1-7d93-48f9-817a-8c4bb281a95e	Дегенерация	Время: 44 ч; Группа: Контроль	descriptive	{"n": 2, "sd": 1.4142135623730951, "max": 11.0, "min": 9.0, "sem": 1.0, "mean": 10.0, "median": 10.0, "context": {"level_1": "44 ч", "condition": "Контроль"}, "group_order": ["level_1", "condition"], "context_labels": {"level_1": "Время", "condition": "Группа"}, "confidence_interval": {"low": -2.706204736174694, "high": 22.706204736174694, "level": 0.95}}	2026-05-25 17:46:07.52301+03	28b3d8a6-0c90-4d88-88f0-0557533fcc05
03037a50-1d81-4d7a-bed4-6d162d07b6d8	Диакинез	Время: 44 ч; Группа: Контроль	descriptive	{"n": 2, "sd": 0.7071067811865476, "max": 6.0, "min": 5.0, "sem": 0.5, "mean": 5.5, "median": 5.5, "context": {"level_1": "44 ч", "condition": "Контроль"}, "group_order": ["level_1", "condition"], "context_labels": {"level_1": "Время", "condition": "Группа"}, "confidence_interval": {"low": -0.8531023680873471, "high": 11.853102368087347, "level": 0.95}}	2026-05-25 17:46:07.523014+03	28b3d8a6-0c90-4d88-88f0-0557533fcc05
3f6bb6d7-fd77-41cf-a6c2-3212eb1a7341	Дегенерация	Время: 44 ч; Группа: 0,001 Ti	descriptive	{"n": 2, "sd": 0.7071067811865476, "max": 18.0, "min": 17.0, "sem": 0.5, "mean": 17.5, "median": 17.5, "context": {"level_1": "44 ч", "condition": "0,001 Ti"}, "group_order": ["level_1", "condition"], "context_labels": {"level_1": "Время", "condition": "Группа"}, "confidence_interval": {"low": 11.146897631912653, "high": 23.85310236808735, "level": 0.95}}	2026-05-25 17:46:07.523017+03	28b3d8a6-0c90-4d88-88f0-0557533fcc05
b36de84b-c4e6-46f4-9980-a812d748ab8e	Диакинез	Время: 44 ч; Группа: 0,001 Ti	descriptive	{"n": 2, "sd": 1.4142135623730951, "max": 14.0, "min": 12.0, "sem": 1.0, "mean": 13.0, "median": 13.0, "context": {"level_1": "44 ч", "condition": "0,001 Ti"}, "group_order": ["level_1", "condition"], "context_labels": {"level_1": "Время", "condition": "Группа"}, "confidence_interval": {"low": 0.29379526382530585, "high": 25.706204736174694, "level": 0.95}}	2026-05-25 17:46:07.523021+03	28b3d8a6-0c90-4d88-88f0-0557533fcc05
\.


--
-- Data for Name: auth_group; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.auth_group (id, name) FROM stdin;
\.


--
-- Data for Name: auth_group_permissions; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.auth_group_permissions (id, group_id, permission_id) FROM stdin;
\.


--
-- Data for Name: auth_permission; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.auth_permission (id, name, content_type_id, codename) FROM stdin;
1	Can add Blacklisted Token	1	add_blacklistedtoken
2	Can change Blacklisted Token	1	change_blacklistedtoken
3	Can delete Blacklisted Token	1	delete_blacklistedtoken
4	Can view Blacklisted Token	1	view_blacklistedtoken
5	Can add Outstanding Token	2	add_outstandingtoken
6	Can change Outstanding Token	2	change_outstandingtoken
7	Can delete Outstanding Token	2	delete_outstandingtoken
8	Can view Outstanding Token	2	view_outstandingtoken
9	Can add log entry	3	add_logentry
10	Can change log entry	3	change_logentry
11	Can delete log entry	3	delete_logentry
12	Can view log entry	3	view_logentry
13	Can add permission	4	add_permission
14	Can change permission	4	change_permission
15	Can delete permission	4	delete_permission
16	Can view permission	4	view_permission
17	Can add group	5	add_group
18	Can change group	5	change_group
19	Can delete group	5	delete_group
20	Can view group	5	view_group
21	Can add content type	6	add_contenttype
22	Can change content type	6	change_contenttype
23	Can delete content type	6	delete_contenttype
24	Can view content type	6	view_contenttype
25	Can add session	7	add_session
26	Can change session	7	change_session
27	Can delete session	7	delete_session
28	Can view session	7	view_session
29	Can add user	8	add_user
30	Can change user	8	change_user
31	Can delete user	8	delete_user
32	Can view user	8	view_user
33	Can add organization	9	add_organization
34	Can change organization	9	change_organization
35	Can delete organization	9	delete_organization
36	Can view organization	9	view_organization
37	Can add department	10	add_department
38	Can change department	10	change_department
39	Can delete department	10	delete_department
40	Can view department	10	view_department
41	Can add study	11	add_study
42	Can change study	11	change_study
43	Can delete study	11	delete_study
44	Can view study	11	view_study
45	Can add experiment	12	add_experiment
46	Can change experiment	12	change_experiment
47	Can delete experiment	12	delete_experiment
48	Can view experiment	12	view_experiment
49	Can add source file	13	add_sourcefile
50	Can change source file	13	change_sourcefile
51	Can delete source file	13	delete_sourcefile
52	Can view source file	13	view_sourcefile
53	Can add dataset	14	add_dataset
54	Can change dataset	14	change_dataset
55	Can delete dataset	14	delete_dataset
56	Can view dataset	14	view_dataset
57	Can add dataset template	15	add_datasettemplate
58	Can change dataset template	15	change_datasettemplate
59	Can delete dataset template	15	delete_datasettemplate
60	Can view dataset template	15	view_datasettemplate
61	Can add analysis run	16	add_analysisrun
62	Can change analysis run	16	change_analysisrun
63	Can delete analysis run	16	delete_analysisrun
64	Can view analysis run	16	view_analysisrun
65	Can add computed result	17	add_computedresult
66	Can change computed result	17	change_computedresult
67	Can delete computed result	17	delete_computedresult
68	Can view computed result	17	view_computedresult
\.


--
-- Data for Name: django_admin_log; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.django_admin_log (id, action_time, object_id, object_repr, action_flag, change_message, content_type_id, user_id) FROM stdin;
\.


--
-- Data for Name: django_content_type; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.django_content_type (id, app_label, model) FROM stdin;
1	token_blacklist	blacklistedtoken
2	token_blacklist	outstandingtoken
3	admin	logentry
4	auth	permission
5	auth	group
6	contenttypes	contenttype
7	sessions	session
8	accounts	user
9	organizations	organization
10	organizations	department
11	studies	study
12	studies	experiment
13	imports	sourcefile
14	imports	dataset
15	imports	datasettemplate
16	analysis	analysisrun
17	analysis	computedresult
\.


--
-- Data for Name: django_migrations; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.django_migrations (id, app, name, applied) FROM stdin;
1	organizations	0001_initial	2026-05-22 17:29:09.518444+03
2	contenttypes	0001_initial	2026-05-22 17:29:09.522797+03
3	contenttypes	0002_remove_content_type_name	2026-05-22 17:29:09.525032+03
4	auth	0001_initial	2026-05-22 17:29:09.539443+03
5	auth	0002_alter_permission_name_max_length	2026-05-22 17:29:09.541192+03
6	auth	0003_alter_user_email_max_length	2026-05-22 17:29:09.542961+03
7	auth	0004_alter_user_username_opts	2026-05-22 17:29:09.544429+03
8	auth	0005_alter_user_last_login_null	2026-05-22 17:29:09.545804+03
9	auth	0006_require_contenttypes_0002	2026-05-22 17:29:09.546255+03
10	auth	0007_alter_validators_add_error_messages	2026-05-22 17:29:09.547652+03
11	auth	0008_alter_user_username_max_length	2026-05-22 17:29:09.548995+03
12	auth	0009_alter_user_last_name_max_length	2026-05-22 17:29:09.550258+03
13	auth	0010_alter_group_name_max_length	2026-05-22 17:29:09.553072+03
14	auth	0011_update_proxy_permissions	2026-05-22 17:29:09.5549+03
15	auth	0012_alter_user_first_name_max_length	2026-05-22 17:29:09.556144+03
16	accounts	0001_initial	2026-05-22 17:29:09.576503+03
17	accounts	0002_alter_user_managers	2026-05-22 17:29:09.579129+03
18	accounts	0003_user_login	2026-05-22 17:29:09.592446+03
19	admin	0001_initial	2026-05-22 17:29:09.605013+03
20	admin	0002_logentry_remove_auto_add	2026-05-22 17:29:09.607246+03
21	admin	0003_logentry_add_action_flag_choices	2026-05-22 17:29:09.609539+03
22	studies	0001_initial	2026-05-22 17:29:09.627394+03
23	imports	0001_initial	2026-05-22 17:29:09.643583+03
24	analysis	0001_initial	2026-05-22 17:29:09.660788+03
25	imports	0002_sourcefile_experiment	2026-05-22 17:29:09.670873+03
26	imports	0003_sourcefile_deleted_at	2026-05-22 17:29:09.674337+03
27	imports	0004_datasettemplate_dataset_template	2026-05-22 17:29:09.690602+03
28	sessions	0001_initial	2026-05-22 17:29:09.695773+03
29	token_blacklist	0001_initial	2026-05-22 17:29:09.715514+03
30	token_blacklist	0002_outstandingtoken_jti_hex	2026-05-22 17:29:09.719467+03
31	token_blacklist	0003_auto_20171017_2007	2026-05-22 17:29:09.725812+03
32	token_blacklist	0004_auto_20171017_2013	2026-05-22 17:29:09.731953+03
33	token_blacklist	0005_remove_outstandingtoken_jti	2026-05-22 17:29:09.735944+03
34	token_blacklist	0006_auto_20171017_2113	2026-05-22 17:29:09.740158+03
35	token_blacklist	0007_auto_20171017_2214	2026-05-22 17:29:09.757585+03
36	token_blacklist	0008_migrate_to_bigautofield	2026-05-22 17:29:09.784304+03
37	token_blacklist	0010_fix_migrate_to_bigautofield	2026-05-22 17:29:09.792141+03
38	token_blacklist	0011_linearizes_history	2026-05-22 17:29:09.792993+03
39	token_blacklist	0012_alter_outstandingtoken_user	2026-05-22 17:29:09.800618+03
40	token_blacklist	0013_alter_blacklistedtoken_options_and_more	2026-05-22 17:29:09.805128+03
\.


--
-- Data for Name: django_session; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.django_session (session_key, session_data, expire_date) FROM stdin;
\.


--
-- Data for Name: imports_dataset; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.imports_dataset (id, title, status, mapping_config, normalized_payload, created_at, updated_at, experiment_id, source_file_id, template_id) FROM stdin;
220dcccd-9d23-42ab-8615-162d9ced9597	Таблица графиков	validated	{"normalization": {"row_rules": [{"type": "context_row", "field_name": "level_1", "include_in_grouping": true}, {"type": "context_row", "field_name": "replicate", "include_in_grouping": false}, {"type": "data_row", "field_name": "condition"}], "field_labels": {"level_1": "Время", "condition": "Группа"}}}	{"records": [{"context": {"level_1": "22 ч", "condition": "Контроль", "replicate": "1"}, "metrics": {"Диакинез": 50, "Дегенерация": 12}}, {"context": {"level_1": "22 ч", "condition": "Контроль", "replicate": "2"}, "metrics": {"Диакинез": 48, "Дегенерация": 10}}, {"context": {"level_1": "22 ч", "condition": "0,001 Ti", "replicate": "1"}, "metrics": {"Диакинез": 44, "Дегенерация": 14}}, {"context": {"level_1": "22 ч", "condition": "0,001 Ti", "replicate": "2"}, "metrics": {"Диакинез": 46, "Дегенерация": 16}}, {"context": {"level_1": "44 ч", "condition": "Контроль", "replicate": "1"}, "metrics": {"Диакинез": 5, "Дегенерация": 9}}, {"context": {"level_1": "44 ч", "condition": "Контроль", "replicate": "2"}, "metrics": {"Диакинез": 6, "Дегенерация": 11}}, {"context": {"level_1": "44 ч", "condition": "0,001 Ti", "replicate": "1"}, "metrics": {"Диакинез": 14, "Дегенерация": 18}}, {"context": {"level_1": "44 ч", "condition": "0,001 Ti", "replicate": "2"}, "metrics": {"Диакинез": 12, "Дегенерация": 17}}], "confirmed_at": "2026-05-25T00:00:00Z", "record_count": 8, "normalization": {"field_labels": {"level_1": "Время", "condition": "Группа"}}}	2026-05-25 17:46:07.518159+03	2026-05-25 17:46:07.519562+03	48d63156-9108-4567-bb73-90339b8f7e29	\N	\N
\.


--
-- Data for Name: imports_datasettemplate; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.imports_datasettemplate (id, title, description, source_sheet_name, mapping_config, created_at, updated_at, archived_at, created_by_id, study_id) FROM stdin;
\.


--
-- Data for Name: imports_sourcefile; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.imports_sourcefile (id, file, original_name, file_type, size_bytes, checksum, parse_status, preview_metadata, created_at, uploaded_by_id, experiment_id, deleted_at) FROM stdin;
\.


--
-- Data for Name: organizations_department; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.organizations_department (id, name, description, is_active, created_at, updated_at, organization_id) FROM stdin;
d1efb38d-e8b4-4772-bbf8-cb1c591f0524	Лаборатория генетики животных	Демонстрационное подразделение для исследований созревания ооцитов и влияния ионов металлов.	t	2026-05-25 17:46:07.327174+03	2026-05-25 17:46:07.327181+03	870340b9-0c77-4e5e-b8b7-fe59bb645366
\.


--
-- Data for Name: organizations_organization; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.organizations_organization (id, name, is_active, created_at, updated_at) FROM stdin;
870340b9-0c77-4e5e-b8b7-fe59bb645366	ВНИИГРЖ	t	2026-05-25 17:46:07.322509+03	2026-05-25 17:46:07.32252+03
\.


--
-- Data for Name: studies_experiment; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.studies_experiment (id, title, description, started_at, finished_at, status, created_at, updated_at, study_id) FROM stdin;
48d63156-9108-4567-bb73-90339b8f7e29	Экспозиция ооцитов к Ti/Zn	Сравнение контрольных групп и концентраций Ti/Zn по показателям созревания ооцитов.	2026-02-03	2026-03-28	active	2026-05-25 17:46:07.515251+03	2026-05-25 17:46:07.515255+03	075e3efd-3f96-4e2e-9a05-fc4968362696
\.


--
-- Data for Name: studies_study; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.studies_study (id, title, description, status, created_at, updated_at, created_by_id, department_id) FROM stdin;
075e3efd-3f96-4e2e-9a05-fc4968362696	Влияние ионов титана и цинка на созревание ооцитов	Оценка влияния Ti/Zn на жизнеспособность и мейотическое созревание ооцитов.	draft	2026-05-25 17:46:07.512994+03	2026-05-25 17:46:07.513001+03	49cd11ae-4a01-4935-a33e-21adf9111304	d1efb38d-e8b4-4772-bbf8-cb1c591f0524
\.


--
-- Data for Name: token_blacklist_blacklistedtoken; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.token_blacklist_blacklistedtoken (id, blacklisted_at, token_id) FROM stdin;
1	2026-05-25 17:48:40.841305+03	3
\.


--
-- Data for Name: token_blacklist_outstandingtoken; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.token_blacklist_outstandingtoken (id, token, created_at, expires_at, user_id, jti) FROM stdin;
1	eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ0b2tlbl90eXBlIjoicmVmcmVzaCIsImV4cCI6MTc4MjMxMjQxMiwiaWF0IjoxNzc5NzIwNDEyLCJqdGkiOiI3NDVjMTFhYjc3NGM0NWQ1YmI4YjBlZWQ0MjJkOWQyZCIsInVzZXJfaWQiOiI0OWNkMTFhZS00YTAxLTQ5MzUtYTMzZS0yMWFkZjkxMTEzMDQifQ.0rG_j0EPOr_gE_Us7Y5aM0DP7CI72vWE8ZKXgeouBi8	2026-05-25 17:46:52.995669+03	2026-06-24 17:46:52+03	49cd11ae-4a01-4935-a33e-21adf9111304	745c11ab774c45d5bb8b0eed422d9d2d
2	eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ0b2tlbl90eXBlIjoicmVmcmVzaCIsImV4cCI6MTc4MjMxMjQ5NCwiaWF0IjoxNzc5NzIwNDk0LCJqdGkiOiJjMzUxMjEyNWVkY2E0NDRmYmM4MzUwODY5Y2Y2ZTZhOSIsInVzZXJfaWQiOiI0OWNkMTFhZS00YTAxLTQ5MzUtYTMzZS0yMWFkZjkxMTEzMDQifQ.GDNXHqG36-zLylG-sf9rLe3z3ttsCIe35l3AEvoPtNg	2026-05-25 17:48:14.213345+03	2026-06-24 17:48:14+03	49cd11ae-4a01-4935-a33e-21adf9111304	c3512125edca444fbc8350869cf6e6a9
3	eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ0b2tlbl90eXBlIjoicmVmcmVzaCIsImV4cCI6MTc4MjMxMjUxOCwiaWF0IjoxNzc5NzIwNTE4LCJqdGkiOiI3YTFiN2I0NDZmYWM0MjcxOTFlNmE0NWE0OWYyOTY3ZCIsInVzZXJfaWQiOiI0OWNkMTFhZS00YTAxLTQ5MzUtYTMzZS0yMWFkZjkxMTEzMDQifQ.pTU2I8KZtFQhYZ_1RWzaDU3C4XWBbxn-aW2XFjrVRaM	2026-05-25 17:48:38.39532+03	2026-06-24 17:48:38+03	49cd11ae-4a01-4935-a33e-21adf9111304	7a1b7b446fac427191e6a45a49f2967d
4	eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ0b2tlbl90eXBlIjoicmVmcmVzaCIsImV4cCI6MTc4MjMxMjUyMCwiaWF0IjoxNzc5NzIwNTIwLCJqdGkiOiIzOTg4YzAxYmQ0ZjQ0MTQ1YjFkOGU5NGVhZmMyYWYyMSIsInVzZXJfaWQiOiI0OWNkMTFhZS00YTAxLTQ5MzUtYTMzZS0yMWFkZjkxMTEzMDQifQ.o2-iWO6H5ZDZzpqufNR-DykYTjUu58Kv4czzd67qYsI	2026-05-25 17:48:40.843349+03	2026-06-24 17:48:40+03	49cd11ae-4a01-4935-a33e-21adf9111304	3988c01bd4f44145b1d8e94eafc2af21
5	eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ0b2tlbl90eXBlIjoicmVmcmVzaCIsImV4cCI6MTc4MjMxMjUyMCwiaWF0IjoxNzc5NzIwNTIwLCJqdGkiOiI5NmNlOGE3YTg2NGQ0NWJmODA1NzY4YTRkOTBmN2EyOSIsInVzZXJfaWQiOiI0OWNkMTFhZS00YTAxLTQ5MzUtYTMzZS0yMWFkZjkxMTEzMDQifQ.dXzE8UIwvgmLdVn1AjQJrPNPA_TXzMxic0X7ej4ON3Q	2026-05-25 17:48:40.845165+03	2026-06-24 17:48:40+03	49cd11ae-4a01-4935-a33e-21adf9111304	96ce8a7a864d45bf805768a4d90f7a29
\.


--
-- Name: accounts_user_groups_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.accounts_user_groups_id_seq', 1, false);


--
-- Name: accounts_user_user_permissions_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.accounts_user_user_permissions_id_seq', 1, false);


--
-- Name: auth_group_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.auth_group_id_seq', 1, false);


--
-- Name: auth_group_permissions_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.auth_group_permissions_id_seq', 1, false);


--
-- Name: auth_permission_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.auth_permission_id_seq', 68, true);


--
-- Name: django_admin_log_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.django_admin_log_id_seq', 1, false);


--
-- Name: django_content_type_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.django_content_type_id_seq', 17, true);


--
-- Name: django_migrations_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.django_migrations_id_seq', 40, true);


--
-- Name: token_blacklist_blacklistedtoken_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.token_blacklist_blacklistedtoken_id_seq', 2, true);


--
-- Name: token_blacklist_outstandingtoken_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.token_blacklist_outstandingtoken_id_seq', 5, true);


--
-- Name: accounts_user accounts_user_email_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.accounts_user
    ADD CONSTRAINT accounts_user_email_key UNIQUE (email);


--
-- Name: accounts_user_groups accounts_user_groups_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.accounts_user_groups
    ADD CONSTRAINT accounts_user_groups_pkey PRIMARY KEY (id);


--
-- Name: accounts_user_groups accounts_user_groups_user_id_group_id_59c0b32f_uniq; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.accounts_user_groups
    ADD CONSTRAINT accounts_user_groups_user_id_group_id_59c0b32f_uniq UNIQUE (user_id, group_id);


--
-- Name: accounts_user accounts_user_login_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.accounts_user
    ADD CONSTRAINT accounts_user_login_key UNIQUE (login);


--
-- Name: accounts_user accounts_user_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.accounts_user
    ADD CONSTRAINT accounts_user_pkey PRIMARY KEY (id);


--
-- Name: accounts_user_user_permissions accounts_user_user_permi_user_id_permission_id_2ab516c2_uniq; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.accounts_user_user_permissions
    ADD CONSTRAINT accounts_user_user_permi_user_id_permission_id_2ab516c2_uniq UNIQUE (user_id, permission_id);


--
-- Name: accounts_user_user_permissions accounts_user_user_permissions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.accounts_user_user_permissions
    ADD CONSTRAINT accounts_user_user_permissions_pkey PRIMARY KEY (id);


--
-- Name: analysis_analysisrun analysis_analysisrun_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.analysis_analysisrun
    ADD CONSTRAINT analysis_analysisrun_pkey PRIMARY KEY (id);


--
-- Name: analysis_computedresult analysis_computedresult_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.analysis_computedresult
    ADD CONSTRAINT analysis_computedresult_pkey PRIMARY KEY (id);


--
-- Name: auth_group auth_group_name_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.auth_group
    ADD CONSTRAINT auth_group_name_key UNIQUE (name);


--
-- Name: auth_group_permissions auth_group_permissions_group_id_permission_id_0cd325b0_uniq; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.auth_group_permissions
    ADD CONSTRAINT auth_group_permissions_group_id_permission_id_0cd325b0_uniq UNIQUE (group_id, permission_id);


--
-- Name: auth_group_permissions auth_group_permissions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.auth_group_permissions
    ADD CONSTRAINT auth_group_permissions_pkey PRIMARY KEY (id);


--
-- Name: auth_group auth_group_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.auth_group
    ADD CONSTRAINT auth_group_pkey PRIMARY KEY (id);


--
-- Name: auth_permission auth_permission_content_type_id_codename_01ab375a_uniq; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.auth_permission
    ADD CONSTRAINT auth_permission_content_type_id_codename_01ab375a_uniq UNIQUE (content_type_id, codename);


--
-- Name: auth_permission auth_permission_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.auth_permission
    ADD CONSTRAINT auth_permission_pkey PRIMARY KEY (id);


--
-- Name: django_admin_log django_admin_log_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.django_admin_log
    ADD CONSTRAINT django_admin_log_pkey PRIMARY KEY (id);


--
-- Name: django_content_type django_content_type_app_label_model_76bd3d3b_uniq; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.django_content_type
    ADD CONSTRAINT django_content_type_app_label_model_76bd3d3b_uniq UNIQUE (app_label, model);


--
-- Name: django_content_type django_content_type_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.django_content_type
    ADD CONSTRAINT django_content_type_pkey PRIMARY KEY (id);


--
-- Name: django_migrations django_migrations_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.django_migrations
    ADD CONSTRAINT django_migrations_pkey PRIMARY KEY (id);


--
-- Name: django_session django_session_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.django_session
    ADD CONSTRAINT django_session_pkey PRIMARY KEY (session_key);


--
-- Name: imports_dataset imports_dataset_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.imports_dataset
    ADD CONSTRAINT imports_dataset_pkey PRIMARY KEY (id);


--
-- Name: imports_datasettemplate imports_datasettemplate_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.imports_datasettemplate
    ADD CONSTRAINT imports_datasettemplate_pkey PRIMARY KEY (id);


--
-- Name: imports_sourcefile imports_sourcefile_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.imports_sourcefile
    ADD CONSTRAINT imports_sourcefile_pkey PRIMARY KEY (id);


--
-- Name: organizations_department organizations_department_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.organizations_department
    ADD CONSTRAINT organizations_department_pkey PRIMARY KEY (id);


--
-- Name: organizations_organization organizations_organization_name_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.organizations_organization
    ADD CONSTRAINT organizations_organization_name_key UNIQUE (name);


--
-- Name: organizations_organization organizations_organization_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.organizations_organization
    ADD CONSTRAINT organizations_organization_pkey PRIMARY KEY (id);


--
-- Name: studies_experiment studies_experiment_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.studies_experiment
    ADD CONSTRAINT studies_experiment_pkey PRIMARY KEY (id);


--
-- Name: studies_study studies_study_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.studies_study
    ADD CONSTRAINT studies_study_pkey PRIMARY KEY (id);


--
-- Name: token_blacklist_blacklistedtoken token_blacklist_blacklistedtoken_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.token_blacklist_blacklistedtoken
    ADD CONSTRAINT token_blacklist_blacklistedtoken_pkey PRIMARY KEY (id);


--
-- Name: token_blacklist_blacklistedtoken token_blacklist_blacklistedtoken_token_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.token_blacklist_blacklistedtoken
    ADD CONSTRAINT token_blacklist_blacklistedtoken_token_id_key UNIQUE (token_id);


--
-- Name: token_blacklist_outstandingtoken token_blacklist_outstandingtoken_jti_hex_d9bdf6f7_uniq; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.token_blacklist_outstandingtoken
    ADD CONSTRAINT token_blacklist_outstandingtoken_jti_hex_d9bdf6f7_uniq UNIQUE (jti);


--
-- Name: token_blacklist_outstandingtoken token_blacklist_outstandingtoken_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.token_blacklist_outstandingtoken
    ADD CONSTRAINT token_blacklist_outstandingtoken_pkey PRIMARY KEY (id);


--
-- Name: organizations_department uniq_department_name_per_organization; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.organizations_department
    ADD CONSTRAINT uniq_department_name_per_organization UNIQUE (organization_id, name);


--
-- Name: accounts_user_department_id_8dc06840; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX accounts_user_department_id_8dc06840 ON public.accounts_user USING btree (department_id);


--
-- Name: accounts_user_email_b2644a56_like; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX accounts_user_email_b2644a56_like ON public.accounts_user USING btree (email varchar_pattern_ops);


--
-- Name: accounts_user_groups_group_id_bd11a704; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX accounts_user_groups_group_id_bd11a704 ON public.accounts_user_groups USING btree (group_id);


--
-- Name: accounts_user_groups_user_id_52b62117; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX accounts_user_groups_user_id_52b62117 ON public.accounts_user_groups USING btree (user_id);


--
-- Name: accounts_user_login_c2ed0b12_like; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX accounts_user_login_c2ed0b12_like ON public.accounts_user USING btree (login varchar_pattern_ops);


--
-- Name: accounts_user_user_permissions_permission_id_113bb443; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX accounts_user_user_permissions_permission_id_113bb443 ON public.accounts_user_user_permissions USING btree (permission_id);


--
-- Name: accounts_user_user_permissions_user_id_e4f0a161; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX accounts_user_user_permissions_user_id_e4f0a161 ON public.accounts_user_user_permissions USING btree (user_id);


--
-- Name: analysis_analysisrun_dataset_id_3fc20ab6; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX analysis_analysisrun_dataset_id_3fc20ab6 ON public.analysis_analysisrun USING btree (dataset_id);


--
-- Name: analysis_analysisrun_started_by_id_3dff1bc7; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX analysis_analysisrun_started_by_id_3dff1bc7 ON public.analysis_analysisrun USING btree (started_by_id);


--
-- Name: analysis_computedresult_analysis_run_id_316cedd9; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX analysis_computedresult_analysis_run_id_316cedd9 ON public.analysis_computedresult USING btree (analysis_run_id);


--
-- Name: auth_group_name_a6ea08ec_like; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX auth_group_name_a6ea08ec_like ON public.auth_group USING btree (name varchar_pattern_ops);


--
-- Name: auth_group_permissions_group_id_b120cbf9; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX auth_group_permissions_group_id_b120cbf9 ON public.auth_group_permissions USING btree (group_id);


--
-- Name: auth_group_permissions_permission_id_84c5c92e; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX auth_group_permissions_permission_id_84c5c92e ON public.auth_group_permissions USING btree (permission_id);


--
-- Name: auth_permission_content_type_id_2f476e4b; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX auth_permission_content_type_id_2f476e4b ON public.auth_permission USING btree (content_type_id);


--
-- Name: django_admin_log_content_type_id_c4bce8eb; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX django_admin_log_content_type_id_c4bce8eb ON public.django_admin_log USING btree (content_type_id);


--
-- Name: django_admin_log_user_id_c564eba6; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX django_admin_log_user_id_c564eba6 ON public.django_admin_log USING btree (user_id);


--
-- Name: django_session_expire_date_a5c62663; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX django_session_expire_date_a5c62663 ON public.django_session USING btree (expire_date);


--
-- Name: django_session_session_key_c0390e0f_like; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX django_session_session_key_c0390e0f_like ON public.django_session USING btree (session_key varchar_pattern_ops);


--
-- Name: imports_dataset_experiment_id_4d7621cc; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX imports_dataset_experiment_id_4d7621cc ON public.imports_dataset USING btree (experiment_id);


--
-- Name: imports_dataset_source_file_id_45237b34; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX imports_dataset_source_file_id_45237b34 ON public.imports_dataset USING btree (source_file_id);


--
-- Name: imports_dataset_template_id_fb3f08d0; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX imports_dataset_template_id_fb3f08d0 ON public.imports_dataset USING btree (template_id);


--
-- Name: imports_datasettemplate_created_by_id_339687d7; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX imports_datasettemplate_created_by_id_339687d7 ON public.imports_datasettemplate USING btree (created_by_id);


--
-- Name: imports_datasettemplate_study_id_b848d85d; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX imports_datasettemplate_study_id_b848d85d ON public.imports_datasettemplate USING btree (study_id);


--
-- Name: imports_sourcefile_experiment_id_1ad63bb2; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX imports_sourcefile_experiment_id_1ad63bb2 ON public.imports_sourcefile USING btree (experiment_id);


--
-- Name: imports_sourcefile_uploaded_by_id_1bfc0dfe; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX imports_sourcefile_uploaded_by_id_1bfc0dfe ON public.imports_sourcefile USING btree (uploaded_by_id);


--
-- Name: organizations_department_organization_id_28713c14; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX organizations_department_organization_id_28713c14 ON public.organizations_department USING btree (organization_id);


--
-- Name: organizations_organization_name_71edc74b_like; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX organizations_organization_name_71edc74b_like ON public.organizations_organization USING btree (name varchar_pattern_ops);


--
-- Name: studies_experiment_study_id_f4bd926c; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX studies_experiment_study_id_f4bd926c ON public.studies_experiment USING btree (study_id);


--
-- Name: studies_study_created_by_id_f5124e47; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX studies_study_created_by_id_f5124e47 ON public.studies_study USING btree (created_by_id);


--
-- Name: studies_study_department_id_d742b037; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX studies_study_department_id_d742b037 ON public.studies_study USING btree (department_id);


--
-- Name: token_blacklist_outstandingtoken_jti_hex_d9bdf6f7_like; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX token_blacklist_outstandingtoken_jti_hex_d9bdf6f7_like ON public.token_blacklist_outstandingtoken USING btree (jti varchar_pattern_ops);


--
-- Name: token_blacklist_outstandingtoken_user_id_83bc629a; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX token_blacklist_outstandingtoken_user_id_83bc629a ON public.token_blacklist_outstandingtoken USING btree (user_id);


--
-- Name: accounts_user accounts_user_department_id_8dc06840_fk_organizat; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.accounts_user
    ADD CONSTRAINT accounts_user_department_id_8dc06840_fk_organizat FOREIGN KEY (department_id) REFERENCES public.organizations_department(id) DEFERRABLE INITIALLY DEFERRED;


--
-- Name: accounts_user_groups accounts_user_groups_group_id_bd11a704_fk_auth_group_id; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.accounts_user_groups
    ADD CONSTRAINT accounts_user_groups_group_id_bd11a704_fk_auth_group_id FOREIGN KEY (group_id) REFERENCES public.auth_group(id) DEFERRABLE INITIALLY DEFERRED;


--
-- Name: accounts_user_groups accounts_user_groups_user_id_52b62117_fk_accounts_user_id; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.accounts_user_groups
    ADD CONSTRAINT accounts_user_groups_user_id_52b62117_fk_accounts_user_id FOREIGN KEY (user_id) REFERENCES public.accounts_user(id) DEFERRABLE INITIALLY DEFERRED;


--
-- Name: accounts_user_user_permissions accounts_user_user_p_permission_id_113bb443_fk_auth_perm; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.accounts_user_user_permissions
    ADD CONSTRAINT accounts_user_user_p_permission_id_113bb443_fk_auth_perm FOREIGN KEY (permission_id) REFERENCES public.auth_permission(id) DEFERRABLE INITIALLY DEFERRED;


--
-- Name: accounts_user_user_permissions accounts_user_user_p_user_id_e4f0a161_fk_accounts_; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.accounts_user_user_permissions
    ADD CONSTRAINT accounts_user_user_p_user_id_e4f0a161_fk_accounts_ FOREIGN KEY (user_id) REFERENCES public.accounts_user(id) DEFERRABLE INITIALLY DEFERRED;


--
-- Name: analysis_analysisrun analysis_analysisrun_dataset_id_3fc20ab6_fk_imports_dataset_id; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.analysis_analysisrun
    ADD CONSTRAINT analysis_analysisrun_dataset_id_3fc20ab6_fk_imports_dataset_id FOREIGN KEY (dataset_id) REFERENCES public.imports_dataset(id) DEFERRABLE INITIALLY DEFERRED;


--
-- Name: analysis_analysisrun analysis_analysisrun_started_by_id_3dff1bc7_fk_accounts_user_id; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.analysis_analysisrun
    ADD CONSTRAINT analysis_analysisrun_started_by_id_3dff1bc7_fk_accounts_user_id FOREIGN KEY (started_by_id) REFERENCES public.accounts_user(id) DEFERRABLE INITIALLY DEFERRED;


--
-- Name: analysis_computedresult analysis_computedres_analysis_run_id_316cedd9_fk_analysis_; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.analysis_computedresult
    ADD CONSTRAINT analysis_computedres_analysis_run_id_316cedd9_fk_analysis_ FOREIGN KEY (analysis_run_id) REFERENCES public.analysis_analysisrun(id) DEFERRABLE INITIALLY DEFERRED;


--
-- Name: auth_group_permissions auth_group_permissio_permission_id_84c5c92e_fk_auth_perm; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.auth_group_permissions
    ADD CONSTRAINT auth_group_permissio_permission_id_84c5c92e_fk_auth_perm FOREIGN KEY (permission_id) REFERENCES public.auth_permission(id) DEFERRABLE INITIALLY DEFERRED;


--
-- Name: auth_group_permissions auth_group_permissions_group_id_b120cbf9_fk_auth_group_id; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.auth_group_permissions
    ADD CONSTRAINT auth_group_permissions_group_id_b120cbf9_fk_auth_group_id FOREIGN KEY (group_id) REFERENCES public.auth_group(id) DEFERRABLE INITIALLY DEFERRED;


--
-- Name: auth_permission auth_permission_content_type_id_2f476e4b_fk_django_co; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.auth_permission
    ADD CONSTRAINT auth_permission_content_type_id_2f476e4b_fk_django_co FOREIGN KEY (content_type_id) REFERENCES public.django_content_type(id) DEFERRABLE INITIALLY DEFERRED;


--
-- Name: django_admin_log django_admin_log_content_type_id_c4bce8eb_fk_django_co; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.django_admin_log
    ADD CONSTRAINT django_admin_log_content_type_id_c4bce8eb_fk_django_co FOREIGN KEY (content_type_id) REFERENCES public.django_content_type(id) DEFERRABLE INITIALLY DEFERRED;


--
-- Name: django_admin_log django_admin_log_user_id_c564eba6_fk_accounts_user_id; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.django_admin_log
    ADD CONSTRAINT django_admin_log_user_id_c564eba6_fk_accounts_user_id FOREIGN KEY (user_id) REFERENCES public.accounts_user(id) DEFERRABLE INITIALLY DEFERRED;


--
-- Name: imports_dataset imports_dataset_experiment_id_4d7621cc_fk_studies_experiment_id; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.imports_dataset
    ADD CONSTRAINT imports_dataset_experiment_id_4d7621cc_fk_studies_experiment_id FOREIGN KEY (experiment_id) REFERENCES public.studies_experiment(id) DEFERRABLE INITIALLY DEFERRED;


--
-- Name: imports_dataset imports_dataset_source_file_id_45237b34_fk_imports_s; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.imports_dataset
    ADD CONSTRAINT imports_dataset_source_file_id_45237b34_fk_imports_s FOREIGN KEY (source_file_id) REFERENCES public.imports_sourcefile(id) DEFERRABLE INITIALLY DEFERRED;


--
-- Name: imports_dataset imports_dataset_template_id_fb3f08d0_fk_imports_d; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.imports_dataset
    ADD CONSTRAINT imports_dataset_template_id_fb3f08d0_fk_imports_d FOREIGN KEY (template_id) REFERENCES public.imports_datasettemplate(id) DEFERRABLE INITIALLY DEFERRED;


--
-- Name: imports_datasettemplate imports_datasettempl_created_by_id_339687d7_fk_accounts_; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.imports_datasettemplate
    ADD CONSTRAINT imports_datasettempl_created_by_id_339687d7_fk_accounts_ FOREIGN KEY (created_by_id) REFERENCES public.accounts_user(id) DEFERRABLE INITIALLY DEFERRED;


--
-- Name: imports_datasettemplate imports_datasettemplate_study_id_b848d85d_fk_studies_study_id; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.imports_datasettemplate
    ADD CONSTRAINT imports_datasettemplate_study_id_b848d85d_fk_studies_study_id FOREIGN KEY (study_id) REFERENCES public.studies_study(id) DEFERRABLE INITIALLY DEFERRED;


--
-- Name: imports_sourcefile imports_sourcefile_experiment_id_1ad63bb2_fk_studies_e; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.imports_sourcefile
    ADD CONSTRAINT imports_sourcefile_experiment_id_1ad63bb2_fk_studies_e FOREIGN KEY (experiment_id) REFERENCES public.studies_experiment(id) DEFERRABLE INITIALLY DEFERRED;


--
-- Name: imports_sourcefile imports_sourcefile_uploaded_by_id_1bfc0dfe_fk_accounts_user_id; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.imports_sourcefile
    ADD CONSTRAINT imports_sourcefile_uploaded_by_id_1bfc0dfe_fk_accounts_user_id FOREIGN KEY (uploaded_by_id) REFERENCES public.accounts_user(id) DEFERRABLE INITIALLY DEFERRED;


--
-- Name: organizations_department organizations_depart_organization_id_28713c14_fk_organizat; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.organizations_department
    ADD CONSTRAINT organizations_depart_organization_id_28713c14_fk_organizat FOREIGN KEY (organization_id) REFERENCES public.organizations_organization(id) DEFERRABLE INITIALLY DEFERRED;


--
-- Name: studies_experiment studies_experiment_study_id_f4bd926c_fk_studies_study_id; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.studies_experiment
    ADD CONSTRAINT studies_experiment_study_id_f4bd926c_fk_studies_study_id FOREIGN KEY (study_id) REFERENCES public.studies_study(id) DEFERRABLE INITIALLY DEFERRED;


--
-- Name: studies_study studies_study_created_by_id_f5124e47_fk_accounts_user_id; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.studies_study
    ADD CONSTRAINT studies_study_created_by_id_f5124e47_fk_accounts_user_id FOREIGN KEY (created_by_id) REFERENCES public.accounts_user(id) DEFERRABLE INITIALLY DEFERRED;


--
-- Name: studies_study studies_study_department_id_d742b037_fk_organizat; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.studies_study
    ADD CONSTRAINT studies_study_department_id_d742b037_fk_organizat FOREIGN KEY (department_id) REFERENCES public.organizations_department(id) DEFERRABLE INITIALLY DEFERRED;


--
-- Name: token_blacklist_blacklistedtoken token_blacklist_blacklistedtoken_token_id_3cc7fe56_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.token_blacklist_blacklistedtoken
    ADD CONSTRAINT token_blacklist_blacklistedtoken_token_id_3cc7fe56_fk FOREIGN KEY (token_id) REFERENCES public.token_blacklist_outstandingtoken(id) DEFERRABLE INITIALLY DEFERRED;


--
-- Name: token_blacklist_outstandingtoken token_blacklist_outs_user_id_83bc629a_fk_accounts_; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.token_blacklist_outstandingtoken
    ADD CONSTRAINT token_blacklist_outs_user_id_83bc629a_fk_accounts_ FOREIGN KEY (user_id) REFERENCES public.accounts_user(id) DEFERRABLE INITIALLY DEFERRED;


--
-- PostgreSQL database dump complete
--

\unrestrict 8rFYFriMUO9AbIJ8Jmgxm1A0JdqH6gSBCxlkyWE1A6eRw6HVgZ0CIQqs8aQdQa3

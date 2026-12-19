--
-- PostgreSQL database dump
--

\restrict DNBA4HNxuhzQzF3D7F2G366moxVHRJ9K7FPbJPsIPCxraldhCVJXzMTsZ1rISzP

-- Dumped from database version 18.6
-- Dumped by pg_dump version 18.6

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

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: Booking; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public."Booking" (
    booking_id integer NOT NULL,
    member_id integer,
    table_id integer,
    booking_date date,
    start_time time with time zone,
    end_time time with time zone
);


ALTER TABLE public."Booking" OWNER TO postgres;

--
-- Name: Booking_booking_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public."Booking_booking_id_seq"
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public."Booking_booking_id_seq" OWNER TO postgres;

--
-- Name: Booking_booking_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public."Booking_booking_id_seq" OWNED BY public."Booking".booking_id;


--
-- Name: Games; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public."Games" (
    game_id integer NOT NULL,
    member_id integer,
    table_id integer,
    staff_id integer,
    start_time timestamp with time zone,
    end_time timestamp with time zone
);


ALTER TABLE public."Games" OWNER TO postgres;

--
-- Name: Games_game_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public."Games_game_id_seq"
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public."Games_game_id_seq" OWNER TO postgres;

--
-- Name: Games_game_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public."Games_game_id_seq" OWNED BY public."Games".game_id;


--
-- Name: Items; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public."Items" (
    item_id integer NOT NULL,
    item_name character varying,
    category character varying,
    price numeric,
    stock integer
);


ALTER TABLE public."Items" OWNER TO postgres;

--
-- Name: Items_item_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public."Items_item_id_seq"
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public."Items_item_id_seq" OWNER TO postgres;

--
-- Name: Items_item_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public."Items_item_id_seq" OWNED BY public."Items".item_id;


--
-- Name: Orders; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public."Orders" (
    order_id integer NOT NULL,
    game_id integer,
    item_id integer,
    quantity integer,
    order_time timestamp with time zone
);


ALTER TABLE public."Orders" OWNER TO postgres;

--
-- Name: Orders_order_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public."Orders_order_id_seq"
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public."Orders_order_id_seq" OWNER TO postgres;

--
-- Name: Orders_order_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public."Orders_order_id_seq" OWNED BY public."Orders".order_id;


--
-- Name: Payments; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public."Payments" (
    payment_id integer NOT NULL,
    game_id integer,
    amount numeric,
    method character varying,
    payment_date date
);


ALTER TABLE public."Payments" OWNER TO postgres;

--
-- Name: Payments_payment_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public."Payments_payment_id_seq"
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public."Payments_payment_id_seq" OWNER TO postgres;

--
-- Name: Payments_payment_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public."Payments_payment_id_seq" OWNED BY public."Payments".payment_id;


--
-- Name: Staff; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public."Staff" (
    staff_id integer NOT NULL,
    full_name character varying,
    role character varying,
    phone character varying,
    salary numeric
);


ALTER TABLE public."Staff" OWNER TO postgres;

--
-- Name: Staff_staff_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public."Staff_staff_id_seq"
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public."Staff_staff_id_seq" OWNER TO postgres;

--
-- Name: Staff_staff_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public."Staff_staff_id_seq" OWNED BY public."Staff".staff_id;


--
-- Name: member; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.member (
    member_id integer NOT NULL,
    full_name character varying,
    phone character varying,
    address character varying,
    join_date date
);


ALTER TABLE public.member OWNER TO postgres;

--
-- Name: member_member_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.member_member_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.member_member_id_seq OWNER TO postgres;

--
-- Name: member_member_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.member_member_id_seq OWNED BY public.member.member_id;


--
-- Name: snooker_table; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.snooker_table (
    table_id integer NOT NULL,
    table_no integer,
    table_type character varying,
    hourly_rate numeric,
    status character varying
);


ALTER TABLE public.snooker_table OWNER TO postgres;

--
-- Name: snooker_table_table_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.snooker_table_table_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.snooker_table_table_id_seq OWNER TO postgres;

--
-- Name: snooker_table_table_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.snooker_table_table_id_seq OWNED BY public.snooker_table.table_id;


--
-- Name: Booking booking_id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public."Booking" ALTER COLUMN booking_id SET DEFAULT nextval('public."Booking_booking_id_seq"'::regclass);


--
-- Name: Games game_id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public."Games" ALTER COLUMN game_id SET DEFAULT nextval('public."Games_game_id_seq"'::regclass);


--
-- Name: Items item_id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public."Items" ALTER COLUMN item_id SET DEFAULT nextval('public."Items_item_id_seq"'::regclass);


--
-- Name: Orders order_id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public."Orders" ALTER COLUMN order_id SET DEFAULT nextval('public."Orders_order_id_seq"'::regclass);


--
-- Name: Payments payment_id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public."Payments" ALTER COLUMN payment_id SET DEFAULT nextval('public."Payments_payment_id_seq"'::regclass);


--
-- Name: Staff staff_id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public."Staff" ALTER COLUMN staff_id SET DEFAULT nextval('public."Staff_staff_id_seq"'::regclass);


--
-- Name: member member_id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.member ALTER COLUMN member_id SET DEFAULT nextval('public.member_member_id_seq'::regclass);


--
-- Name: snooker_table table_id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.snooker_table ALTER COLUMN table_id SET DEFAULT nextval('public.snooker_table_table_id_seq'::regclass);


--
-- Data for Name: Booking; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public."Booking" (booking_id, member_id, table_id, booking_date, start_time, end_time) FROM stdin;
1	1	1	2026-12-14	18:00:00-08	19:30:00-08
2	2	2	2026-12-14	20:00:00-08	21:00:00-08
\.


--
-- Data for Name: Games; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public."Games" (game_id, member_id, table_id, staff_id, start_time, end_time) FROM stdin;
1	1	1	1	2026-12-14 18:00:00-08	2026-12-14 19:30:00-08
2	2	2	2	2026-12-14 20:00:00-08	2026-12-14 21:00:00-08
\.


--
-- Data for Name: Items; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public."Items" (item_id, item_name, category, price, stock) FROM stdin;
1	Karak Chai	Beverage	120	50
2	Club Sandwich	Snacks	450	20
\.


--
-- Data for Name: Orders; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public."Orders" (order_id, game_id, item_id, quantity, order_time) FROM stdin;
1	1	1	2	2026-12-14 18:30:00-08
2	2	2	1	2026-12-14 20:15:00-08
\.


--
-- Data for Name: Payments; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public."Payments" (payment_id, game_id, amount, method, payment_date) FROM stdin;
1	1	2040	cash	2026-12-14
2	2	1250	Online	2026-12-14
\.


--
-- Data for Name: Staff; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public."Staff" (staff_id, full_name, role, phone, salary) FROM stdin;
1	Kamran Ahmed	Manager	03021112233	45000
2	Bilal Hassan	Table Marker	03034445566	28000
\.


--
-- Data for Name: member; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.member (member_id, full_name, phone, address, join_date) FROM stdin;
1	Ali Raza	03001234567	Model Town B, Bahawalpur	2026-12-14
2	Usamn Tariq	03017654321	Satellite Town, Bahawalpur	2026-12-14
\.


--
-- Data for Name: snooker_table; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.snooker_table (table_id, table_no, table_type, hourly_rate, status) FROM stdin;
1	1	Championship	1200	Available
2	2	Standard	800	Occupied
\.


--
-- Name: Booking_booking_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public."Booking_booking_id_seq"', 2, true);


--
-- Name: Games_game_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public."Games_game_id_seq"', 2, true);


--
-- Name: Items_item_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public."Items_item_id_seq"', 2, true);


--
-- Name: Orders_order_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public."Orders_order_id_seq"', 2, true);


--
-- Name: Payments_payment_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public."Payments_payment_id_seq"', 2, true);


--
-- Name: Staff_staff_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public."Staff_staff_id_seq"', 2, true);


--
-- Name: member_member_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.member_member_id_seq', 2, true);


--
-- Name: snooker_table_table_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.snooker_table_table_id_seq', 2, true);


--
-- Name: Booking Booking_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public."Booking"
    ADD CONSTRAINT "Booking_pkey" PRIMARY KEY (booking_id);


--
-- Name: Games Games_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public."Games"
    ADD CONSTRAINT "Games_pkey" PRIMARY KEY (game_id);


--
-- Name: Items Items_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public."Items"
    ADD CONSTRAINT "Items_pkey" PRIMARY KEY (item_id);


--
-- Name: Orders Orders_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public."Orders"
    ADD CONSTRAINT "Orders_pkey" PRIMARY KEY (order_id);


--
-- Name: Payments Payments_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public."Payments"
    ADD CONSTRAINT "Payments_pkey" PRIMARY KEY (payment_id);


--
-- Name: Staff Staff_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public."Staff"
    ADD CONSTRAINT "Staff_pkey" PRIMARY KEY (staff_id);


--
-- Name: member member_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.member
    ADD CONSTRAINT member_pkey PRIMARY KEY (member_id);


--
-- Name: snooker_table snooker_table_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.snooker_table
    ADD CONSTRAINT snooker_table_pkey PRIMARY KEY (table_id);


--
-- Name: Orders game.id; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public."Orders"
    ADD CONSTRAINT "game.id" FOREIGN KEY (game_id) REFERENCES public."Games"(game_id) NOT VALID;


--
-- Name: Payments game.id; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public."Payments"
    ADD CONSTRAINT "game.id" FOREIGN KEY (game_id) REFERENCES public."Games"(game_id) NOT VALID;


--
-- Name: Orders item.id; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public."Orders"
    ADD CONSTRAINT "item.id" FOREIGN KEY (item_id) REFERENCES public."Items"(item_id) NOT VALID;


--
-- Name: Booking member.id; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public."Booking"
    ADD CONSTRAINT "member.id" FOREIGN KEY (member_id) REFERENCES public.member(member_id) NOT VALID;


--
-- Name: Games member.id; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public."Games"
    ADD CONSTRAINT "member.id" FOREIGN KEY (member_id) REFERENCES public.member(member_id) NOT VALID;


--
-- Name: Games staff.id; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public."Games"
    ADD CONSTRAINT "staff.id" FOREIGN KEY (staff_id) REFERENCES public."Staff"(staff_id) NOT VALID;


--
-- Name: Booking table.id; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public."Booking"
    ADD CONSTRAINT "table.id" FOREIGN KEY (table_id) REFERENCES public.snooker_table(table_id) NOT VALID;


--
-- Name: Games table.id; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public."Games"
    ADD CONSTRAINT "table.id" FOREIGN KEY (table_id) REFERENCES public.snooker_table(table_id) NOT VALID;


--
-- PostgreSQL database dump complete
--

\unrestrict DNBA4HNxuhzQzF3D7F2G366moxVHRJ9K7FPbJPsIPCxraldhCVJXzMTsZ1rISzP

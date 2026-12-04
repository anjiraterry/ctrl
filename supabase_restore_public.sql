-- Clean public-schema restore extracted from db_cluster-19-05-2025@04-20-37.backup
CREATE EXTENSION IF NOT EXISTS "uuid-ossp" WITH SCHEMA extensions;

CREATE TABLE public.cart (
    id integer NOT NULL,
    user_id uuid,
    product_id uuid,
    title character varying(255),
    description text,
    price text,
    img character varying(255),
    quantity integer,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT cart_quantity_check CHECK ((quantity > 0))
);


ALTER TABLE public.cart OWNER TO postgres;

--
-- Name: cart_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.cart_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER TABLE public.cart_id_seq OWNER TO postgres;

--
-- Name: cart_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.cart_id_seq OWNED BY public.cart.id;


--
-- Name: categories; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.categories (
    id integer NOT NULL,
    name text
);


ALTER TABLE public.categories OWNER TO postgres;

--
-- Name: categories_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.categories_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER TABLE public.categories_id_seq OWNER TO postgres;

--
-- Name: categories_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.categories_id_seq OWNED BY public.categories.id;


--
-- Name: order_items; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.order_items (
    order_item_id uuid DEFAULT extensions.uuid_generate_v4() NOT NULL,
    order_id uuid,
    product_id uuid,
    quantity integer
);


ALTER TABLE public.order_items OWNER TO postgres;

--
-- Name: orders; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.orders (
    order_id uuid DEFAULT extensions.uuid_generate_v4() NOT NULL,
    user_id uuid,
    total_amount numeric(10,2),
    payment_status character varying(20) DEFAULT 'Pending'::character varying,
    order_date timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.orders OWNER TO postgres;

--
-- Name: products; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.products (
    id uuid DEFAULT extensions.uuid_generate_v4() NOT NULL,
    title text,
    old_price text,
    price text,
    stock integer,
    img text,
    category_id integer,
    link text
);


ALTER TABLE public.products OWNER TO postgres;

--
-- Name: users; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.users (
    id uuid DEFAULT extensions.uuid_generate_v4() NOT NULL,
    username character varying(100),
    email character varying(100),
    password_hash character varying(200),
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    address character varying(255),
    birthday date,
    city character varying(100),
    postal_code character varying(100),
    country character varying(100),
    state character varying(100),
    gender character varying(100),
    marketpref boolean,
    phone_number character varying(15)
);


ALTER TABLE public.users OWNER TO postgres;


ALTER TABLE ONLY public.cart ALTER COLUMN id SET DEFAULT nextval('public.cart_id_seq'::regclass);


--
-- Name: categories id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.categories ALTER COLUMN id SET DEFAULT nextval('public.categories_id_seq'::regclass);


--
-- Data for Name: audit_log_entries; Type: TABLE DATA; Schema: auth; Owner: supabase_auth_admin
--


-- (Sample cart rows removed for privacy)


-- Data for public.categories (3 rows)
INSERT INTO public.categories (id, name) VALUES ('1', 'grillz');
INSERT INTO public.categories (id, name) VALUES ('2', 'rings');
INSERT INTO public.categories (id, name) VALUES ('3', 'shades');


-- Data for public.products (32 rows)
INSERT INTO public.products (id, title, old_price, price, stock, img, category_id, link) VALUES ('99312b43-34fb-47e5-a74d-a691a1a668f7', 'tree of life ring', ' 12,000', '10,000', NULL, 'https://zyirjgacesecwvipkfgc.supabase.co/storage/v1/object/public/product-images/images/ring1.png', '2', 'ring1');
INSERT INTO public.products (id, title, old_price, price, stock, img, category_id, link) VALUES ('7b9e364e-3408-4e05-b4f4-9f4505b8b5dc', 'viking ice ring', ' 12,000', '10,000', NULL, 'https://zyirjgacesecwvipkfgc.supabase.co/storage/v1/object/public/product-images/images/ring2.png', '2', 'ring2');
INSERT INTO public.products (id, title, old_price, price, stock, img, category_id, link) VALUES ('e7ff5933-1f7d-435e-95ac-b5857e97ef83', 'infinity ring', ' 15,000', '12,000', NULL, 'https://zyirjgacesecwvipkfgc.supabase.co/storage/v1/object/public/product-images/images/ring3.png', '2', 'ring3');
INSERT INTO public.products (id, title, old_price, price, stock, img, category_id, link) VALUES ('c2105d0f-f057-4427-8816-337834d893fd', 'triad ring', ' 15,000', '10,000', NULL, 'https://zyirjgacesecwvipkfgc.supabase.co/storage/v1/object/public/product-images/images/ring4.png', '2', 'ring4');
INSERT INTO public.products (id, title, old_price, price, stock, img, category_id, link) VALUES ('206f5c84-d307-4014-bf5c-80f5f1bfe791', 'tree of life ii ring', ' 12,000', '8,000', NULL, 'https://zyirjgacesecwvipkfgc.supabase.co/storage/v1/object/public/product-images/images/ring5.png', '2', 'ring5');
INSERT INTO public.products (id, title, old_price, price, stock, img, category_id, link) VALUES ('3eaf0ed4-aeb0-4366-82d8-af29a3f165e7', 'odin ring', ' 10,000', '8,000', NULL, 'https://zyirjgacesecwvipkfgc.supabase.co/storage/v1/object/public/product-images/images/ring6.png', '2', 'ring6');
INSERT INTO public.products (id, title, old_price, price, stock, img, category_id, link) VALUES ('f07763aa-5b6b-4787-88ee-2934aab34771', 'promethues ring', ' 12,000', '8,500', NULL, 'https://zyirjgacesecwvipkfgc.supabase.co/storage/v1/object/public/product-images/images/ring7.png', '2', 'ring7');
INSERT INTO public.products (id, title, old_price, price, stock, img, category_id, link) VALUES ('542a7e37-375e-4d22-9ac5-1fcc1c3c8703', 'galilee ring', ' 20,000', '14,000', NULL, 'https://zyirjgacesecwvipkfgc.supabase.co/storage/v1/object/public/product-images/images/ring8.png', '2', 'ring8');
INSERT INTO public.products (id, title, old_price, price, stock, img, category_id, link) VALUES ('c14523f2-50a1-4b09-9286-91c76f887947', 'galilee ring', ' 20,000', '14,000', NULL, 'https://zyirjgacesecwvipkfgc.supabase.co/storage/v1/object/public/product-images/images/ring9.png', '2', 'ring9');
INSERT INTO public.products (id, title, old_price, price, stock, img, category_id, link) VALUES ('2a45767b-f462-45c2-a661-da5ccc199b92', 'triad ring ii', ' 10,000', '8,000', NULL, 'https://zyirjgacesecwvipkfgc.supabase.co/storage/v1/object/public/product-images/images/ring10.png', '2', 'ring10');
INSERT INTO public.products (id, title, old_price, price, stock, img, category_id, link) VALUES ('67b02f6f-57a7-4e9b-bd93-2c0f43e21afd', 'galilee ring', ' 20,000', '14,000', NULL, 'https://zyirjgacesecwvipkfgc.supabase.co/storage/v1/object/public/product-images/images/ring11.png', '2', 'ring11');
INSERT INTO public.products (id, title, old_price, price, stock, img, category_id, link) VALUES ('6130ffbd-baa0-455d-b370-b60d0b1024f6', 'viking ring ii', ' 20,000', '14,000', NULL, 'https://zyirjgacesecwvipkfgc.supabase.co/storage/v1/object/public/product-images/images/ring12.png', '2', 'ring12');
INSERT INTO public.products (id, title, old_price, price, stock, img, category_id, link) VALUES ('5f1cdc73-ce82-460c-ad14-540321bad22d', 'tree of life shades', ' 12,000', '10,000', NULL, 'https://zyirjgacesecwvipkfgc.supabase.co/storage/v1/object/public/product-images/images/shades1.png', '3', 'shades1');
INSERT INTO public.products (id, title, old_price, price, stock, img, category_id, link) VALUES ('cd96e3e6-b213-4065-a1fb-4a4cb54aeb1c', 'viking ice shades', ' 12,000', '10,000', NULL, 'https://zyirjgacesecwvipkfgc.supabase.co/storage/v1/object/public/product-images/images/shades2.png', '3', 'shades2');
INSERT INTO public.products (id, title, old_price, price, stock, img, category_id, link) VALUES ('a1d58fde-ca6f-4968-9ac0-e4a850218aa9', 'infinity shades', ' 15,000', '12,000', NULL, 'https://zyirjgacesecwvipkfgc.supabase.co/storage/v1/object/public/product-images/images/shades3.png', '3', 'shades3');
INSERT INTO public.products (id, title, old_price, price, stock, img, category_id, link) VALUES ('18381b43-99be-4770-ad37-bfdf3073f4fe', 'triad shades', ' 15,000', '10,000', NULL, 'https://zyirjgacesecwvipkfgc.supabase.co/storage/v1/object/public/product-images/images/shades4.png', '3', 'shades4');
INSERT INTO public.products (id, title, old_price, price, stock, img, category_id, link) VALUES ('25773c64-530b-40f9-a6c8-dbff635e75d6', 'tree of life ii shades', ' 12,000', '8,000', NULL, 'https://zyirjgacesecwvipkfgc.supabase.co/storage/v1/object/public/product-images/images/shades5.png', '3', 'shades5');
INSERT INTO public.products (id, title, old_price, price, stock, img, category_id, link) VALUES ('cac9caa8-6937-42bf-b93e-66f16568bd21', 'odin shades', ' 10,000', '8,000', NULL, 'https://zyirjgacesecwvipkfgc.supabase.co/storage/v1/object/public/product-images/images/shades6.png', '3', 'shades6');
INSERT INTO public.products (id, title, old_price, price, stock, img, category_id, link) VALUES ('124a45a4-406d-48a5-8a4f-24cafae3764d', 'promethues shades', ' 12,000', '8,500', NULL, 'https://zyirjgacesecwvipkfgc.supabase.co/storage/v1/object/public/product-images/images/shades7.png', '3', 'shades7');
INSERT INTO public.products (id, title, old_price, price, stock, img, category_id, link) VALUES ('2077396c-3a31-4f37-913f-180bc74022c2', 'galilee shades', ' 20,000', '14,000', NULL, 'https://zyirjgacesecwvipkfgc.supabase.co/storage/v1/object/public/product-images/images/shades8.png', '3', 'shades8');
INSERT INTO public.products (id, title, old_price, price, stock, img, category_id, link) VALUES ('277b471b-a8c3-4051-9ec4-6a6f235d3a86', 'galilee shades', ' 20,000', '14,000', NULL, 'https://zyirjgacesecwvipkfgc.supabase.co/storage/v1/object/public/product-images/images/shades9.png', '3', 'shades9');
INSERT INTO public.products (id, title, old_price, price, stock, img, category_id, link) VALUES ('652c3a40-0df4-42d2-9e1a-c6e08614bd05', 'triad shades ii', ' 10,000', '8,000', NULL, 'https://zyirjgacesecwvipkfgc.supabase.co/storage/v1/object/public/product-images/images/shades10.png', '3', 'shades10');
INSERT INTO public.products (id, title, old_price, price, stock, img, category_id, link) VALUES ('e2ff2938-dc59-4a13-b9db-fa7f78e2895d', 'galilee shades', ' 20,000', '14,000', NULL, 'https://zyirjgacesecwvipkfgc.supabase.co/storage/v1/object/public/product-images/images/shades11.png', '3', 'shades11');
INSERT INTO public.products (id, title, old_price, price, stock, img, category_id, link) VALUES ('ec30ecb4-7341-4869-a7d9-a4a1db5851a4', 'viking shades ii', ' 20,000', '14,000', NULL, 'https://zyirjgacesecwvipkfgc.supabase.co/storage/v1/object/public/product-images/images/shades12.png', '3', 'shades12');
INSERT INTO public.products (id, title, old_price, price, stock, img, category_id, link) VALUES ('005f68a4-b621-44ea-8c1c-40889c4f57b0', 'plainjane grillz', ' 12,000', '10,000', '8', 'https://zyirjgacesecwvipkfgc.supabase.co/storage/v1/object/public/product-images/images/plain3.jpg', '1', 'plainjane');
INSERT INTO public.products (id, title, old_price, price, stock, img, category_id, link) VALUES ('b5c4ce97-1c33-4c91-a157-2e507aa01d4d', 'matrix grillz', ' 22,000', '20,000', '2', 'https://zyirjgacesecwvipkfgc.supabase.co/storage/v1/object/public/product-images/images/slgrillz2.jpg', '1', 'matrix');
INSERT INTO public.products (id, title, old_price, price, stock, img, category_id, link) VALUES ('0cd6595d-81fb-48f1-86af-f1628c8b9a0a', 'sunder grillz', ' 20,000', '15,000', NULL, 'https://zyirjgacesecwvipkfgc.supabase.co/storage/v1/object/public/product-images/images/sunder4.jpg', '1', 'sunder');
INSERT INTO public.products (id, title, old_price, price, stock, img, category_id, link) VALUES ('419da9fa-a44e-4ea2-85c8-f648244ad1b9', 'hothead grillz', ' 25,000', '20,000', NULL, 'https://zyirjgacesecwvipkfgc.supabase.co/storage/v1/object/public/product-images/images/hot4.jpg', '1', 'hothead');
INSERT INTO public.products (id, title, old_price, price, stock, img, category_id, link) VALUES ('ca7a6b3b-61f3-48e5-9258-038869d44edd', 'doublesunder grillz', ' 8,000', '6,000', NULL, 'https://zyirjgacesecwvipkfgc.supabase.co/storage/v1/object/public/product-images/images/doubles.jpg', '1', 'doublesunder');
INSERT INTO public.products (id, title, old_price, price, stock, img, category_id, link) VALUES ('a334629b-266d-434d-9268-53404384618c', 'doubleplain grillz', ' 8,000', '5,000', NULL, 'https://zyirjgacesecwvipkfgc.supabase.co/storage/v1/object/public/product-images/images/doublep4.jpg', '1', 'doubleplain');
INSERT INTO public.products (id, title, old_price, price, stock, img, category_id, link) VALUES ('e70848ad-694e-4e05-9788-0c32e37ab1cc', 'single grillz', ' 7,000', '4,500', NULL, 'https://zyirjgacesecwvipkfgc.supabase.co/storage/v1/object/public/product-images/images/single3.jpg', '1', 'single');
INSERT INTO public.products (id, title, old_price, price, stock, img, category_id, link) VALUES ('397a254d-1efe-470e-a372-aea9f91f13eb', 'gapfiller grillz', ' 7,000', '4,000', NULL, 'https://zyirjgacesecwvipkfgc.supabase.co/storage/v1/object/public/product-images/images/gap2.jpg', '1', 'gapped');


-- (Sample user PII rows removed for privacy)


SELECT pg_catalog.setval('public.cart_id_seq', 2, true);
SELECT pg_catalog.setval('public.categories_id_seq', 42, true);


ALTER TABLE ONLY public.cart
    ADD CONSTRAINT cart_pkey PRIMARY KEY (id);


--
-- Name: categories categories_name_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.categories
    ADD CONSTRAINT categories_name_key UNIQUE (name);


--
-- Name: categories categories_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.categories
    ADD CONSTRAINT categories_pkey PRIMARY KEY (id);


--
-- Name: order_items order_items_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.order_items
    ADD CONSTRAINT order_items_pkey PRIMARY KEY (order_item_id);


--
-- Name: orders orders_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.orders
    ADD CONSTRAINT orders_pkey PRIMARY KEY (order_id);


--
-- Name: products products_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.products
    ADD CONSTRAINT products_pkey PRIMARY KEY (id);


--
-- Name: users users_email_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_email_key UNIQUE (email);


--
-- Name: users users_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_pkey PRIMARY KEY (id);



ALTER TABLE ONLY public.cart
    ADD CONSTRAINT cart_product_id_fkey FOREIGN KEY (product_id) REFERENCES public.products(id);


--
-- Name: cart cart_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.cart
    ADD CONSTRAINT cart_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id);


--
-- Name: products fk_category; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.products
    ADD CONSTRAINT fk_category FOREIGN KEY (category_id) REFERENCES public.categories(id) ON DELETE SET NULL;


--
-- Name: order_items fk_order; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.order_items
    ADD CONSTRAINT fk_order FOREIGN KEY (order_id) REFERENCES public.orders(order_id) ON DELETE CASCADE;


--
-- Name: cart fk_product; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.cart
    ADD CONSTRAINT fk_product FOREIGN KEY (product_id) REFERENCES public.products(id) ON DELETE CASCADE;


--
-- Name: order_items fk_product_order; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.order_items
    ADD CONSTRAINT fk_product_order FOREIGN KEY (product_id) REFERENCES public.products(id) ON DELETE CASCADE;


--
-- Name: cart fk_user; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.cart
    ADD CONSTRAINT fk_user FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: orders fk_user_order; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.orders
    ADD CONSTRAINT fk_user_order FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: order_items order_items_order_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.order_items
    ADD CONSTRAINT order_items_order_id_fkey FOREIGN KEY (order_id) REFERENCES public.orders(order_id);


--
-- Name: order_items order_items_product_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.order_items
    ADD CONSTRAINT order_items_product_id_fkey FOREIGN KEY (product_id) REFERENCES public.products(id);


--
-- Name: orders orders_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.orders
    ADD CONSTRAINT orders_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id);


--
-- Name: products products_category_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.products
    ADD CONSTRAINT products_category_id_fkey FOREIGN KEY (category_id) REFERENCES public.categories(id);



GRANT ALL ON TABLE public.cart TO anon;
GRANT ALL ON TABLE public.cart TO authenticated;
GRANT ALL ON TABLE public.cart TO service_role;


--
-- Name: SEQUENCE cart_id_seq; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON SEQUENCE public.cart_id_seq TO anon;
GRANT ALL ON SEQUENCE public.cart_id_seq TO authenticated;
GRANT ALL ON SEQUENCE public.cart_id_seq TO service_role;


--
-- Name: TABLE categories; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.categories TO anon;
GRANT ALL ON TABLE public.categories TO authenticated;
GRANT ALL ON TABLE public.categories TO service_role;


--
-- Name: SEQUENCE categories_id_seq; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON SEQUENCE public.categories_id_seq TO anon;
GRANT ALL ON SEQUENCE public.categories_id_seq TO authenticated;
GRANT ALL ON SEQUENCE public.categories_id_seq TO service_role;


--
-- Name: TABLE order_items; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.order_items TO anon;
GRANT ALL ON TABLE public.order_items TO authenticated;
GRANT ALL ON TABLE public.order_items TO service_role;


--
-- Name: TABLE orders; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.orders TO anon;
GRANT ALL ON TABLE public.orders TO authenticated;
GRANT ALL ON TABLE public.orders TO service_role;


--
-- Name: TABLE products; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.products TO anon;
GRANT ALL ON TABLE public.products TO authenticated;
GRANT ALL ON TABLE public.products TO service_role;


--
-- Name: TABLE users; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.users TO anon;
GRANT ALL ON TABLE public.users TO authenticated;
GRANT ALL ON TABLE public.users TO service_role;


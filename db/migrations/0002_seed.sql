-- SEED CAMPAIGNS
INSERT INTO public.campaigns (slug,title,summary,description,category,image_key,goal_amount,raised_amount,donor_count,end_date,featured) VALUES
('education-support-fund','Education Support Fund','Scholarships and school supplies for underprivileged children in rural districts.','Thousands of bright children in rural Tanzania leave school early because their families cannot afford fees, uniforms or books. The Education Support Fund pays school fees, supplies learning materials and funds after-school tutoring so that talent, not income, decides a child''s future. Every TZS 25,000 keeps one child in class for a month.','Education','education',2000000,1200000,412,CURRENT_DATE + 60,true),
('clean-water-initiative','Clean Water Initiative','Building sustainable wells so entire villages have safe drinking water.','Waterborne illness is still the leading cause of missed school days in the communities we serve. This initiative drills and maintains boreholes, installs solar pumps and trains local water committees so each well keeps running long after we leave.','Healthcare','water',5000000,3800000,908,CURRENT_DATE + 30,true),
('womens-empowerment','Women''s Empowerment','Micro-loans and business training for women entrepreneurs.','We provide starter capital, financial literacy training and ongoing mentorship to women building small businesses. Ninety-four percent of our micro-loans are repaid and reinvested into the next cohort.','Community','women',1500000,500000,187,CURRENT_DATE + 90,true),
('child-welfare-programme','Child Welfare Programme','Nutrition, safety and psychosocial support for vulnerable children.','A holistic programme combining daily nutritious meals, health screening, and counselling for children in vulnerable households across three regions.','Community','child',1200000,640000,233,CURRENT_DATE + 75,false),
('healthcare-access','Healthcare Access','Mobile clinics bringing primary care to remote communities.','Our mobile clinics travel to villages more than 40km from the nearest health post, delivering maternal care, immunisations and chronic disease screening.','Healthcare','healthcare',3000000,1750000,521,CURRENT_DATE + 45,false),
('emergency-relief','Emergency Relief','Rapid response kits for families hit by floods and storms.','When disaster strikes we deliver shelter kits, clean water, and food packages within 72 hours, then support families through the rebuilding period.','Emergency','emergency',2500000,2100000,764,CURRENT_DATE + 20,false);

-- SEED TSHIRTS
INSERT INTO public.tshirt_templates (id,name,description,image_key,min_donation_amount) VALUES
('11111111-1111-4111-8111-111111111111','Hope Classic Tee','Our signature navy tee with the Theresa Foundation emblem embroidered on the chest.','tshirt-hope',25000),
('22222222-2222-4222-8222-222222222222','Impact Emerald Tee','Emerald green organic cotton tee celebrating our clean water milestone.','tshirt-impact',50000),
('33333333-3333-4333-8333-333333333333','Together Heritage Tee','Limited-edition cream tee with hand-drawn artwork by beneficiary students.','tshirt-together',100000);

INSERT INTO public.tshirt_inventory (template_id,size,quantity_available)
SELECT t.id, s.size, s.qty FROM public.tshirt_templates t
CROSS JOIN (VALUES ('XS'::public.tshirt_size,14),('S',32),('M',48),('L',41),('XL',22),('XXL',9)) AS s(size,qty);

-- SEED TESTIMONIALS
INSERT INTO public.testimonials (name,role,amount,story,sort_order) VALUES
('Sarah Mushi','Monthly Donor',250000,'I have given monthly for two years. Every quarter I receive a report showing exactly which school my contribution reached. That transparency is why I keep giving.',1),
('James Kimaro','Corporate Partner',1500000,'Our company matched employee donations through Theresa Foundation. The dashboard made reporting to our board effortless.',2),
('Amina Hassan','Volunteer & Donor',75000,'I visited the clean water site my donation supported. Seeing children drink safely from that well changed how I think about giving.',3),
('Peter Nyerere','First-time Donor',50000,'I donated on my phone in under two minutes and got my t-shirt three weeks later. Simple, honest, and it works.',4);

-- SEED FAQS
INSERT INTO public.faqs (question,answer,sort_order) VALUES
('How do I donate?','Choose Donate Now, complete the guided steps with your details, amount and cause, then pay with M-Pesa, Airtel Money, Tigo Pesa or card. The whole process takes under three minutes.',1),
('Can I donate anonymously?','Yes. Tick the anonymous option during checkout and your name will never appear in public donor lists or campaign pages.',2),
('How do I receive my T-shirt?','Donations above the eligibility threshold qualify for a t-shirt. Choose a design and size at checkout, and track fulfilment from your donor dashboard until delivery.',3),
('How are donations used?','Eighty-five percent goes directly to programmes: education, healthcare and community support. The remaining fifteen percent covers administration and is published in our annual report.',4),
('Can I track my donation?','Yes. Every donation gets a reference number and a receipt, and signed-in donors can follow campaign progress and t-shirt fulfilment from the dashboard.',5);

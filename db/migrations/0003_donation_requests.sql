-- Donations are now requests: the site takes no payment. A visitor leaves
-- their contact details, the admin is emailed and follows up, then marks the
-- donation completed. New rows start as 'pending' with no payment method.
ALTER TABLE public.donations
  ALTER COLUMN payment_method DROP NOT NULL,
  ALTER COLUMN payment_method DROP DEFAULT;

-- Where to deliver a requested t-shirt (the form asked for this but it was never stored).
ALTER TABLE public.tshirt_orders
  ADD COLUMN delivery_city TEXT,
  ADD COLUMN delivery_address TEXT;

-- The seeded FAQ described paying on the site. Only replaced if still unedited.
UPDATE public.faqs
SET answer = 'Choose Donate Now and tell us your name, email, phone number and how much you would like to give. Our team will contact you to arrange the donation. No payment is taken on the website.'
WHERE question = 'How do I donate?' AND answer LIKE '%M-Pesa%';

UPDATE public.faqs
SET answer = 'Donations above the eligibility threshold qualify for a t-shirt. Choose a design and size and send your request; we will contact you to arrange the donation and delivery, and signed-in donors can track fulfilment from the dashboard.'
WHERE question = 'How do I receive my T-shirt?' AND answer LIKE '%at checkout%';
